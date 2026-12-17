import {
  balloon,
  bamboo,
  bat,
  bearEar,
  blossom,
  blossomBranch,
  bow,
  bunnyEar,
  burst,
  candyBorder,
  carrot,
  catEar,
  catFace,
  compassRose,
  confetti,
  dashedTrail,
  dinoPeek,
  dinoSpikes,
  fairyLights,
  firework,
  footprint,
  halftone,
  heartPath,
  holly,
  leafSpray,
  memphis,
  moon,
  nebula,
  neonGrid,
  pandaFace,
  parchment,
  partyHat,
  paw,
  pawPrint,
  petals,
  planet,
  pumpkin,
  santaHat,
  seeded,
  shootingStar,
  snowCap,
  snowflakes,
  sparkles,
  speechBubble,
  spider,
  starfield,
  starPath,
  sun,
  sunglasses,
  washiTape,
  waves,
  web,
  xMark,
  yarnBall,
} from "./decorations";

export type FrameId =
  | "christmas"
  | "snow"
  | "newyear"
  | "birthday"
  | "halloween"
  | "wanted"
  | "treasure"
  | "newspaper"
  | "hero"
  | "comic"
  | "neon"
  | "galaxy"
  | "retro"
  | "lovely"
  | "kitty"
  | "bunny"
  | "dino"
  | "panda"
  | "bear"
  | "scrapbook"
  | "sakura"
  | "summer"
  | "botanical"
  | "blush"
  | "dreamy"
  | "mint"
  | "classic"
  | "noir"
  | "film";

export type FrameCategory =
  | "holiday"
  | "fun"
  | "cartoon"
  | "cute"
  | "nature"
  | "minimal";

export const FRAME_CATEGORIES: { id: FrameCategory | "all"; name: string }[] = [
  { id: "all", name: "All" },
  { id: "holiday", name: "Holiday" },
  { id: "fun", name: "Fun" },
  { id: "cartoon", name: "Cartoon" },
  { id: "cute", name: "Cute" },
  { id: "nature", name: "Nature" },
  { id: "minimal", name: "Minimal" },
];

export type Cell = { x: number; y: number; w: number; h: number };

export type FooterText = {
  caption: string;
  /** The frame's extra field (see `Frame.extraField`). */
  extra: string;
  date: string | null;
};

/** Display fonts available to frames, as CSS font-family values. */
export type CanvasFonts = {
  /** Heavy condensed serif, for posters. */
  poster: string;
  /** Flowing handwriting, for headlines. */
  script: string;
  /** Old-English blackletter, for newspaper mastheads. */
  blackletter: string;
  /** Khmer display font. */
  khmer: string;
};

/** Where things sit on the print, handed to a frame's drawing functions. */
export type FrameGeometry = {
  w: number;
  h: number;
  cells: Cell[];
  footerTop: number;
  fontFamily: string;
  fonts: CanvasFonts;
  /** Draw shot `index` into a box, cover-fit, with the chosen filter plus `extraFilter`. */
  drawShot: (
    index: number,
    x: number,
    y: number,
    w: number,
    h: number,
    extraFilter?: string,
  ) => void;
};

export type Frame = {
  id: FrameId;
  name: string;
  category: FrameCategory;
  text: string;
  subtext: string;
  /** Corner radius of each photo, in output pixels. */
  radius: number;
  /** Space above the first row of photos; default 40. */
  padTop?: number;
  /** Extra space between photos, for stickers that sit in the gaps. */
  extraGap?: number;
  /** Height of the caption area under the photos; default 210. */
  footer?: number;
  /** One more text input shown for this frame, e.g. the Wanted bounty. */
  extraField?: {
    label: string;
    initial: string;
    placeholder: string;
    maxLength: number;
    mono?: boolean;
  };
  /** Replaces the standard tagline/caption/date footer. */
  drawFooter?: (
    ctx: CanvasRenderingContext2D,
    g: FrameGeometry,
    text: FooterText,
  ) => void;
  photo?: {
    border?: { color: string; width: number };
    shadow?: { color: string; blur: number; x?: number; y?: number };
    glow?: { color: string; blur: number; width: number };
    /** CSS filter always applied to this frame's photos, e.g. an aged look. */
    tint?: string;
  };
  caption?: {
    serif?: boolean;
    italic?: boolean;
    weight?: number;
    upper?: boolean;
    stroke?: { color: string; width: number };
    glow?: string;
  };
  /** Small line printed above the caption. */
  tagline?: string;
  taglineColor?: string;
  drawBackground: (ctx: CanvasRenderingContext2D, g: FrameGeometry) => void;
  /** Stickers drawn on top of the photos. */
  drawOverlay?: (ctx: CanvasRenderingContext2D, g: FrameGeometry) => void;
};

const INK = "#3b2614";

/**
 * Condensed display text: the font squeezed horizontally, shrunk to fit
 * `maxWidth`. Returns the drawn width.
 */
function posterText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  size: number,
  opts: {
    family: string;
    weight?: string;
    squeeze?: number;
    spacing?: number;
    align?: CanvasTextAlign;
  },
) {
  const squeeze = opts.squeeze ?? 1;
  const weight = opts.weight ?? "900";
  ctx.save();
  ctx.letterSpacing = `${opts.spacing ?? 0}px`;
  ctx.font = `${weight} ${size}px ${opts.family}`;
  let width = ctx.measureText(text).width * squeeze;
  if (width > maxWidth) {
    ctx.font = `${weight} ${(size * maxWidth) / width}px ${opts.family}`;
    width = maxWidth;
  }
  ctx.textAlign = opts.align ?? "center";
  ctx.textBaseline = "middle";
  ctx.translate(x, y);
  ctx.scale(squeeze, 1);
  ctx.fillText(text, 0, 0);
  ctx.restore();
  return width;
}

/** A swash ending in a curl, drawn away from (x, y) in direction `dir`. */
function flourish(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: 1 | -1,
  len: number,
  color: string,
) {
  if (len < 20) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  const ex = x + dir * len * 0.78;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.bezierCurveTo(
    x + dir * len * 0.28,
    y - len * 0.16,
    x + dir * len * 0.52,
    y + len * 0.16,
    ex,
    y,
  );
  // Spiral curl at the far end.
  const R = len * 0.13;
  const cy = y - R;
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const ang = Math.PI / 2 - dir * t * Math.PI * 2.4;
    const r = R * (1 - 0.7 * t);
    ctx.lineTo(ex + Math.cos(ang) * r, cy + Math.sin(ang) * r);
  }
  ctx.stroke();
  // A smaller swash underneath.
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + dir * len * 0.1, y + 6);
  ctx.quadraticCurveTo(
    x + dir * len * 0.35,
    y + len * 0.2,
    x + dir * len * 0.55,
    y + 8,
  );
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - dir * 4, y, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Narrow engraved brackets used to frame lines on the wanted poster. */
function wantedBracket(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  dir: 1 | -1,
) {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.bezierCurveTo(x + dir * 24, y + height * 0.12, x + dir * 24, y + height * 0.2, x, y + height * 0.28);
  ctx.bezierCurveTo(x - dir * 15, y + height * 0.36, x - dir * 15, y + height * 0.44, x, y + height * 0.5);
  ctx.bezierCurveTo(x + dir * 24, y + height * 0.58, x + dir * 24, y + height * 0.66, x, y + height * 0.74);
  ctx.bezierCurveTo(x - dir * 15, y + height * 0.82, x - dir * 15, y + height * 0.9, x, y + height);
  ctx.stroke();
  ctx.restore();
}

