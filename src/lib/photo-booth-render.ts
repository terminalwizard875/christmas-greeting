import {
  CAPTION_MAX_WIDTH,
  PHOTO_BOOTH_HEIGHT,
  PHOTO_BOOTH_WIDTH,
  getCaptionFont,
  type CaptionFontId,
  type CaptionState,
  type DrawablePhoto,
  type PhotoBoothDoc,
  type PhotoBoothFrameId,
  type StickerKind,
} from "./photo-booth";

const W = PHOTO_BOOTH_WIDTH;
const H = PHOTO_BOOTH_HEIGHT;

export interface PaintPhotoBoothInput {
  doc: PhotoBoothDoc;
  photo?: DrawablePhoto | null;
}

export type CaptionMetricsInput = Pick<CaptionState, "text" | "fontId" | "size" | "align">;

export interface CaptionLayout {
  lines: string[];
  lineHeight: number;
  width: number;
  height: number;
  font: string;
}

export function wrapCaptionLines(
  text: string,
  maxWidth: number,
  measure: (text: string) => number,
): string[] {
  const safeWidth = Math.max(20, maxWidth);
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

export function computeCoverCrop(
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
): { sx: number; sy: number; sw: number; sh: number } {
  const safeSourceWidth = Math.max(1, sourceWidth);
  const safeSourceHeight = Math.max(1, sourceHeight);
  const scale = Math.max(targetWidth / safeSourceWidth, targetHeight / safeSourceHeight);
  const sw = targetWidth / scale;
  const sh = targetHeight / scale;
  return {
    sx: (safeSourceWidth - sw) / 2,
    sy: (safeSourceHeight - sh) / 2,
    sw,
    sh,
  };
}

function resolveFontStack(cssFontFamily: string, fallback: string): string {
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

const fontStackCache = new Map<CaptionFontId, string>();

function getFontStack(fontId: CaptionFontId): string {
  if (typeof document === "undefined") return getCaptionFont(fontId).fallback;
  const cached = fontStackCache.get(fontId);
  if (cached) return cached;
  const config = getCaptionFont(fontId);
  const resolved = resolveFontStack(config.css, config.fallback);
  fontStackCache.set(fontId, resolved);
  return resolved;
}

function firstFontFamily(stack: string): string {
  const trimmed = stack.trim();
  if (trimmed.startsWith('"')) {
    const end = trimmed.indexOf('"', 1);
    if (end > 0) return trimmed.slice(0, end + 1);
  }
  if (trimmed.startsWith("'")) {
    const end = trimmed.indexOf("'", 1);
    if (end > 0) return trimmed.slice(0, end + 1);
  }
  const comma = trimmed.indexOf(",");
  return comma === -1 ? trimmed : trimmed.slice(0, comma).trim();
}

const fontLoadCache = new Map<CaptionFontId, Promise<void>>();

async function loadCaptionFont(fontId: CaptionFontId): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  const config = getCaptionFont(fontId);
  const stack = getFontStack(fontId);
  const primary = firstFontFamily(stack);
  const sample = "Merry Christmas Season's Greetings 123";
  const spec = (family: string) => `${config.weight} 64px ${family}`;
  const load = (family: string) =>
    document.fonts.load(spec(family), sample).catch(() => [] as FontFace[]);

  // Load the first family on its own first, then the full stack. Passing only the
  // stack can resolve against Next's metric fallback before the webfont arrives.
  await load(primary);
  await load(stack);
  try {
    await document.fonts.ready;
  } catch {
    // The browser will fall back to the next family in the stack.
  }
  if (!document.fonts.check(spec(primary), sample)) {
    await load(primary);
    try {
      await document.fonts.ready;
    } catch {
      // Keep the fallback stack; drawing still works.
    }
  }
}

export function ensurePhotoBoothFont(fontId: CaptionFontId): Promise<void> {
  const cached = fontLoadCache.get(fontId);
  if (cached) return cached;
  const task = loadCaptionFont(fontId).catch(() => undefined);
  fontLoadCache.set(fontId, task);
  return task;
}

let measureCanvas: HTMLCanvasElement | null = null;

function getMeasureContext(): CanvasRenderingContext2D | null {
  if (typeof document === "undefined") return null;
  if (!measureCanvas) measureCanvas = document.createElement("canvas");
  return measureCanvas.getContext("2d");
}

export function computeCaptionLayout(
  ctx: CanvasRenderingContext2D,
  caption: CaptionMetricsInput,
): CaptionLayout {
  const config = getCaptionFont(caption.fontId);
  const stack = getFontStack(caption.fontId);
  const font = `${config.weight} ${caption.size}px ${stack}`;
  ctx.save();
  ctx.font = font;
  const measure = (value: string) => ctx.measureText(value).width;
  const lines = wrapCaptionLines(caption.text, CAPTION_MAX_WIDTH, measure);
  let width = 1;
  for (const line of lines) {
    width = Math.max(width, measure(line));
  }
  ctx.restore();
  const lineHeight = caption.size * 1.12;
  return {
    lines,
    lineHeight,
    width,
    height: lines.length * lineHeight,
    font,
  };
}

export function measureCaptionBox(caption: CaptionMetricsInput): { width: number; height: number } {
  const ctx = getMeasureContext();
  if (!ctx) {
    const clean = caption.text.trim();
    return {
      width: clean ? Math.min(CAPTION_MAX_WIDTH, Math.max(1, clean.length * caption.size * 0.55)) : 1,
      height: caption.size * 1.12,
    };
  }
  const layout = computeCaptionLayout(ctx, caption);
  return { width: layout.width, height: layout.height };
}

function currentScale(ctx: CanvasRenderingContext2D): number {
  const matrix = ctx.getTransform();
  return Math.max(0.01, Math.hypot(matrix.a, matrix.b));
}

function setShadow(
  ctx: CanvasRenderingContext2D,
  color: string,
  blur: number,
  offsetY = 0,
  offsetX = 0,
): void {
  const scale = currentScale(ctx);
  ctx.shadowColor = color;
  ctx.shadowBlur = blur * scale;
  ctx.shadowOffsetX = offsetX * scale;
  ctx.shadowOffsetY = offsetY * scale;
}

function clearShadow(ctx: CanvasRenderingContext2D): void {
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}

function linearGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: readonly (readonly [number, string])[],
): CanvasGradient {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  return gradient;
}

function radialGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  r0: number,
  x1: number,
  y1: number,
  r1: number,
  stops: readonly (readonly [number, string])[],
): CanvasGradient {
  const gradient = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  return gradient;
}

