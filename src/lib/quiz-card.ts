import { wrapTextLines } from "./wish-canvas";
import type { FestiveSpirit, FestiveSpiritId } from "./quiz";

export const QUIZ_CARD_WIDTH = 1080;
export const QUIZ_CARD_HEIGHT = 1350;
export const QUIZ_CARD_EXPORT_SCALE = 2;

const TAU = Math.PI * 2;
const BODY_FALLBACK = "Nunito, ui-sans-serif, system-ui, sans-serif";
const DISPLAY_FALLBACK = '"Mountains of Christmas", Georgia, serif';

export function buildQuizCardFileName(spiritId: FestiveSpiritId): string {
  return `christmas-spirit-${spiritId}.png`;
}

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

  await Promise.all(weights.map((weight) => load(weight, primary)));
  await Promise.all(weights.map((weight) => load(weight, family)));
  try {
    await document.fonts.ready;
  } catch {
    // Fall through to the next family in the stack.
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

function withAlpha(hex: string, alpha: number): string {
  const normalized = hex.replace("#", "");
  const value = normalized.length === 3
    ? normalized.split("").map((part) => part + part).join("")
    : normalized;
  const r = Number.parseInt(value.slice(0, 2), 16);
  const g = Number.parseInt(value.slice(2, 4), 16);
  const b = Number.parseInt(value.slice(4, 6), 16);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return hex;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.arcTo(x + width, y, x + width, y + r, r);
  ctx.lineTo(x + width, y + height - r);
  ctx.arcTo(x + width, y + height, x + width - r, y + height, r);
  ctx.lineTo(x + r, y + height);
  ctx.arcTo(x, y + height, x, y + height - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  baselineY: number,
  tracking: number,
): void {
  const characters = Array.from(text);
  const widths = characters.map((character) => ctx.measureText(character).width);
  const total = widths.reduce((sum, width) => sum + width, 0) + tracking * Math.max(0, characters.length - 1);
  let x = centerX - total / 2;
  ctx.textAlign = "left";
  characters.forEach((character, index) => {
    ctx.fillText(character, x, baselineY);
    x += widths[index] + tracking;
  });
  ctx.textAlign = "center";
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha = 1,
): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  const pinch = radius * 0.28;
  ctx.moveTo(x, y - radius);
  ctx.quadraticCurveTo(x + pinch, y - pinch, x + radius, y);
  ctx.quadraticCurveTo(x + pinch, y + pinch, x, y + radius);
  ctx.quadraticCurveTo(x - pinch, y + pinch, x - radius, y);
  ctx.quadraticCurveTo(x - pinch, y - pinch, x, y - radius);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function starPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  points: number,
  outerRadius: number,
  innerRadius: number,
  rotation = -Math.PI / 2,
): void {
  ctx.beginPath();
  for (let index = 0; index < points * 2; index += 1) {
    const radius = index % 2 === 0 ? outerRadius : innerRadius;
    const angle = rotation + (index * Math.PI) / points;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function seedForSpirit(spiritId: FestiveSpiritId): number {
  let seed = 17;
  for (const character of spiritId) seed = (seed * 31 + character.charCodeAt(0)) >>> 0;
  return seed;
}

function drawBackground(ctx: CanvasRenderingContext2D, spirit: FestiveSpirit): void {
  const { palette } = spirit;
  const width = QUIZ_CARD_WIDTH;
  const height = QUIZ_CARD_HEIGHT;

  const base = ctx.createLinearGradient(0, 0, width * 0.35, height);
  base.addColorStop(0, palette.bg1);
  base.addColorStop(1, palette.bg2);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  const halo = ctx.createRadialGradient(width / 2, 300, 40, width / 2, 300, width * 0.72);
  halo.addColorStop(0, palette.glow);
  halo.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height);

  const random = seededRandom(seedForSpirit(spirit.id));
  for (let index = 0; index < 70; index += 1) {
    const x = random() * width;
    const y = random() * height;
    const radius = 1 + random() * 2.6;
    ctx.fillStyle = withAlpha(palette.ink, 0.08 + random() * 0.22);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }

  for (let index = 0; index < 9; index += 1) {
    const x = 60 + random() * (width - 120);
    const y = 60 + random() * (height - 120);
    const inMedallion = Math.hypot(x - width / 2, y - 304) < 200;
    if (inMedallion) continue;
    drawSparkle(ctx, x, y, 4 + random() * 5, palette.accent, 0.25 + random() * 0.3);
  }

  const shade = ctx.createLinearGradient(0, height * 0.68, 0, height);
  shade.addColorStop(0, "rgba(0, 0, 0, 0)");
  shade.addColorStop(1, "rgba(0, 0, 0, 0.28)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = withAlpha(palette.accent, 0.3);
  ctx.lineWidth = 2.5;
  roundedRectPath(ctx, 28, 28, width - 56, height - 56, 44);
  ctx.stroke();

  ctx.strokeStyle = withAlpha(palette.accent, 0.14);
  ctx.lineWidth = 1.5;
  roundedRectPath(ctx, 42, 42, width - 84, height - 84, 36);
  ctx.stroke();

  const corner = 74;
  [
    [corner, corner, 1, 1],
    [width - corner, corner, -1, 1],
    [corner, height - corner, 1, -1],
    [width - corner, height - corner, -1, -1],
  ].forEach(([x, y, sx, sy]) => {
    ctx.strokeStyle = withAlpha(palette.accent, 0.5);
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y + sy * 22);
    ctx.lineTo(x, y);
    ctx.lineTo(x + sx * 22, y);
    ctx.stroke();
  });
}

function drawCozyElfArt(ctx: CanvasRenderingContext2D, palette: FestiveSpirit["palette"]): void {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Steam
  ctx.strokeStyle = withAlpha("#fff7e9", 0.7);
  ctx.lineWidth = 7;
  [-28, -2, 24].forEach((dx, index) => {
    const top = index === 1 ? -84 : -74;
    ctx.beginPath();
    ctx.moveTo(dx, -50);
    ctx.bezierCurveTo(dx - 12, -60, dx + 12, -70, dx, top);
    ctx.stroke();
  });

  // Handle
  ctx.strokeStyle = "#fff7e9";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(46, 12, 27, -Math.PI * 0.52, Math.PI * 0.52);
  ctx.stroke();

  // Mug body
  roundedRectPath(ctx, -74, -24, 118, 90, 18);
  ctx.fillStyle = "#fff7e9";
  ctx.fill();

  // Red band clipped to the mug
  ctx.save();
  roundedRectPath(ctx, -74, -24, 118, 90, 18);
  ctx.clip();
  ctx.fillStyle = "#c92034";
  ctx.fillRect(-74, 14, 118, 22);
  ctx.fillStyle = "#ffe6a3";
  ctx.fillRect(-74, 36, 118, 4);
  ctx.restore();

  // Rim and cocoa
  ctx.fillStyle = "#ffe6a3";
  ctx.beginPath();
  ctx.ellipse(-15, -24, 59, 17, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#6b3a22";
  ctx.beginPath();
  ctx.ellipse(-15, -23, 50, 12, 0, 0, TAU);
  ctx.fill();

  // Marshmallows
  const marshmallows: Array<[number, number, number, string]> = [
    [-38, -28, -0.25, "#fffdf7"],
    [-12, -24, 0.2, "#fff4dd"],
    [12, -30, -0.15, "#fffdf7"],
  ];
  marshmallows.forEach(([x, y, rotation, fill]) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    roundedRectPath(ctx, -13, -8, 26, 16, 7);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  });

  // Mug highlight
  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  roundedRectPath(ctx, -64, -10, 8, 34, 4);
  ctx.fill();

  drawSparkle(ctx, -86, -58, 10, palette.accent, 0.9);
  drawSparkle(ctx, 82, -50, 7, palette.accent, 0.75);
  drawSparkle(ctx, -78, 58, 6, "#fff7e9", 0.6);

  ctx.restore();
}

function drawJollySparkArt(ctx: CanvasRenderingContext2D, palette: FestiveSpirit["palette"]): void {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Streamers
  const streamers: Array<[string, number, () => void]> = [
    ["#ffe4a3", 5, () => {
      ctx.moveTo(-92, -50);
      ctx.bezierCurveTo(-72, -82, -42, -64, -48, -88);
    }],
    ["#fff7e9", 4.5, () => {
      ctx.moveTo(88, -54);
      ctx.bezierCurveTo(70, -82, 94, -88, 78, -98);
    }],
    ["#8fe0b4", 4.5, () => {
      ctx.moveTo(-90, 44);
      ctx.bezierCurveTo(-70, 68, -58, 44, -46, 68);
    }],
  ];
  streamers.forEach(([color, width, build]) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    build();
    ctx.stroke();
  });

  // Confetti pieces
  const confetti: Array<[number, number, number, number, string]> = [
    [-66, -70, 0.5, 14, "#ffe4a3"],
    [66, -72, -0.4, 12, "#fff7e9"],
    [92, -4, 0.8, 12, "#8fe0b4"],
    [-94, 4, -0.3, 11, "#fff7e9"],
    [56, 66, 0.4, 13, "#ffe4a3"],
    [-58, 72, -0.7, 12, "#ffb3bb"],
    [4, -92, 0.25, 12, "#ffb3bb"],
    [12, 88, -0.5, 11, "#8fe0b4"],
  ];
  confetti.forEach(([x, y, rotation, size, color]) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.fillStyle = color;
    ctx.fillRect(-size / 2, -size / 3, size, size * 0.66);
    ctx.restore();
  });

  ctx.fillStyle = "#8fe0b4";
  [
    [-78, -18],
    [82, 30],
    [70, -28],
    [-46, 90],
  ].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, TAU);
    ctx.fill();
  });

  // Star
  starPath(ctx, 0, 6, 5, 70, 32);
  ctx.fillStyle = palette.accent;
  ctx.fill();
  ctx.strokeStyle = "#f0b24a";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Happy face
  ctx.fillStyle = "#7a1120";
  ctx.beginPath();
  ctx.arc(-18, -6, 5.5, 0, TAU);
  ctx.arc(18, -6, 5.5, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "#7a1120";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 8, 21, Math.PI * 0.16, Math.PI * 0.84);
  ctx.stroke();

  ctx.fillStyle = "rgba(255, 128, 128, 0.45)";
  ctx.beginPath();
  ctx.arc(-30, 13, 7, 0, TAU);
  ctx.arc(30, 13, 7, 0, TAU);
  ctx.fill();

  drawSparkle(ctx, -88, -78, 7, "#fff7e9", 0.85);
  drawSparkle(ctx, 86, 66, 8, palette.accent, 0.85);
  drawSparkle(ctx, -30, -86, 5, "#fff7e9", 0.65);

  ctx.restore();
}

