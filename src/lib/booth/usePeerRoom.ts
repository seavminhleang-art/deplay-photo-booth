"use client";

import type { DataConnection, MediaConnection, default as Peer } from "peerjs";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FaceEffectId, FilterId, LayoutId, TimerSeconds } from "./options";

export type Role = "host" | "guest";

export type PeerStatus =
  | "idle"
  | "connecting"
  | "waiting"
  | "connected"
  | "disconnected"
  | "error";

export type BoothConfig = {
  layout: LayoutId;
  filter: FilterId;
  effect: FaceEffectId;
  timer: TimerSeconds;
};

export type PeerMessage =
  | ({ type: "config" } & BoothConfig)
  | ({ type: "start" } & BoothConfig)
  | { type: "strip"; data: ArrayBuffer; mime: string }
  // Host's camera changed mid-call (e.g. turned on after "Try again"): the
  // guest places the call again so the new video is sent.
  | { type: "recall" };

const ID_PREFIX = "photo-booth-room-v1-";
const CONNECT_TIMEOUT_MS = 15_000;
// A guest keeps dialing a missing room for a while: the host may be
// reloading, or its background tab may be reconnecting to the server.
const JOIN_RETRIES = 6;
const JOIN_RETRY_MS = 2_500;
// A join can also vanish without an error (the host's old page is gone but the
// server hasn't noticed yet), so each attempt gets a deadline too.
const JOIN_ATTEMPT_MS = 8_000;

const NETWORK_BLOCKED =
  "Couldn't link your two networks. Try both phones on the same Wi-Fi, or ask the booth owner to set up a TURN relay.";

/**
 * Devices on different networks (e.g. Wi-Fi + mobile data) usually can't
 * reach each other directly and need a TURN relay. Set one in `.env.local`:
 *   NEXT_PUBLIC_TURN_URLS=turn:relay.example.com:443?transport=tcp,turns:relay.example.com:443
 *   NEXT_PUBLIC_TURN_USERNAME=...
 *   NEXT_PUBLIC_TURN_CREDENTIAL=...
 */
function iceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [
    { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
  ];
  const urls = process.env.NEXT_PUBLIC_TURN_URLS?.split(",")
    .map((u) => u.trim())
    .filter(Boolean);
  if (urls?.length) {
    servers.push({
      urls,
      username: process.env.NEXT_PUBLIC_TURN_USERNAME,
      credential: process.env.NEXT_PUBLIC_TURN_CREDENTIAL,
    });
  }
  return servers;
}

const isNegotiationFailure = (err: unknown) =>
  (err as { type?: string } | null)?.type === "negotiation-failed";

