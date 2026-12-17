"use client";

import { useState } from "react";
import type { PeerStatus } from "@/lib/booth/usePeerRoom";
import { Icon } from "./ui";

const STATUS: Record<PeerStatus, { label: string; dot: string }> = {
  idle: { label: "Starting…", dot: "bg-white/40" },
  connecting: { label: "Connecting…", dot: "bg-amber-400 animate-pulse" },
  waiting: { label: "Waiting for friend", dot: "bg-amber-400 animate-pulse" },
  connected: { label: "Friend connected", dot: "bg-emerald-400" },
  disconnected: { label: "Friend left", dot: "bg-rose-400" },
  error: { label: "Connection error", dot: "bg-rose-400" },
};

/**
 * Where invite links point. Vercel preview URLs sit behind Vercel's login
 * ("Deployment Protection"), so a friend opening one gets redirected to a
 * Vercel sign-in page. Send them to the public production site instead.
 * NEXT_PUBLIC_SITE_URL overrides (e.g. a custom domain); Vercel sets
 * NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL automatically at build time.
 */
function inviteOrigin(): string {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (site) return site.replace(/\/+$/, "");
  const prod = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;
  if (prod) return `https://${prod}`;
  return window.location.origin;
}

export function RoomBar({
  code,
  status,
  muted,
  onToggleMute,
}: {
  code: string;
  status: PeerStatus;
  muted: boolean;
  onToggleMute: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const s = STATUS[status];

  const copyInvite = async () => {
    const link = `${inviteOrigin()}${window.location.pathname}?room=${code}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy this invite link:", link);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <div className="flex h-10 items-center gap-3 rounded-full border border-white/10 bg-white/5 pl-3 pr-1 backdrop-blur-xl">
        <span className="flex items-center gap-2 text-xs text-white/70">
          <span className={`size-2 rounded-full ${s.dot}`} />
          <span className="hidden sm:inline">{s.label}</span>
        </span>
        <span className="font-mono text-sm font-semibold tracking-[0.25em]">
          {code}
        </span>
        <button
          type="button"
          onClick={copyInvite}
          className="flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-medium transition hover:bg-white/20"
        >
          {copied ? (
            <Icon.Check className="size-3.5 text-emerald-300" />
          ) : (
            <Icon.Copy className="size-3.5" />
          )}
          {copied ? "Copied" : "Invite"}
        </button>
      </div>
      <button
        type="button"
        onClick={onToggleMute}
        aria-pressed={muted}
        aria-label={muted ? "Unmute microphone" : "Mute microphone"}
        className={`grid size-10 place-items-center rounded-full border transition ${
          muted
            ? "border-rose-400/40 bg-rose-500/20 text-rose-200"
            : "border-white/10 bg-white/5 hover:bg-white/10"
        }`}
      >
        {muted ? (
          <Icon.MicOff className="size-[18px]" />
        ) : (
          <Icon.Mic className="size-[18px]" />
        )}
      </button>
    </div>
  );
}
