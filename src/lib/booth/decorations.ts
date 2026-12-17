/** Hand-drawn canvas stickers and patterns used by the frames. */

type Ctx = CanvasRenderingContext2D;

export function seeded(seed: number) {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sparkle(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

export function sparkles(
  ctx: Ctx,
  w: number,
  h: number,
  color: string,
  seed = 7,
  density = 22000,
) {
  const rand = seeded(seed);
  ctx.fillStyle = color;
  const count = Math.round((w * h) / density);
  for (let i = 0; i < count; i++) {
    sparkle(ctx, rand() * w, rand() * h, 4 + rand() * 10);
  }
}

/** Path of a star with `points` tips, centred on (x, y). */
export function starPath(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  points = 5,
  inner = 0.45,
) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 ? r * inner : r;
    const a = (Math.PI * i) / points - Math.PI / 2;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
}

/** Path of a heart `s` tall whose top centre is (x, y). */
export function heartPath(ctx: Ctx, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x, y, x - s * 0.55, y, x - s * 0.55, y + s * 0.32);
  ctx.bezierCurveTo(x - s * 0.55, y + s * 0.62, x, y + s * 0.78, x, y + s);
  ctx.bezierCurveTo(
    x,
    y + s * 0.78,
    x + s * 0.55,
    y + s * 0.62,
    x + s * 0.55,
    y + s * 0.32,
  );
  ctx.bezierCurveTo(x + s * 0.55, y, x, y, x, y + s * 0.3);
  ctx.closePath();
}

