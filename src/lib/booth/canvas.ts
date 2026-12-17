import type { FaceEffectId } from "./options";
import type { FacePose } from "./faceTracking";
import { drawFaceEffect } from "./faceTracking";
import {
  type CanvasFonts,
  type Cell,
  type Frame,
  type FrameGeometry,
  type FrameId,
  getFrame,
} from "./frames";
import {
  type FilterId,
  filterCss,
  LAYOUTS,
  type LayoutId,
} from "./options";

/** Every captured shot is 4:3 at this size. */
export const SHOT_W = 960;
export const SHOT_H = 720;

type Drawable = HTMLVideoElement | HTMLCanvasElement;

function sourceSize(src: Drawable) {
  return src instanceof HTMLVideoElement
    ? { w: src.videoWidth, h: src.videoHeight }
    : { w: src.width, h: src.height };
}

/** Draw `src` into the box like CSS `object-fit: cover`. */
function drawCover(
  ctx: CanvasRenderingContext2D,
  src: Drawable,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  mirror = false,
) {
  const { w, h } = sourceSize(src);
  if (!w || !h) {
    ctx.fillStyle = "#222";
    ctx.fillRect(dx, dy, dw, dh);
    return;
  }
  const scale = Math.max(dw / w, dh / h);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = (w - sw) / 2;
  const sy = (h - sh) / 2;
  ctx.save();
  if (mirror) {
    ctx.translate(dx + dw, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(src, sx, sy, sw, sh, 0, 0, dw, dh);
  } else {
    ctx.drawImage(src, sx, sy, sw, sh, dx, dy, dw, dh);
  }
  ctx.restore();
}

/**
 * Grab one shot from the live video. With a friend connected, you are on the
 * left half and your friend on the right, exactly as the stage shows it.
 */
export function captureShot(
  local: HTMLVideoElement,
  remote: HTMLVideoElement | null,
  effect: FaceEffectId = "none",
  localPose: FacePose | null = null,
  remotePose: FacePose | null = null,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = SHOT_W;
  canvas.height = SHOT_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  if (remote) {
    drawCover(ctx, local, 0, 0, SHOT_W / 2, SHOT_H, true);
    drawCover(ctx, remote, SHOT_W / 2, 0, SHOT_W / 2, SHOT_H, true);
    const localSize = sourceSize(local);
    const remoteSize = sourceSize(remote);
    drawFaceEffect(ctx, effect, localPose, localSize.w, localSize.h, {
      x: 0,
      y: 0,
      w: SHOT_W / 2,
      h: SHOT_H,
    });
    drawFaceEffect(
      ctx,
      effect,
      remotePose,
      remoteSize.w,
      remoteSize.h,
      { x: SHOT_W / 2, y: 0, w: SHOT_W / 2, h: SHOT_H },
    );
  } else {
    drawCover(ctx, local, 0, 0, SHOT_W, SHOT_H, true);
    const localSize = sourceSize(local);
    drawFaceEffect(ctx, effect, localPose, localSize.w, localSize.h, {
      x: 0,
      y: 0,
      w: SHOT_W,
      h: SHOT_H,
    });
  }
  return canvas;
}

export type ComposeOptions = {
  shots: HTMLCanvasElement[];
  layout: LayoutId;
  frame: FrameId;
  filter: FilterId;
  caption: string;
  showDate: boolean;
  /** The frame's own extra text, e.g. the Wanted bounty. */
  extra?: string;
  fontFamily: string;
  /** Display fonts some frames draw with; each falls back to a system font. */
  fonts?: Partial<CanvasFonts>;
  /** Render smaller (or larger) than print size, e.g. 0.2 for previews. */
  scale?: number;
};

const CELL_W = 600;
const CELL_H = 450;
const PAD = 40;
const GAP = 18;
const FOOTER = 210;

function formatDate(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())} · ${p(d.getMonth() + 1)} · ${d.getFullYear()}`;
}

/**
 * Canvas shadows ignore the transform, so a scaled-down preview would get
 * full-size shadows. Scale them along with everything else.
 */
function scaleShadows(ctx: CanvasRenderingContext2D, k: number) {
  for (const prop of [
    "shadowBlur",
    "shadowOffsetX",
    "shadowOffsetY",
  ] as const) {
    const desc = Object.getOwnPropertyDescriptor(
      CanvasRenderingContext2D.prototype,
      prop,
    );
    if (!desc?.get || !desc.set) continue;
    const { get, set } = desc;
    Object.defineProperty(ctx, prop, {
      configurable: true,
      get() {
        return get.call(this) / k;
      },
      set(v: number) {
        set.call(this, v * k);
      },
    });
  }
}

const SERIF = 'Georgia, "Times New Roman", serif';

function measure(layoutId: LayoutId, frameId: FrameId) {
  const layout = LAYOUTS[layoutId];
  const frame = getFrame(frameId);
  // Thick photo borders get extra room so they never crowd each other.
  const bw = frame.photo?.border?.width ?? 0;
  const padX = PAD + bw;
  const padTop = (frame.padTop ?? PAD) + bw;
  const gap = GAP + bw * 2 + (frame.extraGap ?? 0);
  const w = padX * 2 + layout.cols * CELL_W + (layout.cols - 1) * gap;
  const footer = frame.footer ?? FOOTER;
  const h = padTop + layout.rows * CELL_H + (layout.rows - 1) * gap + footer;
  return { w, h, padX, padTop, gap, footer };
}

/** Full-size print dimensions, in pixels. */
export function printSize(layoutId: LayoutId, frameId: FrameId) {
  const { w, h } = measure(layoutId, frameId);
  return { w, h };
}

/** Lay the shots out on the chosen frame and return the finished print. */
export function composeStrip(opts: ComposeOptions): HTMLCanvasElement {
  const layout = LAYOUTS[opts.layout];
  const frame = getFrame(opts.frame);
  const { w, h, padX, padTop, gap, footer } = measure(opts.layout, opts.frame);
  const scale = opts.scale ?? 1;

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  if (scale !== 1) {
    ctx.scale(scale, scale);
    scaleShadows(ctx, scale);
  }

  const cells: Cell[] = Array.from({ length: layout.shots }, (_, i) => ({
    x: padX + (i % layout.cols) * (CELL_W + gap),
    y: padTop + Math.floor(i / layout.cols) * (CELL_H + gap),
    w: CELL_W,
    h: CELL_H,
  }));
  const geometry: FrameGeometry = {
    w,
    h,
    cells,
    footerTop: h - footer,
    fontFamily: opts.fontFamily,
    fonts: {
      poster: opts.fonts?.poster || SERIF,
      script: opts.fonts?.script || `cursive, ${SERIF}`,
      blackletter: opts.fonts?.blackletter || SERIF,
      khmer: opts.fonts?.khmer || opts.fontFamily,
    },
    drawShot: (index, x, y, dw, dh, extraFilter) => {
      const shot = opts.shots[index];
      if (!shot) return;
      ctx.save();
      ctx.filter =
        [filterCss(opts.filter), extraFilter]
          .filter((f) => f && f !== "none")
          .join(" ") || "none";
      drawCover(ctx, shot, x, y, dw, dh);
      ctx.restore();
    },
  };

  frame.drawBackground(ctx, geometry);

  const style = frame.photo ?? {};
  const bw = style.border?.width ?? 0;
  for (const [i, c] of cells.entries()) {
    // Mat/border and drop shadow sit behind the photo.
    if (bw || style.shadow) {
      ctx.save();
      if (style.shadow) {
        ctx.shadowColor = style.shadow.color;
        ctx.shadowBlur = style.shadow.blur;
        ctx.shadowOffsetX = style.shadow.x ?? 0;
        ctx.shadowOffsetY = style.shadow.y ?? 0;
      }
      ctx.fillStyle = style.border?.color ?? "#000";
      ctx.beginPath();
      ctx.roundRect(
        c.x - bw,
        c.y - bw,
        c.w + bw * 2,
        c.h + bw * 2,
        frame.radius + bw * 0.6,
      );
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(c.x, c.y, c.w, c.h, frame.radius);
    ctx.clip();
    const shot = opts.shots[i];
    if (shot) {
      ctx.filter =
        [filterCss(opts.filter), style.tint]
          .filter((f) => f && f !== "none")
          .join(" ") || "none";
      drawCover(ctx, shot, c.x, c.y, c.w, c.h);
      ctx.filter = "none";
    } else {
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      ctx.fillRect(c.x, c.y, c.w, c.h);
    }
    ctx.restore();

    if (style.glow) {
      ctx.save();
      ctx.strokeStyle = style.glow.color;
      ctx.lineWidth = style.glow.width;
      ctx.shadowColor = style.glow.color;
      ctx.shadowBlur = style.glow.blur;
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, c.w, c.h, frame.radius);
      ctx.stroke();
      ctx.stroke();
      ctx.restore();
    }
  }

  frame.drawOverlay?.(ctx, geometry);
  if (frame.drawFooter) {
    frame.drawFooter(ctx, geometry, {
      caption: opts.caption.trim(),
      extra: opts.extra?.trim() ?? "",
      date: opts.showDate ? formatDate(new Date()) : null,
    });
  } else {
    drawFooter(ctx, frame, geometry, opts, layout.cols > 1);
  }
  return canvas;
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  frame: Frame,
  g: FrameGeometry,
  opts: ComposeOptions,
  wide: boolean,
) {
  const cap = frame.caption ?? {};
  const captionText = opts.caption.trim();
  type Line = { size: number; draw: (y: number) => void };
  const lines: Line[] = [];
  const cx = g.w / 2;
  const maxWidth = g.w - PAD * 2;

  if (frame.tagline) {
    const tagline = frame.tagline;
    lines.push({
      size: 22,
      draw: (y) => {
        ctx.fillStyle = frame.taglineColor ?? frame.subtext;
        ctx.font = `600 22px ${opts.fontFamily}`;
        ctx.letterSpacing = "5px";
        ctx.fillText(tagline.toUpperCase(), cx, y, maxWidth);
      },
    });
  }
  if (captionText) {
    const size = wide ? 66 : 54;
    const text = cap.upper ? captionText.toUpperCase() : captionText;
    lines.push({
      size,
      draw: (y) => {
        ctx.save();
        ctx.font = `${cap.italic ? "italic " : ""}${cap.weight ?? 700} ${size}px ${cap.serif ? SERIF : opts.fontFamily}`;
        ctx.letterSpacing = cap.serif ? "0px" : "-1px";
        if (cap.stroke) {
          ctx.lineJoin = "round";
          ctx.strokeStyle = cap.stroke.color;
          ctx.lineWidth = cap.stroke.width * 2;
          ctx.strokeText(text, cx, y, maxWidth);
        }
        if (cap.glow) {
          ctx.shadowColor = cap.glow;
          ctx.shadowBlur = 28;
          ctx.fillStyle = frame.text;
          ctx.fillText(text, cx, y, maxWidth);
        }
        ctx.fillStyle = frame.text;
        ctx.fillText(text, cx, y, maxWidth);
        ctx.restore();
      },
    });
  }
  if (opts.showDate) {
    lines.push({
      size: 24,
      draw: (y) => {
        ctx.fillStyle = frame.subtext;
        ctx.font = `500 24px ${opts.fontFamily}`;
        ctx.letterSpacing = "4px";
        ctx.fillText(formatDate(new Date()), cx, y, maxWidth);
      },
    });
  }

  const gap = 16;
  const total =
    lines.reduce((sum, l) => sum + l.size, 0) +
    gap * Math.max(0, lines.length - 1);
  let y = g.footerTop + (g.h - g.footerTop - total) / 2 - 4;
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const l of lines) {
    l.draw(y + l.size / 2);
    y += l.size + gap;
  }
  ctx.restore();
  ctx.letterSpacing = "0px";
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  type = "image/png",
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Could not encode image"))),
      type,
      quality,
    );
  });
}
