"use client";

import { useEffect, useState } from "react";
import { FRAMES } from "@/lib/booth/frames";
import { Backdrop, Icon, Logo } from "./ui";

const STRIP_CELLS = [
  [
    "from-pink-300 to-rose-400",
    "from-amber-200 to-orange-400",
    "from-fuchsia-300 to-pink-500",
  ],
  [
    "from-sky-300 to-indigo-400",
    "from-violet-300 to-fuchsia-400",
    "from-cyan-200 to-sky-400",
  ],
  [
    "from-emerald-200 to-teal-400",
    "from-lime-200 to-emerald-400",
    "from-yellow-200 to-amber-400",
  ],
];

function HeroStrips() {
  const styles = [
    "-rotate-[9deg] translate-x-10 translate-y-6 bg-[#fafafa] text-neutral-900",
    "z-10 rotate-[2deg] bg-[#121212] text-[#f3efe6]",
    "rotate-[11deg] -translate-x-10 translate-y-10 bg-gradient-to-b from-[#fbc2eb] to-[#a6c1ee] text-white",
  ];
  return (
    <div
      aria-hidden="true"
      className="relative -mt-6 flex h-[19rem] min-w-0 w-full items-center justify-center overflow-hidden sm:h-[26rem] lg:mt-0 lg:h-[34rem]"
    >
      <div className="absolute size-80 rounded-full bg-pink-500/20 blur-3xl" />
      <div className="flex scale-[0.62] items-center sm:scale-[0.8] lg:scale-100">
        {styles.map((s, i) => (
          <div
            key={s}
            style={{ animationDelay: `${150 + i * 120}ms` }}
            className={`motion-safe:animate-rise relative -mx-6 w-44 rounded-md p-2.5 pb-10 shadow-2xl shadow-black/60 ${s}`}
          >
            <div className="flex flex-col gap-2">
              {STRIP_CELLS[i].map((c) => (
                <div
                  key={c}
                  className={`relative aspect-[4/3] overflow-hidden rounded-[3px] bg-gradient-to-br ${c}`}
                >
                  <div className="absolute bottom-0 left-1/2 h-3/5 w-2/5 -translate-x-1/2 rounded-t-full bg-white/35" />
                  <div className="absolute left-1/2 top-[22%] size-[22%] -translate-x-1/2 rounded-full bg-white/45" />
                </div>
              ))}
            </div>
            <p className="absolute inset-x-0 bottom-3 text-center text-[11px] font-bold tracking-tight">
              photo booth
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HomeScreen({
  onSolo,
  onHost,
  onJoin,
}: {
  onSolo: () => void;
  onHost: () => void;
  onJoin: (code: string) => void;
}) {
  const [joinCode, setJoinCode] = useState("");
  const [showJoin, setShowJoin] = useState(false);

  useEffect(() => {
    const room = new URLSearchParams(window.location.search).get("room");
    if (room) {
      setJoinCode(room.toUpperCase().slice(0, 6));
      setShowJoin(true);
    }
  }, []);

  const code = joinCode.trim().toUpperCase();
  const canJoin = code.length === 6;

  return (
    <main className="relative flex min-h-dvh min-w-0 flex-col overflow-x-clip">
      <Backdrop />
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <Logo />
        <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/60 sm:flex">
          <Icon.Lock className="size-3.5" />
          Photos never leave your device
        </span>
      </header>

      <section className="mx-auto grid w-full min-w-0 max-w-6xl flex-1 items-center gap-12 px-6 pb-16 pt-4 lg:grid-cols-[1.1fr_1fr]">
        <div className="motion-safe:animate-rise">
          <span className="inline-flex items-center gap-2 rounded-full border border-pink-400/30 bg-pink-400/10 px-3 py-1 text-xs font-medium text-pink-200">
            <Icon.Sparkle className="size-3.5" />
            Your instant photo booth
          </span>
          <h1 className="mt-5 text-5xl font-semibold leading-[1.02] tracking-tight sm:text-7xl">
            Strike a pose.
            <br />
            <span className="bg-gradient-to-r from-pink-400 via-rose-300 to-orange-300 bg-clip-text text-transparent">
              Keep the moment.
            </span>
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-white/60">
            Snap a single shot, a strip or a photo grid, dress it in one of{" "}
            {FRAMES.length} frames, and save it in seconds. Alone, or with a
            friend on another device.
          </p>

          <div className="mt-9 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={onSolo}
              className="group relative flex flex-col items-start gap-4 overflow-hidden rounded-3xl bg-gradient-to-br from-pink-500 to-orange-400 p-5 text-left text-white shadow-xl shadow-pink-500/25 transition hover:-translate-y-0.5 hover:shadow-pink-500/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span className="grid size-11 place-items-center rounded-2xl bg-white/20">
                <Icon.User />
              </span>
              <span>
                <span className="block text-lg font-semibold">
                  Solo session
                </span>
                <span className="block text-sm text-white/80">
                  Just you and the camera
                </span>
              </span>
              <Icon.ArrowRight className="absolute right-5 top-5 size-5 transition group-hover:translate-x-1" />
            </button>

            <div className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-white/[0.05] p-5 backdrop-blur-xl">
              <div className="flex items-start gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/10">
                  <Icon.Users />
                </span>
                <span>
                  <span className="block text-lg font-semibold">
                    With a friend
                  </span>
                  <span className="block text-sm text-white/60">
                    Two devices, one frame
                  </span>
                </span>
              </div>
              {showJoin ? (
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (canJoin) onJoin(code);
                  }}
                >
                  <label htmlFor="join-code" className="sr-only">
                    Room code
                  </label>
                  <input
                    id="join-code"
                    value={joinCode}
                    onChange={(e) =>
                      setJoinCode(
                        e.target.value.replace(/[^a-z0-9]/gi, "").slice(0, 6),
                      )
                    }
                    placeholder="CODE"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    className="h-10 min-w-0 flex-1 rounded-xl border border-white/15 bg-black/30 px-3 font-mono text-sm uppercase tracking-[0.3em] outline-none placeholder:text-white/30 focus:border-pink-400"
                  />
                  <button
                    type="submit"
                    disabled={!canJoin}
                    className="h-10 rounded-xl bg-white px-4 text-sm font-semibold text-black transition enabled:hover:bg-white/90 disabled:opacity-40"
                  >
                    Join
                  </button>
                </form>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onHost}
                    className="h-10 flex-1 rounded-xl bg-white text-sm font-semibold text-black transition hover:bg-white/90"
                  >
                    Create room
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowJoin(true)}
                    className="h-10 flex-1 rounded-xl border border-white/15 text-sm font-semibold transition hover:bg-white/10"
                  >
                    Join
                  </button>
                </div>
              )}
            </div>
          </div>

          <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/50">
            {[
              "Single, 3, 4 & 6-cut layouts",
              `${FRAMES.length} themed frames`,
              "Download or share instantly",
            ].map((f) => (
              <li key={f} className="flex items-center gap-2">
                <Icon.Check className="size-4 text-pink-400" />
                {f}
              </li>
            ))}
          </ul>
        </div>

        <HeroStrips />
      </section>
    </main>
  );
}
