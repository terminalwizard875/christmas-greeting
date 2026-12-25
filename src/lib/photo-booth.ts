export const PHOTO_BOOTH_WIDTH = 1080;
export const PHOTO_BOOTH_HEIGHT = 1350;
export const PHOTO_EXPORT_SCALE = 2;
export const PHOTO_PREVIEW_WIDTH = 720;
export const PHOTO_PREVIEW_HEIGHT = 900;
export const PHOTO_MAX_BYTES = 20 * 1024 * 1024;
export const PHOTO_MAX_SOURCE_SIDE = 3000;
export const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";
export const PHOTO_CAPTION_MAX = 120;

export const CAPTION_MIN_SIZE = 28;
export const CAPTION_MAX_SIZE = 190;
export const CAPTION_MAX_WIDTH = 840;
export const CAPTION_X_MIN = 40;
export const CAPTION_X_MAX = PHOTO_BOOTH_WIDTH - 40;
export const CAPTION_Y_MIN = 70;
export const CAPTION_Y_MAX = PHOTO_BOOTH_HEIGHT - 70;

export const STICKER_MIN_SIZE = 72;
export const STICKER_MAX_SIZE = 600;
export const STICKER_DEFAULT_SIZE = 180;
export const HISTORY_LIMIT = 50;

export type PhotoBoothFrameId =
  | "royal-gold"
  | "classic-red"
  | "emerald-pine"
  | "snowy-winter"
  | "golden-stars"
  | "candy-cane"
  | "christmas-lights"
  | "minimal-festive";

export type StickerKind =
  | "snowflake"
  | "tree"
  | "star"
  | "gift"
  | "bell"
  | "candy-cane"
  | "ornament"
  | "ribbon"
  | "santa-hat"
  | "reindeer";

export type CaptionFontId = "festive" | "script" | "classic" | "modern";
export type CaptionAlign = "left" | "center" | "right";
export type PhotoMime = "image/jpeg" | "image/png" | "image/webp";

export interface PhotoFrameOption {
  id: PhotoBoothFrameId;
  label: string;
  description: string;
}

export interface StickerOption {
  id: StickerKind;
  label: string;
}

export interface CaptionFontConfig {
  id: CaptionFontId;
  label: string;
  css: string;
  fallback: string;
  weight: number;
}

export interface CaptionState {
  text: string;
  fontId: CaptionFontId;
  color: string;
  size: number;
  align: CaptionAlign;
  x: number;
  y: number;
  shadow: boolean;
}

export interface Sticker {
  id: string;
  kind: StickerKind;
  x: number;
  y: number;
  size: number;
  rotation: number;
}

export interface PhotoBoothDoc {
  frameId: PhotoBoothFrameId;
  stickers: Sticker[];
  caption: CaptionState;
}

export interface DrawablePhoto {
  source: CanvasImageSource;
  sourceWidth: number;
  sourceHeight: number;
}

export interface LoadedPhoto extends DrawablePhoto {
  name: string;
  width: number;
  height: number;
  mime: PhotoMime;
  bytes: number;
  close?: () => void;
}

export const PHOTO_FRAMES: readonly PhotoFrameOption[] = [
  {
    id: "royal-gold",
    label: "Royal Gold",
    description: "Deep gold banding with ornate corner flourishes",
  },
  {
    id: "classic-red",
    label: "Classic Christmas Red",
    description: "Rich red frame with cream pinstripes and holly",
  },
  {
    id: "emerald-pine",
    label: "Emerald Pine",
    description: "Evergreen frame with gilded lines and pine sprigs",
  },
  {
    id: "snowy-winter",
    label: "Snowy Winter",
    description: "Frosted white frame with snowdrifts and flakes",
  },
  {
    id: "golden-stars",
    label: "Golden Stars",
    description: "Dark gold-trimmed frame scattered with stars",
  },
  {
    id: "candy-cane",
    label: "Candy Cane",
    description: "Peppermint stripes and swirl candies in the corners",
  },
  {
    id: "christmas-lights",
    label: "Christmas Lights",
    description: "Warm glowing bulbs strung along the frame",
  },
  {
    id: "minimal-festive",
    label: "Minimal Festive",
    description: "Fine cream lines and tiny festive accents",
  },
];

