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
  | { type: "strip"; data: ArrayBuffer; mime: string };

const ID_PREFIX = "photo-booth-room-v1-";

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
 * guest dials it. Video/audio goes over a media call, booth events over a data
 * channel.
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
  const connRef = useRef<DataConnection | null>(null);
  const onMessageRef = useRef(opts.onMessage);

  useEffect(() => {
    onMessageRef.current = opts.onMessage;
  });

  useEffect(() => {
    if (!role || !code || !localStream) return;
    let cancelled = false;
    let peer: Peer | null = null;
    const hostId = ID_PREFIX + code;
    setStatus("connecting");
    setError(null);

    const wireData = (conn: DataConnection) => {
      connRef.current?.close();
      connRef.current = conn;
      conn.on("open", () => {
        if (!cancelled) setStatus("connected");
      });
      conn.on("data", (d) => onMessageRef.current(d as PeerMessage));
      conn.on("close", () => {
        if (cancelled || connRef.current !== conn) return;
        connRef.current = null;
        setRemoteStream(null);
        setStatus(role === "host" ? "waiting" : "disconnected");
      });
    };

    const wireMedia = (call: MediaConnection) => {
      call.on("stream", (s) => {
        if (!cancelled) setRemoteStream(s);
      });
    };

    import("peerjs").then(({ default: PeerCtor }) => {
      if (cancelled) return;
      const p = role === "host" ? new PeerCtor(hostId) : new PeerCtor();
      peer = p;

      p.on("open", () => {
        if (cancelled) return;
        if (role === "host") {
          setStatus("waiting");
        } else {
          wireData(p.connect(hostId, { reliable: true }));
          wireMedia(p.call(hostId, localStream));
        }
      });
      p.on("connection", wireData);
      p.on("call", (call) => {
        call.answer(localStream);
        wireMedia(call);
      });
      p.on("disconnected", () => {
        // Lost the signalling server only; the live call may still be fine.
        if (!cancelled && !p.destroyed) p.reconnect();
      });
      p.on("error", (err) => {
        if (cancelled) return;
        setError(describe((err as { type?: string }).type));
        setStatus("error");
      });
    });

    return () => {
      cancelled = true;
      connRef.current = null;
      peer?.destroy();
      setRemoteStream(null);
      setStatus("idle");
    };
  }, [role, code, localStream]);

  const send = useCallback((msg: PeerMessage) => {
    const conn = connRef.current;
    if (conn?.open) conn.send(msg);
  }, []);

  return { status, remoteStream, error, send };
}