function goldGradient(ctx: CanvasRenderingContext2D): CanvasGradient {
  return linearGradient(ctx, 0, 0, W, H, [
    [0, "#fff4cb"],
    [0.22, "#f8cf73"],
    [0.48, "#d99a2b"],
    [0.72, "#ffe08a"],
    [1, "#c7881d"],
  ]);
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((part) => part + part)
          .join("")
      : clean;
  const value = Number.parseInt(full, 16);
  if (!Number.isFinite(value) || full.length !== 6) return `rgba(255, 255, 255, ${alpha})`;
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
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

function ringPath(ctx: CanvasRenderingContext2D, inset: number, outerRadius: number, innerRadius: number): void {
  ctx.beginPath();
  roundedRectPath(ctx, 0, 0, W, H, outerRadius);
  roundedRectPath(ctx, inset, inset, W - inset * 2, H - inset * 2, innerRadius);
}

function fillRing(
  ctx: CanvasRenderingContext2D,
  inset: number,
  innerRadius: number,
  fill: string | CanvasGradient,
  outerRadius = 0,
): void {
  ringPath(ctx, inset, outerRadius, innerRadius);
  ctx.fillStyle = fill;
  ctx.fill("evenodd");
}

function strokeRoundRect(
  ctx: CanvasRenderingContext2D,
  inset: number,
  radius: number,
  stroke: string | CanvasGradient,
  lineWidth: number,
): void {
  ctx.beginPath();
  roundedRectPath(ctx, inset, inset, W - inset * 2, H - inset * 2, radius);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = "round";
  ctx.stroke();
}

function starPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  points = 5,
  rotation = -Math.PI / 2,
): void {
  ctx.beginPath();
  const total = points * 2;
  for (let i = 0; i < total; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = rotation + (i * Math.PI) / points;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  fill: string | CanvasGradient,
  points = 5,
  rotation = -Math.PI / 2,
): void {
  starPath(ctx, cx, cy, outer, inner, points, rotation);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawSnowflake(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  lineWidth: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 0; i < 6; i += 1) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    const branchA = radius * 0.52;
    ctx.moveTo(0, -branchA);
    ctx.lineTo(radius * 0.24, -branchA - radius * 0.2);
    ctx.moveTo(0, -branchA);
    ctx.lineTo(-radius * 0.24, -branchA - radius * 0.2);
    const branchB = radius * 0.78;
    ctx.moveTo(0, -branchB);
    ctx.lineTo(radius * 0.15, -branchB - radius * 0.12);
    ctx.moveTo(0, -branchB);
    ctx.lineTo(-radius * 0.15, -branchB - radius * 0.12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFlourish(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  sx: number,
  sy: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.beginPath();
  ctx.moveTo(0, 88);
  ctx.bezierCurveTo(4, 40, 40, 4, 88, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(16, 74);
  ctx.bezierCurveTo(20, 44, 44, 20, 74, 16);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(34, 34, 14, Math.PI * 0.08, Math.PI * 1.68);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 58);
  ctx.quadraticCurveTo(24, 58, 28, 34);
  ctx.stroke();
  drawStar(ctx, 21, 21, 9, 3.8, "#ffe6a3", 4);
  ctx.restore();
}

function drawHollyCorner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  sx: number,
  sy: number,
  scale = 1,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx * scale, sy * scale);
  const leaf = (angle: number, length: number, width: number, fill: string) => {
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(length * 0.3, -width, length * 0.78, -width * 0.85, length, 0);
    ctx.bezierCurveTo(length * 0.78, width * 0.85, length * 0.3, width, 0, 0);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = "rgba(4, 34, 23, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  };
  leaf(0.28, 62, 15, "#1f714d");
  leaf(0.9, 56, 14, "#2e9163");
  leaf(-0.22, 46, 12, "#277b55");
  const berries: readonly (readonly [number, number, number])[] = [
    [15, 17, 8.5],
    [29, 11, 7.5],
    [21, 31, 7],
  ];
  for (const [bx, by, radius] of berries) {
    ctx.beginPath();
    ctx.arc(bx, by, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#e6394b";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx - 2.2, by - 2.2, radius * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 210, 215, 0.8)";
    ctx.fill();
  }
  ctx.restore();
}

function drawPineSprig(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  scale: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(52, 4, 104, 0);
  ctx.stroke();
  for (let i = 8; i <= 96; i += 10) {
    const len = 22 - Math.abs(i - 52) * 0.15;
    ctx.beginPath();
    ctx.moveTo(i, 1);
    ctx.lineTo(i + 10, -len);
    ctx.moveTo(i, 1);
    ctx.lineTo(i + 12, len * 0.82);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSnowBank(ctx: CanvasRenderingContext2D, baseY: number): void {
  ctx.save();
  const gradient = linearGradient(ctx, 0, baseY - 70, 0, H, [
    [0, "#ffffff"],
    [1, "#d5e9f7"],
  ]);
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, baseY);
  const steps = 9;
  const step = W / steps;
  for (let i = 0; i < steps; i += 1) {
    const x0 = i * step;
    const x1 = (i + 1) * step;
    const bump = 28 + ((i * 29) % 4) * 10;
    ctx.quadraticCurveTo((x0 + x1) / 2, baseY - bump * 2, x1, baseY - 6 - ((i * 13) % 3) * 4);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.restore();
}

function drawPeppermint(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, spin: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(spin);
  setShadow(ctx, "rgba(0, 0, 0, 0.32)", 8, 3);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#fff9f5";
  ctx.fill();
  clearShadow(ctx);
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, radius - 1, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "#d7283b";
  for (let i = 0; i < 6; i += 1) {
    const start = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, start, start + 0.42);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(150, 20, 35, 0.55)";
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.17, 0, Math.PI * 2);
  ctx.fillStyle = "#fff9f5";
  ctx.fill();
  ctx.restore();
}

function drawBulb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const glow = radialGradient(ctx, 0, 20, 2, 0, 20, 48, [
    [0, hexToRgba(color, 0.58)],
    [0.45, hexToRgba(color, 0.22)],
    [1, hexToRgba(color, 0)],
  ]);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 20, 48, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  roundedRectPath(ctx, -5.5, 0, 11, 10, 3);
  ctx.fillStyle = "#1d150c";
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(0, 22, 10, 14, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = "rgba(80, 30, 20, 0.35)";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(-3.2, 18, 3, 5, -0.35, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.58)";
  ctx.fill();
  ctx.restore();
}

function drawLightSwag(
  ctx: CanvasRenderingContext2D,
  yStart: number,
  yControl: number,
  yEnd: number,
  count: number,
  scale: number,
): void {
  ctx.save();
  ctx.strokeStyle = "#1b120a";
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, yStart);
  ctx.quadraticCurveTo(W / 2, yControl, W, yEnd);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 229, 174, 0.2)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, yStart - 2);
  ctx.quadraticCurveTo(W / 2, yControl - 2, W, yEnd - 2);
  ctx.stroke();

  const colors = ["#ef3e4f", "#ffd166", "#4bd08b", "#66bdf7", "#ff8fc7"];
  for (let i = 0; i < count; i += 1) {
    const t = (i + 0.55) / (count + 0.1);
    const oneMinus = 1 - t;
    const x = 2 * oneMinus * t * (W / 2) + t * t * W;
    const y = oneMinus * oneMinus * yStart + 2 * oneMinus * t * yControl + t * t * yEnd;
    drawBulb(ctx, x, y, scale, colors[i % colors.length] ?? "#ffd166");
  }
  ctx.restore();
}

function drawRoyalGold(ctx: CanvasRenderingContext2D): void {
  const band = linearGradient(ctx, 0, 0, W, H, [
    [0, "#2b1905"],
    [0.25, "#7a5016"],
    [0.5, "#2a1805"],
    [0.75, "#6f4712"],
    [1, "#2a1805"],
  ]);
  fillRing(ctx, 34, 24, band);
  strokeRoundRect(ctx, 14, 12, goldGradient(ctx), 2.5);
  strokeRoundRect(ctx, 34, 24, goldGradient(ctx), 5);
  strokeRoundRect(ctx, 48, 17, "rgba(255, 228, 158, 0.55)", 2);

  ctx.save();
  setShadow(ctx, "rgba(255, 200, 90, 0.45)", 8);
  ctx.strokeStyle = goldGradient(ctx);
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  drawFlourish(ctx, 70, 70, 1, 1);
  drawFlourish(ctx, W - 70, 70, -1, 1);
  drawFlourish(ctx, 70, H - 70, 1, -1);
  drawFlourish(ctx, W - 70, H - 70, -1, -1);
  ctx.restore();

  drawStar(ctx, W / 2, 56, 15, 6.5, "#ffe6a3");
  drawStar(ctx, W / 2, H - 56, 15, 6.5, "#ffe6a3");
  for (const [x, y] of [
    [W / 2 - 40, 56],
    [W / 2 + 40, 56],
    [W / 2 - 40, H - 56],
    [W / 2 + 40, H - 56],
  ]) {
    drawStar(ctx, x, y, 6, 2.6, "#ffd36a", 4);
  }
}

function drawClassicRed(ctx: CanvasRenderingContext2D): void {
  const band = linearGradient(ctx, 0, 0, W, H, [
    [0, "#e23a4a"],
    [0.45, "#c01f32"],
    [1, "#8f1020"],
  ]);
  fillRing(ctx, 54, 34, band);
  ctx.save();
  ctx.globalAlpha = 0.24;
  strokeRoundRect(ctx, 14, 16, "#ff9aa2", 3);
  ctx.restore();
  strokeRoundRect(ctx, 54, 34, "rgba(110, 8, 20, 0.55)", 2);
  strokeRoundRect(ctx, 58, 31, "#ffe9bf", 4.5);
  strokeRoundRect(ctx, 68, 26, "rgba(255, 224, 163, 0.55)", 1.5);

  for (const [x, y] of [
    [34, 34],
    [W - 34, 34],
    [34, H - 34],
    [W - 34, H - 34],
  ]) {
    drawStar(ctx, x, y, 13, 5.5, "#ffe6a3", 4);
  }

  drawHollyCorner(ctx, 60, 60, 1, 1, 0.95);
  drawHollyCorner(ctx, W - 60, 60, -1, 1, 0.95);
  drawHollyCorner(ctx, 60, H - 60, 1, -1, 0.95);
  drawHollyCorner(ctx, W - 60, H - 60, -1, -1, 0.95);
}

function drawEmeraldPine(ctx: CanvasRenderingContext2D): void {
  const band = linearGradient(ctx, 0, 0, W, H, [
    [0, "#126047"],
    [0.5, "#0a3d2b"],
    [1, "#05251b"],
  ]);
  fillRing(ctx, 56, 24, band);
  strokeRoundRect(ctx, 12, 14, "rgba(247, 198, 94, 0.55)", 2);
  strokeRoundRect(ctx, 56, 24, goldGradient(ctx), 4);
  strokeRoundRect(ctx, 66, 20, "rgba(255, 224, 138, 0.45)", 1.5);

  ctx.save();
  setShadow(ctx, "rgba(0, 0, 0, 0.35)", 6, 2);
  drawPineSprig(ctx, 26, 26, Math.PI / 4, 1, "#2f9b6c");
  drawPineSprig(ctx, 58, 20, Math.PI / 4 - 0.34, 0.78, "#7ac79d");
  drawPineSprig(ctx, W - 26, 26, (Math.PI * 3) / 4, 1, "#2f9b6c");
  drawPineSprig(ctx, W - 58, 20, (Math.PI * 3) / 4 + 0.34, 0.78, "#7ac79d");
  drawPineSprig(ctx, 26, H - 26, -Math.PI / 4, 1, "#2f9b6c");
  drawPineSprig(ctx, 58, H - 20, -Math.PI / 4 + 0.34, 0.78, "#7ac79d");
  drawPineSprig(ctx, W - 26, H - 26, (-Math.PI * 3) / 4, 1, "#2f9b6c");
  drawPineSprig(ctx, W - 58, H - 20, (-Math.PI * 3) / 4 - 0.34, 0.78, "#7ac79d");
  ctx.restore();

  for (const [x, y] of [
    [W / 2, 28],
    [W / 2, H - 28],
    [28, H / 2],
    [W - 28, H / 2],
  ]) {
    ctx.save();
    setShadow(ctx, "rgba(0, 0, 0, 0.35)", 5, 2);
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fillStyle = radialGradient(ctx, x - 4, y - 4, 1, x, y, 13, [
      [0, "#fff1bf"],
      [0.5, "#e7ae3c"],
      [1, "#9e6413"],
    ]);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x - 3.5, y - 4, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.fill();
  }
}

function drawSnowyWinter(ctx: CanvasRenderingContext2D): void {
  const band = linearGradient(ctx, 0, 0, W, H, [
    [0, "#ffffff"],
    [0.5, "#eaf5ff"],
    [1, "#d4e8f8"],
  ]);
  fillRing(ctx, 48, 32, band);
  strokeRoundRect(ctx, 12, 30, "rgba(255, 255, 255, 0.85)", 2);
  strokeRoundRect(ctx, 48, 32, "#8fb9d8", 2.5);
  strokeRoundRect(ctx, 58, 25, "rgba(143, 185, 216, 0.38)", 1.5);

  drawSnowBank(ctx, H - 50);

  ctx.save();
  setShadow(ctx, "rgba(79, 143, 184, 0.65)", 5);
  for (const [x, y] of [
    [30, 30],
    [W - 30, 30],
    [30, H - 48],
    [W - 30, H - 48],
  ]) {
    drawSnowflake(ctx, x, y, 21, "#6ca8ce", 3.2);
  }
  for (const [x, y] of [
    [W / 2, 24],
    [W / 2, H - 30],
    [24, H / 2],
    [W - 24, H / 2],
  ]) {
    drawSnowflake(ctx, x, y, 13, "#7fb6d6", 2.6);
  }
  ctx.restore();

  ctx.save();
  setShadow(ctx, "rgba(54, 126, 172, 0.8)", 9);
  drawSnowflake(ctx, 100, 104, 31, "#ffffff", 3.8);
  drawSnowflake(ctx, W - 100, 104, 31, "#ffffff", 3.8);
  drawSnowflake(ctx, 112, H - 152, 22, "#ffffff", 3.2);
  drawSnowflake(ctx, W - 112, H - 152, 22, "#ffffff", 3.2);
  ctx.restore();

  const rand = seededRandom(23);
  ctx.save();
  for (let i = 0; i < 24; i += 1) {
    const x = 70 + rand() * (W - 140);
    const y = 160 + rand() * (H - 360);
    const radius = 1.8 + rand() * 3.6;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.45 + rand() * 0.35).toFixed(2)})`;
    ctx.fill();
  }
  ctx.restore();
}

function drawGoldenStars(ctx: CanvasRenderingContext2D): void {
  const band = linearGradient(ctx, 0, 0, W, H, [
    [0, "#1c1408"],
    [0.35, "#3b2a0c"],
    [0.65, "#221707"],
    [1, "#120c05"],
  ]);
  fillRing(ctx, 40, 24, band);
  strokeRoundRect(ctx, 40, 24, goldGradient(ctx), 4);
  strokeRoundRect(ctx, 52, 18, "rgba(255, 224, 138, 0.45)", 1.5);
  strokeRoundRect(ctx, 10, 16, "rgba(247, 198, 94, 0.42)", 2);

  const rand = seededRandom(11);
  const colors = ["#ffe6a3", "#f7c65e", "#fff4cf", "#eab548"];
  ctx.save();
  setShadow(ctx, "rgba(255, 205, 94, 0.85)", 8);
  for (let i = 0; i < 44; i += 1) {
    const side = i % 4;
    const slot = Math.floor(i / 4) + 0.5;
    const t = Math.min(0.97, Math.max(0.03, slot / 11 + (rand() - 0.5) * 0.045));
    const inset = 12 + rand() * 18;
    let x = t * W;
    let y = inset;
    if (side === 1) {
      x = W - inset;
      y = t * H;
    } else if (side === 2) {
      x = t * W;
      y = H - inset;
    } else if (side === 3) {
      x = inset;
      y = t * H;
    }
    const outer = 5 + rand() * 7;
    drawStar(
      ctx,
      x,
      y,
      outer,
      outer * 0.42,
      colors[i % colors.length],
      5,
      -Math.PI / 2 + (rand() - 0.5) * 0.6,
    );
  }

  for (const [x, y] of [
    [66, 66],
    [W - 66, 66],
    [66, H - 66],
    [W - 66, H - 66],
  ]) {
    drawStar(ctx, x, y, 31, 13, "#ffe6a3");
    drawStar(ctx, x + (x < W / 2 ? 22 : -22), y + (y < H / 2 ? 24 : -24), 11, 4.6, "#ffd36a", 4);
  }

  drawStar(ctx, W / 2, 52, 16, 7, "#fff1bf");
  drawStar(ctx, W / 2, H - 52, 16, 7, "#fff1bf");
  ctx.restore();
}

function drawCandyCane(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.beginPath();
  roundedRectPath(ctx, 0, 0, W, H, 0);
  roundedRectPath(ctx, 52, 52, W - 104, H - 104, 34);
  ctx.clip("evenodd");
  ctx.fillStyle = "#fff7f2";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#d7283b";
  const stripe = 64;
  for (let x = -H - stripe; x < W + stripe; x += stripe) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 30, 0);
    ctx.lineTo(x + 30 + H, H);
    ctx.lineTo(x + H, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  strokeRoundRect(ctx, 10, 14, "rgba(255, 255, 255, 0.85)", 3);
  strokeRoundRect(ctx, 52, 34, "#b71c2c", 3);
  strokeRoundRect(ctx, 60, 28, "rgba(255, 247, 242, 0.94)", 2);

  drawPeppermint(ctx, 54, 54, 34, 0.2);
  drawPeppermint(ctx, W - 54, 54, 34, 0.75);
  drawPeppermint(ctx, 54, H - 54, 34, 0.45);
  drawPeppermint(ctx, W - 54, H - 54, 34, 1.05);
}

function drawChristmasLights(ctx: CanvasRenderingContext2D): void {
  const border = linearGradient(ctx, 0, 0, 0, H, [
    [0, "#061c15"],
    [1, "#03110d"],
  ]);
  fillRing(ctx, 16, 12, border);

  const topBand = linearGradient(ctx, 0, 0, 0, 138, [
    [0, "rgba(4, 19, 15, 0.98)"],
    [0.72, "rgba(6, 28, 21, 0.86)"],
    [1, "rgba(6, 28, 21, 0)"],
  ]);
  ctx.fillStyle = topBand;
  ctx.fillRect(0, 0, W, 138);

  const bottomBand = linearGradient(ctx, 0, H - 112, 0, H, [
    [0, "rgba(4, 19, 15, 0)"],
    [0.45, "rgba(5, 25, 19, 0.8)"],
    [1, "rgba(3, 15, 11, 0.98)"],
  ]);
  ctx.fillStyle = bottomBand;
  ctx.fillRect(0, H - 112, W, 112);

  strokeRoundRect(ctx, 20, 14, "rgba(247, 198, 94, 0.35)", 1.5);
  drawLightSwag(ctx, 34, 122, 34, 9, 1);
  drawLightSwag(ctx, H - 18, H - 86, H - 18, 7, 0.72);
}

function drawMinimalFestive(ctx: CanvasRenderingContext2D): void {
  strokeRoundRect(ctx, 30, 10, "rgba(255, 247, 233, 0.92)", 2);
  strokeRoundRect(ctx, 42, 6, "rgba(255, 247, 233, 0.4)", 1);

  for (const [x, y] of [
    [30, 30],
    [W - 30, 30],
    [30, H - 30],
    [W - 30, H - 30],
  ]) {
    drawStar(ctx, x, y, 13, 3.6, "#ffe6a3", 4);
    const dirX = x < W / 2 ? 1 : -1;
    const dirY = y < H / 2 ? 1 : -1;
    ctx.beginPath();
    ctx.arc(x + dirX * 24, y + dirY * 24, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = "#e6394b";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + dirX * 24 - 1.2, y + dirY * 24 - 1.2, 1.3, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
    ctx.fill();
  }

  drawStar(ctx, W / 2, 30, 8, 3, "#ffe6a3", 4);
  drawStar(ctx, W / 2, H - 30, 8, 3, "#ffe6a3", 4);
}

function drawFrame(ctx: CanvasRenderingContext2D, frameId: PhotoBoothFrameId): void {
  switch (frameId) {
    case "classic-red":
      drawClassicRed(ctx);
      break;
    case "emerald-pine":
      drawEmeraldPine(ctx);
      break;
    case "snowy-winter":
      drawSnowyWinter(ctx);
      break;
    case "golden-stars":
      drawGoldenStars(ctx);
      break;
    case "candy-cane":
      drawCandyCane(ctx);
      break;
    case "christmas-lights":
      drawChristmasLights(ctx);
      break;
    case "minimal-festive":
      drawMinimalFestive(ctx);
      break;
    case "royal-gold":
    default:
      drawRoyalGold(ctx);
      break;
  }
}

function drawSnowflakeSticker(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  setShadow(ctx, "rgba(70, 150, 220, 0.55)", 7, 0);
  drawSnowflake(ctx, 0, 0, 42, "rgba(72, 145, 204, 0.8)", 8);
  clearShadow(ctx);
  drawSnowflake(ctx, 0, 0, 42, "#effaff", 3.8);
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = "#a9defc";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-1.5, -1.5, 2, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  ctx.fill();
  ctx.restore();
}

function drawTreeSticker(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = "#7a4a21";
  ctx.beginPath();
  roundedRectPath(ctx, -6, 25, 12, 18, 4);
  ctx.fill();

  const tiers: { points: readonly (readonly [number, number])[]; fill: CanvasGradient }[] = [
    {
      points: [
        [-40, 28],
        [0, -4],
        [40, 28],
      ],
      fill: linearGradient(ctx, -20, 0, 20, 28, [
        [0, "#1c8456"],
        [1, "#0b4c32"],
      ]),
    },
    {
      points: [
        [-32, 7],
        [0, -24],
        [32, 7],
      ],
      fill: linearGradient(ctx, -20, -10, 20, 7, [
        [0, "#22945f"],
        [1, "#0e5638"],
      ]),
    },
    {
      points: [
        [-25, -11],
        [0, -42],
        [25, -11],
      ],
      fill: linearGradient(ctx, -16, -30, 16, -11, [
        [0, "#2aa56b"],
        [1, "#126140"],
      ]),
    },
  ];
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#083a26";
  ctx.lineWidth = 3.5;
  for (const tier of tiers) {
    ctx.beginPath();
    ctx.moveTo(tier.points[0][0], tier.points[0][1]);
    ctx.lineTo(tier.points[1][0], tier.points[1][1]);
    ctx.lineTo(tier.points[2][0], tier.points[2][1]);
    ctx.closePath();
    ctx.fillStyle = tier.fill;
    ctx.fill();
    ctx.stroke();
  }
  clearShadow(ctx);

  ctx.beginPath();
  ctx.moveTo(0, -42);
  ctx.quadraticCurveTo(-4, -37, -10, -30);
  ctx.quadraticCurveTo(-4, -32, 0, -34);
  ctx.quadraticCurveTo(4, -32, 10, -30);
  ctx.quadraticCurveTo(4, -37, 0, -42);
  ctx.closePath();
  ctx.fillStyle = "#f2fbff";
  ctx.fill();

  drawStar(ctx, 0, -46, 9.5, 4.2, "#ffd45e");
  ctx.strokeStyle = "rgba(255, 248, 210, 0.85)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const ornaments: readonly (readonly [number, number, number, string])[] = [
    [-15, 14, 5, "#ef4652"],
    [13, 17, 4.5, "#ffd166"],
    [-13, 0, 4, "#66bdf7"],
    [18, 2, 4.2, "#ef4652"],
    [-20, 24, 3.6, "#ffd166"],
  ];
  for (const [x, y, radius, color] of ornaments) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - radius * 0.3, y - radius * 0.3, radius * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
    ctx.fill();
  }

  const sparkles: readonly (readonly [number, number])[] = [
    [-6, 14],
    [4, 10],
    [10, 6],
    [-11, -10],
    [12, -8],
    [0, -20],
  ];
  for (const [x, y] of sparkles) {
    ctx.beginPath();
    ctx.arc(x, y, 1.6, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    ctx.fill();
  }
}

function drawStarSticker(ctx: CanvasRenderingContext2D): void {
  const fill = linearGradient(ctx, -28, -34, 28, 36, [
    [0, "#fff6c7"],
    [0.45, "#ffd45e"],
    [1, "#d98d18"],
  ]);
  starPath(ctx, 0, 2, 43, 18, 5, -Math.PI / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = "#fff0b8";
  ctx.lineWidth = 2.4;
  ctx.lineJoin = "round";
  ctx.stroke();
  starPath(ctx, 0, 2, 25, 10.5, 5, -Math.PI / 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
  ctx.fill();
  drawStar(ctx, -15, -11, 6, 2.2, "rgba(255, 255, 255, 0.9)", 4);
  ctx.beginPath();
  ctx.arc(17, 20, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
  ctx.fill();
}

function drawGiftSticker(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  roundedRectPath(ctx, -28, -6, 56, 44, 7);
  ctx.fillStyle = linearGradient(ctx, -28, 0, 28, 38, [
    [0, "#ef4652"],
    [0.55, "#cf2338"],
    [1, "#9f1626"],
  ]);
  ctx.fill();

  ctx.beginPath();
  roundedRectPath(ctx, -34, -22, 68, 22, 6);
  ctx.fillStyle = linearGradient(ctx, -34, -22, 34, 0, [
    [0, "#ff7a84"],
    [1, "#d7283b"],
  ]);
  ctx.fill();

  ctx.fillStyle = linearGradient(ctx, -7, 0, 7, 0, [
    [0, "#f6c35a"],
    [0.5, "#ffe9a8"],
    [1, "#d79a2c"],
  ]);
  ctx.fillRect(-7, -22, 14, 60);
  ctx.fillStyle = linearGradient(ctx, 0, 8, 0, 19, [
    [0, "#ffe9a8"],
    [1, "#d79a2c"],
  ]);
  ctx.fillRect(-34, 8, 68, 11);
  clearShadow(ctx);

  ctx.strokeStyle = "#b9781a";
  ctx.lineWidth = 2.2;
  const loopFill = linearGradient(ctx, -30, -40, 0, -22, [
    [0, "#ffe9a8"],
    [1, "#e5aa3b"],
  ]);
  ctx.fillStyle = loopFill;
  ctx.beginPath();
  ctx.moveTo(0, -23);
  ctx.bezierCurveTo(-10, -44, -36, -44, -32, -25);
  ctx.bezierCurveTo(-29, -12, -10, -16, 0, -23);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -23);
  ctx.bezierCurveTo(10, -44, 36, -44, 32, -25);
  ctx.bezierCurveTo(29, -12, 10, -16, 0, -23);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -23, 7, 0, Math.PI * 2);
  ctx.fillStyle = linearGradient(ctx, -7, -30, 7, -16, [
    [0, "#ffe9a8"],
    [1, "#d79a2c"],
  ]);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-30, -16);
  ctx.lineTo(-8, -16);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-24, 36);
  ctx.lineTo(-24, 22);
  ctx.stroke();

  ctx.strokeStyle = "rgba(160, 90, 15, 0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-25, -29);
  ctx.quadraticCurveTo(-17, -25, -9, -23);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(25, -29);
  ctx.quadraticCurveTo(17, -25, 9, -23);
  ctx.stroke();
}

function drawBellSticker(ctx: CanvasRenderingContext2D): void {
  ctx.strokeStyle = "#d79a2c";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, -38, 6.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-12, -26);
  ctx.bezierCurveTo(-22, -10, -21, 8, -25, 17);
  ctx.bezierCurveTo(-28, 23, -35, 28, -39, 35);
  ctx.quadraticCurveTo(0, 43, 39, 35);
  ctx.bezierCurveTo(35, 28, 28, 23, 25, 17);
  ctx.bezierCurveTo(21, 8, 22, -10, 12, -26);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, -30, -26, 30, 36, [
    [0, "#fff0b3"],
    [0.32, "#f7c65e"],
    [0.7, "#d99a2b"],
    [1, "#a66a14"],
  ]);
  ctx.fill();
  ctx.strokeStyle = "#96600f";
  ctx.lineWidth = 2.4;
  ctx.stroke();
  clearShadow(ctx);

  ctx.beginPath();
  roundedRectPath(ctx, -15, -30, 30, 9, 4);
  ctx.fillStyle = linearGradient(ctx, 0, -30, 0, -21, [
    [0, "#ffe9a8"],
    [1, "#d79a2c"],
  ]);
  ctx.fill();
  ctx.strokeStyle = "#a56d16";
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = "#e6394b";
  ctx.beginPath();
  ctx.moveTo(0, -27);
  ctx.bezierCurveTo(-8, -41, -25, -39, -21, -27);
  ctx.bezierCurveTo(-18, -19, -6, -21, 0, -27);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -27);
  ctx.bezierCurveTo(8, -41, 25, -39, 21, -27);
  ctx.bezierCurveTo(18, -19, 6, -21, 0, -27);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -27, 4, 0, Math.PI * 2);
  ctx.fillStyle = "#ffd36a";
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-14, -10);
  ctx.bezierCurveTo(-17, 4, -18, 14, -25, 24);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, 35, 34, 6.5, 0, 0, Math.PI * 2);
  ctx.strokeStyle = "#a56d16";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 41, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = "#8f5712";
  ctx.fill();
  ctx.strokeStyle = "#5c3609";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-2, 39, 2, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 220, 160, 0.5)";
  ctx.fill();
}

function traceCandyCane(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(12, 40);
  ctx.lineTo(12, -14);
  ctx.arc(-8, -14, 20, 0, Math.PI, true);
}

function drawCandyCaneSticker(ctx: CanvasRenderingContext2D): void {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  traceCandyCane(ctx);
  ctx.strokeStyle = "#8e1322";
  ctx.lineWidth = 22;
  ctx.stroke();
  traceCandyCane(ctx);
  ctx.strokeStyle = "#fff8ee";
  ctx.lineWidth = 16;
  ctx.stroke();
  clearShadow(ctx);
  ctx.save();
  traceCandyCane(ctx);
  ctx.setLineDash([7, 15]);
  ctx.lineDashOffset = 2;
  ctx.strokeStyle = "#e6394b";
  ctx.lineWidth = 16;
  ctx.lineCap = "butt";
  ctx.stroke();
  ctx.restore();
}

function drawOrnamentSticker(ctx: CanvasRenderingContext2D): void {
  ctx.strokeStyle = "#e6b44c";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -48);
  ctx.lineTo(0, -38);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -42, 5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  roundedRectPath(ctx, -11, -37, 22, 12, 4);
  ctx.fillStyle = linearGradient(ctx, -11, -37, 11, -25, [
    [0, "#ffe9a8"],
    [1, "#d79a2c"],
  ]);
  ctx.fill();
  ctx.strokeStyle = "#a56d16";
  ctx.lineWidth = 2;
  ctx.stroke();

  const radius = 34;
  ctx.beginPath();
  ctx.arc(0, 6, radius, 0, Math.PI * 2);
  ctx.fillStyle = radialGradient(ctx, -12, -6, 4, 0, 6, radius + 10, [
    [0, "#ffb3b9"],
    [0.35, "#ef4652"],
    [0.72, "#c11f31"],
    [1, "#7a0c1a"],
  ]);
  ctx.fill();
  clearShadow(ctx);
  ctx.strokeStyle = "#f3c35a";
  ctx.lineWidth = 2.8;
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 6, radius - 1, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "rgba(255, 215, 120, 0.9)";
  ctx.fillRect(-radius, 2, radius * 2, 9);
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
  ctx.fillRect(-radius, 2, radius * 2, 2);
  ctx.restore();

  drawStar(ctx, 0, 6, 14, 6, "#ffe6a3");

  ctx.beginPath();
  ctx.ellipse(-14, -9, 8, 13, -0.55, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(17, 25, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
  ctx.fill();
}

function drawRibbonTail(ctx: CanvasRenderingContext2D, fill: CanvasGradient): void {
  ctx.beginPath();
  ctx.moveTo(-2, -6);
  ctx.bezierCurveTo(-14, 6, -32, 24, -27, 43);
  ctx.lineTo(-14, 37);
  ctx.lineTo(-10, 48);
  ctx.bezierCurveTo(-2, 30, 2, 12, 4, -4);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = "#8d1220";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawRibbonLoop(ctx: CanvasRenderingContext2D, fill: CanvasGradient): void {
  ctx.beginPath();
  ctx.moveTo(-2, -11);
  ctx.bezierCurveTo(-12, -40, -50, -44, -46, -16);
  ctx.bezierCurveTo(-43, -1, -20, 3, -2, -8);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = "#8d1220";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawRibbonSticker(ctx: CanvasRenderingContext2D): void {
  const tailFill = linearGradient(ctx, -25, 0, 0, 45, [
    [0, "#c11f31"],
    [1, "#8d1220"],
  ]);
  drawRibbonTail(ctx, tailFill);
  ctx.save();
  ctx.scale(-1, 1);
  drawRibbonTail(ctx, tailFill);
  ctx.restore();

  const loopFill = linearGradient(ctx, -45, -40, 0, -10, [
    [0, "#ef4652"],
    [0.7, "#d7283b"],
    [1, "#a81728"],
  ]);
  drawRibbonLoop(ctx, loopFill);
  ctx.save();
  ctx.scale(-1, 1);
  drawRibbonLoop(ctx, loopFill);
  ctx.restore();
  clearShadow(ctx);

  ctx.strokeStyle = "rgba(110, 10, 24, 0.55)";
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-34, -30);
  ctx.quadraticCurveTo(-24, -20, -8, -12);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(34, -30);
  ctx.quadraticCurveTo(24, -20, 8, -12);
  ctx.stroke();

  ctx.strokeStyle = "rgba(255, 220, 138, 0.8)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-41, -24);
  ctx.quadraticCurveTo(-34, -36, -21, -36);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(41, -24);
  ctx.quadraticCurveTo(34, -36, 21, -36);
  ctx.stroke();

  ctx.beginPath();
  roundedRectPath(ctx, -10, -21, 20, 23, 7);
  ctx.fillStyle = linearGradient(ctx, -10, -21, 10, 2, [
    [0, "#ffe9a8"],
    [0.5, "#f7c65e"],
    [1, "#c98f20"],
  ]);
  ctx.fill();
  ctx.strokeStyle = "#a56d16";
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-3, -12, 2.6, 6, 0.15, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.fill();
}

function drawSantaHatSticker(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(-30, 28);
  ctx.bezierCurveTo(-31, 2, -14, -34, 18, -42);
  ctx.bezierCurveTo(36, -46, 50, -28, 44, -10);
  ctx.bezierCurveTo(37, 5, 28, 15, 24, 28);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, -24, -38, 30, 28, [
    [0, "#ff6b78"],
    [0.45, "#e6394b"],
    [1, "#a91627"],
  ]);
  ctx.fill();
  ctx.strokeStyle = "#8d1220";
  ctx.lineWidth = 2.4;
  ctx.stroke();
  clearShadow(ctx);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-21, 20);
  ctx.bezierCurveTo(-16, -5, -2, -28, 18, -35);
  ctx.stroke();

  ctx.save();
  setShadow(ctx, "rgba(0, 0, 0, 0.25)", 3, 2);
  ctx.beginPath();
  ctx.arc(37, -11, 12.5, 0, Math.PI * 2);
  ctx.fillStyle = radialGradient(ctx, 33, -15, 2, 37, -11, 14, [
    [0, "#ffffff"],
    [0.7, "#eef7ff"],
    [1, "#c6dcee"],
  ]);
  ctx.fill();
  ctx.strokeStyle = "#b9d2e6";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  const brimGradient = linearGradient(ctx, -39, 22, -39, 46, [
    [0, "#ffffff"],
    [1, "#d5e5f2"],
  ]);
  ctx.beginPath();
  roundedRectPath(ctx, -39, 22, 70, 22, 11);
  ctx.fillStyle = brimGradient;
  ctx.fill();
  const tufts: readonly (readonly [number, number, number])[] = [
    [-33, 28, 9],
    [-21, 39, 10],
    [-4, 26, 9],
    [12, 39, 10],
    [24, 27, 8],
  ];
  for (const [x, y, radius] of tufts) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = brimGradient;
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(143, 176, 203, 0.65)";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-33, 42);
  ctx.quadraticCurveTo(-10, 44, 7, 42);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(11, 42);
  ctx.quadraticCurveTo(18, 41, 25, 33);
  ctx.stroke();
}

function drawReindeerSticker(ctx: CanvasRenderingContext2D): void {
  ctx.strokeStyle = "#7b4b2a";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const antler = (direction: number) => {
    ctx.save();
    ctx.scale(direction, 1);
    ctx.beginPath();
    ctx.moveTo(11, -17);
    ctx.bezierCurveTo(15, -27, 22, -34, 24, -47);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(18, -30);
    ctx.bezierCurveTo(25, -33, 30, -38, 34, -45);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14, -23);
    ctx.bezierCurveTo(7, -28, 5, -35, 4, -41);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(21, -37);
    ctx.bezierCurveTo(17, -42, 13, -45, 8, -48);
    ctx.stroke();
    ctx.restore();
  };
  antler(1);
  antler(-1);

  const ear = (direction: number) => {
    ctx.save();
    ctx.scale(direction, 1);
    ctx.translate(28, -13);
    ctx.rotate(-0.55);
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#b97945";
    ctx.fill();
    ctx.strokeStyle = "#7b4b2a";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(1, 0, 8, 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f1c7a3";
    ctx.fill();
    ctx.restore();
  };
  ear(1);
  ear(-1);

  ctx.beginPath();
  ctx.moveTo(-32, -6);
  ctx.bezierCurveTo(-36, -28, -16, -34, 0, -26);
  ctx.bezierCurveTo(16, -34, 36, -28, 32, -6);
  ctx.bezierCurveTo(38, 14, 28, 34, 0, 42);
  ctx.bezierCurveTo(-28, 34, -38, 14, -32, -6);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, -30, -26, 26, 42, [
    [0, "#d29a67"],
    [0.5, "#b97945"],
    [1, "#8a552c"],
  ]);
  ctx.fill();
  ctx.strokeStyle = "#6a3f20";
  ctx.lineWidth = 2.4;
  ctx.stroke();
  clearShadow(ctx);

  ctx.strokeStyle = "#8a552c";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-3, -25);
  ctx.quadraticCurveTo(0, -31, 3, -25);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, 23, 17, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = linearGradient(ctx, 0, 10, 0, 36, [
    [0, "#f8e3cc"],
    [1, "#e7c2a0"],
  ]);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(-22, 15, 7, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 150, 150, 0.32)";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(22, 15, 7, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 150, 150, 0.32)";
  ctx.fill();

  for (const eyeX of [-13, 13]) {
    ctx.beginPath();
    ctx.arc(eyeX, 3, 3.8, 0, Math.PI * 2);
    ctx.fillStyle = "#2a1710";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(eyeX - 1.2, 1.8, 1.3, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.fill();
  }

  ctx.beginPath();
  ctx.ellipse(0, 19, 8.5, 6.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = radialGradient(ctx, -2.5, 17, 1, 0, 19, 9, [
    [0, "#ff8f98"],
    [0.5, "#e6394b"],
    [1, "#a81728"],
  ]);
  ctx.fill();
  ctx.strokeStyle = "#7a0c1a";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-2.4, 17.3, 2.4, 1.5, -0.3, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
  ctx.fill();

  ctx.strokeStyle = "rgba(106, 63, 32, 0.65)";
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 27);
  ctx.quadraticCurveTo(0, 31, -5, 31);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 27);
  ctx.quadraticCurveTo(0, 31, 5, 31);
  ctx.stroke();
}

const STICKER_ART: Record<StickerKind, (ctx: CanvasRenderingContext2D) => void> = {
  snowflake: drawSnowflakeSticker,
  tree: drawTreeSticker,
  star: drawStarSticker,
  gift: drawGiftSticker,
  bell: drawBellSticker,
  "candy-cane": drawCandyCaneSticker,
  ornament: drawOrnamentSticker,
  ribbon: drawRibbonSticker,
  "santa-hat": drawSantaHatSticker,
  reindeer: drawReindeerSticker,
};

export function paintSticker(
  ctx: CanvasRenderingContext2D,
  kind: StickerKind,
  x: number,
  y: number,
  size: number,
  rotation = 0,
): void {
  if (!Number.isFinite(size) || size <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.scale(size / 100, size / 100);
  setShadow(ctx, "rgba(0, 0, 0, 0.32)", 4, 2.5);
  (STICKER_ART[kind] ?? STICKER_ART.star)(ctx);
  ctx.restore();
}

function drawCoverPhoto(ctx: CanvasRenderingContext2D, photo: DrawablePhoto): void {
  const crop = computeCoverCrop(photo.sourceWidth, photo.sourceHeight, W, H);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(photo.source, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, W, H);
}

function drawStudioBackdrop(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = linearGradient(ctx, 0, 0, W, H, [
    [0, "#14503d"],
    [0.45, "#0a3226"],
    [1, "#04130f"],
  ]);
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = radialGradient(ctx, 190, 170, 10, 190, 170, 560, [
    [0, "rgba(247, 198, 94, 0.3)"],
    [1, "rgba(247, 198, 94, 0)"],
  ]);
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = radialGradient(ctx, 900, 1130, 10, 900, 1130, 560, [
    [0, "rgba(215, 40, 59, 0.25)"],
    [1, "rgba(215, 40, 59, 0)"],
  ]);
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = radialGradient(ctx, W / 2, H * 0.48, 20, W / 2, H * 0.48, 470, [
    [0, "rgba(255, 247, 233, 0.08)"],
    [1, "rgba(255, 247, 233, 0)"],
  ]);
  ctx.fillRect(0, 0, W, H);

  const rand = seededRandom(42);
  for (let i = 0; i < 40; i += 1) {
    const x = rand() * W;
    const y = rand() * H;
    const radius = 1.5 + rand() * 3.8;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 247, 233, ${(0.12 + rand() * 0.28).toFixed(2)})`;
    ctx.fill();
  }
}