export const STICKER_OPTIONS: readonly StickerOption[] = [
  { id: "snowflake", label: "Snowflake" },
  { id: "tree", label: "Christmas Tree" },
  { id: "star", label: "Star" },
  { id: "gift", label: "Gift Box" },
  { id: "bell", label: "Bell" },
  { id: "candy-cane", label: "Candy Cane" },
  { id: "ornament", label: "Ornament" },
  { id: "ribbon", label: "Festive Ribbon" },
  { id: "santa-hat", label: "Santa Hat" },
  { id: "reindeer", label: "Reindeer" },
];

export const CAPTION_FONTS: readonly CaptionFontConfig[] = [
  {
    id: "festive",
    label: "Festive",
    css: 'var(--cw-font-display), "Mountains of Christmas", Georgia, serif',
    fallback: '"Mountains of Christmas", Georgia, serif',
    weight: 700,
  },
  {
    id: "script",
    label: "Elegant Script",
    css: 'var(--cw-font-script), "Great Vibes", "Segoe Script", cursive',
    fallback: '"Great Vibes", "Segoe Script", cursive',
    weight: 400,
  },
  {
    id: "classic",
    label: "Classic Serif",
    css: 'Georgia, "Times New Roman", serif',
    fallback: 'Georgia, "Times New Roman", serif',
    weight: 700,
  },
  {
    id: "modern",
    label: "Cozy Sans",
    css: "var(--cw-font-body), Nunito, ui-sans-serif, system-ui, sans-serif",
    fallback: "Nunito, ui-sans-serif, system-ui, sans-serif",
    weight: 800,
  },
];

export const CAPTION_ALIGNS: readonly { id: CaptionAlign; label: string }[] = [
  { id: "left", label: "Left" },
  { id: "center", label: "Center" },
  { id: "right", label: "Right" },
];

export const CAPTION_COLORS: readonly { label: string; value: string }[] = [
  { label: "Cream", value: "#fff7e9" },
  { label: "Gold", value: "#ffd36a" },
  { label: "Snow White", value: "#ffffff" },
  { label: "Berry Red", value: "#ff6b78" },
  { label: "Pine Mint", value: "#a7f3d0" },
  { label: "Midnight Ink", value: "#1d2a44" },
];

export const CAPTION_PRESETS: readonly string[] = [
  "Merry Christmas!",
  "Season's Greetings!",
  "Let It Snow!",
  "Warm Wishes!",
];

export const PHOTO_MIME_LABELS: Record<PhotoMime, string> = {
  "image/jpeg": "JPEG",
  "image/png": "PNG",
  "image/webp": "WebP",
};

export const DEFAULT_FRAME_ID: PhotoBoothFrameId = "royal-gold";

export const DEFAULT_CAPTION: Readonly<CaptionState> = {
  text: "Merry Christmas!",
  fontId: "festive",
  color: "#fff7e9",
  size: 96,
  align: "center",
  x: PHOTO_BOOTH_WIDTH / 2,
  y: 1100,
  shadow: true,
};

const STICKER_SLOTS: readonly { x: number; y: number }[] = [
  { x: 540, y: 520 },
  { x: 720, y: 600 },
  { x: 360, y: 610 },
  { x: 750, y: 350 },
  { x: 330, y: 350 },
  { x: 650, y: 800 },
  { x: 430, y: 790 },
  { x: 540, y: 320 },
];

const STICKER_ROTATIONS: readonly number[] = [0, -8, 7, -5, 9, -6, 5, -10];

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function createDefaultDoc(): PhotoBoothDoc {
  return {
    frameId: DEFAULT_FRAME_ID,
    stickers: [],
    caption: { ...DEFAULT_CAPTION },
  };
}

export function isPhotoFrameId(value: string): value is PhotoBoothFrameId {
  return PHOTO_FRAMES.some((frame) => frame.id === value);
}

export function getCaptionFont(id: CaptionFontId): CaptionFontConfig {
  return CAPTION_FONTS.find((font) => font.id === id) ?? CAPTION_FONTS[0];
}

export function getStickerOption(id: StickerKind): StickerOption {
  return STICKER_OPTIONS.find((option) => option.id === id) ?? STICKER_OPTIONS[0];
}

export function normalizeRotation(degrees: number): number {
  if (!Number.isFinite(degrees)) return 0;
  let value = degrees % 360;
  if (value > 180) value -= 360;
  if (value <= -180) value += 360;
  return value;
}

