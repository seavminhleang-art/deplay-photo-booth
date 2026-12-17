"use client";

import { useEffect, useRef, useState } from "react";
import { canvasToBlob, captureShot } from "@/lib/booth/canvas";
import { seasonalDefaultFrame } from "@/lib/booth/frames";
import { LAYOUTS } from "@/lib/booth/options";
import { useCamera } from "@/lib/booth/useCamera";
import { useFaceTracking } from "@/lib/booth/useFaceTracking";
import {
  type BoothConfig,
  makeRoomCode,
  type PeerMessage,
  type Role,
  usePeerRoom,
} from "@/lib/booth/usePeerRoom";
import { usePlaceholderStream } from "@/lib/booth/usePlaceholderStream";
import { BoothScreen, type ShootState } from "./BoothScreen";
import { HomeScreen } from "./HomeScreen";
import { type FrameSettings, ResultScreen } from "./ResultScreen";
import { Icon } from "./ui";

type Session = { mode: "solo" } | { mode: "duo"; role: Role; code: string };
type Shot = { canvas: HTMLCanvasElement; url: string };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const IDLE: ShootState = {
  shooting: false,
  countdown: null,
  shotIndex: 0,
  flashKey: 0,
};

export function PhotoBooth() {
  const [session, setSession] = useState<Session | null>(null);
  const [screen, setScreen] = useState<"booth" | "result">("booth");
  const [config, setConfig] = useState<BoothConfig>({
    layout: "4-cut",
    filter: "none",
    effect: "none",
    timer: 3,
  });
  const [shots, setShots] = useState<Shot[]>([]);
  const [shoot, setShoot] = useState<ShootState>(IDLE);
  const [frameSettings, setFrameSettings] = useState<FrameSettings>({
    frame: "classic",
    caption: "photo booth",
    showDate: true,
    extras: {},
  });
  const [muted, setMuted] = useState(false);
  const [received, setReceived] = useState<string | null>(null);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const runId = useRef(0);
  const shootingRef = useRef(false);
  const pickedSeasonal = useRef(false);
  const configRef = useRef(config);
  useEffect(() => {
    configRef.current = config;
  });

  const duo = session?.mode === "duo" ? session : null;
  const camera = useCamera(session !== null, duo !== null);
  const localTracking = useFaceTracking(
    localVideoRef,
    Boolean(camera.stream) && config.effect !== "none",
  );
  const remoteTracking = useFaceTracking(
    remoteVideoRef,
    duo !== null && config.effect !== "none",
  );

  const runSession = async (cfg: BoothConfig) => {
    if (shootingRef.current) return;
    shootingRef.current = true;
    const id = ++runId.current;
    const alive = () => {
      if (runId.current === id) return true;
      shootingRef.current = false;
      return false;
    };
    setConfig(cfg);
    setScreen("booth");
    setShots([]);
    const total = LAYOUTS[cfg.layout].shots;
    const taken: Shot[] = [];
    let flashKey = shoot.flashKey;

    for (let i = 0; i < total; i++) {
      for (let c = cfg.timer; c > 0; c--) {
        if (!alive()) return;
        setShoot({ shooting: true, countdown: c, shotIndex: i, flashKey });
        await sleep(1000);
      }
      if (!alive()) return;
      const local = localVideoRef.current;
      if (!local) {
        shootingRef.current = false;
        setShoot(IDLE);
        return;
      }
      const remote = duo ? remoteVideoRef.current : null;
      const canvas = captureShot(
        local,
        remote,
        cfg.effect,
        localTracking.poseRef.current,
        remoteTracking.poseRef.current,
      );
      taken.push({ canvas, url: canvas.toDataURL("image/jpeg", 0.75) });
      flashKey += 1;
      setShots([...taken]);
      setShoot({ shooting: true, countdown: null, shotIndex: i + 1, flashKey });
      await sleep(900);
    }
    if (!alive()) return;
    shootingRef.current = false;
    setShoot({ ...IDLE, flashKey });
    setScreen("result");
  };

  const cancelSession = () => {
    runId.current += 1;
    shootingRef.current = false;
    setShoot(IDLE);
    setShots([]);
  };

  const onMessage = (msg: PeerMessage) => {
    if (msg.type === "config") {
      setConfig({
        layout: msg.layout,
        filter: msg.filter,
        effect: msg.effect,
        timer: msg.timer,
      });
    } else if (msg.type === "start") {
      runSession({
        layout: msg.layout,
        filter: msg.filter,
        effect: msg.effect,
        timer: msg.timer,
      });
    } else if (msg.type === "strip") {
      const url = URL.createObjectURL(new Blob([msg.data], { type: msg.mime }));
      setReceived((old) => {
        if (old) URL.revokeObjectURL(old);
        return url;
      });
    }
  };

  // Without a camera, still join the room with a "Camera off" card.
  const placeholder = usePlaceholderStream(duo !== null && !!camera.error);
  const peer = usePeerRoom({
    role: duo?.role ?? null,
    code: duo?.code ?? null,
    localStream: camera.stream ?? placeholder,
    onMessage,
  });

  // The host shares its settings with whoever joins.
  const { send } = peer;
  useEffect(() => {
    if (peer.status === "connected" && duo?.role === "host") {
      send({ type: "config", ...configRef.current });
    }
  }, [peer.status, duo?.role, send]);

  useEffect(() => {
    for (const t of camera.stream?.getAudioTracks() ?? []) t.enabled = !muted;
  }, [camera.stream, muted]);

  const updateConfig = (patch: Partial<BoothConfig>) => {
    const next = { ...config, ...patch };
    setConfig(next);
    if (duo) peer.send({ type: "config", ...next });
  };

  const start = () => {
    if (duo) peer.send({ type: "start", ...config });
    runSession(config);
  };

  const exit = () => {
    runId.current += 1;
    shootingRef.current = false;
    setSession(null);
    setScreen("booth");
    setShots([]);
    setShoot(IDLE);
    setMuted(false);
    window.history.replaceState(null, "", window.location.pathname);
  };

  const begin = (next: Session) => {
    // Pick the seasonal frame once, on the client (not while prerendering).
    if (!pickedSeasonal.current) {
      pickedSeasonal.current = true;
      setFrameSettings((f) => ({ ...f, frame: seasonalDefaultFrame() }));
    }
    setSession(next);
  };

  if (!session) {
    return (
      <HomeScreen
        onSolo={() => begin({ mode: "solo" })}
        onHost={() =>
          begin({ mode: "duo", role: "host", code: makeRoomCode() })
        }
        onJoin={(code) => begin({ mode: "duo", role: "guest", code })}
      />
    );
  }

  const friendToast = received && (
    <div className="motion-safe:animate-rise fixed inset-x-4 bottom-24 z-50 flex sm:inset-x-auto sm:bottom-5 sm:left-5 sm:w-72 items-center gap-3 rounded-2xl border border-white/10 bg-[#16131d]/90 p-3 shadow-2xl backdrop-blur-xl">
      {/* biome-ignore lint/performance/noImgElement: local blob preview */}
      <img
        src={received}
        alt="Print from your friend"
        className="h-16 w-auto rounded-md object-contain"
      />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">Your friend sent a print</p>
        <a
          href={received}
          download="photo-booth-from-friend.jpg"
          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-pink-300 hover:text-pink-200"
        >
          <Icon.Download className="size-3.5" /> Save it
        </a>
      </div>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => {
          URL.revokeObjectURL(received);
          setReceived(null);
        }}
        className="grid size-7 shrink-0 place-items-center rounded-full text-white/50 hover:bg-white/10 hover:text-white"
      >
        <Icon.X className="size-4" />
      </button>
    </div>
  );

  if (screen === "result" && shots.length > 0) {
    return (
      <>
        <ResultScreen
          shots={shots.map((s) => s.canvas)}
          layout={config.layout}
          filter={config.filter}
          onFilterChange={(filter) => setConfig({ ...config, filter })}
          settings={frameSettings}
          onSettingsChange={(p) => setFrameSettings({ ...frameSettings, ...p })}
          friend={
            duo
              ? {
                  stream: peer.remoteStream,
                  connected: peer.status === "connected",
                  sendStrip: async (blob) => {
                    // JPEG keeps the transfer small; the PNG stays local.
                    const bitmap = await createImageBitmap(blob);
                    const c = document.createElement("canvas");
                    c.width = bitmap.width;
                    c.height = bitmap.height;
                    c.getContext("2d")?.drawImage(bitmap, 0, 0);
                    const jpeg = await canvasToBlob(c, "image/jpeg", 0.9);
                    peer.send({
                      type: "strip",
                      data: await jpeg.arrayBuffer(),
                      mime: "image/jpeg",
                    });
                  },
                }
              : null
          }
          onRetake={() => {
            setShots([]);
            setScreen("booth");
          }}
          onExit={exit}
        />
        {friendToast}
      </>
    );
  }

  return (
    <>
      <BoothScreen
        localStream={camera.stream}
        cameraError={camera.error}
        onCameraRetry={camera.retry}
        localVideoRef={localVideoRef}
        remoteVideoRef={remoteVideoRef}
        duo={
          duo
            ? {
                code: duo.code,
                status: peer.status,
                error: peer.error,
                remoteStream: peer.remoteStream,
                muted,
                onToggleMute: () => setMuted(!muted),
                onRetry: peer.retry,
              }
            : null
        }
        config={config}
        localFace={localTracking.pose}
        remoteFace={remoteTracking.pose}
        onConfigChange={updateConfig}
        shotUrls={shots.map((s) => s.url)}
        shoot={shoot}
        onStart={start}
        onCancel={cancelSession}
        onExit={exit}
      />
      {friendToast}
    </>
  );
}