function drawCaption(ctx: CanvasRenderingContext2D, caption: CaptionState): void {
  if (!caption.text.trim()) return;
  const layout = computeCaptionLayout(ctx, caption);
  ctx.save();
  ctx.font = layout.font;
  ctx.textBaseline = "middle";
  ctx.textAlign = caption.align;
  ctx.fillStyle = caption.color;
  if (caption.shadow) setShadow(ctx, "rgba(0, 0, 0, 0.7)", caption.size * 0.12, caption.size * 0.06);
  const left = caption.x - layout.width / 2;
  const right = caption.x + layout.width / 2;
  const lineX = caption.align === "left" ? left : caption.align === "right" ? right : caption.x;
  layout.lines.forEach((line, index) => {
    if (!line) return;
    const lineY = caption.y - layout.height / 2 + layout.lineHeight * (index + 0.5);
    ctx.fillText(line, lineX, lineY);
  });
  ctx.restore();
}

export function paintPhotoBooth(ctx: CanvasRenderingContext2D, input: PaintPhotoBoothInput): void {
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  if (input.photo) drawCoverPhoto(ctx, input.photo);
  else drawStudioBackdrop(ctx);
  drawFrame(ctx, input.doc.frameId);
  for (const sticker of input.doc.stickers) {
    paintSticker(ctx, sticker.kind, sticker.x, sticker.y, sticker.size, sticker.rotation);
  }
  drawCaption(ctx, input.doc.caption);
  ctx.restore();
}

export async function renderPhotoBooth(
  input: PaintPhotoBoothInput & { scale?: number },
): Promise<HTMLCanvasElement> {
  await ensurePhotoBoothFont(input.doc.caption.fontId);
  const scale = input.scale && input.scale > 0 ? input.scale : 1;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(W * scale));
  canvas.height = Math.max(1, Math.round(H * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not available in this browser.");
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  paintPhotoBooth(ctx, input);
  return canvas;
}

export function photoBoothCanvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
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

export function paintFrameThumbnail(canvas: HTMLCanvasElement, frameId: PhotoBoothFrameId): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(canvas.width / W, canvas.height / H);
  drawStudioBackdrop(ctx);
  drawFrame(ctx, frameId);
  ctx.restore();
}

export function paintStickerThumbnail(canvas: HTMLCanvasElement, kind: StickerKind): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  paintSticker(ctx, kind, canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.76, 0);
}