function drawSnowDreamerArt(ctx: CanvasRenderingContext2D, palette: FestiveSpirit["palette"]): void {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.translate(0, -2);

  const armColor = "#f2fbff";
  const outer = 78;

  for (let arm = 0; arm < 6; arm += 1) {
    const angle = (arm * Math.PI) / 3 - Math.PI / 2;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    ctx.strokeStyle = armColor;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(dx * outer, dy * outer);
    ctx.stroke();

    const branches: Array<[number, number, number]> = [
      [0.52, 22, 6],
      [0.78, 14, 5],
    ];
    branches.forEach(([ratio, length, width]) => {
      const bx = dx * outer * ratio;
      const by = dy * outer * ratio;
      [-1, 1].forEach((side) => {
        const branchAngle = angle + side * Math.PI * 0.24;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(branchAngle) * length, by + Math.sin(branchAngle) * length);
        ctx.stroke();
      });
    });

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(dx * outer, dy * outer, 5.5, 0, TAU);
    ctx.fill();
  }

  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = withAlpha("#ffffff", 0.75);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, TAU);
  ctx.stroke();

  drawSparkle(ctx, -86, -74, 8, palette.accent, 0.85);
  drawSparkle(ctx, 84, -66, 6, "#ffffff", 0.7);
  drawSparkle(ctx, -72, 76, 5, "#ffffff", 0.6);
  drawSparkle(ctx, 80, 72, 7, palette.accent, 0.8);

  ctx.restore();
}