export function makeRoomCode(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

function describe(type: string | undefined): string {
  switch (type) {
    case "unavailable-id":
      return "That room code is already taken. Go back and create a new room.";
    case "peer-unavailable":
      return "Couldn't find that room. Check the code, and make sure your friend still has the booth open.";
    case "browser-incompatible":
      return "This browser doesn't support video calls.";
    default:
      return "Lost the connection. Check your network and try again.";
  }
}

/**
 * Connects two booths peer-to-peer: the host opens a room under its code, the
 * guest dials it. Booth events go over a data channel. Video/audio goes over a
 * separate media call, which the guest places once the data channel is open
 * and its camera is ready, so a late camera never tears down the room.
 */
export function usePeerRoom(opts: {
  role: Role | null;
  code: string | null;
  localStream: MediaStream | null;
  onMessage: (msg: PeerMessage) => void;
}) {
  const { role, code, localStream } = opts;
  const [status, setStatus] = useState<PeerStatus>("idle");
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [recall, setRecall] = useState(0);
  const answeredRef = useRef<MediaConnection | null>(null);
  const [incomingCall, setIncomingCall] = useState<MediaConnection | null>(
    null,
  );
  const connRef = useRef<DataConnection | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const mediaRef = useRef<MediaConnection | null>(null);
  const onMessageRef = useRef(opts.onMessage);

  useEffect(() => {
    onMessageRef.current = opts.onMessage;
  });

  const wireMedia = useCallback((call: MediaConnection) => {
    if (mediaRef.current && mediaRef.current !== call) mediaRef.current.close();
    mediaRef.current = call;
    call.on("stream", (s) => {
      if (mediaRef.current === call) setRemoteStream(s);
    });
    const drop = () => {
      if (mediaRef.current !== call) return;
      mediaRef.current = null;
      setRemoteStream(null);
    };
    // Fires when the video link itself fails (e.g. ICE failure), so the stage
    // falls back to the waiting view instead of a frozen black frame.
    call.on("close", drop);
    call.on("error", (err) => {
      if (mediaRef.current === call && isNegotiationFailure(err)) {
        setError(NETWORK_BLOCKED);
        setStatus("error");
      }
      drop();
    });
  }, []);

  // Signalling + data channel. Depends only on the room, never on the camera.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` re-runs it on Retry
  useEffect(() => {
    if (!role || !code) return;
    let cancelled = false;
    let peer: Peer | null = null;
    const hostId = ID_PREFIX + code;
    setStatus("connecting");
    setError(null);
    let opened = false;
    let joinTries = 0;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let attemptTimer: ReturnType<typeof setTimeout> | undefined;
    // Browsers pause background tabs, which can drop the host off the
    // signalling server. Re-register as soon as the tab is visible again.
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (peer && !peer.destroyed && peer.disconnected) peer.reconnect();
    };
    document.addEventListener("visibilitychange", onVisible);
    const fail = (message: string) => {
      if (cancelled) return;
      setError(message);
      setStatus("error");
    };
    // Without this the booth would spin on "connecting" forever when the
    // signalling server can't be reached.
    const timeout = setTimeout(() => {
      if (!opened)
        fail(
          "Couldn't reach the connection server. Check your internet, then tap Retry.",
        );
    }, CONNECT_TIMEOUT_MS);

    const wireData = (conn: DataConnection) => {
      // Swap first, so the old connection's close handler sees it's stale.
      const old = connRef.current;
      connRef.current = conn;
      old?.close();
      conn.on("open", () => {
        if (!cancelled && connRef.current === conn) setStatus("connected");
      });
      conn.on("data", (d) => {
        const msg = d as PeerMessage;
        if (msg.type === "recall") setRecall((n) => n + 1);
        else onMessageRef.current(msg);
      });
      conn.on("error", (err) => {
        if (isNegotiationFailure(err)) fail(NETWORK_BLOCKED);
      });
      conn.on("close", () => {
        if (cancelled || connRef.current !== conn) return;
        connRef.current = null;
        mediaRef.current?.close();
        mediaRef.current = null;
        setRemoteStream(null);
        setStatus(role === "host" ? "waiting" : "disconnected");
      });
    };

    import("peerjs")
      .then(({ default: PeerCtor }) => {
        if (cancelled) return;
        const options = { config: { iceServers: iceServers() } };
        const dial = () => {
          if (cancelled || p.destroyed) return;
          clearTimeout(retryTimer);
          clearTimeout(attemptTimer);
          joinTries += 1;
          const conn = p.connect(hostId, { reliable: true });
          wireData(conn);
          attemptTimer = setTimeout(() => {
            if (cancelled || conn.open || connRef.current !== conn) return;
            if (joinTries < JOIN_RETRIES) {
              dial();
            } else {
              connRef.current = null;
              conn.close();
              fail(describe("peer-unavailable"));
            }
          }, JOIN_ATTEMPT_MS);
          conn.on("open", () => clearTimeout(attemptTimer));
        };
        const p =
          role === "host"
            ? new PeerCtor(hostId, options)
            : new PeerCtor(options);
        peer = p;
        peerRef.current = p;

        p.on("open", () => {
          if (cancelled) return;
          opened = true;
          clearTimeout(timeout);
          if (role === "host") setStatus("waiting");
          else dial();
        });
        p.on("connection", wireData);
        p.on("call", (call) => {
          if (cancelled) return;
          setIncomingCall(call);
        });
        p.on("disconnected", () => {
          // Lost the signalling server only; the live call may still be fine.
          if (!cancelled && !p.destroyed) p.reconnect();
        });
        p.on("error", (err) => {
          const type = (err as { type?: string }).type;
          if (
            role === "guest" &&
            type === "peer-unavailable" &&
            joinTries < JOIN_RETRIES
          ) {
            clearTimeout(attemptTimer);
            retryTimer = setTimeout(dial, JOIN_RETRY_MS);
            return;
          }
          clearTimeout(timeout);
          fail(describe(type));
        });
      })
      .catch(() => {
        clearTimeout(timeout);
        fail("Couldn't load the video call. Reload the page and try again.");
      });

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      clearTimeout(retryTimer);
      clearTimeout(attemptTimer);
      document.removeEventListener("visibilitychange", onVisible);
      connRef.current = null;
      mediaRef.current?.close();
      mediaRef.current = null;
      answeredRef.current = null;
      peerRef.current = null;
      peer?.destroy();
      setIncomingCall(null);
      setRemoteStream(null);
      setStatus("idle");
    };
  }, [role, code, attempt]);

  // Guest: place the video call once the room is joined and the camera is on,
  // and again whenever either side's camera changes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `recall` re-runs it when the host asks
  useEffect(() => {
    if (role !== "guest" || !code || status !== "connected" || !localStream)
      return;
    const p = peerRef.current;
    if (!p || p.destroyed) return;
    const call = p.call(ID_PREFIX + code, localStream);
    wireMedia(call);
    return () => call.close();
  }, [role, code, status, localStream, wireMedia, recall]);

  // Host: answer the guest's call as soon as our own camera is ready. A call
  // can only be answered once, so if our camera changes later, ask the guest
  // to call again.
  useEffect(() => {
    if (!incomingCall || !localStream) return;
    if (answeredRef.current === incomingCall) {
      const conn = connRef.current;
      if (conn?.open) conn.send({ type: "recall" } satisfies PeerMessage);
      return;
    }
    answeredRef.current = incomingCall;
    incomingCall.answer(localStream);
    wireMedia(incomingCall);
  }, [incomingCall, localStream, wireMedia]);

  const send = useCallback((msg: PeerMessage) => {
    const conn = connRef.current;
    if (conn?.open) conn.send(msg);
  }, []);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);

  return { status, remoteStream, error, send, retry };
}
