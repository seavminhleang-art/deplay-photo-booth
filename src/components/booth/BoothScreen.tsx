"use client";

import type { ReactNode, RefObject } from "react";
import { useEffect, useRef } from "react";
import {
  FACE_EFFECTS,
  FILTERS,
  type FaceEffectId,
  type FilterId,
  filterCss,
  LAYOUTS,
  type LayoutId,
  TIMERS,
  type TimerSeconds,
} from "@/lib/booth/options";
import type { BoothConfig, PeerStatus } from "@/lib/booth/usePeerRoom";
import { drawFaceEffect, type FacePose } from "@/lib/booth/faceTracking";
import { RoomBar } from "./RoomBar";
import {
  Backdrop,
  Icon,
  Logo,
  Panel,
  SectionLabel,
  Spinner,
  VideoView,
} from "./ui";

export type ShootState = {
  shooting: boolean;
  countdown: number | null;
  shotIndex: number;
  flashKey: number;
};

export type DuoInfo = {
  code: string;
  status: PeerStatus;
  error: string | null;
  remoteStream: MediaStream | null;
  muted: boolean;
  onToggleMute: () => void;
  onRetry: () => void;
};

function LayoutDiagram({ id }: { id: LayoutId }) {
  const l = LAYOUTS[id];
  // Fit every layout into the same 40px-tall icon.
  const cellH = (36 - (l.rows - 1) * 3) / Math.max(l.rows, 2);
  return (
    <div
      className="grid shrink-0 content-center gap-[3px] rounded-[5px] bg-white p-[3px] pb-1.5"
      style={{
        gridTemplateColumns: `repeat(${l.cols}, ${(cellH * 4) / 3}px)`,
        gridAutoRows: `${cellH}px`,
        height: 46,
      }}
    >
      {Array.from({ length: l.shots }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed-size decorative grid
          key={i}
          className="rounded-[2px] bg-gradient-to-br from-pink-400 to-orange-300"
        />
      ))}
    </div>
  );
}

function Stage({
  localStream,
  cameraError,
  onCameraRetry,
  localVideoRef,
  remoteVideoRef,
  filter,
  effect,
  localFace,
  remoteFace,
  duo,
  shoot,
  totalShots,
}: {
  localStream: MediaStream | null;
  cameraError: string | null;
  onCameraRetry: () => void;
  localVideoRef: RefObject<HTMLVideoElement | null>;
  remoteVideoRef: RefObject<HTMLVideoElement | null>;
  filter: FilterId;
  effect: FaceEffectId;
  localFace: FacePose | null;
  remoteFace: FacePose | null;
  duo: DuoInfo | null;
  shoot: ShootState;
  totalShots: number;
}) {
  const css = { filter: filterCss(filter) };
  let overlay: ReactNode = null;
  if (cameraError) {
    overlay = (
      <div className="max-w-sm px-6 text-center">
        <Icon.Camera className="mx-auto mb-3 size-8 text-rose-300" />
        <p className="text-sm text-white/80">{cameraError}</p>
        <button
          type="button"
          onClick={onCameraRetry}
          className="mt-4 h-9 rounded-full bg-white/10 px-4 text-sm font-medium transition hover:bg-white/20"
        >
          Try again
        </button>
      </div>
    );
  } else if (!localStream) {
    overlay = (
      <div className="flex items-center gap-3 text-sm text-white/70">
        <Spinner /> Starting camera…
      </div>
    );
  }

  return (
    <div className="relative mx-auto aspect-[4/3] w-full max-w-[calc(66dvh*4/3)] overflow-hidden rounded-2xl sm:rounded-[28px] short:max-w-[calc(76dvh*4/3)] bg-black shadow-2xl shadow-black/60 ring-1 ring-white/10">
      <div className={`grid h-full ${duo ? "grid-cols-2" : "grid-cols-1"}`}>
        <div className="relative">
          <VideoView
            stream={localStream}
            muted
            videoRef={localVideoRef}
            style={css}
          />
          {effect !== "none" && localFace && (
            <FaceEffectCanvas
              videoRef={localVideoRef}
              pose={localFace}
              effect={effect}
            />
          )}
          {overlay && (
            <div className="absolute inset-0 z-20 grid place-items-center bg-black/70 px-6 text-center backdrop-blur-sm">
              {overlay}
            </div>
          )}
          {duo && <NameTag side="left">You</NameTag>}
        </div>
        {duo && (
          <div className="relative border-l border-white/10 bg-neutral-950">
            {duo.remoteStream ? (
              <>
                <VideoView
                  stream={duo.remoteStream}
                  muted={false}
                  videoRef={remoteVideoRef}
                  style={css}
                />
                {effect !== "none" && remoteFace && (
                  <FaceEffectCanvas
                    videoRef={remoteVideoRef}
                    pose={remoteFace}
                    effect={effect}
                  />
                )}
              </>
            ) : (
              <WaitingForFriend duo={duo} />
            )}
            {duo.remoteStream && <NameTag side="right">Friend</NameTag>}
          </div>
        )}
      </div>

      {shoot.shooting && (
        <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-black/50 px-3 py-1.5 text-xs font-medium backdrop-blur-md">
          <span className="size-2 animate-pulse rounded-full bg-rose-500" />
          Shot {Math.min(shoot.shotIndex + 1, totalShots)} of {totalShots}
        </div>
      )}

      {shoot.countdown !== null && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span
            key={`${shoot.shotIndex}-${shoot.countdown}`}
            className="motion-safe:animate-count text-[clamp(6rem,22vw,14rem)] font-bold leading-none text-white [text-shadow:0_8px_40px_rgba(0,0,0,0.45)]"
          >
            {shoot.countdown}
          </span>
        </div>
      )}

      {shoot.flashKey > 0 && (
        <div
          key={shoot.flashKey}
          className="pointer-events-none absolute inset-0 bg-white opacity-0 motion-safe:animate-flash"
        />
      )}
    </div>
  );
}

