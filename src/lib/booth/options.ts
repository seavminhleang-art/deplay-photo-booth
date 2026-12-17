export type LayoutId = "1-cut" | "3-cut" | "4-cut" | "4-grid" | "6-cut";

export type Layout = {
  id: LayoutId;
  name: string;
  description: string;
  shots: number;
  cols: number;
  rows: number;
};

export const LAYOUTS: Record<LayoutId, Layout> = {
  "1-cut": {
    id: "1-cut",
    name: "Single",
    description: "One photo, full frame",
    shots: 1,
    cols: 1,
    rows: 1,
  },
  "3-cut": {
    id: "3-cut",
    name: "3-Cut Strip",
    description: "Classic vertical strip",
    shots: 3,
    cols: 1,
    rows: 3,
  },
  "4-cut": {
    id: "4-cut",
    name: "4-Cut Strip",
    description: "The classic booth strip",
    shots: 4,
    cols: 1,
    rows: 4,
  },
  "4-grid": {
    id: "4-grid",
    name: "4-Cut Grid",
    description: "Two by two square",
    shots: 4,
    cols: 2,
    rows: 2,
  },
  "6-cut": {
    id: "6-cut",
    name: "6-Cut Grid",
    description: "Two columns, six poses",
    shots: 6,
    cols: 2,
    rows: 3,
  },
};

export type FilterId =
  | "none"
  | "mono"
  | "warm"
  | "cool"
  | "vivid"
  | "soft"
  | "vintage"
  | "dream"
  | "rose"
  | "film"
  | "golden";

export type FaceEffectId =
  | "none"
  | "glasses"
  | "sunglasses"
  | "hearts"
  | "stars"
  | "cat"
  | "bunny"
  | "clown"
  | "mustache"
  | "freckles";

export const FACE_EFFECTS: { id: FaceEffectId; name: string }[] = [
  { id: "none", name: "Off" },
  { id: "glasses", name: "Glasses" },
  { id: "sunglasses", name: "Shades" },
  { id: "hearts", name: "Hearts" },
  { id: "stars", name: "Stars" },
  { id: "cat", name: "Cat" },
  { id: "bunny", name: "Bunny" },
  { id: "clown", name: "Clown" },
  { id: "mustache", name: "Mustache" },
  { id: "freckles", name: "Freckles" },
];

export const FILTERS: { id: FilterId; name: string; css: string }[] = [
  { id: "none", name: "Natural", css: "none" },
  { id: "mono", name: "Mono", css: "grayscale(1) contrast(1.15)" },
  { id: "warm", name: "Warm", css: "sepia(0.3) saturate(1.3) contrast(1.05)" },
  {
    id: "cool",
    name: "Cool",
    css: "saturate(1.1) hue-rotate(-10deg) brightness(1.05)",
  },
  { id: "vivid", name: "Vivid", css: "saturate(1.6) contrast(1.1)" },
  {
    id: "soft",
    name: "Soft",
    css: "brightness(1.08) contrast(0.9) saturate(0.9)",
  },
  {
    id: "vintage",
    name: "Vintage",
    css: "sepia(0.45) contrast(0.92) saturate(0.8)",
  },
  {
    id: "dream",
    name: "Dream",
    css: "brightness(1.12) contrast(0.82) saturate(1.15)",
  },
  {
    id: "rose",
    name: "Rose",
    css: "sepia(0.12) saturate(1.25) hue-rotate(325deg)",
  },
  {
    id: "film",
    name: "Film",
    css: "contrast(1.2) saturate(0.72) brightness(0.94)",
  },
  {
    id: "golden",
    name: "Golden",
    css: "sepia(0.28) saturate(1.45) hue-rotate(-8deg) brightness(1.06)",
  },
];

export function filterCss(id: FilterId): string {
  return FILTERS.find((f) => f.id === id)?.css ?? "none";
}

export const TIMERS = [3, 5, 10] as const;
export type TimerSeconds = (typeof TIMERS)[number];
