import type { GeneratedWish } from "./wish";
import {
  getWishFont,
  getWishTheme,
  type WishAlign,
  type WishBorderId,
  type WishDecorationId,
  type WishFontConfig,
  type WishFontId,
  type WishTheme,
  type WishThemeId,
} from "./wish-card";

export const WISH_CANVAS_WIDTH = 1080;
export const WISH_CANVAS_HEIGHT = 1440;
export const WISH_EXPORT_SCALE = 2;

const CONTENT_X = 150;
const CONTENT_WIDTH = WISH_CANVAS_WIDTH - CONTENT_X * 2;
const CONTENT_TOP = 185;
const CONTENT_BOTTOM = 1265;
const CONTENT_AVAILABLE = CONTENT_BOTTOM - CONTENT_TOP;

export interface WishCanvasOptions {
  theme: WishThemeId;
  font: WishFontId;
  align: WishAlign;
  decoration: WishDecorationId;
  border: WishBorderId;
}

export type TextMeasure = (text: string) => number;

export function wrapTextLines(text: string, maxWidth: number, measure: TextMeasure): string[] {
  const safeWidth = Math.max(1, maxWidth);
  const lines: string[] = [];
  const paragraphs = text.replace(/\r\n?/g, "\n").split("\n");

  for (const rawParagraph of paragraphs) {
    const paragraph = rawParagraph.trim();
    if (!paragraph) {
      lines.push("");
      continue;
    }

    const words = paragraph.split(/\s+/);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (measure(candidate) <= safeWidth) {
        current = candidate;
        continue;
      }
      if (current) {
        lines.push(current);
        current = "";
      }
      if (measure(word) <= safeWidth) {
        current = word;
        continue;
      }
      let chunk = "";
      for (const character of Array.from(word)) {
        const next = chunk + character;
        if (chunk && measure(next) > safeWidth) {
          lines.push(chunk);
          chunk = character;
        } else {
          chunk = next;
        }
      }
      current = chunk;
    }
    if (current) lines.push(current);
  }

  return lines.length > 0 ? lines : [""];
}

export function buildWishFileName(recipient: string): string {
  const slug = recipient
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return `christmas-wish-${slug || "friend"}.png`;
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Could not create the PNG image."));
      }, "image/png");
    } catch (error) {
      reject(error instanceof Error ? error : new Error("Could not create the PNG image."));
    }
  });
}

const FONT_FALLBACKS: Record<WishFontId, string> = {
  festive: '"Mountains of Christmas", Georgia, serif',
  script: '"Great Vibes", "Segoe Script", cursive',
  classic: "Georgia, 'Times New Roman', serif",
  modern: "Nunito, ui-sans-serif, system-ui, sans-serif",
};

const BODY_FALLBACK = 'Nunito, ui-sans-serif, system-ui, sans-serif';

function resolveFontFamily(cssFontFamily: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  const host = document.querySelector(".cw-root") ?? document.body;
  if (!host) return fallback;
  const probe = document.createElement("span");
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  probe.style.pointerEvents = "none";
  probe.style.fontFamily = cssFontFamily;
  host.appendChild(probe);
  const resolved = window.getComputedStyle(probe).fontFamily.trim();
  probe.remove();
  if (!resolved || resolved.includes("var(")) return fallback;
  return resolved;
}

function primaryFontFamily(stack: string): string {
  return stack.split(",")[0]?.trim() || stack;
}

async function ensureFontLoaded(family: string, sample: string): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  const primary = primaryFontFamily(family);
  const weights = [400, 500, 700];
  const load = (weight: number, target: string) =>
    document.fonts.load(`${weight} 48px ${target}`, sample).catch(() => [] as FontFace[]);

  // Load the primary family by itself first: passing the full stack can resolve
  // against Next's metric fallback before the real webfont has downloaded.
  await Promise.all(weights.map((weight) => load(weight, primary)));
  await Promise.all(weights.map((weight) => load(weight, family)));
  try {
    await document.fonts.ready;
  } catch {
    // The browser will fall back to the next family in the stack.
  }
  if (!document.fonts.check(`400 48px ${primary}`, sample)) {
    await Promise.all(weights.map((weight) => load(weight, primary)));
    try {
      await document.fonts.ready;
    } catch {
      // The browser will fall back to the next family in the stack.
    }
  }
}

interface TextBlock {
  lines: string[];
  font: string;
  lineHeightPx: number;
  color: string;
  align: WishAlign;
}