function drawMusicNote(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 8, -0.35, 0, TAU);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(9, -2);
  ctx.lineTo(9, -36);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(9, -36);
  ctx.bezierCurveTo(20, -32, 27, -22, 24, -8);
  ctx.stroke();
  ctx.restore();
}

function drawMidnightCarolerArt(ctx: CanvasRenderingContext2D, palette: FestiveSpirit["palette"]): void {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Crescent moon
  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.arc(-16, -4, 58, 0, TAU);
  ctx.fill();
  ctx.fillStyle = palette.card;
  ctx.beginPath();
  ctx.arc(10, -20, 50, 0, TAU);
  ctx.fill();

  // Tiny rosy sparkle on the moon's face
  drawSparkle(ctx, -34, -14, 7, "#fff7e9", 0.8);

  // Notes
  drawMusicNote(ctx, 34, 22, 1, "#f4f6ff");
  drawMusicNote(ctx, 62, 54, 0.78, palette.accent);

  // Stars
  drawSparkle(ctx, 42, -62, 11, palette.accent, 0.95);
  drawSparkle(ctx, 82, -18, 7, "#f4f6ff", 0.8);
  drawSparkle(ctx, -76, -68, 6, "#f4f6ff", 0.65);
  drawSparkle(ctx, 20, -88, 5, "#f4f6ff", 0.6);
  drawSparkle(ctx, -82, 54, 7, palette.accent, 0.75);

  ctx.fillStyle = "rgba(244, 246, 255, 0.7)";
  [
    [70, -70, 3],
    [88, 30, 2.5],
    [-66, 78, 2.5],
  ].forEach(([x, y, r]) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  });

  ctx.restore();
}