export function snowflake(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, r / 7);
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(-r * 0.28, -r * 0.8);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(r * 0.28, -r * 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

export function snowflakes(
  ctx: Ctx,
  w: number,
  h: number,
  color: string,
  seed: number,
  count: number,
  min = 6,
  max = 22,
) {
  const rand = seeded(seed);
  for (let i = 0; i < count; i++) {
    snowflake(ctx, rand() * w, rand() * h, min + rand() * (max - min), color);
  }
}

/** Dot grid whose dots grow from 0 to `maxR` down the box. */
export function halftone(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  step: number,
  maxR: number,
  color: string,
  grow: "down" | "up" | "flat" = "flat",
) {
  ctx.fillStyle = color;
  for (let row = 0, yy = y; yy < y + h + step; yy += step, row++) {
    const t = (yy - y) / h;
    const r = grow === "flat" ? maxR : maxR * (grow === "down" ? t : 1 - t);
    if (r <= 0.3) continue;
    for (let xx = x + (row % 2 ? step / 2 : 0); xx < x + w + step; xx += step) {
      ctx.beginPath();
      ctx.arc(xx, yy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Comic-book starburst with a shout in it, like "POW!". */
export function burst(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  text: string,
  opts: { fill: string; textColor: string; rot?: number; fontFamily: string },
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(opts.rot ?? 0);
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowOffsetX = 6;
  ctx.shadowOffsetY = 6;
  starPath(ctx, 0, 0, r, 12, 0.7);
  ctx.fillStyle = opts.fill;
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#111";
  ctx.stroke();
  ctx.font = `italic 900 ${r * 0.5}px ${opts.fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 7;
  ctx.strokeStyle = "#111";
  ctx.strokeText(text, 0, 2);
  ctx.fillStyle = opts.textColor;
  ctx.fillText(text, 0, 2);
  ctx.restore();
}

export function speechBubble(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  fontFamily: string,
  rot = 0,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.moveTo(-w * 0.18, h * 0.38);
  ctx.lineTo(-w * 0.34, h * 0.85);
  ctx.lineTo(-w * 0.02, h * 0.45);
  ctx.fillStyle = "#fff";
  ctx.shadowColor = "rgba(0,0,0,0.3)";
  ctx.shadowOffsetX = 5;
  ctx.shadowOffsetY = 5;
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#111";
  ctx.stroke();
  // Cover the seam where the tail meets the ellipse.
  ctx.beginPath();
  ctx.ellipse(0, 0, w / 2 - 2.5, h / 2 - 2.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.font = `italic 900 ${h * 0.3}px ${fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#111";
  ctx.fillText(text, 0, 2, w * 0.8);
  ctx.restore();
}

/** A corner spider web: spokes from (cx, cy) between angles a0 and a1. */
export function web(
  ctx: Ctx,
  cx: number,
  cy: number,
  r: number,
  a0: number,
  a1: number,
  color: string,
  spokes = 7,
  rings = 7,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  const angles = Array.from(
    { length: spokes },
    (_, i) => a0 + ((a1 - a0) * i) / (spokes - 1),
  );
  ctx.beginPath();
  for (const a of angles) {
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.stroke();
  for (let k = 1; k <= rings; k++) {
    const rk = (r * k) / rings;
    ctx.beginPath();
    for (let i = 0; i < angles.length - 1; i++) {
      const p = angles[i];
      const q = angles[i + 1];
      const m = (p + q) / 2;
      if (i === 0) ctx.moveTo(cx + Math.cos(p) * rk, cy + Math.sin(p) * rk);
      ctx.quadraticCurveTo(
        cx + Math.cos(m) * rk * 0.82,
        cy + Math.sin(m) * rk * 0.82,
        cx + Math.cos(q) * rk,
        cy + Math.sin(q) * rk,
      );
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** A cartoon spider hanging on a thread from `fromY`. */
export function spider(
  ctx: Ctx,
  x: number,
  y: number,
  s: number,
  fromY: number,
) {
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, fromY);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.strokeStyle = "#111";
  ctx.lineWidth = s * 0.12;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const by = y + s * 0.25 + i * s * 0.14;
      ctx.beginPath();
      ctx.moveTo(x + side * s * 0.2, by);
      ctx.lineTo(x + side * s * 0.85, by - s * 0.45 + i * s * 0.18);
      ctx.lineTo(x + side * s * 1.2, by + s * 0.15 + i * s * 0.22);
      ctx.stroke();
    }
  }
  ctx.fillStyle = "#111";
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.6, s * 0.48, s * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + s * 0.02, s * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + side * s * 0.12, y, s * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const BULBS = ["#ff4d4d", "#ffd43b", "#51cf66", "#4dabf7", "#f783ac"];

/** A sagging string of glowing fairy lights from x0 to x1. */
export function fairyLights(
  ctx: Ctx,
  x0: number,
  x1: number,
  y: number,
  span = 150,
  sag = 18,
) {
  ctx.save();
  ctx.strokeStyle = "#1b3d23";
  ctx.lineWidth = 3;
  let bulb = 0;
  for (let ax = x0; ax < x1; ax += span) {
    const bx = ax + span;
    const cx = (ax + bx) / 2;
    const cy = y + sag * 2;
    ctx.beginPath();
    ctx.moveTo(ax, y);
    ctx.quadraticCurveTo(cx, cy, bx, y);
    ctx.stroke();
    for (const t of [0.22, 0.5, 0.78]) {
      const px = (1 - t) ** 2 * ax + 2 * (1 - t) * t * cx + t ** 2 * bx;
      const py = (1 - t) ** 2 * y + 2 * (1 - t) * t * cy + t ** 2 * y;
      const color = BULBS[bulb++ % BULBS.length];
      ctx.save();
      ctx.fillStyle = "#1b3d23";
      ctx.fillRect(px - 4, py - 2, 8, 8);
      ctx.shadowColor = color;
      ctx.shadowBlur = 22;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(px, py + 15, 7, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.beginPath();
      ctx.ellipse(px - 2.5, py + 11, 2, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function hollyLeaf(ctx: Ctx, s: number, angle: number) {
  const L = s;
  const W = s * 0.3;
  ctx.save();
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  let px = 0;
  // Spiky top edge out to the tip, then the bottom edge back to the stem.
  for (const f of [0.22, 0.45, 0.68, 1]) {
    const tx = f * L;
    ctx.quadraticCurveTo((px + tx) / 2, -W * 0.35, tx, f === 1 ? 0 : -W);
    px = tx;
  }
  for (const f of [0.68, 0.45, 0.22, 0]) {
    const tx = f * L;
    ctx.quadraticCurveTo((px + tx) / 2, W * 0.35, tx, f === 0 ? 0 : W);
    px = tx;
  }
  ctx.closePath();
  ctx.fillStyle = "#1f7a3a";
  ctx.fill();
  ctx.strokeStyle = "#145228";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.lineTo(L * 0.92, 0);
  ctx.strokeStyle = "#5fbf6f";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

export function holly(ctx: Ctx, x: number, y: number, s: number, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.shadowColor = "rgba(0,0,0,0.3)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  hollyLeaf(ctx, s, Math.PI + 0.5);
  hollyLeaf(ctx, s, -0.5 - Math.PI / 2);
  hollyLeaf(ctx, s * 0.9, -0.2);
  for (const [bx, by] of [
    [-s * 0.08, -s * 0.06],
    [s * 0.13, -s * 0.02],
    [s * 0.02, s * 0.14],
  ]) {
    ctx.fillStyle = "#d90429";
    ctx.beginPath();
    ctx.arc(bx, by, s * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.beginPath();
    ctx.arc(bx - s * 0.04, by - s * 0.04, s * 0.035, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function santaHat(ctx: Ctx, x: number, y: number, s: number, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  ctx.beginPath();
  ctx.moveTo(-s * 0.5, 0);
  ctx.quadraticCurveTo(-s * 0.3, -s * 0.95, s * 0.42, -s * 0.78);
  ctx.quadraticCurveTo(s * 0.15, -s * 0.45, s * 0.5, 0);
  ctx.closePath();
  const g = ctx.createLinearGradient(-s * 0.5, -s, s * 0.5, 0);
  g.addColorStop(0, "#ff2e4d");
  g.addColorStop(1, "#b5001f");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.roundRect(-s * 0.6, -s * 0.12, s * 1.2, s * 0.28, s * 0.14);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(s * 0.44, -s * 0.8, s * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function bow(ctx: Ctx, x: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = color;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(side * s * 0.25, s * 0.75);
    ctx.lineTo(side * s * 0.12, s * 0.68);
    ctx.lineTo(side * s * 0.02, s * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(
      side * s * 0.32,
      -s * 0.05,
      s * 0.34,
      s * 0.2,
      side * -0.35,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(
      side * s * 0.34,
      -s * 0.1,
      s * 0.16,
      s * 0.07,
      side * -0.35,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function washiTape(
  ctx: Ctx,
  cx: number,
  cy: number,
  w: number,
  h: number,
  rot: number,
  color: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = color;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.beginPath();
  ctx.rect(-w / 2, -h / 2, w, h);
  ctx.clip();
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 6;
  for (let i = -w; i < w; i += 18) {
    ctx.beginPath();
    ctx.moveTo(i, -h / 2);
    ctx.lineTo(i + h, h / 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Lumpy snow resting on the top edge of a photo. */
export function snowCap(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  seed: number,
) {
  const rand = seeded(seed);
  ctx.save();
  ctx.shadowColor = "rgba(40,80,140,0.25)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 10);
  let cx = x - 8;
  while (cx < x + w + 8) {
    const r = 10 + rand() * 12;
    ctx.arc(cx + r, y + 6, r, Math.PI, 0);
    cx += r * 2 - 4;
  }
  ctx.lineTo(x + w + 8, y + 14);
  // Drips hanging over the photo edge.
  ctx.lineTo(x + w * 0.8, y + 14);
  ctx.quadraticCurveTo(x + w * 0.77, y + 34, x + w * 0.74, y + 14);
  ctx.lineTo(x + w * 0.3, y + 14);
  ctx.quadraticCurveTo(x + w * 0.27, y + 28, x + w * 0.24, y + 14);
  ctx.lineTo(x - 8, y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Retro perspective grid from the horizon down to `bottom`. */
export function neonGrid(
  ctx: Ctx,
  w: number,
  horizon: number,
  bottom: number,
  color: string,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.shadowColor = color;
  ctx.shadowBlur = 10;
  const cx = w / 2;
  for (let i = -12; i <= 12; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * 20, horizon);
    ctx.lineTo(cx + i * 140, bottom);
    ctx.stroke();
  }
  for (let k = 0; k < 7; k++) {
    const t = (k / 6) ** 2;
    const yy = horizon + (bottom - horizon) * t;
    ctx.globalAlpha = 0.35 + 0.65 * t;
    ctx.beginPath();
    ctx.moveTo(0, yy);
    ctx.lineTo(w, yy);
    ctx.stroke();
  }
  ctx.restore();
}

/** Diagonal candy-cane stripes in a band around the edge of the canvas. */
export function candyBorder(ctx: Ctx, w: number, h: number, band: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.rect(band, band, w - band * 2, h - band * 2);
  ctx.clip("evenodd");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#e0102f";
  ctx.lineWidth = 9;
  for (let i = -h; i < w + h; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + h, h);
    ctx.stroke();
  }
  ctx.restore();
}

const PARTY = [
  "#ff5c8a",
  "#ffd166",
  "#06d6a0",
  "#118ab2",
  "#9b5de5",
  "#f15bb5",
];

export function confetti(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  count: number,
  colors = PARTY,
) {
  const rand = seeded(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const px = x + rand() * w;
    const py = y + rand() * h;
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    if (rand() < 0.55) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rand() * Math.PI);
      ctx.fillRect(-3, -7, 6, 14);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(px, py, 3 + rand() * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function balloon(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  ctx.save();
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 1.1);
  ctx.bezierCurveTo(
    x - r * 0.4,
    y + r * 1.8,
    x + r * 0.4,
    y + r * 2.3,
    x,
    y + r * 3,
  );
  ctx.stroke();
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  const g = ctx.createRadialGradient(
    x - r * 0.3,
    y - r * 0.4,
    r * 0.1,
    x,
    y,
    r * 1.1,
  );
  g.addColorStop(0, "rgba(255,255,255,0.55)");
  g.addColorStop(0.25, color);
  g.addColorStop(1, color);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.85, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.95);
  ctx.lineTo(x - r * 0.12, y + r * 1.12);
  ctx.lineTo(x + r * 0.12, y + r * 1.12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function partyHat(ctx: Ctx, x: number, y: number, s: number, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.shadowColor = "rgba(0,0,0,0.3)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.beginPath();
  ctx.moveTo(-s * 0.4, 0);
  ctx.lineTo(0, -s);
  ctx.lineTo(s * 0.4, 0);
  ctx.closePath();
  ctx.fillStyle = "#7b61ff";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = s * 0.1;
  for (let i = -s; i < s; i += s * 0.26) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + s * 0.6, -s);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = "#ff5c8a";
  ctx.beginPath();
  ctx.roundRect(-s * 0.46, -s * 0.08, s * 0.92, s * 0.16, s * 0.08);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, -s, s * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function firework(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  color: string,
  seed: number,
) {
  const rand = seeded(seed);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.lineCap = "round";
  ctx.lineWidth = 2.5;
  const rays = 18;
  for (let i = 0; i < rays; i++) {
    const a = (Math.PI * 2 * i) / rays + rand() * 0.1;
    const len = r * (0.75 + rand() * 0.25);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.25, y + Math.sin(a) * r * 0.25);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(
      x + Math.cos(a) * (len + 7),
      y + Math.sin(a) * (len + 7),
      2.6,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.restore();
}

export function bat(
  ctx: Ctx,
  x: number,
  y: number,
  s: number,
  rot = 0,
  color = "#14081f",
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.1);
  ctx.quadraticCurveTo(-s * 0.4, -s * 0.5, -s, -s * 0.2);
  ctx.quadraticCurveTo(-s * 0.8, -s * 0.05, -s * 0.7, s * 0.15);
  ctx.quadraticCurveTo(-s * 0.55, 0, -s * 0.4, s * 0.15);
  ctx.quadraticCurveTo(-s * 0.3, 0, -s * 0.15, s * 0.2);
  ctx.lineTo(0, s * 0.25);
  ctx.lineTo(s * 0.15, s * 0.2);
  ctx.quadraticCurveTo(s * 0.3, 0, s * 0.4, s * 0.15);
  ctx.quadraticCurveTo(s * 0.55, 0, s * 0.7, s * 0.15);
  ctx.quadraticCurveTo(s * 0.8, -s * 0.05, s, -s * 0.2);
  ctx.quadraticCurveTo(s * 0.4, -s * 0.5, 0, -s * 0.1);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -s * 0.05, s * 0.14, 0, Math.PI * 2);
  ctx.moveTo(-s * 0.12, -s * 0.1);
  ctx.lineTo(-s * 0.1, -s * 0.3);
  ctx.lineTo(-s * 0.02, -s * 0.14);
  ctx.moveTo(s * 0.12, -s * 0.1);
  ctx.lineTo(s * 0.1, -s * 0.3);
  ctx.lineTo(s * 0.02, -s * 0.14);
  ctx.fill();
  ctx.restore();
}

export function pumpkin(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = "#2f6b2a";
  ctx.beginPath();
  ctx.roundRect(-s * 0.07, -s * 0.62, s * 0.14, s * 0.24, s * 0.04);
  ctx.fill();
  for (const [ox, rx, color] of [
    [-s * 0.3, s * 0.34, "#e85d04"],
    [s * 0.3, s * 0.34, "#e85d04"],
    [0, s * 0.38, "#ff7b00"],
  ] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(ox, 0, rx, s * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = "transparent";
  }
  ctx.fillStyle = "#3b1600";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * s * 0.12, -s * 0.12);
    ctx.lineTo(side * s * 0.3, -s * 0.12);
    ctx.lineTo(side * s * 0.21, -s * 0.28);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(-s * 0.32, s * 0.06);
  ctx.quadraticCurveTo(0, s * 0.42, s * 0.32, s * 0.06);
  ctx.lineTo(s * 0.18, s * 0.12);
  ctx.lineTo(s * 0.1, s * 0.05);
  ctx.lineTo(0, s * 0.13);
  ctx.lineTo(-s * 0.1, s * 0.05);
  ctx.lineTo(-s * 0.18, s * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function moon(ctx: Ctx, x: number, y: number, r: number) {
  ctx.save();
  ctx.shadowColor = "rgba(255,236,170,0.8)";
  ctx.shadowBlur = r * 0.8;
  ctx.fillStyle = "#fff1c1";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "rgba(214,190,120,0.35)";
  for (const [dx, dy, cr] of [
    [-0.3, -0.2, 0.18],
    [0.25, 0.1, 0.12],
    [-0.05, 0.4, 0.1],
  ]) {
    ctx.beginPath();
    ctx.arc(x + dx * r, y + dy * r, cr * r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function nebula(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

export function starfield(
  ctx: Ctx,
  w: number,
  h: number,
  seed: number,
  density = 5000,
) {
  const rand = seeded(seed);
  ctx.save();
  for (let i = 0; i < (w * h) / density; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.3 + rand() * 0.7})`;
    ctx.beginPath();
    ctx.arc(rand() * w, rand() * h, rand() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function planet(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  c1: string,
  c2: string,
  ringColor?: string,
) {
  ctx.save();
  const tilt = -0.35;
  if (ringColor) {
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = r * 0.16;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.75, r * 0.42, tilt, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  ctx.shadowColor = c1;
  ctx.shadowBlur = r * 0.5;
  const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = "transparent";
  if (ringColor) {
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = r * 0.16;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.75, r * 0.42, tilt, 0, Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}

export function shootingStar(
  ctx: Ctx,
  x: number,
  y: number,
  len: number,
  angle: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const g = ctx.createLinearGradient(-len, 0, 0, 0);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(1, "rgba(255,255,255,0.95)");
  ctx.strokeStyle = g;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-len, 0);
  ctx.lineTo(0, 0);
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "#ffffff";
  ctx.shadowBlur = 16;
  starPath(ctx, 0, 0, 12, 4, 0.35);
  ctx.fill();
  ctx.restore();
}

/** Bold 80s/90s shapes scattered over the canvas. */
export function memphis(ctx: Ctx, w: number, h: number, seed: number) {
  const rand = seeded(seed);
  const colors = ["#ff4d8d", "#00c2ff", "#ffd60a", "#7b61ff", "#111111"];
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const count = Math.round((w * h) / 18000);
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const c = colors[Math.floor(rand() * colors.length)];
    const kind = Math.floor(rand() * 5);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.strokeStyle = c;
    ctx.fillStyle = c;
    ctx.lineWidth = 5;
    if (kind === 0) {
      ctx.beginPath();
      for (let k = 0; k <= 40; k++)
        ctx.lineTo(k * 1.5 - 30, Math.sin(k / 3) * 7);
      ctx.stroke();
    } else if (kind === 1) {
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(14, 12);
      ctx.lineTo(-14, 12);
      ctx.closePath();
      ctx.stroke();
    } else if (kind === 2) {
      ctx.beginPath();
      ctx.arc(0, 0, 8 + rand() * 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 3) {
      ctx.beginPath();
      for (let k = 0; k < 6; k++) ctx.lineTo(k * 10 - 25, k % 2 ? 8 : -8);
      ctx.stroke();
    } else {
      ctx.fillRect(-12, -3, 24, 6);
      ctx.fillRect(-3, -12, 6, 24);
    }
    ctx.restore();
  }
  ctx.restore();
}

export function bearEar(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  fur: string,
  inner = "#f7b7a3",
) {
  ctx.save();
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.08, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function pawPrint(
  ctx: Ctx,
  x: number,
  y: number,
  s: number,
  rot: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.ellipse(0, s * 0.2, s * 0.42, s * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const [tx, ty] of [
    [-0.42, -0.25],
    [-0.15, -0.48],
    [0.15, -0.48],
    [0.42, -0.25],
  ]) {
    ctx.beginPath();
    ctx.ellipse(tx * s, ty * s, s * 0.14, s * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function blossom(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  color = "#ffb7c5",
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = "rgba(194,24,91,0.2)";
  ctx.shadowBlur = 6;
  for (let i = 0; i < 5; i++) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-r * 0.6, -r * 0.3, -r * 0.45, -r, -r * 0.12, -r);
    ctx.lineTo(0, -r * 0.85);
    ctx.lineTo(r * 0.12, -r);
    ctx.bezierCurveTo(r * 0.45, -r, r * 0.6, -r * 0.3, 0, 0);
    ctx.fill();
  }
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "#e05780";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffe066";
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI * 2 * i) / 5 + 0.6;
    ctx.beginPath();
    ctx.arc(
      Math.cos(a) * r * 0.32,
      Math.sin(a) * r * 0.32,
      r * 0.06,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.restore();
}

export function petals(
  ctx: Ctx,
  w: number,
  h: number,
  seed: number,
  count: number,
) {
  const rand = seeded(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    ctx.save();
    ctx.translate(rand() * w, rand() * h);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.fillStyle = rand() > 0.5 ? "#ffc8d5" : "#ff9eb5";
    ctx.globalAlpha = 0.6 + rand() * 0.4;
    const s = 8 + rand() * 8;
    ctx.beginPath();
    ctx.ellipse(0, 0, s, s * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** A branch from (x0, y0) bending to (x1, y1), with blossoms along it. */
export function blossomBranch(
  ctx: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
) {
  ctx.save();
  ctx.strokeStyle = "#5b3a29";
  ctx.lineCap = "round";
  const cx = (x0 + x1) / 2;
  const cy = Math.min(y0, y1) + Math.abs(y1 - y0) * 0.9;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
  ctx.restore();
  for (const t of [0.35, 0.6, 0.85, 1]) {
    const px = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t ** 2 * x1;
    const py = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t ** 2 * y1;
    blossom(
      ctx,
      px,
      py - 8,
      t === 1 ? 26 : 20,
      t % 0.5 ? "#ffb7c5" : "#ffd1dc",
    );
  }
}

export function sun(ctx: Ctx, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#ffb703";
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(-r * 0.16, -r * 1.12);
    ctx.lineTo(0, -r * 1.5);
    ctx.lineTo(r * 0.16, -r * 1.12);
    ctx.fill();
  }
  ctx.shadowColor = "rgba(255,183,3,0.8)";
  ctx.shadowBlur = r * 0.6;
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 0, 0, 0, r);
  g.addColorStop(0, "#fff3b0");
  g.addColorStop(1, "#ffc300");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "#7a4100";
  ctx.strokeStyle = "#7a4100";
  ctx.lineWidth = r * 0.08;
  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * r * 0.32, -r * 0.12, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, r * 0.05, r * 0.38, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,120,120,0.45)";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(
      side * r * 0.55,
      r * 0.18,
      r * 0.13,
      r * 0.08,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.restore();
}

/** Layered sine waves filling from `top` to the bottom of the canvas. */
export function waves(
  ctx: Ctx,
  w: number,
  top: number,
  h: number,
  colors: string[],
) {
  ctx.save();
  colors.forEach((c, i) => {
    const base = top + i * 22;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) {
      ctx.lineTo(x, base + Math.sin(x / 38 + i * 1.7) * 9);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  });
  ctx.restore();
}

export function sunglasses(ctx: Ctx, x: number, y: number, s: number, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.shadowColor = "rgba(0,0,0,0.3)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = "#ff4d8d";
  ctx.fillRect(-s * 0.12, -s * 0.2, s * 0.24, s * 0.07);
  for (const side of [-1, 1]) {
    const lx = side * s * 0.32;
    ctx.fillStyle = "#ff4d8d";
    ctx.beginPath();
    ctx.roundRect(lx - s * 0.25, -s * 0.24, s * 0.5, s * 0.38, s * 0.14);
    ctx.fill();
    const g = ctx.createLinearGradient(lx, -s * 0.2, lx, s * 0.1);
    g.addColorStop(0, "#3a0ca3");
    g.addColorStop(1, "#111");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(lx - s * 0.2, -s * 0.19, s * 0.4, s * 0.28, s * 0.1);
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath();
    ctx.ellipse(
      lx - s * 0.08,
      -s * 0.1,
      s * 0.07,
      s * 0.03,
      -0.5,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.restore();
}

export function leaf(
  ctx: Ctx,
  x: number,
  y: number,
  len: number,
  rot: number,
  color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.32, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(len * 0.05, 0);
  ctx.lineTo(len * 0.9, 0);
  ctx.stroke();
  ctx.restore();
}

/** A spray of leaves fanning out from (x, y) around angle `dir`. */
export function leafSpray(
  ctx: Ctx,
  x: number,
  y: number,
  dir: number,
  size: number,
  seed: number,
) {
  const rand = seeded(seed);
  const greens = ["#2d6a4f", "#40916c", "#52b788", "#74c69d", "#1b4332"];
  for (let i = 0; i < 9; i++) {
    const a = dir + (rand() - 0.5) * 1.8;
    leaf(ctx, x, y, size * (0.6 + rand() * 0.6), a, greens[i % greens.length]);
  }
}

/* ---------- Old paper, wanted posters and treasure maps ---------- */

/** Aged parchment: warm paper, speckles, stains, creases and dark edges. */
export function parchment(ctx: Ctx, w: number, h: number, seed: number) {
  const rand = seeded(seed);
  const base = ctx.createLinearGradient(0, 0, w, h);
  base.addColorStop(0, "#f3e2b8");
  base.addColorStop(1, "#dfbd86");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 7; i++) {
    nebula(
      ctx,
      rand() * w,
      rand() * h,
      50 + rand() * 120,
      "rgba(150,100,40,0.13)",
    );
  }
  for (let i = 0; i < (w * h) / 350; i++) {
    ctx.fillStyle = `rgba(110,70,25,${rand() * 0.14})`;
    ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2);
  }
  ctx.save();
  for (const y of [h * (0.3 + rand() * 0.1), h * (0.62 + rand() * 0.1)]) {
    ctx.strokeStyle = "rgba(255,250,235,0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + (rand() - 0.5) * 30);
    ctx.stroke();
    ctx.strokeStyle = "rgba(110,70,25,0.16)";
    ctx.beginPath();
    ctx.moveTo(0, y + 3);
    ctx.lineTo(w, y + 3 + (rand() - 0.5) * 30);
    ctx.stroke();
  }
  ctx.restore();
  const v = ctx.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * 0.35,
    w / 2,
    h / 2,
    Math.max(w, h) * 0.75,
  );
  v.addColorStop(0, "rgba(92,52,14,0)");
  v.addColorStop(1, "rgba(92,52,14,0.55)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
}

export function pushPin(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  color = "#c92a2a",
) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.4)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetX = 3;
  ctx.shadowOffsetY = 4;
  const g = ctx.createRadialGradient(
    x - r * 0.35,
    y - r * 0.35,
    r * 0.1,
    x,
    y,
    r,
  );
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.3, color);
  g.addColorStop(1, color);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function compassRose(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  fontFamily: string,
) {
  ctx.save();
  ctx.strokeStyle = "#5c3d1e";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#a67c52";
  starPath(ctx, x, y, r * 0.75, 8, 0.32);
  ctx.fill();
  ctx.fillStyle = "#5c3d1e";
  starPath(ctx, x, y, r * 0.95, 4, 0.22);
  ctx.fill();
  ctx.fillStyle = "#f3e2b8";
  ctx.beginPath();
  ctx.arc(x, y, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5c3d1e";
  ctx.font = `700 ${r * 0.38}px ${fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.fillText("N", x, y - r * 1.02);
  ctx.restore();
}

/** A dashed trail through `points`, like a route on a map. */
export function dashedTrail(
  ctx: Ctx,
  points: [number, number][],
  color: string,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length - 1; i++) {
    const [cx, cy] = points[i];
    const [nx, ny] = points[i + 1];
    ctx.quadraticCurveTo(cx, cy, (cx + nx) / 2, (cy + ny) / 2);
  }
  const last = points[points.length - 1];
  ctx.lineTo(last[0], last[1]);
  ctx.stroke();
  ctx.restore();
}

export function xMark(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save();
  ctx.strokeStyle = "#c92a2a";
  ctx.lineWidth = s * 0.22;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - s / 2, y - s / 2);
  ctx.lineTo(x + s / 2, y + s / 2);
  ctx.moveTo(x + s / 2, y - s / 2);
  ctx.lineTo(x - s / 2, y + s / 2);
  ctx.stroke();
  ctx.restore();
}

/* ---------- Cute cartoon animals ---------- */

export function catEar(
  ctx: Ctx,
  x: number,
  y: number,
  s: number,
  fur: string,
  inner: string,
  lean = 0,
) {
  const ear = (k: number, color: string, dy: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.5 * k, y + dy);
    ctx.quadraticCurveTo(
      x - s * 0.42 * k,
      y - s * 0.55 * k + dy,
      x + lean * s,
      y - s * k + dy,
    );
    ctx.quadraticCurveTo(
      x + s * 0.42 * k,
      y - s * 0.55 * k + dy,
      x + s * 0.5 * k,
      y + dy,
    );
    ctx.closePath();
    ctx.fill();
  };
  ctx.save();
  ear(1, fur, 0);
  ear(0.55, inner, -s * 0.08);
  ctx.restore();
}

function whiskers(ctx: Ctx, x: number, y: number, r: number) {
  ctx.strokeStyle = "rgba(90,62,43,0.7)";
  ctx.lineWidth = Math.max(1.5, r * 0.035);
  for (const side of [-1, 1]) {
    for (const dy of [-0.06, 0.06, 0.18]) {
      ctx.beginPath();
      ctx.moveTo(x + side * r * 0.42, y + r * 0.2 + dy * r * 0.4);
      ctx.lineTo(x + side * r * 1.05, y + r * (0.1 + dy));
      ctx.stroke();
    }
  }
}

function cuteEyes(ctx: Ctx, x: number, y: number, r: number, gap = 0.38) {
  for (const side of [-1, 1]) {
    const ex = x + side * r * gap;
    ctx.fillStyle = "#2b2118";
    ctx.beginPath();
    ctx.ellipse(ex, y, r * 0.12, r * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(ex - r * 0.04, y - r * 0.05, r * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
}

function blush(ctx: Ctx, x: number, y: number, r: number, spread = 0.6) {
  ctx.fillStyle = "rgba(255,120,150,0.45)";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(
      x + side * r * spread,
      y,
      r * 0.15,
      r * 0.09,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}

/** A round cartoon cat head, centred on (x, y). */
export function catFace(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  fur = "#f4a259",
) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  catEar(ctx, x - r * 0.58, y - r * 0.45, r * 0.8, fur, "#ffc9d6", -0.12);
  catEar(ctx, x + r * 0.58, y - r * 0.45, r * 0.8, fur, "#ffc9d6", 0.12);
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "rgba(160,80,20,0.55)";
  ctx.lineWidth = r * 0.07;
  ctx.lineCap = "round";
  for (const dx of [-0.18, 0, 0.18]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * r, y - r * 0.78);
    ctx.lineTo(x + dx * r * 0.8, y - r * 0.55);
    ctx.stroke();
  }
  ctx.fillStyle = "#fff3e6";
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.3, r * 0.42, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  cuteEyes(ctx, x, y - r * 0.05, r);
  ctx.fillStyle = "#ff7b9c";
  ctx.beginPath();
  ctx.moveTo(x - r * 0.08, y + r * 0.13);
  ctx.lineTo(x + r * 0.08, y + r * 0.13);
  ctx.lineTo(x, y + r * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#5a3e2b";
  ctx.lineWidth = r * 0.045;
  ctx.beginPath();
  ctx.arc(x - r * 0.08, y + r * 0.24, r * 0.08, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.moveTo(x + r * 0.16, y + r * 0.24);
  ctx.arc(x + r * 0.08, y + r * 0.24, r * 0.08, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
  whiskers(ctx, x, y, r);
  blush(ctx, x, y + r * 0.18, r, 0.62);
  ctx.restore();
}

/** A little paw gripping an edge at (x, y). */
export function paw(ctx: Ctx, x: number, y: number, s: number, fur: string) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.2)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(x, y, s * 0.55, s * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "rgba(120,60,20,0.45)";
  ctx.lineWidth = s * 0.06;
  ctx.lineCap = "round";
  for (const dx of [-0.18, 0.18]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * s, y + s * 0.05);
    ctx.lineTo(x + dx * s, y + s * 0.32);
    ctx.stroke();
  }
  ctx.restore();
}

export function yarnBall(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = r * 0.08;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(x + i * r * 0.35, y, r * 0.35, r * 1.1, 0.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = color;
  ctx.lineWidth = r * 0.08;
  ctx.beginPath();
  ctx.moveTo(x + r * 0.9, y + r * 0.4);
  ctx.bezierCurveTo(
    x + r * 1.6,
    y + r * 0.2,
    x + r * 1.4,
    y + r * 1.3,
    x + r * 2.2,
    y + r,
  );
  ctx.stroke();
  ctx.restore();
}

export function bunnyEar(
  ctx: Ctx,
  x: number,
  y: number,
  len: number,
  rot: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.shadowColor = "rgba(112,72,232,0.2)";
  ctx.shadowBlur = 10;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.22, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "#ffc9de";
  ctx.beginPath();
  ctx.ellipse(
    0,
    -len / 2 + len * 0.06,
    len * 0.1,
    len * 0.36,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.restore();
}

export function carrot(ctx: Ctx, x: number, y: number, s: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = "#4caf50";
  for (const a of [-0.45, 0, 0.45]) {
    ctx.beginPath();
    ctx.ellipse(
      Math.sin(a) * s * 0.18,
      -s * 0.62,
      s * 0.08,
      s * 0.22,
      a,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.fillStyle = "#ff8c1a";
  ctx.beginPath();
  ctx.moveTo(-s * 0.2, -s * 0.45);
  ctx.quadraticCurveTo(0, -s * 0.55, s * 0.2, -s * 0.45);
  ctx.quadraticCurveTo(s * 0.12, s * 0.2, 0, s * 0.5);
  ctx.quadraticCurveTo(-s * 0.12, s * 0.2, -s * 0.2, -s * 0.45);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "rgba(160,70,0,0.5)";
  ctx.lineWidth = s * 0.03;
  for (const yy of [-0.25, -0.05, 0.15]) {
    ctx.beginPath();
    ctx.moveTo(-s * 0.12, s * yy);
    ctx.lineTo(s * 0.02, s * yy);
    ctx.stroke();
  }
  ctx.restore();
}

/** Triangle spikes along a top edge, like the back of a dinosaur. */
export function dinoSpikes(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  size: number,
) {
  ctx.save();
  const step = size * 1.5;
  const count = Math.floor(w / step);
  const start = x + (w - count * step) / 2;
  for (let i = 0; i < count; i++) {
    const sx = start + i * step;
    ctx.fillStyle = i % 2 ? "#38d9a9" : "#69db7c";
    ctx.beginPath();
    ctx.moveTo(sx, y);
    ctx.quadraticCurveTo(
      sx + step * 0.35,
      y - size * 0.9,
      sx + step * 0.5,
      y - size,
    );
    ctx.quadraticCurveTo(sx + step * 0.65, y - size * 0.9, sx + step, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** A friendly dinosaur peeking over an edge at y, holding on with its hands. */
export function dinoPeek(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = "#2f9e44";
  for (let i = 0; i < 3; i++) {
    const sx = x - s * 0.35 + i * s * 0.3;
    ctx.beginPath();
    ctx.moveTo(sx - s * 0.1, y - s * 0.62);
    ctx.lineTo(sx, y - s * 0.86 + (i === 1 ? -s * 0.06 : 0));
    ctx.lineTo(sx + s * 0.1, y - s * 0.62);
    ctx.fill();
  }
  ctx.fillStyle = "#51cf66";
  ctx.beginPath();
  ctx.ellipse(x, y - s * 0.3, s * 0.6, s * 0.42, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(x + s * 0.6, y);
  ctx.lineTo(x - s * 0.6, y);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = "transparent";
  cuteEyes(ctx, x, y - s * 0.38, s * 0.9, 0.3);
  ctx.fillStyle = "#2b8a3e";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + side * s * 0.08, y - s * 0.2, s * 0.025, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#2b8a3e";
  ctx.lineWidth = s * 0.035;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(x, y - s * 0.17, s * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  blush(ctx, x, y - s * 0.2, s * 0.9, 0.42);
  ctx.fillStyle = "#51cf66";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + side * s * 0.5, y, s * 0.13, s * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function footprint(
  ctx: Ctx,
  x: number,
  y: number,
  s: number,
  rot: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.ellipse(0, s * 0.2, s * 0.3, s * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const a of [-0.5, 0, 0.5]) {
    ctx.beginPath();
    ctx.ellipse(
      Math.sin(a) * s * 0.42,
      -Math.cos(a) * s * 0.3,
      s * 0.1,
      s * 0.24,
      a,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.restore();
}

export function bamboo(
  ctx: Ctx,
  x: number,
  y0: number,
  y1: number,
  width: number,
  seed: number,
) {
  const rand = seeded(seed);
  ctx.save();
  ctx.fillStyle = "#74b816";
  ctx.fillRect(x - width / 2, y0, width, y1 - y0);
  ctx.fillStyle = "#5c940d";
  for (let y = y0 + 40 + rand() * 30; y < y1; y += 90 + rand() * 40) {
    ctx.fillRect(x - width / 2 - 2, y, width + 4, 5);
    if (rand() > 0.4) {
      leaf(
        ctx,
        x,
        y,
        46,
        -0.6 - rand() * 0.6 + (rand() > 0.5 ? Math.PI : 0),
        "#82c91e",
      );
    }
  }
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  ctx.fillRect(x - width / 2 + 3, y0, 3, y1 - y0);
  ctx.restore();
}

export function pandaFace(ctx: Ctx, x: number, y: number, r: number) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = "#222222";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + side * r * 0.72, y - r * 0.68, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.88, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "#222222";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(
      x + side * r * 0.38,
      y - r * 0.02,
      r * 0.22,
      r * 0.3,
      side * -0.6,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(x + side * r * 0.36, y - r * 0.08, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#222222";
    ctx.beginPath();
    ctx.arc(x + side * r * 0.35, y - r * 0.07, r * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.22, r * 0.11, r * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#222222";
  ctx.lineWidth = r * 0.04;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(x - r * 0.07, y + r * 0.3, r * 0.07, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.moveTo(x + r * 0.14, y + r * 0.3);
  ctx.arc(x + r * 0.07, y + r * 0.3, r * 0.07, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
  blush(ctx, x, y + r * 0.28, r, 0.6);
  ctx.restore();
}