/** A round coin with a star, used before bounty amounts. */
function coin(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = r * 0.16;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = r * 0.07;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  starPath(ctx, x, y, r * 0.5, 5, 0.45);
  ctx.fill();
  ctx.restore();
}

/** Small justified-left legal text, wrapped to `maxWidth`, at most 5 lines. */
function finePrint(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  family: string,
) {
  ctx.save();
  ctx.font = `700 13px ${family}`;
  ctx.letterSpacing = "0.5px";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  lines.slice(0, 5).forEach((l, i) => {
    ctx.fillText(l, x, y + i * 17);
  });
  ctx.restore();
}

const NEWS_INK = "#1f1c18";

/** The front-page story. Written for the booth, not copied from any paper. */
const NEWS_STORY = [
  "PHOTO BOOTH — Sources close to the camera confirm that today's session was a resounding success. Witnesses describe the smiles as genuine, contagious and, in at least one case, a little too much. The lighting, by all accounts, was flattering from every angle.",
  "Local experts agree the booth has not seen this much talent in years. “We tried to count the poses,” said one onlooker, “and then we simply lost count.” Hair was fixed twice, snacks were shared, and nobody blinked at the wrong moment. Well, almost nobody.",
  "Readers are advised to keep this edition somewhere safe. Historians note that days like this only look ordinary while they are happening; years from now they become the front page.",
  "Weather for the rest of the day: warm, with a strong chance of laughter. More pictures on page two, available on request.",
  "In other news, the group has already started planning a sequel. Early reports suggest more friends, sillier hats and at least one dramatic group jump. Tickets are free, but smiles are mandatory.",
];

type Box = { x: number; y: number; w: number; h: number };

/**
 * Flow paragraphs through column boxes as justified newspaper text. Stops
 * when the text or the room runs out.
 */
function newsColumns(
  ctx: CanvasRenderingContext2D,
  paragraphs: string[],
  boxes: Box[],
  size: number,
  family: string,
) {
  const lineH = size * 1.32;
  const indent = size * 1.4;
  ctx.save();
  ctx.font = `400 ${size}px ${family}`;
  ctx.letterSpacing = "0px";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const space = ctx.measureText(" ").width;
  let box = 0;
  let y = boxes[0]?.y ?? 0;
  for (const [p, para] of paragraphs.entries()) {
    const words = para.split(" ");
    let i = 0;
    let firstLine = p > 0;
    while (i < words.length) {
      // Next box when this one is full.
      while (box < boxes.length && y + lineH > boxes[box].y + boxes[box].h) {
        box++;
        y = boxes[box]?.y ?? 0;
      }
      if (box >= boxes.length) {
        ctx.restore();
        return;
      }
      const b = boxes[box];
      const start = firstLine ? b.x + indent : b.x;
      const room = b.x + b.w - start;
      const line: { word: string; width: number }[] = [];
      let used = 0;
      while (i < words.length) {
        const width = ctx.measureText(words[i]).width;
        const next = used + (line.length ? space : 0) + width;
        if (next > room && line.length) break;
        line.push({ word: words[i], width });
        used = next;
        i++;
      }
      const lastLine = i >= words.length;
      const textW = line.reduce((sum, l) => sum + l.width, 0);
      const stretch =
        line.length < 2 ? space : (room - textW) / (line.length - 1);
      // Very loose lines read worse than a ragged edge.
      const gap = lastLine || stretch > space * 3 ? space : stretch;
      let x = start;
      for (const l of line) {
        ctx.fillText(l.word, x, y + size);
        x += l.width + gap;
      }
      y += lineH;
      firstLine = false;
    }
    y += size * 0.35;
  }
  ctx.restore();
}

function rule(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number,
  width: number,
) {
  ctx.fillRect(x1, y - width / 2, x2 - x1, width);
}

/** Small letter-spaced caps, the newspaper's labels. */
function newsLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  family: string,
  align: CanvasTextAlign,
  weight = "600",
) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.letterSpacing = `${size * 0.18}px`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
  const width = ctx.measureText(text).width;
  ctx.restore();
  return width;
}

function newsLabelWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  size: number,
  family: string,
) {
  ctx.save();
  ctx.font = `700 ${size}px ${family}`;
  ctx.letterSpacing = `${size * 0.18}px`;
  const width = ctx.measureText(text).width;
  ctx.restore();
  return width;
}

/** The ✱ ornament from old mastheads. */
function asterisk(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
) {
  ctx.save();
  ctx.lineWidth = r * 0.28;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4;
    ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.strokeStyle = ctx.fillStyle;
  ctx.stroke();
  ctx.restore();
}

const first = (g: FrameGeometry) => g.cells[0];
const last = (g: FrameGeometry) => g.cells[g.cells.length - 1];

function solid(color: string) {
  return (ctx: CanvasRenderingContext2D, { w, h }: FrameGeometry) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
  };
}