function FaceEffectCanvas({
  videoRef,
  pose,
  effect,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  pose: FacePose;
  effect: FaceEffectId;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const poseRef = useRef(pose);

  useEffect(() => {
    poseRef.current = pose;
  }, [pose]);

  useEffect(() => {
    let frame = 0;
    let lastDraw = 0;
    let renderedPose: FacePose | null = null;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - lastDraw < 1000 / 30) return;
      lastDraw = now;
      const canvas = canvasRef.current;
      const video = videoRef.current;
      const box = canvas?.parentElement;
      if (!canvas || !video || !box) return;

      const dpr = window.devicePixelRatio || 1;
      const width = Math.round(box.clientWidth * dpr);
      const height = Math.round(box.clientHeight * dpr);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, box.clientWidth, box.clientHeight);

      const target = poseRef.current;
      if (!target || !video.videoWidth || !video.videoHeight) {
        renderedPose = null;
        return;
      }
      if (!renderedPose) renderedPose = target;
      else {
        const follow = 0.34;
        const angleDelta = Math.atan2(
          Math.sin(target.angle - renderedPose.angle),
          Math.cos(target.angle - renderedPose.angle),
        );
        renderedPose = {
          x: renderedPose.x + (target.x - renderedPose.x) * follow,
          y: renderedPose.y + (target.y - renderedPose.y) * follow,
          width:
            renderedPose.width + (target.width - renderedPose.width) * follow,
          faceWidth:
            renderedPose.faceWidth +
            (target.faceWidth - renderedPose.faceWidth) * follow,
          faceHeight:
            renderedPose.faceHeight +
            (target.faceHeight - renderedPose.faceHeight) * follow,
          angle: renderedPose.angle + angleDelta * follow,
        };
      }
      drawFaceEffect(
        ctx,
        effect,
        renderedPose,
        video.videoWidth,
        video.videoHeight,
        {
          x: 0,
          y: 0,
          w: box.clientWidth,
          h: box.clientHeight,
        },
      );
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [effect, videoRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
    />
  );
}

function NameTag({
  side,
  children,
}: {
  side: "left" | "right";
  children: ReactNode;
}) {
  return (
    <span
      className={`absolute bottom-3 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-medium backdrop-blur-md ${
        side === "left" ? "left-3" : "right-3"
      }`}
    >
      {children}
    </span>
  );
}

function WaitingForFriend({ duo }: { duo: DuoInfo }) {
  if (duo.status === "error") {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-sm text-rose-200">{duo.error}</p>
        <button
          type="button"
          onClick={duo.onRetry}
          className="h-9 rounded-full bg-white/10 px-4 text-sm font-medium transition hover:bg-white/20"
        >
          Retry
        </button>
      </div>
    );
  }
  const linking = duo.status === "connected";
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-white/5 ring-1 ring-white/10">
        {linking || duo.status === "connecting" ? (
          <Spinner className="size-6" />
        ) : (
          <Icon.Users className="size-6 text-white/60" />
        )}
      </span>
      {linking ? (
        <p className="text-sm text-white/70">Getting your friend's camera…</p>
      ) : duo.status === "connecting" || duo.status === "idle" ? (
        <p className="text-sm text-white/70">Connecting…</p>
      ) : duo.status === "disconnected" ? (
        <p className="text-sm text-white/70">
          Your friend left. Go back to rejoin.
        </p>
      ) : (
        <>
          <p className="text-sm text-white/70">Ask your friend to join with</p>
          <p className="font-mono text-2xl font-semibold tracking-[0.3em] sm:text-3xl">
            {duo.code}
          </p>
          <p className="max-w-[14rem] text-xs text-white/40">
            or send them the invite link from the top bar
          </p>
        </>
      )}
    </div>
  );
}