function drawSpiritArtwork(ctx: CanvasRenderingContext2D, spirit: FestiveSpirit, cx: number, cy: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 120, 0, TAU);
  ctx.clip();
  ctx.translate(cx, cy);

  if (spirit.id === "cozy-elf") drawCozyElfArt(ctx, spirit.palette);
  else if (spirit.id === "jolly-spark") drawJollySparkArt(ctx, spirit.palette);
  else if (spirit.id === "snow-dreamer") drawSnowDreamerArt(ctx, spirit.palette);
  else drawMidnightCarolerArt(ctx, spirit.palette);

  ctx.restore();
}

function drawMedallion(ctx: CanvasRenderingContext2D, spirit: FestiveSpirit, cx: number, cy: number): void {
  const { palette } = spirit;

  const glow = ctx.createRadialGradient(cx, cy, 60, cx, cy, 250);
  glow.addColorStop(0, palette.glow);
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 250, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.strokeStyle = withAlpha(palette.accent, 0.3);
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 10]);
  ctx.beginPath();
  ctx.arc(cx, cy, 170, 0, TAU);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = palette.card;
  ctx.beginPath();
  ctx.arc(cx, cy, 132, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 132, 0, TAU);
  ctx.clip();
  const sheen = ctx.createRadialGradient(cx, cy - 78, 10, cx, cy, 190);
  sheen.addColorStop(0, withAlpha(palette.accent, 0.2));
  sheen.addColorStop(0.55, withAlpha(palette.accent, 0.04));
  sheen.addColorStop(1, "rgba(0, 0, 0, 0.18)");
  ctx.fillStyle = sheen;
  ctx.fillRect(cx - 140, cy - 140, 280, 280);
  ctx.restore();

  ctx.strokeStyle = withAlpha(palette.accent, 0.75);
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 132, 0, TAU);
  ctx.stroke();

  ctx.strokeStyle = withAlpha(palette.accent, 0.24);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 142, 0, TAU);
  ctx.stroke();

  drawSpiritArtwork(ctx, spirit, cx, cy);
}

