"use client";

import { useEffect, useRef, useState } from "react";
import { canvasToBlob, composeStrip, printSize } from "@/lib/booth/canvas";
import {
  downloadBlob,
  EXPORT_FORMATS,
  type ExportFormat,
  exportPrint,
} from "@/lib/booth/export";
import {
  type CanvasFonts,
  FRAME_CATEGORIES,
  FRAMES,
  type FrameCategory,
  type FrameId,
  getFrame,
} from "@/lib/booth/frames";
import {
  FILTERS,
  type FilterId,
  LAYOUTS,
  type LayoutId,
} from "@/lib/booth/options";
import {
  Backdrop,
  Icon,
  Logo,
  Panel,
  SectionLabel,
  Spinner,
  VideoView,
} from "./ui";

export type FrameSettings = {
  frame: FrameId;
  caption: string;
  showDate: boolean;
  /** Each frame's extra field, once edited (e.g. the Wanted bounty). */
  extras: Partial<Record<FrameId, string>>;
};

function extraFor(extras: FrameSettings["extras"], id: FrameId) {
  return extras[id] ?? getFrame(id).extraField?.initial ?? "";
}

function fileName() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `photo-booth-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

/** Each display font: its CSS variable and a sample that triggers its download. */
const DISPLAY_FONTS: Record<
  keyof CanvasFonts,
  { cssVar: string; weight: string; sample: string }
> = {
  poster: { cssVar: "--font-poster", weight: "900", sample: "WANTED" },
  script: { cssVar: "--font-script", weight: "400", sample: "Photo" },
  blackletter: { cssVar: "--font-blackletter", weight: "400", sample: "Times" },
  khmer: { cssVar: "--font-khmer", weight: "400", sample: "កាសែត" },
};

/**
 * Fonts for drawing on the canvas. A web font only downloads once something
 * uses it (and only the subset its text needs), so ask for each explicitly
 * before drawing with it.
 */
async function canvasFonts() {
  const fontFamily = getComputedStyle(document.body).fontFamily;
  const root = getComputedStyle(document.documentElement);
  const fonts: Partial<CanvasFonts> = {};
  await Promise.all(
    (Object.keys(DISPLAY_FONTS) as (keyof CanvasFonts)[]).map(async (key) => {
      const { cssVar, weight, sample } = DISPLAY_FONTS[key];
      const family = root.getPropertyValue(cssVar).trim();
      if (!family) return;
      fonts[key] = family;
      try {
        await document.fonts.load(`${weight} 40px ${family}`, sample);
      } catch {
        // Fall back to whatever is available.
      }
    }),
  );
  return { fontFamily, fonts };
}

type Preview = { url: string; blob: Blob; canvas: HTMLCanvasElement };

export function ResultScreen({
  shots,
  layout,
  filter,
  onFilterChange,
  settings,
  onSettingsChange,
  friend,
  onRetake,
  onExit,
}: {
  shots: HTMLCanvasElement[];
  layout: LayoutId;
  filter: FilterId;
  onFilterChange: (f: FilterId) => void;
  settings: FrameSettings;
  onSettingsChange: (patch: Partial<FrameSettings>) => void;
  friend: {
    stream: MediaStream | null;
    connected: boolean;
    sendStrip: (blob: Blob) => Promise<void>;
  } | null;
  onRetake: () => void;
  onExit: () => void;
}) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [format, setFormat] = useState<ExportFormat>("png");
  const [saving, setSaving] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [sent, setSent] = useState<"idle" | "sending" | "sent">("idle");
  const latest = useRef<Preview | null>(null);

  useEffect(() => {
    const probe = new File([new Blob()], "x.png", { type: "image/png" });
    setCanShare(!!navigator.canShare?.({ files: [probe] }));
  }, []);

  const { frame, caption, showDate, extras } = settings;
  const isWanted = frame === "wanted";
  const extraField = getFrame(frame).extraField;
  const extra = extraFor(extras, frame);
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      const fonts = await canvasFonts();
      const canvas = composeStrip({
        shots,
        layout,
        frame,
        filter,
        caption,
        showDate,
        extra,
        ...fonts,
      });
      const blob = await canvasToBlob(canvas);
      if (cancelled) return;
      const url = URL.createObjectURL(blob);
      if (latest.current) URL.revokeObjectURL(latest.current.url);
      latest.current = { url, blob, canvas };
      setPreview(latest.current);
    };
    const t = setTimeout(run, 60);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [shots, layout, frame, filter, caption, showDate, extra]);

  useEffect(
    () => () => {
      if (latest.current) URL.revokeObjectURL(latest.current.url);
    },
    [],
  );

  // Live previews of every frame, using this session's photos.
  const [thumbs, setThumbs] = useState<Partial<Record<FrameId, string>>>({});
  const [category, setCategory] = useState<FrameCategory | "all">("all");
  const visibleFrames =
    category === "all" ? FRAMES : FRAMES.filter((f) => f.category === category);
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      const fonts = await canvasFonts();
      const next: Partial<Record<FrameId, string>> = {};
      for (const f of FRAMES) {
        if (cancelled) return;
        const tw = 200;
        const small = composeStrip({
          shots,
          layout,
          frame: f.id,
          filter,
          caption,
          showDate,
          extra: extraFor(extras, f.id),
          ...fonts,
          scale: tw / printSize(layout, f.id).w,
        });
        next[f.id] = small.toDataURL("image/jpeg", 0.82);
        setThumbs({ ...next });
        // Let the page breathe between frames.
        await new Promise((r) => setTimeout(r, 0));
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [shots, layout, filter, caption, showDate, extras]);

  // A new look should be sendable again.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset on any change to the print
  useEffect(() => {
    setSent("idle");
  }, [frame, filter, caption, showDate, extra]);

  const download = async () => {
    if (!preview) return;
    setSaving(true);
    try {
      const { blob, name } = await exportPrint(
        preview.canvas,
        format,
        fileName(),
      );
      downloadBlob(blob, name);
    } finally {
      setSaving(false);
    }
  };

  const share = async () => {
    if (!preview) return;
    const { blob, name } = await exportPrint(
      preview.canvas,
      format,
      fileName(),
    );
    const file = new File([blob], name, { type: blob.type });
    const files = navigator.canShare?.({ files: [file] })
      ? [file]
      : [new File([preview.blob], `${fileName()}.png`, { type: "image/png" })];
    try {
      await navigator.share({ files, title: "photo booth" });
    } catch {
      // Closing the share sheet throws; nothing to do.
    }
  };

  const sendToFriend = async () => {
    if (!preview || !friend) return;
    setSent("sending");
    await friend.sendStrip(preview.blob);
    setSent("sent");
  };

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
        {friend?.stream && (
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 py-1 pl-1 pr-3 text-xs text-white/70 backdrop-blur-xl">
            <span className="size-8 overflow-hidden rounded-full ring-2 ring-emerald-400/70">
              <VideoView
                stream={friend.stream}
                muted={false}
                unmuteHint={false}
              />
            </span>
            Friend is here
          </div>
        )}
      </header>

      <div className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 content-start gap-4 px-3 pb-8 sm:gap-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-6 short:grid-cols-[minmax(0,1fr)_340px]">
        <section className="flex min-h-[32dvh] min-w-0 items-center justify-center rounded-2xl border border-white/5 bg-white/[0.02] p-2 sm:min-h-[40dvh] sm:rounded-[28px] sm:p-6 lg:min-h-[50dvh] lg:p-10 short:sticky short:top-3 short:h-[calc(100dvh-5.5rem)] short:min-h-0 short:self-start short:p-4 lg:sticky lg:top-4 lg:self-start lg:h-[calc(100dvh-6rem)]">
          {preview ? (
            // biome-ignore lint/performance/noImgElement: local blob preview
            <img
              src={preview.url}
              alt="Your finished print"
              className="motion-safe:animate-pop max-h-[42dvh] w-auto max-w-full object-contain rounded-sm shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] sm:max-h-[56dvh] lg:max-h-full short:max-h-full"
            />
          ) : (
            <div className="flex items-center gap-3 text-sm text-white/60">
              <Spinner /> Developing…
            </div>
          )}
        </section>

        <aside className="grid min-w-0 grid-cols-1 content-start gap-4 sm:grid-cols-2 lg:flex lg:flex-col short:flex short:flex-col">
          <Panel className="sm:col-span-2 lg:col-span-1">
            <SectionLabel hint={FRAMES.find((f) => f.id === frame)?.name}>
              Frame
            </SectionLabel>
            <div className="mb-3 flex gap-1.5 overflow-x-auto">
              {FRAME_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={c.id === category}
                  onClick={() => setCategory(c.id)}
                  className={`h-7 shrink-0 rounded-full px-3 text-xs font-medium transition ${
                    c.id === category
                      ? "bg-white text-black"
                      : "bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
            <div className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 pt-1 [scrollbar-color:rgba(255,255,255,0.15)_transparent] [scrollbar-width:thin]">
              {visibleFrames.map((f) => {
                const on = f.id === frame;
                const thumb = thumbs[f.id];
                return (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => onSettingsChange({ frame: f.id })}
                    className="group flex shrink-0 snap-start flex-col items-center gap-1.5"
                  >
                    <span
                      className={`relative block overflow-hidden rounded-lg transition ${
                        on
                          ? "ring-2 ring-pink-400 ring-offset-2 ring-offset-[#15121c]"
                          : "ring-1 ring-white/10 group-hover:-translate-y-0.5 group-hover:ring-white/30"
                      }`}
                      style={{
                        height:
                          LAYOUTS[layout].rows > 2 && LAYOUTS[layout].cols === 1
                            ? 172
                            : 124,
                        aspectRatio: `${printSize(layout, f.id).w} / ${printSize(layout, f.id).h}`,
                      }}
                    >
                      {thumb ? (
                        // biome-ignore lint/performance/noImgElement: generated data-URL preview
                        <img
                          src={thumb}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="block h-full w-full animate-pulse bg-white/10" />
                      )}
                      {on && (
                        <span className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-pink-500 text-white shadow">
                          <Icon.Check className="size-3" />
                        </span>
                      )}
                    </span>
                    <span
                      className={`text-xs font-medium ${on ? "text-white" : "text-white/55"}`}
                    >
                      {f.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </Panel>

          <Panel>
            <SectionLabel>Filter</SectionLabel>
            <div className="flex flex-wrap gap-1.5">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={f.id === filter}
                  onClick={() => onFilterChange(f.id)}
                  className={`h-8 rounded-full px-3.5 text-xs font-medium transition ${
                    f.id === filter
                      ? "bg-white text-black"
                      : "bg-white/5 text-white/70 hover:bg-white/10"
                  }`}
                >
                  {f.name}
                </button>
              ))}
            </div>
          </Panel>

          <Panel>
            <SectionLabel>
              {isWanted ? "Name on the poster" : "Caption"}
            </SectionLabel>
            <label htmlFor="caption" className="sr-only">
              {isWanted ? "Name" : "Caption"}
            </label>
            <input
              id="caption"
              value={caption}
              maxLength={28}
              onChange={(e) => onSettingsChange({ caption: e.target.value })}
              placeholder={isWanted ? "Your name" : "Add a caption"}
              className="h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 text-sm outline-none placeholder:text-white/30 focus:border-pink-400"
            />
            {extraField && (
              <div className="mt-3">
                <label
                  htmlFor="frame-extra"
                  className="mb-1.5 block text-xs font-medium text-white/50"
                >
                  {extraField.label}
                </label>
                <input
                  id="frame-extra"
                  value={extra}
                  maxLength={extraField.maxLength}
                  onChange={(e) =>
                    onSettingsChange({
                      extras: { ...extras, [frame]: e.target.value },
                    })
                  }
                  placeholder={extraField.placeholder}
                  className={`h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 text-sm outline-none placeholder:text-white/30 focus:border-pink-400 ${
                    extraField.mono ? "font-mono" : ""
                  }`}
                />
              </div>
            )}
            <label className="mt-3 flex cursor-pointer items-center justify-between text-sm text-white/70">
              Show today's date
              <input
                type="checkbox"
                checked={showDate}
                onChange={(e) =>
                  onSettingsChange({ showDate: e.target.checked })
                }
                className="peer sr-only"
              />
              <span className="relative h-6 w-11 rounded-full bg-white/15 transition after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:bg-pink-500 peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-pink-300" />
            </label>
          </Panel>

          <div className="mt-auto flex flex-col gap-2 pt-2 md:col-span-2">
            <fieldset>
              <legend className="mb-2 flex w-full items-baseline justify-between text-xs">
                <span className="font-semibold uppercase tracking-[0.14em] text-white/50">
                  Save as
                </span>
              </legend>
              <div className="grid grid-cols-4 gap-1 rounded-2xl bg-black/30 p-1">
                {EXPORT_FORMATS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    title={f.hint}
                    aria-pressed={f.id === format}
                    onClick={() => setFormat(f.id)}
                    className={`h-9 rounded-xl text-sm font-semibold transition ${
                      f.id === format
                        ? "bg-white text-black shadow"
                        : "text-white/60 hover:text-white"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-center text-xs text-white/45">
                {EXPORT_FORMATS.find((f) => f.id === format)?.hint}
              </p>
            </fieldset>
            <button
              type="button"
              onClick={download}
              disabled={!preview || saving}
              className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-500 to-orange-400 text-base font-semibold text-white shadow-xl shadow-pink-500/30 transition enabled:hover:-translate-y-0.5 disabled:opacity-40"
            >
              {saving ? <Spinner className="size-5" /> : <Icon.Download />}
              Download {EXPORT_FORMATS.find((f) => f.id === format)?.label}
            </button>
            <div className="grid grid-cols-2 gap-2">
              {canShare && (
                <button
                  type="button"
                  onClick={share}
                  disabled={!preview}
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 text-sm font-semibold transition hover:bg-white/10"
                >
                  <Icon.Share className="size-[18px]" /> Share
                </button>
              )}
              {friend && (
                <button
                  type="button"
                  onClick={sendToFriend}
                  disabled={!preview || !friend.connected || sent !== "idle"}
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 text-sm font-semibold transition enabled:hover:bg-white/10 disabled:opacity-50"
                >
                  {sent === "sent" ? (
                    <>
                      <Icon.Check className="size-[18px] text-emerald-300" />{" "}
                      Sent
                    </>
                  ) : sent === "sending" ? (
                    <>
                      <Spinner className="size-4" /> Sending
                    </>
                  ) : (
                    <>
                      <Icon.Send className="size-[18px]" /> Send to friend
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={onRetake}
                className={`flex h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 text-sm font-semibold transition hover:bg-white/10 ${
                  canShare === !!friend ? "col-span-2" : ""
                }`}
              >
                <Icon.Retake className="size-[18px]" /> Retake
              </button>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