export function createSticker(kind: StickerKind, id: string, index: number): Sticker {
  const safeIndex = Number.isFinite(index) ? Math.max(0, Math.floor(index)) : 0;
  const slot = STICKER_SLOTS[safeIndex % STICKER_SLOTS.length];
  const ring = Math.floor(safeIndex / STICKER_SLOTS.length);
  const shift = ring === 0 ? 0 : (ring % 2 === 1 ? -1 : 1) * Math.min(140, ring * 28);
  return {
    id,
    kind,
    x: clamp(slot.x + shift, 120, PHOTO_BOOTH_WIDTH - 120),
    y: clamp(slot.y + shift * 0.6, 140, PHOTO_BOOTH_HEIGHT - 260),
    size: STICKER_DEFAULT_SIZE,
    rotation: STICKER_ROTATIONS[safeIndex % STICKER_ROTATIONS.length] ?? 0,
  };
}

export function applyStickerPatch(sticker: Sticker, patch: Partial<Sticker>): Sticker {
  const next = { ...sticker, ...patch };
  return {
    ...next,
    x: clamp(Number.isFinite(next.x) ? next.x : sticker.x, 0, PHOTO_BOOTH_WIDTH),
    y: clamp(Number.isFinite(next.y) ? next.y : sticker.y, 0, PHOTO_BOOTH_HEIGHT),
    size: clamp(Number.isFinite(next.size) ? next.size : sticker.size, STICKER_MIN_SIZE, STICKER_MAX_SIZE),
    rotation: normalizeRotation(Number.isFinite(next.rotation) ? next.rotation : sticker.rotation),
  };
}

export function applyCaptionPatch(caption: CaptionState, patch: Partial<CaptionState>): CaptionState {
  const next = { ...caption, ...patch };
  return {
    ...next,
    text: next.text.slice(0, PHOTO_CAPTION_MAX),
    fontId: CAPTION_FONTS.some((font) => font.id === next.fontId) ? next.fontId : caption.fontId,
    color: normalizeColor(next.color, caption.color),
    size: clamp(Number.isFinite(next.size) ? next.size : caption.size, CAPTION_MIN_SIZE, CAPTION_MAX_SIZE),
    align: CAPTION_ALIGNS.some((align) => align.id === next.align) ? next.align : caption.align,
    x: clamp(Number.isFinite(next.x) ? next.x : caption.x, CAPTION_X_MIN, CAPTION_X_MAX),
    y: clamp(Number.isFinite(next.y) ? next.y : caption.y, CAPTION_Y_MIN, CAPTION_Y_MAX),
  };
}

function normalizeColor(value: string, fallback: string): string {
  const clean = value.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(clean)) return clean;
  if (/^#[0-9a-f]{3}$/.test(clean)) {
    return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`;
  }
  return fallback;
}

const MIME_BY_EXTENSION: Record<string, PhotoMime> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export function normalizePhotoMime(type: string, fileName: string): PhotoMime | null {
  const mime = type.trim().toLowerCase();
  if (mime === "image/jpeg" || mime === "image/jpg" || mime === "image/pjpeg") return "image/jpeg";
  if (mime === "image/png") return "image/png";
  if (mime === "image/webp") return "image/webp";
  if (mime && mime !== "application/octet-stream") return null;
  const extension = fileName.trim().toLowerCase().split(".").pop() ?? "";
  return MIME_BY_EXTENSION[extension] ?? null;
}

export type PhotoFileValidation = { ok: true; mime: PhotoMime } | { ok: false; error: string };

export function validatePhotoFile(file: { name: string; type: string; size: number }): PhotoFileValidation {
  const mime = normalizePhotoMime(file.type, file.name);
  if (!mime) {
    return { ok: false, error: "That file type isn't supported. Please choose a JPEG, PNG, or WebP photo." };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { ok: false, error: "That photo file looks empty. Please choose another image." };
  }
  if (file.size > PHOTO_MAX_BYTES) {
    return {
      ok: false,
      error: `That photo is ${formatFileSize(file.size)}. Please choose one under ${formatFileSize(PHOTO_MAX_BYTES)}.`,
    };
  }
  return { ok: true, mime };
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${Math.max(1, Math.round(bytes))} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  const megabytes = bytes / (1024 * 1024);
  const rounded = megabytes >= 100 ? megabytes.toFixed(0) : megabytes.toFixed(1);
  return `${rounded.replace(/\.0$/, "")} MB`;
}

export function buildPhotoFileName(name: string): string {
  const base = (name || "").trim().replace(/\.[^.]+$/, "");
  const slug = base
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 32)
    .replace(/-+$/g, "");
  return `christmas-photo-${slug || "studio"}.png`;
}