function drawTraitPills(
  ctx: CanvasRenderingContext2D,
  traits: readonly string[],
  firstRowTop: number,
  bodyFamily: string,
  palette: FestiveSpirit["palette"],
): number {
  const font = `700 22px ${bodyFamily}`;
  ctx.font = font;
  const pillHeight = 48;
  const pillPadding = 24;
  const gap = 12;
  const maxRowWidth = 840;
  const pills = traits.map((trait) => ({
    text: trait,
    width: Math.ceil(ctx.measureText(trait).width) + pillPadding * 2,
  }));

  const rows: typeof pills[] = [];
  let currentRow: typeof pills = [];
  let currentWidth = 0;
  pills.forEach((pill) => {
    const extra = currentRow.length === 0 ? pill.width : pill.width + gap;
    if (currentRow.length > 0 && currentWidth + extra > maxRowWidth) {
      rows.push(currentRow);
      currentRow = [pill];
      currentWidth = pill.width;
    } else {
      currentRow.push(pill);
      currentWidth += extra;
    }
  });
  if (currentRow.length > 0) rows.push(currentRow);

  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  rows.forEach((row, rowIndex) => {
    const rowWidth = row.reduce((sum, pill) => sum + pill.width, 0) + gap * (row.length - 1);
    let x = QUIZ_CARD_WIDTH / 2 - rowWidth / 2;
    const top = firstRowTop + rowIndex * (pillHeight + 10);
    row.forEach((pill) => {
      roundedRectPath(ctx, x, top, pill.width, pillHeight, pillHeight / 2);
      ctx.fillStyle = palette.accentSoft;
      ctx.fill();
      ctx.strokeStyle = withAlpha(palette.accent, 0.5);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = palette.ink;
      ctx.fillText(pill.text, x + pill.width / 2, top + pillHeight / 2 + 1);
      x += pill.width + gap;
    });
  });

  ctx.textBaseline = "alphabetic";
  return firstRowTop + rows.length * pillHeight + (rows.length - 1) * 10;
}

