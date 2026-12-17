"use client";

import type { ReactNode, RefObject } from "react";
import { useEffect, useRef, useState } from "react";

type IconProps = { className?: string };

function Svg({
  className = "size-5",
  children,
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const Icon = {
  Camera: (p: IconProps) => (
    <Svg {...p}>
      <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.3l1.4-2h5.6l1.4 2h1.3A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z" />
      <circle cx="12" cy="12.5" r="3.5" />
    </Svg>
  ),
  User: (p: IconProps) => (
    <Svg {...p}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </Svg>
  ),
  Users: (p: IconProps) => (
    <Svg {...p}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
      <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a6.5 6.5 0 0 1 3.5 6" />
    </Svg>
  ),
  ArrowLeft: (p: IconProps) => (
    <Svg {...p}>
      <path d="M19 12H5M11 18l-6-6 6-6" />
    </Svg>
  ),
  ArrowRight: (p: IconProps) => (
    <Svg {...p}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </Svg>
  ),
  Download: (p: IconProps) => (
    <Svg {...p}>
      <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </Svg>
  ),
  Share: (p: IconProps) => (
    <Svg {...p}>
      <path d="M12 15V4M8 8l4-4 4 4" />
      <path d="M7 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1" />
    </Svg>
  ),
  Send: (p: IconProps) => (
    <Svg {...p}>
      <path d="M21 3 10 14M21 3l-7 18-4-7-7-4z" />
    </Svg>
  ),
  Copy: (p: IconProps) => (
    <Svg {...p}>
      <rect x="9" y="9" width="11" height="11" rx="2.5" />
      <path d="M5 15V6a2 2 0 0 1 2-2h8" />
    </Svg>
  ),
  Check: (p: IconProps) => (
    <Svg {...p}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Svg>
  ),
  Mic: (p: IconProps) => (
    <Svg {...p}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
    </Svg>
  ),
  MicOff: (p: IconProps) => (
    <Svg {...p}>
      <path d="M15 9.5V6a3 3 0 0 0-5.7-1.3M9 9v2a3 3 0 0 0 4.9 2.3" />
      <path d="M18.5 11a6.5 6.5 0 0 1-1 3.4M5.5 11a6.5 6.5 0 0 0 10.4 5.2M12 17.5V21M3 3l18 18" />
    </Svg>
  ),
  X: (p: IconProps) => (
    <Svg {...p}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Svg>
  ),
  Retake: (p: IconProps) => (
    <Svg {...p}>
      <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" />
    </Svg>
  ),
  Sparkle: (p: IconProps) => (
    <Svg {...p}>
      <path d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7z" />
    </Svg>
  ),
  Lock: (p: IconProps) => (
    <Svg {...p}>
      <rect x="5" y="11" width="14" height="9" rx="2.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </Svg>
  ),
};

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-pink-500 to-orange-400 text-white shadow-lg shadow-pink-500/30">
        <Icon.Camera className="size-5" />
      </span>
      <span className="text-lg font-semibold tracking-tight">
        photo<span className="text-pink-400">·</span>booth
      </span>
    </div>
  );
}

/** Soft colour glows behind every screen. */
export function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
      <div className="absolute inset-0 bg-[#09080d]" />
      <div className="absolute -left-40 -top-40 size-[36rem] rounded-full bg-pink-600/25 blur-[120px]" />
      <div className="absolute -right-32 top-1/3 size-[30rem] rounded-full bg-violet-600/20 blur-[120px]" />
      <div className="absolute -bottom-48 left-1/3 size-[32rem] rounded-full bg-orange-500/15 blur-[120px]" />
      <div className="bg-grain absolute inset-0 opacity-[0.07] mix-blend-overlay" />
    </div>
  );
}

export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-2xl shadow-black/40 backdrop-blur-xl ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionLabel({
  children,
  hint,
}: {
  children: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-baseline justify-between">
      <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-white/50">
        {children}
      </h3>
      {hint && <span className="text-xs text-white/40">{hint}</span>}
    </div>
  );
}

export function VideoView({
  stream,
  muted,
  videoRef,
  className = "",
  style,
  unmuteHint = true,
}: {
  stream: MediaStream | null;
  muted: boolean;
  /** Show a "tap to hear" button when the browser blocks autoplay sound. */
  unmuteHint?: boolean;
  videoRef?: RefObject<HTMLVideoElement | null>;
  className?: string;
  style?: React.CSSProperties;
}) {
  const elRef = useRef<HTMLVideoElement | null>(null);
  const [soundBlocked, setSoundBlocked] = useState(false);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    setSoundBlocked(false);
    if (el.srcObject !== stream) el.srcObject = stream;
    // React doesn't keep the `muted` property in sync, so set it directly.
    el.muted = muted;
    if (!stream) return;
    let cancelled = false;
    const tryPlay = () => {
      el.play().catch((err: unknown) => {
        if (cancelled) return;
        // Browsers block autoplay with sound until the user taps the page.
        // Play muted so the picture still shows, and offer a tap to unmute.
        if (
          err instanceof DOMException &&
          err.name === "NotAllowedError" &&
          !el.muted
        ) {
          el.muted = true;
          setSoundBlocked(true);
          el.play().catch(() => {});
        }
      });
    };
    tryPlay();
    // Remote tracks can arrive after the stream is attached.
    stream.addEventListener("addtrack", tryPlay);
    return () => {
      cancelled = true;
      stream.removeEventListener("addtrack", tryPlay);
    };
  }, [stream, muted]);

  return (
    <>
      <video
        ref={(el) => {
          elRef.current = el;
          if (videoRef) videoRef.current = el;
        }}
        autoPlay
        playsInline
        muted={muted}
        style={style}
        className={`h-full w-full -scale-x-100 object-cover ${className}`}
      />
      {soundBlocked && unmuteHint && (
        <button
          type="button"
          onClick={() => {
            const el = elRef.current;
            if (!el) return;
            el.muted = false;
            el.play().catch(() => {});
            setSoundBlocked(false);
          }}
          className="absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium backdrop-blur-md transition hover:bg-black/75"
        >
          <Icon.Mic className="size-3.5" /> Tap to hear your friend
        </button>
      )}
    </>
  );
}

export function Spinner({ className = "size-5" }: { className?: string }) {
  return (
    <span
      className={`inline-block animate-spin rounded-full border-2 border-white/20 border-t-white ${className}`}
    />
  );
}
