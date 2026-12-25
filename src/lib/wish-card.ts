export type WishThemeId = "royal-gold" | "emerald" | "classic-red" | "snowy-winter" | "midnight";
export type WishFontId = "festive" | "script" | "classic" | "modern";
export type WishAlign = "left" | "center" | "right";
export type WishDecorationId = "stars" | "snowflakes" | "holly" | "none";
export type WishBorderId = "double" | "ornate" | "simple" | "none";

export interface WishTheme {
  id: WishThemeId;
  label: string;
  swatch: string;
  bg1: string;
  bg2: string;
  glow: string;
  fg: string;
  muted: string;
  accent: string;
  frame: string;
  frameSoft: string;
  decor: string;
  dark: boolean;
}

export interface WishFontConfig {
  id: WishFontId;
  label: string;
  css: string;
  previewSize: string;
  canvasScale: number;
  lineHeight: number;
}

export const WISH_THEMES: readonly WishTheme[] = [
  {
    id: "royal-gold",
    label: "Royal Gold",
    swatch: "linear-gradient(135deg, #8a5e18, #2a1805)",
    bg1: "#3d2608",
    bg2: "#120a02",
    glow: "rgba(255, 205, 94, 0.42)",
    fg: "#fff7e3",
    muted: "#f0d8a8",
    accent: "#ffd36a",
    frame: "rgba(255, 214, 120, 0.74)",
    frameSoft: "rgba(255, 214, 120, 0.3)",
    decor: "#ffd36a",
    dark: true,
  },
  {
    id: "emerald",
    label: "Emerald Christmas",
    swatch: "linear-gradient(135deg, #17805d, #041d15)",
    bg1: "#0f5a42",
    bg2: "#041d15",
    glow: "rgba(255, 214, 120, 0.26)",
    fg: "#f4fff8",
    muted: "#cdeeda",
    accent: "#ffe08a",
    frame: "rgba(255, 224, 138, 0.56)",
    frameSoft: "rgba(255, 224, 138, 0.22)",
    decor: "#ffe08a",
    dark: true,
  },
  {
    id: "classic-red",
    label: "Classic Red",
    swatch: "linear-gradient(135deg, #d7283b, #4e0811)",
    bg1: "#b0182a",
    bg2: "#4e0811",
    glow: "rgba(255, 205, 120, 0.28)",
    fg: "#fff7ea",
    muted: "#ffe3cf",
    accent: "#ffe4a3",
    frame: "rgba(255, 224, 163, 0.68)",
    frameSoft: "rgba(255, 224, 163, 0.28)",
    decor: "#ffe4a3",
    dark: true,
  },
  {
    id: "snowy-winter",
    label: "Snowy Winter",
    swatch: "linear-gradient(135deg, #f9fcff, #9cc5e3)",
    bg1: "#f9fcff",
    bg2: "#d8e8f6",
    glow: "rgba(255, 255, 255, 0.85)",
    fg: "#16324a",
    muted: "#365873",
    accent: "#1f6f96",
    frame: "rgba(31, 111, 150, 0.44)",
    frameSoft: "rgba(31, 111, 150, 0.18)",
    decor: "#2d7ca3",
    dark: false,
  },
  {
    id: "midnight",
    label: "Midnight Celebration",
    swatch: "linear-gradient(135deg, #2a4594, #040719)",
    bg1: "#14275e",
    bg2: "#040719",
    glow: "rgba(124, 164, 255, 0.35)",
    fg: "#f4f6ff",
    muted: "#c8d3f5",
    accent: "#ffd98a",
    frame: "rgba(255, 217, 138, 0.55)",
    frameSoft: "rgba(255, 217, 138, 0.22)",
    decor: "#ffd98a",
    dark: true,
  },
] as const;

export const WISH_FONTS: readonly WishFontConfig[] = [
  {
    id: "festive",
    label: "Festive",
    css: "var(--cw-font-display)",
    previewSize: "1.05rem",
    canvasScale: 1.04,
    lineHeight: 1.45,
  },
  {
    id: "script",
    label: "Elegant Script",
    css: "var(--cw-font-script)",
    previewSize: "1.24rem",
    canvasScale: 1.2,
    lineHeight: 1.42,
  },
  {
    id: "classic",
    label: "Classic Serif",
    css: "Georgia, 'Times New Roman', serif",
    previewSize: "1rem",
    canvasScale: 1,
    lineHeight: 1.62,
  },
  {
    id: "modern",
    label: "Soft Sans",
    css: "var(--cw-font-body)",
    previewSize: "0.97rem",
    canvasScale: 0.95,
    lineHeight: 1.68,
  },
] as const;

export const WISH_ALIGNS: ReadonlyArray<{ id: WishAlign; label: string }> = [
  { id: "left", label: "Left" },
  { id: "center", label: "Center" },
  { id: "right", label: "Right" },
];

export const WISH_DECORATIONS: ReadonlyArray<{ id: WishDecorationId; label: string }> = [
  { id: "stars", label: "Golden Stars" },
  { id: "snowflakes", label: "Snowflakes" },
  { id: "holly", label: "Holly & Berries" },
  { id: "none", label: "None" },
];

export const WISH_BORDERS: ReadonlyArray<{ id: WishBorderId; label: string }> = [
  { id: "double", label: "Classic Double" },
  { id: "ornate", label: "Ornate Gold" },
  { id: "simple", label: "Fine Line" },
  { id: "none", label: "No Border" },
];

export const DEFAULT_WISH_STYLE = {
  theme: "emerald",
  font: "festive",
  align: "center",
  decoration: "stars",
  border: "double",
} as const satisfies {
  theme: WishThemeId;
  font: WishFontId;
  align: WishAlign;
  decoration: WishDecorationId;
  border: WishBorderId;
};

export function isWishThemeId(value: unknown): value is WishThemeId {
  return WISH_THEMES.some((theme) => theme.id === value);
}

export function isWishFontId(value: unknown): value is WishFontId {
  return WISH_FONTS.some((font) => font.id === value);
}

export function isWishAlign(value: unknown): value is WishAlign {
  return value === "left" || value === "center" || value === "right";
}

export function isWishDecorationId(value: unknown): value is WishDecorationId {
  return value === "stars" || value === "snowflakes" || value === "holly" || value === "none";
}

export function isWishBorderId(value: unknown): value is WishBorderId {
  return value === "double" || value === "ornate" || value === "simple" || value === "none";
}

export function getWishTheme(id: WishThemeId): WishTheme {
  return WISH_THEMES.find((theme) => theme.id === id) ?? WISH_THEMES[0];
}

export function getWishFont(id: WishFontId): WishFontConfig {
  return WISH_FONTS.find((font) => font.id === id) ?? WISH_FONTS[0];
}