type LayoutEntry =
  | {
      kind: "tracked";
      height: number;
      gapAfter: number;
      text: string;
      font: string;
      size: number;
      spacing: number;
      color: string;
      alpha: number;
    }
  | { kind: "divider"; height: number; gapAfter: number }
  | { kind: "text"; height: number; gapAfter: number; block: TextBlock };

function layoutWish(
  ctx: CanvasRenderingContext2D,
  wish: GeneratedWish,
  family: string,
  bodyFamily: string,
  fontConfig: WishFontConfig,
  theme: WishTheme,
  align: WishAlign,
  fit: number,
): LayoutEntry[] {
  const sizeScale = fontConfig.canvasScale * fit;
  const entries: LayoutEntry[] = [];

  const kickerSize = Math.max(16, 22 * Math.max(fit, 0.72));
  entries.push({
    kind: "tracked",
    height: kickerSize * 1.25,
    gapAfter: 18 * fit,
    text: "A CHRISTMAS WISH",
    font: `700 ${kickerSize}px ${bodyFamily}`,
    size: kickerSize,
    spacing: 6 * Math.max(fit, 0.72),
    color: theme.accent,
    alpha: 1,
  });

  entries.push({ kind: "divider", height: 34 * fit, gapAfter: 22 * fit });

  const addText = (
    text: string,
    weight: number,
    baseSize: number,
    lineHeightRatio: number,
    color: string,
    gapAfter: number,
  ) => {
    const fontSize = Math.max(10, baseSize * sizeScale);
    const font = `${weight} ${fontSize.toFixed(1)}px ${family}`;
    ctx.font = font;
    const lines = wrapTextLines(text, CONTENT_WIDTH, (sample) => ctx.measureText(sample).width);
    const lineHeightPx = fontSize * lineHeightRatio;
    entries.push({
      kind: "text",
      height: lines.length * lineHeightPx,
      gapAfter: gapAfter * fit,
      block: { lines, font, lineHeightPx, color, align },
    });
  };

  addText(wish.salutation, 700, 56, 1.16, theme.fg, 22);
  addText(wish.intro, 400, 31, fontConfig.lineHeight, theme.muted, 22);
  addText(wish.body, 500, 38, fontConfig.lineHeight, theme.fg, 24);
  addText(wish.closing, 400, 31, fontConfig.lineHeight, theme.muted, 28);
  addText(wish.signoff, 700, 42, 1.22, theme.accent, 34);

  const brandSize = Math.max(14, 18 * Math.max(fit, 0.72));
  entries.push({
    kind: "tracked",
    height: brandSize * 1.3,
    gapAfter: 0,
    text: "CHRISTMAS GREETING",
    font: `700 ${brandSize}px ${bodyFamily}`,
    size: brandSize,
    spacing: 4 * Math.max(fit, 0.72),
    color: theme.muted,
    alpha: 0.78,
  });

  return entries;
}