export async function renderQuizResultCard(spirit: FestiveSpirit): Promise<HTMLCanvasElement> {
  const [displayFamily, bodyFamily] = await Promise.all([
    Promise.resolve(resolveFontFamily("var(--font-cw-display)", DISPLAY_FALLBACK)).then(async (family) => {
      await ensureFontLoaded(family, spirit.name);
      return family;
    }),
    Promise.resolve(resolveFontFamily("var(--font-cw-body)", BODY_FALLBACK)).then(async (family) => {
      await ensureFontLoaded(family, spirit.tagline);
      return family;
    }),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = QUIZ_CARD_WIDTH * QUIZ_CARD_EXPORT_SCALE;
  canvas.height = QUIZ_CARD_HEIGHT * QUIZ_CARD_EXPORT_SCALE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create the result card canvas.");
  ctx.scale(QUIZ_CARD_EXPORT_SCALE, QUIZ_CARD_EXPORT_SCALE);

  const { palette } = spirit;
  const centerX = QUIZ_CARD_WIDTH / 2;
  const maxTextWidth = 840;

  drawBackground(ctx, spirit);

  // Top eyebrow
  ctx.font = `700 21px ${bodyFamily}`;
  ctx.fillStyle = palette.accent;
  ctx.textBaseline = "alphabetic";
  drawTrackedText(ctx, "WHICH FESTIVE SPIRIT ARE YOU?", centerX, 92, 5);

  // Medallion
  const medallionCy = 304;
  drawMedallion(ctx, spirit, centerX, medallionCy);

  // Label
  ctx.font = `700 20px ${bodyFamily}`;
  ctx.fillStyle = withAlpha(palette.muted, 0.95);
  drawTrackedText(ctx, "YOUR FESTIVE SPIRIT IS", centerX, 486, 6);

  // Name (fit to width)
  let nameSize = 96;
  ctx.font = `700 ${nameSize}px ${displayFamily}`;
  while (nameSize > 54 && ctx.measureText(spirit.name).width > 880) {
    nameSize -= 2;
    ctx.font = `700 ${nameSize}px ${displayFamily}`;
  }
  ctx.fillStyle = palette.ink;
  ctx.textAlign = "center";
  ctx.fillText(spirit.name, centerX, 590);

  // Tagline
  const taglineFont = `700 29px ${bodyFamily}`;
  ctx.font = taglineFont;
  const taglineLines = wrapTextLines(spirit.tagline, maxTextWidth, (text) => ctx.measureText(text).width);
  let cursorY = 644;
  const taglineLineHeight = 39;
  ctx.fillStyle = palette.muted;
  ctx.font = taglineFont;
  taglineLines.forEach((line, index) => {
    ctx.fillText(line, centerX, cursorY + index * taglineLineHeight);
  });
  cursorY += (taglineLines.length - 1) * taglineLineHeight;

  // Divider
  const dividerY = cursorY + 40;
  ctx.strokeStyle = withAlpha(palette.accent, 0.5);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(centerX - 178, dividerY);
  ctx.lineTo(centerX - 28, dividerY);
  ctx.moveTo(centerX + 28, dividerY);
  ctx.lineTo(centerX + 178, dividerY);
  ctx.stroke();
  starPath(ctx, centerX, dividerY, 4, 11, 4, 0);
  ctx.fillStyle = palette.accent;
  ctx.fill();

  // Description
  const descFont = `500 27px ${bodyFamily}`;
  const descLineHeight = 42;
  ctx.font = descFont;
  const descLines = wrapTextLines(spirit.description, 840, (text) => ctx.measureText(text).width);
  ctx.fillStyle = palette.ink;
  ctx.font = descFont;
  let descY = dividerY + 52;
  descLines.forEach((line, index) => {
    ctx.fillText(line, centerX, descY + index * descLineHeight);
  });
  descY += (descLines.length - 1) * descLineHeight;

  // Traits
  const traitsTop = descY + 34;
  const traitsBottom = drawTraitPills(ctx, spirit.traits, traitsTop, bodyFamily, palette);

  // Treat box
  const treatFont = `600 25px ${bodyFamily}`;
  const treatLineHeight = 36;
  const treatMaxWidth = 760;
  ctx.font = treatFont;
  const treatLines = wrapTextLines(spirit.treat, treatMaxWidth, (text) => ctx.measureText(text).width);
  const boxTop = traitsBottom + 28;
  const boxPadY = 25;
  const boxWidth = 860;
  const boxHeight = boxPadY * 2 + treatLines.length * treatLineHeight;
  roundedRectPath(ctx, centerX - boxWidth / 2, boxTop, boxWidth, boxHeight, 26);
  ctx.fillStyle = withAlpha(palette.card, 0.9);
  ctx.fill();
  ctx.strokeStyle = withAlpha(palette.accent, 0.38);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = palette.ink;
  ctx.font = treatFont;
  const treatFirstBaseline = boxTop + boxPadY + 26;
  treatLines.forEach((line, index) => {
    ctx.fillText(line, centerX, treatFirstBaseline + index * treatLineHeight);
  });
  drawSparkle(ctx, centerX - boxWidth / 2 + 22, boxTop + boxHeight / 2, 7, palette.accent, 0.85);
  drawSparkle(ctx, centerX + boxWidth / 2 - 22, boxTop + boxHeight / 2, 7, palette.accent, 0.85);

  // Footer
  ctx.font = `700 16px ${bodyFamily}`;
  ctx.fillStyle = withAlpha(palette.accent, 0.8);
  drawTrackedText(ctx, "CHRISTMAS GREETING  ·  FIND YOUR FESTIVE SPIRIT", centerX, QUIZ_CARD_HEIGHT - 46, 3);

  return canvas;
}