export function BoothScreen({
  localStream,
  cameraError,
  onCameraRetry,
  localVideoRef,
  remoteVideoRef,
  duo,
  config,
  localFace,
  remoteFace,
  onConfigChange,
  shotUrls,
  shoot,
  onStart,
  onCancel,
  onExit,
}: {
  localStream: MediaStream | null;
  cameraError: string | null;
  onCameraRetry: () => void;
  localVideoRef: RefObject<HTMLVideoElement | null>;
  remoteVideoRef: RefObject<HTMLVideoElement | null>;
  duo: DuoInfo | null;
  config: BoothConfig;
  localFace: FacePose | null;
  remoteFace: FacePose | null;
  onConfigChange: (patch: Partial<BoothConfig>) => void;
  shotUrls: string[];
  shoot: ShootState;
  onStart: () => void;
  onCancel: () => void;
  onExit: () => void;
}) {
  const layout = LAYOUTS[config.layout];
  const friendMissing = duo !== null && !duo.remoteStream;
  const ready = !!localStream && !friendMissing;
  const locked = shoot.shooting;
  const shotsLabel = layout.shots === 1 ? "1 photo" : `${layout.shots} photos`;

  const shutter = (
    <>
      {shoot.shooting ? (
        <button
          type="button"
          onClick={onCancel}
          className="flex h-14 items-center justify-center gap-2 rounded-3xl border sm:h-16 border-white/15 bg-white/5 text-base font-semibold transition hover:bg-white/10"
        >
          <Icon.X /> Stop session
        </button>
      ) : (
        <button
          type="button"
          onClick={onStart}
          disabled={!ready}
          className="group flex h-14 items-center justify-center gap-3 rounded-3xl bg-gradient-to-r from-pink-500 sm:h-16 to-orange-400 text-base font-semibold text-white shadow-xl shadow-pink-500/30 transition enabled:hover:-translate-y-0.5 enabled:hover:shadow-pink-500/50 disabled:opacity-40 disabled:shadow-none"
        >
          <span className="grid size-9 place-items-center rounded-full bg-white/25 ring-4 ring-white/15 transition group-enabled:group-hover:scale-110">
            <Icon.Camera className="size-[18px]" />
          </span>
          Start shooting
        </button>
      )}
      <p className="text-center text-xs text-white/45">
        {friendMissing
          ? "Waiting for your friend to join…"
          : duo
            ? `Either of you can press start · ${shotsLabel}, ${config.timer}s each`
            : `${shotsLabel} · ${config.timer}s countdown each`}
      </p>
    </>
  );

  return (
    <main className="relative flex min-h-dvh min-w-0 flex-col overflow-x-clip">
      <Backdrop />
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            aria-label="Leave booth"
            className="grid size-10 place-items-center rounded-full border border-white/10 bg-white/5 transition hover:bg-white/10"
          >
            <Icon.ArrowLeft className="size-[18px]" />
          </button>
          <div className="hidden sm:block">
            <Logo />
          </div>
        </div>
        {duo && (
          <RoomBar
            code={duo.code}
            status={duo.status}
            muted={duo.muted}
            onToggleMute={duo.onToggleMute}
          />
        )}
      </header>

      <div className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 content-start gap-5 px-4 pb-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6 lg:pb-8 short:grid-cols-[minmax(0,1fr)_300px]">
        <section className="flex flex-col gap-4">
          <Stage
            localStream={localStream}
            cameraError={cameraError}
            onCameraRetry={onCameraRetry}
            localVideoRef={localVideoRef}
            remoteVideoRef={remoteVideoRef}
            filter={config.filter}
            effect={config.effect}
            localFace={localFace}
            remoteFace={remoteFace}
            duo={duo}
            shoot={shoot}
            totalShots={layout.shots}
          />
          <div
            className="mx-auto grid w-full max-w-[calc(66dvh*4/3)] gap-1.5 sm:gap-2 short:max-w-[calc(76dvh*4/3)]"
            style={{
              gridTemplateColumns: `repeat(${layout.shots}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: layout.shots }, (_, i) => {
              const url = shotUrls[i];
              const active = shoot.shooting && i === shoot.shotIndex && !url;
              return (
                <div
                  // biome-ignore lint/suspicious/noArrayIndexKey: slots are positional
                  key={i}
                  className={`relative aspect-[4/3] overflow-hidden rounded-xl transition ${
                    url
                      ? "ring-1 ring-white/15"
                      : active
                        ? "border-2 border-pink-400 bg-pink-400/10"
                        : "border border-dashed border-white/15 bg-white/[0.03]"
                  }`}
                >
                  {url ? (
                    // biome-ignore lint/performance/noImgElement: local blob preview
                    <img
                      src={url}
                      alt={`Shot ${i + 1}`}
                      className="motion-safe:animate-pop h-full w-full object-cover"
                      style={{ filter: filterCss(config.filter) }}
                    />
                  ) : (
                    <span className="absolute inset-0 grid place-items-center text-xs font-medium text-white/30">
                      {i + 1}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <aside className="grid min-w-0 grid-cols-1 content-start gap-4 sm:grid-cols-2 lg:flex lg:flex-col short:flex short:flex-col">
          <Panel>
            <SectionLabel>Layout</SectionLabel>
            <div className="grid grid-cols-2 gap-2 [&>*:last-child:nth-child(odd)]:col-span-2">
              {Object.values(LAYOUTS).map((l) => {
                const on = l.id === config.layout;
                return (
                  <button
                    key={l.id}
                    type="button"
                    disabled={locked}
                    aria-pressed={on}
                    onClick={() => onConfigChange({ layout: l.id })}
                    className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition disabled:opacity-50 ${
                      on
                        ? "border-pink-400/70 bg-pink-400/10"
                        : "border-white/10 hover:bg-white/5"
                    }`}
                  >
                    <LayoutDiagram id={l.id} />
                    <span>
                      <span className="block text-sm font-semibold">
                        {l.name}
                      </span>
                      <span className="block text-xs text-white/50">
                        {l.shots === 1 ? "1 photo" : `${l.shots} photos`}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </Panel>

          <Panel>
            <SectionLabel>Face effect</SectionLabel>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {FACE_EFFECTS.map(({ id, name }) => (
                <button
                  key={id}
                  type="button"
                  disabled={locked}
                  aria-pressed={config.effect === id}
                  onClick={() => onConfigChange({ effect: id })}
                  className={`h-10 rounded-xl border text-sm font-medium transition disabled:opacity-50 ${
                    config.effect === id
                      ? "border-pink-400/70 bg-pink-400/10"
                      : "border-white/10 hover:bg-white/5"
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          </Panel>

          <Panel>
            <SectionLabel hint="You can change it later">Filter</SectionLabel>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {FILTERS.map((f) => {
                const on = f.id === config.filter;
                return (
                  <button
                    key={f.id}
                    type="button"
                    disabled={locked}
                    aria-pressed={on}
                    onClick={() => onConfigChange({ filter: f.id })}
                    className={`flex flex-col items-center gap-2 rounded-2xl border p-2.5 text-xs font-medium transition disabled:opacity-50 ${
                      on
                        ? "border-pink-400/70 bg-pink-400/10"
                        : "border-white/10 hover:bg-white/5"
                    }`}
                  >
                    <span
                      className="size-8 rounded-full bg-[conic-gradient(from_200deg,#f472b6,#fbbf24,#34d399,#60a5fa,#a78bfa,#f472b6)]"
                      style={{ filter: f.css }}
                    />
                    {f.name}
                  </button>
                );
              })}
            </div>
          </Panel>

          <Panel>
            <SectionLabel>Timer</SectionLabel>
            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-black/30 p-1">
              {TIMERS.map((t) => (
                <button
                  key={t}
                  type="button"
                  disabled={locked}
                  aria-pressed={t === config.timer}
                  onClick={() => onConfigChange({ timer: t as TimerSeconds })}
                  className={`h-9 rounded-xl text-sm font-medium transition disabled:opacity-50 ${
                    t === config.timer
                      ? "bg-white text-black shadow"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  {t}s
                </button>
              ))}
            </div>
          </Panel>

          <div className="hidden flex-col gap-2 rounded-[28px] lg:sticky lg:bottom-4 lg:-mx-2 lg:flex lg:bg-[#09080d]/85 lg:p-2 lg:backdrop-blur-xl short:order-first short:flex">
            {shutter}
          </div>
        </aside>
      </div>

      {/* On phones the shutter stays pinned to the bottom of the screen. */}
      <div className="sticky bottom-0 z-30 flex flex-col gap-1.5 border-t border-white/10 bg-[#09080d]/85 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden short:hidden">
        {shutter}
      </div>
    </main>
  );
}