function totalHeight(entries: LayoutEntry[]): number {
  return entries.reduce((sum, entry) => sum + entry.height + entry.gapAfter, 0);
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

const DUST = Array.from({ length: 44 }, (_, index) => {
  const random = (salt: number) => {
    const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
    return value - Math.floor(value);
  };
  return {
    x: random(1) * WISH_CANVAS_WIDTH,
    y: random(2) * WISH_CANVAS_HEIGHT,
    radius: 1.1 + random(3) * 2.2,
    alpha: 0.12 + random(4) * 0.3,
  };
});

function drawBackground(ctx: CanvasRenderingContext2D, theme: WishTheme) {
  const width = WISH_CANVAS_WIDTH;
  const height = WISH_CANVAS_HEIGHT;
  ctx.save();

  const base = ctx.createLinearGradient(0, 0, width, height);
  base.addColorStop(0, theme.bg1);
  base.addColorStop(1, theme.bg2);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, WISH_CANVAS_WIDTH, WISH_CANVAS_HEIGHT);

  const topGlow = ctx.createRadialGradient(
    WISH_CANVAS_WIDTH * 0.5,
    WISH_CANVAS_HEIGHT * 0.08,
    0,
    WISH_CANVAS_WIDTH * 0.5,
    WISH_CANVAS_HEIGHT * 0.08,
    WISH_CANVAS_HEIGHT * 0.72,
  );
  topGlow.addColorStop(0, theme.glow);
  topGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, WISH_CANVAS_WIDTH, WISH_CANVAS_HEIGHT);

  const bottomGlow = ctx.createRadialGradient(
    WISH_CANVAS_WIDTH * 0.86,
    WISH_CANVAS_HEIGHT * 0.94,
    0,
    WISH_CANVAS_WIDTH * 0.86,
    WISH_CANVAS_HEIGHT * 0.94,
    WISH_CANVAS_HEIGHT * 0.55,
  );
  bottomGlow.addColorStop(0, theme.frameSoft);
  bottomGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, 0, WISH_CANVAS_WIDTH, WISH_CANVAS_HEIGHT);

  for (const dot of DUST) {
    ctx.globalAlpha = dot.alpha * (theme.dark ? 1 : 0.7);
    ctx.fillStyle = theme.decor;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const vignette = ctx.createRadialGradient(
    WISH_CANVAS_WIDTH / 2,
    WISH_CANVAS_HEIGHT / 2,
    WISH_CANVAS_WIDTH * 0.42,
    WISH_CANVAS_WIDTH / 2,
    WISH_CANVAS_HEIGHT / 2,
    Math.max(WISH_CANVAS_WIDTH, WISH_CANVAS_HEIGHT) * 0.72,
  );
  vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
  vignette.addColorStop(1, theme.dark ? "rgba(0, 0, 0, 0.34)" : "rgba(22, 50, 74, 0.13)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WISH_CANVAS_WIDTH, WISH_CANVAS_HEIGHT);
  ctx.restore();
}

function drawSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  const inner = radius * 0.18;
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.quadraticCurveTo(inner, -inner, radius, 0);
  ctx.quadraticCurveTo(inner, inner, 0, radius);
  ctx.quadraticCurveTo(-inner, inner, -radius, 0);
  ctx.quadraticCurveTo(-inner, -inner, 0, -radius);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerRadius: number,
  innerRadius: number,
  rotation: number,
  color: string,
  alpha: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const radius = point % 2 === 0 ? outerRadius : innerRadius;
    const angle = (Math.PI / 5) * point - Math.PI / 2;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (point === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSnowflake(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.4, radius * 0.085);
  ctx.lineCap = "round";
  for (let arm = 0; arm < 6; arm += 1) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    ctx.stroke();
    for (const [position, length] of [
      [0.55, radius * 0.28],
      [0.8, radius * 0.18],
    ] as const) {
      const branchY = -radius * position;
      ctx.beginPath();
      ctx.moveTo(0, branchY);
      ctx.lineTo(-length * 0.82, branchY - length * 0.62);
      ctx.moveTo(0, branchY);
      ctx.lineTo(length * 0.82, branchY - length * 0.62);
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLeaf(
  ctx: CanvasRenderingContext2D,
  length: number,
  width: number,
  angle: number,
  fill: string,
  vein: string,
) {
  ctx.save();
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(length * 0.28, -width, length * 0.78, -width * 0.85, length, 0);
  ctx.bezierCurveTo(length * 0.78, width * 0.85, length * 0.28, width, 0, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = vein;
  ctx.globalAlpha *= 0.6;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.lineTo(length * 0.86, 0);
  ctx.moveTo(length * 0.34, 0);
  ctx.lineTo(length * 0.5, -width * 0.36);
  ctx.moveTo(length * 0.34, 0);
  ctx.lineTo(length * 0.5, width * 0.36);
  ctx.moveTo(length * 0.62, 0);
  ctx.lineTo(length * 0.75, -width * 0.28);
  ctx.moveTo(length * 0.62, 0);
  ctx.lineTo(length * 0.75, width * 0.28);
  ctx.stroke();
  ctx.restore();
}

function drawBerry(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  const gradient = ctx.createRadialGradient(x - radius * 0.32, y - radius * 0.36, radius * 0.1, x, y, radius);
  gradient.addColorStop(0, "#ffb3bb");
  gradient.addColorStop(0.42, color);
  gradient.addColorStop(1, "#7d0d1b");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawHollyCluster(ctx: CanvasRenderingContext2D, x: number, y: number, rotation: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  drawLeaf(ctx, 54, 19, -0.62, "#2f9a68", "#a7e6c4");
  drawLeaf(ctx, 60, 20, 0.02, "#1f7a52", "#8ad3ac");
  drawLeaf(ctx, 52, 18, 0.64, "#2b8f60", "#a3e4c1");
  drawBerry(ctx, -4, 8, 8, "#e6394b");
  drawBerry(ctx, 10, 12, 8, "#c92034");
  drawBerry(ctx, 2, 22, 7.5, "#f05a69");
  ctx.restore();
}

function drawBorder(ctx: CanvasRenderingContext2D, theme: WishTheme, border: WishBorderId) {
  if (border === "none") return;
  ctx.save();
  ctx.strokeStyle = theme.frame;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (border === "simple") {
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, 46, 46, WISH_CANVAS_WIDTH - 92, WISH_CANVAS_HEIGHT - 92, 40);
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.lineWidth = 3.2;
  roundRectPath(ctx, 44, 44, WISH_CANVAS_WIDTH - 88, WISH_CANVAS_HEIGHT - 88, 44);
  ctx.stroke();

  ctx.strokeStyle = theme.frameSoft;
  ctx.lineWidth = 1.4;
  roundRectPath(ctx, 64, 64, WISH_CANVAS_WIDTH - 128, WISH_CANVAS_HEIGHT - 128, 32);
  ctx.stroke();

  if (border === "ornate") {
    for (const [x, y] of [
      [82, 82],
      [WISH_CANVAS_WIDTH - 82, 82],
      [82, WISH_CANVAS_HEIGHT - 82],
      [WISH_CANVAS_WIDTH - 82, WISH_CANVAS_HEIGHT - 82],
    ] as const) {
      drawSparkle(ctx, x, y, 11, theme.accent, 0.95);
    }
  }
  ctx.restore();
}

const STAR_POSITIONS = [
  { x: 98, y: 126, size: 25, alpha: 0.9, rotation: 0.1 },
  { x: 968, y: 108, size: 18, alpha: 0.8, rotation: 0.4 },
  { x: 1002, y: 312, size: 11, alpha: 0.7, rotation: 0.2 },
  { x: 78, y: 438, size: 12, alpha: 0.68, rotation: 0.5 },
  { x: 1002, y: 694, size: 14, alpha: 0.62, rotation: 0.1 },
  { x: 80, y: 934, size: 15, alpha: 0.72, rotation: 0.3 },
  { x: 966, y: 1112, size: 12, alpha: 0.68, rotation: 0.6 },
  { x: 116, y: 1270, size: 21, alpha: 0.86, rotation: 0.2 },
  { x: 356, y: 98, size: 10, alpha: 0.6, rotation: 0.4 },
  { x: 762, y: 1322, size: 11, alpha: 0.6, rotation: 0.1 },
  { x: 1014, y: 900, size: 8, alpha: 0.55, rotation: 0.5 },
  { x: 66, y: 1100, size: 8, alpha: 0.55, rotation: 0.2 },
];

const SNOWFLAKE_POSITIONS = [
  { x: 106, y: 122, radius: 25, alpha: 0.72 },
  { x: 978, y: 142, radius: 17, alpha: 0.58 },
  { x: 1010, y: 472, radius: 13, alpha: 0.5 },
  { x: 70, y: 642, radius: 15, alpha: 0.54 },
  { x: 1000, y: 980, radius: 20, alpha: 0.58 },
  { x: 102, y: 1218, radius: 22, alpha: 0.62 },
  { x: 420, y: 104, radius: 9, alpha: 0.46 },
  { x: 704, y: 1326, radius: 10, alpha: 0.46 },
];

function drawDecorations(
  ctx: CanvasRenderingContext2D,
  theme: WishTheme,
  decoration: WishDecorationId,
) {
  if (decoration === "none") return;
  if (decoration === "stars") {
    for (const star of STAR_POSITIONS) {
      drawStar(ctx, star.x, star.y, star.size, star.size * 0.42, star.rotation, theme.decor, star.alpha);
    }
    for (const [x, y, radius] of [
      [146, 232, 6],
      [934, 258, 5],
      [92, 760, 6],
      [988, 836, 5],
      [176, 1152, 5],
      [906, 1228, 6],
    ] as const) {
      drawSparkle(ctx, x, y, radius, theme.accent, 0.75);
    }
    return;
  }
  if (decoration === "snowflakes") {
    for (const flake of SNOWFLAKE_POSITIONS) {
      drawSnowflake(ctx, flake.x, flake.y, flake.radius, theme.decor, flake.alpha);
    }
    return;
  }
  drawHollyCluster(ctx, 92, 128, 0);
  drawHollyCluster(ctx, WISH_CANVAS_WIDTH - 92, WISH_CANVAS_HEIGHT - 128, Math.PI);
}

function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  top: number,
  spacing: number,
  align: WishAlign,
) {
  const characters = Array.from(text);
  const widths = characters.map((character) => ctx.measureText(character).width);
  const total = widths.reduce((sum, width) => sum + width, 0) + spacing * Math.max(0, characters.length - 1);
  const startX =
    align === "left"
      ? CONTENT_X
      : align === "right"
        ? CONTENT_X + CONTENT_WIDTH - total
        : CONTENT_X + (CONTENT_WIDTH - total) / 2;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  let cursor = startX;
  characters.forEach((character, index) => {
    ctx.fillText(character, cursor, top);
    cursor += widths[index] + spacing;
  });
}

function drawDivider(ctx: CanvasRenderingContext2D, theme: WishTheme, align: WishAlign, top: number, height: number) {
  const centerY = top + height / 2;
  const half = 118;
  const gap = 18;
  const centerX =
    align === "left"
      ? CONTENT_X + half
      : align === "right"
        ? CONTENT_X + CONTENT_WIDTH - half
        : CONTENT_X + CONTENT_WIDTH / 2;

  ctx.save();
  ctx.strokeStyle = theme.frame;
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(centerX - half, centerY);
  ctx.lineTo(centerX - gap, centerY);
  ctx.moveTo(centerX + gap, centerY);
  ctx.lineTo(centerX + half, centerY);
  ctx.stroke();
  drawSparkle(ctx, centerX, centerY, 8, theme.accent, 1);
  ctx.fillStyle = theme.frame;
  for (const dotX of [centerX - half, centerX + half]) {
    ctx.beginPath();
    ctx.arc(dotX, centerY, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTextBlock(ctx: CanvasRenderingContext2D, block: TextBlock, top: number) {
  ctx.save();
  ctx.font = block.font;
  ctx.fillStyle = block.color;
  ctx.textBaseline = "top";
  ctx.textAlign = block.align === "left" ? "left" : block.align === "right" ? "right" : "center";
  const x =
    block.align === "left"
      ? CONTENT_X
      : block.align === "right"
        ? CONTENT_X + CONTENT_WIDTH
        : CONTENT_X + CONTENT_WIDTH / 2;

  let cursorY = top;
  for (const line of block.lines) {
    if (line) ctx.fillText(line, x, cursorY);
    cursorY += block.lineHeightPx;
  }
  ctx.restore();
}

export async function renderWishPoster(
  wish: GeneratedWish,
  options: WishCanvasOptions,
): Promise<HTMLCanvasElement> {
  const theme = getWishTheme(options.theme);
  const fontConfig = getWishFont(options.font);
  const family = resolveFontFamily(fontConfig.css, FONT_FALLBACKS[fontConfig.id]);
  const bodyFamily = resolveFontFamily("var(--cw-font-body)", BODY_FALLBACK);

  const sample = [wish.salutation, wish.intro, wish.body, wish.closing, wish.signoff].join(" ");
  await Promise.all([ensureFontLoaded(family, sample), ensureFontLoaded(bodyFamily, "A CHRISTMAS WISH")]);

  const canvas = document.createElement("canvas");
  canvas.width = WISH_CANVAS_WIDTH * WISH_EXPORT_SCALE;
  canvas.height = WISH_CANVAS_HEIGHT * WISH_EXPORT_SCALE;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", `Christmas wish card${wish.recipient ? ` for ${wish.recipient}` : ""}`);

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser could not prepare the image canvas.");

  ctx.scale(WISH_EXPORT_SCALE, WISH_EXPORT_SCALE);
  drawBackground(ctx, theme);
  drawBorder(ctx, theme, options.border);
  drawDecorations(ctx, theme, options.decoration);

  let fit = 1;
  let entries = layoutWish(ctx, wish, family, bodyFamily, fontConfig, theme, options.align, fit);
  let guard = 0;
  while (totalHeight(entries) > CONTENT_AVAILABLE && fit > 0.4 && guard < 24) {
    fit = Math.max(0.4, Number((fit - 0.05).toFixed(2)));
    entries = layoutWish(ctx, wish, family, bodyFamily, fontConfig, theme, options.align, fit);
    guard += 1;
  }

  const contentHeight = totalHeight(entries);
  let cursorY = CONTENT_TOP + Math.max(0, (CONTENT_AVAILABLE - contentHeight) / 2);

  for (const entry of entries) {
    if (entry.kind === "divider") {
      drawDivider(ctx, theme, options.align, cursorY, entry.height);
    } else if (entry.kind === "tracked") {
      ctx.save();
      ctx.font = entry.font;
      ctx.fillStyle = entry.color;
      ctx.globalAlpha = entry.alpha;
      drawSpacedText(ctx, entry.text, cursorY, entry.spacing, options.align);
      ctx.restore();
    } else {
      drawTextBlock(ctx, entry.block, cursorY);
    }
    cursorY += entry.height + entry.gapAfter;
  }

  return canvas;
}