export const FRAMES: Frame[] = [
  {
    id: "christmas",
    name: "Christmas",
    category: "holiday",
    text: "#ffffff",
    subtext: "#f6d27a",
    radius: 12,
    padTop: 84,
    photo: {
      border: { color: "#f3c76b", width: 5 },
      shadow: { color: "rgba(0,0,0,0.4)", blur: 18, y: 8 },
    },
    caption: { serif: true, italic: true, weight: 700 },
    tagline: "✦ Merry Christmas ✦",
    taglineColor: "#f6d27a",
    drawBackground: (ctx, { w, h }) => {
      const g = ctx.createRadialGradient(
        w / 2,
        h * 0.4,
        0,
        w / 2,
        h * 0.4,
        h * 0.8,
      );
      g.addColorStop(0, "#c8102e");
      g.addColorStop(1, "#6e0717");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      snowflakes(
        ctx,
        w,
        h,
        "rgba(255,255,255,0.13)",
        11,
        Math.round((w * h) / 26000),
      );
      candyBorder(ctx, w, h, 14);
    },
    drawOverlay: (ctx, g) => {
      fairyLights(ctx, -30, g.w + 30, 22, 150, 14);
      const a = first(g);
      santaHat(ctx, a.x + 62, a.y + 52, 110, -0.32);
      const z = last(g);
      holly(ctx, z.x + z.w - 26, z.y + z.h - 14, 70, 0.2);
      ctx.fillStyle = "rgba(246,210,122,0.9)";
      const rand = seeded(5);
      for (let i = 0; i < 8; i++) {
        starPath(
          ctx,
          40 + rand() * (g.w - 80),
          g.footerTop + 20 + rand() * 170,
          4 + rand() * 6,
        );
        ctx.fill();
      }
    },
  },
  {
    id: "snow",
    name: "Snow Day",
    category: "holiday",
    text: "#1d4e89",
    subtext: "#4f7cb3",
    radius: 16,
    photo: {
      border: { color: "#ffffff", width: 8 },
      shadow: { color: "rgba(29,78,137,0.25)", blur: 20, y: 8 },
    },
    caption: { weight: 800 },
    tagline: "let it snow",
    drawBackground: (ctx, { w, h }) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#e7f1ff");
      g.addColorStop(1, "#a9d1ff");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      snowflakes(
        ctx,
        w,
        h,
        "rgba(255,255,255,0.9)",
        21,
        Math.round((w * h) / 16000),
        6,
        18,
      );
    },
    drawOverlay: (ctx, g) => {
      g.cells.forEach((c, i) => {
        snowCap(ctx, c.x, c.y - 6, c.w, 40 + i);
      });
      snowflakes(ctx, g.w, g.h, "rgba(255,255,255,0.85)", 77, 6, 10, 16);
    },
  },
  {
    id: "newyear",
    name: "New Year",
    category: "holiday",
    text: "#ffffff",
    subtext: "#e9c46a",
    radius: 10,
    photo: {
      border: { color: "#e9c46a", width: 4 },
      shadow: { color: "rgba(0,0,0,0.5)", blur: 20, y: 8 },
    },
    caption: {
      serif: true,
      italic: true,
      weight: 700,
      glow: "rgba(233,196,106,0.6)",
    },
    tagline: "✦ Happy New Year ✦",
    taglineColor: "#e9c46a",
    drawBackground: (ctx, { w, h }) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#070b1f");
      g.addColorStop(1, "#1d1b4b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      starfield(ctx, w, h, 31, 7000);
      const rand = seeded(17);
      const colors = ["#e9c46a", "#ff6b9d", "#5ee7ff", "#ffffff", "#c77dff"];
      for (let i = 0; i < Math.round((w * h) / 120000) + 3; i++) {
        firework(
          ctx,
          rand() * w,
          rand() * h,
          40 + rand() * 50,
          colors[i % colors.length],
          100 + i,
        );
      }
    },
    drawOverlay: (ctx, g) => {
      confetti(ctx, 0, 0, g.w, g.h, 61, Math.round((g.w * g.h) / 30000), [
        "#e9c46a",
        "#f4d58d",
        "#ffffff",
        "#c9a227",
      ]);
      firework(ctx, 70, g.footerTop + 110, 50, "#e9c46a", 7);
      firework(ctx, g.w - 70, g.footerTop + 90, 44, "#ff6b9d", 8);
    },
  },
  {
    id: "birthday",
    name: "Birthday",
    category: "holiday",
    text: "#7b2cbf",
    subtext: "#9d4edd",
    radius: 16,
    photo: {
      border: { color: "#ffffff", width: 8 },
      shadow: { color: "rgba(123,44,191,0.2)", blur: 18, y: 6 },
    },
    caption: { weight: 900 },
    tagline: "Happy Birthday!",
    taglineColor: "#ff5c8a",
    drawBackground: (ctx, g) => {
      const { w, h } = g;
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, "#fff0f6");
      bg.addColorStop(1, "#e7f5ff");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      confetti(
        ctx,
        0,
        0,
        w,
        g.footerTop,
        23,
        Math.round((w * g.footerTop) / 2200),
      );
    },
    drawOverlay: (ctx, g) => {
      const a = g.cells[0];
      partyHat(ctx, a.x + 60, a.y + 40, 100, -0.35);
      const z = g.cells[g.cells.length - 1];
      balloon(ctx, z.x + z.w - 90, z.y + z.h - 150, 42, "#ff5c8a");
      balloon(ctx, z.x + z.w - 40, z.y + z.h - 120, 38, "#ffd166");
      balloon(ctx, z.x + z.w - 135, z.y + z.h - 105, 36, "#4cc9f0");
    },
  },
  {
    id: "halloween",
    name: "Halloween",
    category: "holiday",
    text: "#ffffff",
    subtext: "#ffb36b",
    radius: 10,
    photo: {
      border: { color: "#ff7518", width: 4 },
      shadow: { color: "rgba(0,0,0,0.5)", blur: 18, y: 8 },
    },
    caption: {
      italic: true,
      weight: 900,
      upper: true,
      stroke: { color: "#2a0845", width: 6 },
    },
    tagline: "Trick or treat",
    taglineColor: "#ff9a3c",
    drawBackground: (ctx, g) => {
      const { w, h } = g;
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#12061f");
      bg.addColorStop(0.65, "#3b0f5c");
      bg.addColorStop(1, "#c2410c");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      starfield(ctx, w, h * 0.7, 41, 9000);
      moon(ctx, w - 90, 110, 70);
      const rand = seeded(43);
      for (let i = 0; i < Math.round((w * h) / 90000) + 3; i++) {
        bat(
          ctx,
          rand() * w,
          rand() * h,
          22 + rand() * 18,
          (rand() - 0.5) * 0.6,
          "rgba(10,2,20,0.75)",
        );
      }
      web(
        ctx,
        0,
        0,
        Math.min(w, h) * 0.5,
        0,
        Math.PI / 2,
        "rgba(255,255,255,0.22)",
        6,
        7,
      );
    },
    drawOverlay: (ctx, g) => {
      const a = g.cells[0];
      bat(ctx, a.x + a.w - 80, a.y + 40, 46, 0.15);
      spider(ctx, a.x + 70, a.y + 80, 18, 0);
      const z = g.cells[g.cells.length - 1];
      pumpkin(ctx, z.x + z.w - 50, z.y + z.h - 30, 110);
    },
  },
  {
    id: "wanted",
    name: "Wanted",
    category: "fun",
    text: INK,
    subtext: "#6b5a49",
    radius: 0,
    padTop: 236,
    footer: 400,
    extraField: {
      label: "Bounty",
      initial: "1,000,000,000",
      placeholder: "1,000,000,000",
      maxLength: 20,
      mono: true,
    },
    photo: {
      border: { color: "#2b211a", width: 4 },
      tint: "sepia(0.35) contrast(1.1) saturate(0.85)",
    },
    drawBackground: (ctx, g) => {
      const { w, h } = g;
      // Dark edge, then flat cream paper with soft age marks.
      ctx.fillStyle = "#3a2e25";
      ctx.fillRect(0, 0, w, h);
      const edge = 12;
      const paper = ctx.createLinearGradient(0, 0, 0, h);
      paper.addColorStop(0, "#efe6d2");
      paper.addColorStop(1, "#e4d8bf");
      ctx.fillStyle = paper;
      ctx.fillRect(edge, edge, w - edge * 2, h - edge * 2);
      ctx.save();
      ctx.beginPath();
      ctx.rect(edge, edge, w - edge * 2, h - edge * 2);
      ctx.clip();
      const rand = seeded(311);
      for (let i = 0; i < 9; i++) {
        nebula(
          ctx,
          rand() * w,
          rand() * h,
          60 + rand() * 140,
          "rgba(140,110,70,0.10)",
        );
      }
      for (let i = 0; i < (w * h) / 500; i++) {
        ctx.fillStyle = `rgba(90,70,50,${rand() * 0.12})`;
        ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2);
      }
      const v = ctx.createRadialGradient(
        w / 2,
        h / 2,
        Math.min(w, h) * 0.3,
        w / 2,
        h / 2,
        Math.max(w, h) * 0.72,
      );
      v.addColorStop(0, "rgba(80,55,30,0)");
      v.addColorStop(1, "rgba(80,55,30,0.3)");
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();

      ctx.fillStyle = INK;
      posterText(ctx, "WANTED", w / 2, g.cells[0].y * 0.52 + 6, w - 64, 240, {
        family: g.fonts.poster,
        squeeze: 0.8,
        spacing: 2,
      });
    },
    drawFooter: (ctx, g, t) => {
      const { w, footerTop } = g;
      const family = g.fonts.poster;
      const cx = w / 2;
      ctx.save();
      ctx.fillStyle = INK;

      const y1 = footerTop + 58;
      const label = posterText(ctx, "DEAD OR ALIVE", cx, y1, w - 230, 56, {
        family,
        weight: "700",
        squeeze: 0.86,
        spacing: 6,
      });
      const reach = Math.min(96, (w - label) / 2 - 34);
      flourish(ctx, cx - label / 2 - 14, y1, -1, reach, INK);
      flourish(ctx, cx + label / 2 + 14, y1, 1, reach, INK);

      // Keep the entered name intact, as on a traditional wanted bill.
      const name = (t.caption || "Unknown")
        .trim()
        .toUpperCase()
        .replace(/\s+/g, " ");
      posterText(ctx, name, cx, footerTop + 152, w - 70, 124, {
        family,
        squeeze: 0.72,
        spacing: 1,
      });

      // Engraved curls echo the side ornaments on classic wanted bills.
      wantedBracket(ctx, 30, footerTop + 22, 262, 1);
      wantedBracket(ctx, w - 30, footerTop + 22, 262, -1);

      const y3 = footerTop + 252;
      const amount = `${t.extra || "???"}—`;
      const coinR = 22;
      ctx.font = `800 70px ${family}`;
      ctx.letterSpacing = "2px";
      const natural = ctx.measureText(amount).width * 0.85;
      const textW = Math.min(natural, w - 150);
      const startX = cx - (coinR * 2 + 14 + textW) / 2;
      coin(ctx, startX + coinR, y3 + 2, coinR, INK);
      posterText(ctx, amount, startX + coinR * 2 + 14, y3, w - 150, 70, {
        family,
        weight: "800",
        squeeze: 0.85,
        spacing: 2,
        align: "left",
      });

      const fine = `${t.date ? `ISSUED ${t.date}. ` : ""}WANTED FOR BEING FAR TOO PHOTOGENIC. LAST SEEN STRIKING A POSE AT THE PHOTO BOOTH. APPROACH WITH A BIG SMILE. REWARD PAID IN HIGH FIVES.`;
      ctx.fillStyle = "#4d3e31";
      finePrint(ctx, fine, 34, footerTop + 300, w * 0.6 - 40, family);
      ctx.fillStyle = INK;
      posterText(ctx, "MARINE", w - 32, footerTop + 334, w * 0.36, 48, {
        family,
        squeeze: 0.8,
        spacing: 1,
        align: "right",
      });
      ctx.restore();
    },
  },
  {
    id: "treasure",
    name: "Treasure Map",
    category: "fun",
    text: "#4a2c10",
    subtext: "#7a5230",
    radius: 6,
    photo: {
      border: { color: "#5c3d1e", width: 5 },
      shadow: { color: "rgba(60,30,0,0.35)", blur: 12, y: 5 },
      tint: "sepia(0.2)",
    },
    caption: { serif: true, italic: true, weight: 700 },
    tagline: "X marks the spot",
    taglineColor: "#a61e1e",
    drawBackground: (ctx, g) => {
      const { w, h, footerTop } = g;
      parchment(ctx, w, h, 401);
      dashedTrail(
        ctx,
        [
          [22, 26],
          [w * 0.35, 14],
          [w - 18, h * 0.22],
          [16, h * 0.5],
          [w - 18, h * 0.75],
          [w - 20, h - 26],
          [w * 0.45, h - 16],
          [70, footerTop + 150],
        ],
        "rgba(166,30,30,0.7)",
      );
    },
    drawOverlay: (ctx, g) => {
      const a = g.cells[0];
      compassRose(ctx, a.x + a.w - 62, a.y + 70, 46, g.fontFamily);
      xMark(ctx, 70, g.footerTop + 150, 40);
    },
  },
  {
    id: "newspaper",
    name: "Newspaper",
    category: "fun",
    text: NEWS_INK,
    subtext: "#5b554c",
    radius: 0,
    padTop: 292,
    footer: 450,
    photo: { border: { color: NEWS_INK, width: 2 } },
    extraField: {
      label: "Subtitle",
      initial: "Memories & good times",
      placeholder: "Memories & good times",
      maxLength: 32,
    },
    drawBackground: (ctx, g) => {
      const { w, h } = g;
      // Off-white newsprint with fine grain.
      ctx.fillStyle = "#f2eee5";
      ctx.fillRect(0, 0, w, h);
      const rand = seeded(907);
      for (let i = 0; i < (w * h) / 260; i++) {
        ctx.fillStyle = `rgba(60,50,35,${rand() * 0.07})`;
        ctx.fillRect(rand() * w, rand() * h, 1, 1);
      }
      const v = ctx.createRadialGradient(
        w / 2,
        h / 2,
        Math.min(w, h) * 0.35,
        w / 2,
        h / 2,
        Math.max(w, h) * 0.75,
      );
      v.addColorStop(0, "rgba(150,130,90,0)");
      v.addColorStop(1, "rgba(150,130,90,0.16)");
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, w, h);
    },
    drawFooter: (ctx, g, t) => {
      const { w, h, footerTop: ft, fonts } = g;
      const serif = fonts.poster;
      const m = 30;
      const cx = w / 2;
      const [day, month, year] = t.date?.split(" · ") ?? [];
      ctx.save();
      ctx.fillStyle = NEWS_INK;

      // ── Masthead ──
      rule(ctx, m, w - m, 28, 2.5);
      if (day) {
        posterText(ctx, `${day}.${month}`, m, 56, 150, 30, {
          family: serif,
          weight: "800",
          squeeze: 0.9,
          align: "left",
        });
        newsLabel(ctx, `${year} · LATE EDITION`, m, 84, 10, serif, "left");
      } else {
        newsLabel(ctx, "SPECIAL", m, 56, 12, serif, "left", "800");
        newsLabel(ctx, "LATE EDITION", m, 84, 10, serif, "left");
      }
      newsLabel(
        ctx,
        `VOL. I · NO. ${day ? `${month}${day}` : "1"}`,
        w - m,
        56,
        10,
        serif,
        "right",
        "800",
      );
      newsLabel(ctx, "PRICE: ONE SMILE", w - m, 84, 10, serif, "right");

      // "កាសែត" in Khmer beside "Times" in blackletter, centred as one.
      ctx.textBaseline = "alphabetic";
      ctx.font = `400 22px ${fonts.khmer}`;
      ctx.letterSpacing = "0px";
      const khmerW = ctx.measureText("កាសែត").width;
      ctx.font = `400 54px ${fonts.blackletter}`;
      const timesW = ctx.measureText("Times").width;
      const gapW = 10;
      const startX = cx - (khmerW + gapW + timesW) / 2;
      ctx.textAlign = "left";
      ctx.fillText("Times", startX + khmerW + gapW, 86);
      ctx.font = `400 22px ${fonts.khmer}`;
      ctx.fillText("កាសែត", startX, 80);

      rule(ctx, m, w - m, 104, 2.5);
      rule(ctx, m, w - m, 110, 1);
      newsLabel(ctx, "WEATHER: SUNNY, 100% SMILES", m, 128, 9.5, serif, "left");
      newsLabel(ctx, "FRONT PAGE", w - m, 128, 9.5, serif, "right");

      // Script headline, flanked by asterisks.
      ctx.fillStyle = NEWS_INK;
      const headline = t.caption || "Photo Booth";
      ctx.font = `400 88px ${fonts.script}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const hw = ctx.measureText(headline).width;
      const maxHW = w - m * 2 - 90;
      const hSize = hw > maxHW ? (88 * maxHW) / hw : 88;
      ctx.font = `400 ${hSize}px ${fonts.script}`;
      ctx.fillText(headline, cx, 196);
      asterisk(ctx, m + 14, 160, 9);
      asterisk(ctx, w - m - 14, 160, 9);

      // Subtitle in spaced caps between two hairlines.
      const sub = (t.extra || "").toUpperCase();
      if (sub) {
        const subW = Math.min(
          newsLabelWidth(ctx, sub, 14, serif),
          w - m * 2 - 120,
        );
        ctx.save();
        ctx.translate(cx, 254);
        const k = subW / newsLabelWidth(ctx, sub, 14, serif);
        ctx.scale(Math.min(1, k), 1);
        newsLabel(ctx, sub, 0, 0, 14, serif, "center", "700");
        ctx.restore();
        rule(ctx, m + 40, cx - subW / 2 - 16, 254, 1);
        rule(ctx, cx + subW / 2 + 16, w - m - 40, 254, 1);
      } else {
        rule(ctx, m + 40, w - m - 40, 254, 1);
      }

      // ── Story under the photos ──
      rule(ctx, m, w - m, ft + 26, 3);
      const story = (t.caption || "photo booth").toUpperCase();
      posterText(
        ctx,
        `TODAY'S TOP STORY — ${story}`,
        cx,
        ft + 58,
        w - m * 2,
        30,
        {
          family: serif,
          weight: "800",
          squeeze: 0.9,
          spacing: 1.5,
        },
      );
      rule(ctx, m, w - m, ft + 88, 3);

      const wide = w > 1000;
      const cols = 3;
      const gutter = 22;
      const colW = (w - m * 2 - gutter * (cols - 1)) / cols;
      const top = ft + 108;
      const bottom = h - 54;
      const colH = bottom - top;
      const size = wide ? 16 : 12.5;
      const imgH = Math.min(colW * 0.72, colH * 0.52);
      const n = g.cells.length;
      const pics = n >= 3 ? [1, n - 1] : [n - 1];
      const capH = 20;
      const boxes: Box[] = [];
      for (let c = 0; c < cols; c++) {
        const x = m + c * (colW + gutter);
        if (c > 0) {
          ctx.globalAlpha = 0.5;
          ctx.fillRect(x - gutter / 2 - 0.5, top, 1, colH);
          ctx.globalAlpha = 1;
        }
        const picIndex =
          c === 0 ? pics[0] : c === cols - 1 ? pics[1] : undefined;
        if (picIndex === undefined) {
          boxes.push({ x, y: top, w: colW, h: colH });
          continue;
        }
        const atTop = c === 0;
        const py = atTop ? top : bottom - imgH - capH;
        g.drawShot(picIndex, x, py, colW, imgH, "grayscale(1) contrast(1.15)");
        ctx.save();
        ctx.font = `italic 400 ${size * 0.8}px ${serif}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#4a443c";
        ctx.fillText(
          atTop ? "Pictured: the usual suspects." : "Caught mid-laugh, page 1.",
          x,
          py + imgH + capH / 2,
          colW,
        );
        ctx.restore();
        boxes.push(
          atTop
            ? {
                x,
                y: top + imgH + capH + 6,
                w: colW,
                h: colH - imgH - capH - 6,
              }
            : { x, y: top, w: colW, h: colH - imgH - capH - 8 },
        );
      }
      ctx.fillStyle = NEWS_INK;
      newsColumns(ctx, NEWS_STORY, boxes, size, serif);

      rule(ctx, m, w - m, h - 40, 1);
      ctx.fillStyle = "#4a443c";
      newsLabel(ctx, "PRINTED AT THE PHOTO BOOTH", m, h - 24, 9, serif, "left");
      newsLabel(ctx, "— 1 —", cx, h - 24, 9, serif, "center");
      newsLabel(
        ctx,
        day ? `${day}.${month}.${year}` : "KEEP THIS COPY",
        w - m,
        h - 24,
        9,
        serif,
        "right",
      );
      ctx.restore();
    },
  },
  {
    id: "hero",
    name: "Hero Web",
    category: "fun",
    text: "#ffffff",
    subtext: "#ffe14d",
    radius: 8,
    photo: {
      border: { color: "#0b1f5c", width: 8 },
      shadow: { color: "rgba(0,0,0,0.45)", blur: 0, x: 8, y: 8 },
    },
    caption: {
      italic: true,
      weight: 900,
      upper: true,
      stroke: { color: "#0b1f5c", width: 7 },
    },
    tagline: "Hero mode: on",
    taglineColor: "#ffe14d",
    drawBackground: (ctx, g) => {
      const { w, h, footerTop } = g;
      ctx.fillStyle = "#d7191f";
      ctx.fillRect(0, 0, w, h);
      const navy = ctx.createLinearGradient(0, footerTop - 40, 0, h);
      navy.addColorStop(0, "#1636a3");
      navy.addColorStop(1, "#0b1f5c");
      ctx.fillStyle = navy;
      ctx.beginPath();
      ctx.moveTo(0, footerTop + 30);
      ctx.lineTo(w, footerTop - 30);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.fill();
      halftone(
        ctx,
        0,
        footerTop - 30,
        w,
        h - footerTop + 30,
        16,
        4,
        "rgba(255,255,255,0.12)",
        "down",
      );
      web(
        ctx,
        0,
        0,
        Math.max(w, h) * 0.55,
        0,
        Math.PI / 2,
        "rgba(0,0,0,0.45)",
        7,
        9,
      );
      web(
        ctx,
        w,
        footerTop + 40,
        w * 0.55,
        Math.PI,
        Math.PI * 1.5,
        "rgba(255,255,255,0.25)",
        6,
        6,
      );
    },
    drawOverlay: (ctx, g) => {
      const a = first(g);
      spider(ctx, a.x + a.w - 80, a.y + 70, 22, 0);
      const z = last(g);
      burst(ctx, z.x + 70, z.y + z.h - 40, 72, "POW!", {
        fill: "#ffe14d",
        textColor: "#d7191f",
        rot: -0.2,
        fontFamily: g.fontFamily,
      });
      if (g.cells.length > 1) {
        const b = g.cells[1];
        burst(ctx, b.x + b.w - 50, b.y + 50, 56, "WOW!", {
          fill: "#4dd2ff",
          textColor: "#ffffff",
          rot: 0.2,
          fontFamily: g.fontFamily,
        });
      }
    },
  },
  {
    id: "comic",
    name: "Comic Pop",
    category: "fun",
    text: "#111111",
    subtext: "#7a4b00",
    radius: 4,
    photo: {
      border: { color: "#111111", width: 7 },
      shadow: { color: "#111111", blur: 0, x: 12, y: 12 },
    },
    caption: { italic: true, weight: 900, upper: true },
    drawBackground: (ctx, { w, h }) => {
      ctx.fillStyle = "#ffe14d";
      ctx.fillRect(0, 0, w, h);
      halftone(ctx, 0, 0, w, h, 18, 5, "rgba(255,122,0,0.35)");
    },
    drawOverlay: (ctx, g) => {
      const a = first(g);
      speechBubble(
        ctx,
        a.x + a.w - 120,
        a.y + 64,
        210,
        96,
        "SAY CHEESE!",
        g.fontFamily,
        0.06,
      );
      const z = last(g);
      burst(ctx, z.x + 60, z.y + z.h - 30, 66, "BAM!", {
        fill: "#ff3d7f",
        textColor: "#ffe14d",
        rot: -0.25,
        fontFamily: g.fontFamily,
      });
    },
  },
  {
    id: "neon",
    name: "Neon Night",
    category: "fun",
    text: "#ffffff",
    subtext: "#b49cff",
    radius: 10,
    photo: { glow: { color: "#ff4fd8", blur: 26, width: 4 } },
    caption: { italic: true, weight: 800, glow: "#ff4fd8" },
    tagline: "after dark",
    taglineColor: "#5ef2ff",
    drawBackground: (ctx, g) => {
      const { w, h, footerTop } = g;
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#0b0614");
      bg.addColorStop(1, "#24093f");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      const rand = seeded(3);
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      for (let i = 0; i < (w * h) / 5000; i++) {
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * h, rand() * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      neonGrid(ctx, w, footerTop + 20, h, "rgba(255,79,216,0.7)");
    },
  },
  {
    id: "galaxy",
    name: "Galaxy",
    category: "fun",
    text: "#ffffff",
    subtext: "#a5b4fc",
    radius: 14,
    photo: { glow: { color: "#7df9ff", blur: 24, width: 3 } },
    caption: { weight: 800, glow: "#9d4edd" },
    tagline: "out of this world",
    taglineColor: "#7df9ff",
    drawBackground: (ctx, { w, h }) => {
      ctx.fillStyle = "#07031a";
      ctx.fillRect(0, 0, w, h);
      nebula(ctx, w * 0.2, h * 0.25, w * 0.7, "rgba(157,78,221,0.55)");
      nebula(ctx, w * 0.85, h * 0.6, w * 0.6, "rgba(72,149,239,0.45)");
      nebula(ctx, w * 0.4, h * 0.95, w * 0.6, "rgba(247,37,133,0.4)");
      starfield(ctx, w, h, 51, 2500);
    },
    drawOverlay: (ctx, g) => {
      const a = g.cells[0];
      planet(ctx, a.x + a.w - 40, a.y + 30, 34, "#ffd6a5", "#ff6d00");
      shootingStar(ctx, g.w * 0.55, 24, 160, 0.25);
      const z = g.cells[g.cells.length - 1];
      planet(
        ctx,
        z.x + 60,
        z.y + z.h - 30,
        46,
        "#c77dff",
        "#4361ee",
        "rgba(255,255,255,0.75)",
      );
    },
  },
  {
    id: "retro",
    name: "Retro 90s",
    category: "fun",
    text: "#111111",
    subtext: "#7b61ff",
    radius: 4,
    photo: {
      border: { color: "#111111", width: 6 },
      shadow: { color: "#ff4d8d", blur: 0, x: 12, y: 12 },
    },
    caption: { italic: true, weight: 900, upper: true },
    tagline: "Totally rad",
    taglineColor: "#ff4d8d",
    drawBackground: (ctx, g) => {
      const { w, h } = g;
      ctx.fillStyle = "#fff7e6";
      ctx.fillRect(0, 0, w, h);
      memphis(ctx, w, g.footerTop, 71);
    },
  },
  {
    id: "lovely",
    name: "Lovely",
    category: "cute",
    text: "#d6336c",
    subtext: "#e46a93",
    radius: 10,
    photo: {
      border: { color: "#ffffff", width: 10 },
      shadow: { color: "rgba(214,51,108,0.25)", blur: 18, y: 6 },
    },
    caption: { serif: true, italic: true, weight: 700 },
    tagline: "xoxo",
    drawBackground: (ctx, { w, h }) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#ffe3ec");
      g.addColorStop(1, "#ffc2d6");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const rand = seeded(9);
      const pinks = ["#ff8fab", "#ffb3c6", "#fb6f92", "#ffffff"];
      for (let i = 0; i < (w * h) / 9000; i++) {
        ctx.fillStyle = pinks[i % pinks.length];
        ctx.globalAlpha = 0.35 + rand() * 0.4;
        heartPath(ctx, rand() * w, rand() * h, 10 + rand() * 18);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
    drawOverlay: (ctx, g) => {
      const a = first(g);
      bow(ctx, a.x + a.w / 2, a.y - 6, 90, "#ff5c8a");
      const z = last(g);
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.2)";
      ctx.shadowBlur = 8;
      heartPath(ctx, z.x + z.w - 30, z.y + z.h - 60, 80);
      ctx.fillStyle = "#ff3d6e";
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
      ctx.restore();
    },
  },
  {
    id: "kitty",
    name: "Kitty",
    category: "cartoon",
    text: "#d9480f",
    subtext: "#e8590c",
    radius: 22,
    padTop: 96,
    extraGap: 58,
    photo: {
      border: { color: "#ffffff", width: 8 },
      shadow: { color: "rgba(217,72,15,0.2)", blur: 16, y: 6 },
    },
    caption: { weight: 900 },
    tagline: "purr-fect day",
    taglineColor: "#f08c00",
    drawBackground: (ctx, g) => {
      const { w, h } = g;
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, "#fff4e6");
      bg.addColorStop(1, "#ffe3ec");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      const rand = seeded(501);
      ctx.fillStyle = "rgba(244,162,89,0.18)";
      for (let i = 0; i < (w * h) / 14000; i++) {
        pawPrint(
          ctx,
          rand() * w,
          rand() * h,
          20 + rand() * 10,
          rand() * Math.PI * 2,
        );
      }
      // Ears behind every photo turn each shot into a cat.
      for (const c of g.cells) {
        catEar(ctx, c.x + c.w * 0.2, c.y + 12, 82, "#f4a259", "#ffc9d6", -0.08);
        catEar(ctx, c.x + c.w * 0.8, c.y + 12, 82, "#f4a259", "#ffc9d6", 0.08);
      }
    },
    drawOverlay: (ctx, g) => {
      const a = g.cells[0];
      paw(ctx, a.x + a.w * 0.4, a.y + 2, 46, "#f4a259");
      paw(ctx, a.x + a.w * 0.6, a.y + 2, 46, "#f4a259");
      yarnBall(ctx, a.x + 40, a.y + a.h - 16, 30, "#cc5de8");
      const z = g.cells[g.cells.length - 1];
      catFace(ctx, z.x + z.w - 36, z.y + z.h - 24, 62);
    },
  },
  {
    id: "bunny",
    name: "Bunny",
    category: "cartoon",
    text: "#7048e8",
    subtext: "#9775fa",
    radius: 20,
    padTop: 170,
    photo: {
      border: { color: "#ffffff", width: 8 },
      shadow: { color: "rgba(112,72,232,0.2)", blur: 16, y: 6 },
    },
    caption: { weight: 900 },
    tagline: "some bunny loves you",
    taglineColor: "#f06595",
    drawBackground: (ctx, g) => {
      const { w, h } = g;
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, "#f3e8ff");
      bg.addColorStop(1, "#e0f2fe");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      const rand = seeded(601);
      const tints = [
        "rgba(240,101,149,0.25)",
        "rgba(151,117,250,0.25)",
        "rgba(116,192,252,0.3)",
      ];
      for (let i = 0; i < (w * h) / 9000; i++) {
        ctx.fillStyle = tints[i % tints.length];
        if (i % 2) {
          heartPath(ctx, rand() * w, rand() * h, 12 + rand() * 12);
        } else {
          starPath(ctx, rand() * w, rand() * h, 7 + rand() * 7);
        }
        ctx.fill();
      }
      const a = g.cells[0];
      bunnyEar(ctx, a.x + a.w * 0.36, a.y + 30, 170, -0.22);
      bunnyEar(ctx, a.x + a.w * 0.64, a.y + 30, 170, 0.22);
    },
    drawOverlay: (ctx, g) => {
      const a = g.cells[0];
      paw(ctx, a.x + a.w * 0.42, a.y + 2, 42, "#ffffff");
      paw(ctx, a.x + a.w * 0.58, a.y + 2, 42, "#ffffff");
      const z = g.cells[g.cells.length - 1];
      carrot(ctx, z.x + z.w - 36, z.y + z.h - 46, 110, 0.5);
    },
  },
  {
    id: "dino",
    name: "Dino",
    category: "cartoon",
    text: "#2b8a3e",
    subtext: "#37b24d",
    radius: 18,
    padTop: 70,
    extraGap: 28,
    photo: {
      border: { color: "#2f9e44", width: 6 },
      shadow: { color: "rgba(43,138,62,0.25)", blur: 14, y: 6 },
    },
    caption: { weight: 900 },
    tagline: "rawr means hi",
    taglineColor: "#f76707",
    drawBackground: (ctx, g) => {
      const { w, h } = g;
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#ebfbee");
      bg.addColorStop(1, "#e3fafc");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      const rand = seeded(701);
      ctx.fillStyle = "rgba(47,158,68,0.13)";
      for (let i = 0; i < (w * h) / 16000; i++) {
        footprint(
          ctx,
          rand() * w,
          rand() * h,
          26 + rand() * 10,
          rand() * Math.PI * 2,
        );
      }
      for (const c of g.cells) dinoSpikes(ctx, c.x + 24, c.y - 4, c.w - 48, 34);
    },
    drawOverlay: (ctx, g) => {
      const z = g.cells[g.cells.length - 1];
      dinoPeek(ctx, z.x + 110, z.y + z.h + 6, 150);
    },
  },
  {
    id: "panda",
    name: "Panda",
    category: "cartoon",
    text: "#212529",
    subtext: "#495057",
    radius: 24,
    padTop: 66,
    extraGap: 26,
    photo: {
      border: { color: "#222222", width: 6 },
      shadow: { color: "rgba(0,0,0,0.2)", blur: 14, y: 6 },
    },
    caption: { weight: 900 },
    tagline: "panda-monium",
    taglineColor: "#74b816",
    drawBackground: (ctx, g) => {
      const { w, h } = g;
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#f8f9fa");
      bg.addColorStop(1, "#ebfbee");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      bamboo(ctx, 16, 0, h, 16, 1);
      bamboo(ctx, w - 16, 0, h, 16, 2);
      for (const c of g.cells) {
        bearEar(ctx, c.x + c.w * 0.16, c.y - 12, 34, "#222222", "#4a4a4a");
        bearEar(ctx, c.x + c.w * 0.84, c.y - 12, 34, "#222222", "#4a4a4a");
      }
    },
    drawOverlay: (ctx, g) => {
      const z = g.cells[g.cells.length - 1];
      pandaFace(ctx, z.x + z.w - 50, z.y + z.h - 34, 60);
    },
  },
  {
    id: "bear",
    name: "Teddy",
    category: "cartoon",
    text: "#6b4226",
    subtext: "#a47148",
    radius: 28,
    padTop: 66,
    extraGap: 26,
    photo: {
      border: { color: "#8b5e3c", width: 6 },
      shadow: { color: "rgba(107,66,38,0.25)", blur: 14, y: 6 },
    },
    caption: { weight: 800 },
    tagline: "beary cute",
    drawBackground: (ctx, g) => {
      const { w, h } = g;
      ctx.fillStyle = "#f6e7d7";
      ctx.fillRect(0, 0, w, h);
      const rand = seeded(81);
      ctx.fillStyle = "rgba(139,94,60,0.12)";
      for (let i = 0; i < (w * h) / 14000; i++) {
        pawPrint(
          ctx,
          rand() * w,
          rand() * h,
          22 + rand() * 10,
          rand() * Math.PI * 2,
        );
      }
      // Ears sit behind each photo so every shot gets a little bear head.
      for (const c of g.cells) {
        bearEar(ctx, c.x + c.w * 0.16, c.y - 12, 34, "#8b5e3c");
        bearEar(ctx, c.x + c.w * 0.84, c.y - 12, 34, "#8b5e3c");
      }
    },
    drawOverlay: (ctx, g) => {
      const z = g.cells[g.cells.length - 1];
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.2)";
      ctx.shadowBlur = 8;
      heartPath(ctx, z.x + z.w - 36, z.y + z.h - 56, 62);
      ctx.fillStyle = "#ff8fa3";
      ctx.fill();
      ctx.restore();
    },
  },
  {
    id: "scrapbook",
    name: "Scrapbook",
    category: "cute",
    text: "#4a3626",
    subtext: "#7a5c43",
    radius: 2,
    photo: {
      border: { color: "#fffdf7", width: 14 },
      shadow: { color: "rgba(60,40,20,0.3)", blur: 12, y: 5 },
    },
    caption: { serif: true, italic: true, weight: 700 },
    drawBackground: (ctx, { w, h }) => {
      ctx.fillStyle = "#d8b98a";
      ctx.fillRect(0, 0, w, h);
      const rand = seeded(13);
      for (let i = 0; i < (w * h) / 300; i++) {
        ctx.fillStyle =
          rand() > 0.5 ? "rgba(90,60,30,0.12)" : "rgba(255,240,210,0.18)";
        ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2);
      }
    },
    drawOverlay: (ctx, g) => {
      const colors = ["#ff8fab", "#8ecae6", "#ffd166", "#b5e48c"];
      g.cells.forEach((c, i) => {
        washiTape(
          ctx,
          c.x + c.w / 2,
          c.y - 6,
          150,
          34,
          i % 2 ? 0.07 : -0.06,
          colors[i % colors.length],
        );
      });
    },
  },
  {
    id: "sakura",
    name: "Sakura",
    category: "nature",
    text: "#c2185b",
    subtext: "#e05780",
    radius: 14,
    photo: {
      border: { color: "#ffffff", width: 6 },
      shadow: { color: "rgba(194,24,91,0.18)", blur: 16, y: 6 },
    },
    caption: { serif: true, italic: true, weight: 700 },
    tagline: "spring in bloom",
    drawBackground: (ctx, { w, h }) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#fff5f8");
      g.addColorStop(1, "#ffd6e2");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      petals(ctx, w, h, 91, Math.round((w * h) / 9000));
    },
    drawOverlay: (ctx, g) => {
      const a = g.cells[0];
      blossomBranch(ctx, -10, a.y + 70, a.x + a.w * 0.45, a.y - 10);
      const z = g.cells[g.cells.length - 1];
      blossom(ctx, z.x + z.w - 20, z.y + z.h - 20, 34);
      blossom(ctx, z.x + z.w - 70, z.y + z.h + 4, 24, "#ffd1dc");
      petals(ctx, g.w, g.h, 93, 14);
    },
  },
  {
    id: "summer",
    name: "Summer",
    category: "nature",
    text: "#ffffff",
    subtext: "#e0fbfc",
    radius: 16,
    photo: {
      border: { color: "#ffffff", width: 8 },
      shadow: { color: "rgba(0,80,120,0.25)", blur: 16, y: 6 },
    },
    caption: {
      italic: true,
      weight: 900,
      stroke: { color: "#0077b6", width: 6 },
    },
    tagline: "summer vibes",
    taglineColor: "#ffffff",
    drawBackground: (ctx, g) => {
      const { w, h, footerTop } = g;
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#48cae4");
      sky.addColorStop(0.7, "#ade8f4");
      sky.addColorStop(1, "#ffe8a3");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      waves(ctx, w, footerTop + 10, h, ["#90e0ef", "#48cae4", "#0096c7"]);
    },
    drawOverlay: (ctx, g) => {
      const a = g.cells[0];
      sun(ctx, a.x + a.w - 30, a.y + 20, 52);
      const z = g.cells[g.cells.length - 1];
      sunglasses(ctx, z.x + 90, z.y + z.h - 30, 120, -0.18);
    },
  },
  {
    id: "botanical",
    name: "Botanical",
    category: "nature",
    text: "#2d6a4f",
    subtext: "#52796f",
    radius: 6,
    photo: {
      border: { color: "#ffffff", width: 6 },
      shadow: { color: "rgba(27,67,50,0.2)", blur: 14, y: 5 },
    },
    caption: { serif: true, italic: true, weight: 700 },
    tagline: "grow wild",
    drawBackground: (ctx, g) => {
      const { w, h } = g;
      ctx.fillStyle = "#f3eee2";
      ctx.fillRect(0, 0, w, h);
      const rand = seeded(101);
      ctx.globalAlpha = 0.5;
      for (let y = 30; y < h; y += 110) {
        leafSpray(ctx, -10, y + rand() * 40, 0, 60, 200 + y);
        leafSpray(ctx, w + 10, y + rand() * 40, Math.PI, 60, 300 + y);
      }
      ctx.globalAlpha = 1;
    },
    drawOverlay: (ctx, g) => {
      const a = g.cells[0];
      leafSpray(ctx, a.x - 6, a.y - 6, Math.PI / 4, 90, 11);
      const z = g.cells[g.cells.length - 1];
      leafSpray(ctx, z.x + z.w + 6, z.y + z.h + 6, -Math.PI * 0.75, 90, 12);
    },
  },
  {
    id: "blush",
    name: "Blush",
    category: "cute",
    text: "#e0457b",
    subtext: "#c56b8c",
    radius: 22,
    drawBackground: (ctx, { w, h }) => {
      ctx.fillStyle = "#ffd9e3";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      const step = 38;
      for (let y = 0, row = 0; y < h + step; y += step, row++) {
        for (let x = row % 2 ? step / 2 : 0; x < w + step; x += step) {
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
  },
  {
    id: "dreamy",
    name: "Dreamy",
    category: "cute",
    text: "#ffffff",
    subtext: "rgba(255,255,255,0.85)",
    radius: 18,
    drawBackground: (ctx, { w, h }) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#fbc2eb");
      g.addColorStop(1, "#a6c1ee");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      sparkles(ctx, w, h, "rgba(255,255,255,0.75)");
    },
  },
  {
    id: "mint",
    name: "Mint",
    category: "cute",
    text: "#1d6b45",
    subtext: "#3f8a63",
    radius: 14,
    drawBackground: (ctx, { w, h }) => {
      const size = 40;
      for (let y = 0; y < h; y += size) {
        for (let x = 0; x < w; x += size) {
          ctx.fillStyle = (x / size + y / size) % 2 ? "#c3eed4" : "#e3f9ec";
          ctx.fillRect(x, y, size, size);
        }
      }
    },
  },
  {
    id: "classic",
    name: "Classic",
    category: "minimal",
    text: "#111111",
    subtext: "#7a7a7a",
    radius: 6,
    drawBackground: solid("#fafafa"),
  },
  {
    id: "noir",
    name: "Noir",
    category: "minimal",
    text: "#f5f5f5",
    subtext: "#8a8a99",
    radius: 6,
    drawBackground: solid("#0e0e12"),
  },
  {
    id: "film",
    name: "Film",
    category: "minimal",
    text: "#f3efe6",
    subtext: "#9b968c",
    radius: 2,
    drawBackground: (ctx, { w, h }) => {
      ctx.fillStyle = "#121212";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#f3efe6";
      for (let y = 16; y < h - 22; y += 46) {
        for (const x of [11, w - 25]) {
          ctx.beginPath();
          ctx.roundRect(x, y, 14, 22, 4);
          ctx.fill();
        }
      }
    },
  },
];

export function getFrame(id: FrameId): Frame {
  return FRAMES.find((f) => f.id === id) ?? FRAMES[0];
}

/** Christmas in December, Classic the rest of the year. */
export function seasonalDefaultFrame(): FrameId {
  return new Date().getMonth() === 11 ? "christmas" : "classic";
}
