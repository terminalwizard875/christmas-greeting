"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CircleAlert,
  Clock,
  Gift,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import type { AddLeaderboardInput, ArcadeDifficulty, DifficultyBestScores } from "@/lib/arcade";
import { ARCADE_DIFFICULTY_LABELS, formatClock } from "@/lib/arcade";
import {
  applyCatchScore,
  CATCH_BAG_HEIGHT,
  CATCH_CANVAS_HEIGHT,
  CATCH_CANVAS_WIDTH,
  CATCH_POINTS_COAL,
  CATCH_POINTS_PRESENT,
  CATCH_ROUND_MS,
  CATCH_ROUND_SECONDS,
  chooseCatchItemKind,
  clampBagX,
  clampItemX,
  getBagTop,
  getCatchConfig,
  getCatchFallSpeed,
  getCatchRemainingSeconds,
  getCatchSpawnIntervalMs,
  isCatchCollision,
  isCatchItemGone,
  type CatchDifficultyConfig,
  type CatchItemKind,
} from "@/lib/arcade-catch";
import { playArcadeSound } from "@/lib/arcade-sound";
import { ArcadeLeaderboardForm } from "./ArcadeLeaderboardForm";
import { DifficultyPicker } from "./DifficultyPicker";

type CatchPhase = "setup" | "playing" | "paused" | "results";

type SubmitScoreResult = { ok: true; name: string } | { ok: false; error: string };

interface CatchPresentsGameProps {
  soundEnabled: boolean;
  bestScores: DifficultyBestScores;
  onGameStart: () => void;
  onGameComplete: (gameId: "catch-presents", difficulty: ArcadeDifficulty, score: number) => void;
  onSubmitScore: (input: AddLeaderboardInput) => SubmitScoreResult;
  onBackToArcade: () => void;
}

interface CatchItem {
  id: number;
  kind: CatchItemKind;
  x: number;
  y: number;
  radius: number;
  rotation: number;
  spin: number;
  styleIndex: number;
}

interface CatchParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  rotation: number;
  spin: number;
  size: number;
  color: string;
  shape: "rect" | "circle";
  lifeMs: number;
  maxLifeMs: number;
}

interface CatchFloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  lifeMs: number;
  maxLifeMs: number;
}

interface CatchSnowflake {
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  phase: number;
  alpha: number;
}

interface CatchEngine {
  difficulty: ArcadeDifficulty;
  config: CatchDifficultyConfig;
  bagX: number;
  items: CatchItem[];
  particles: CatchParticle[];
  floatTexts: CatchFloatText[];
  snow: CatchSnowflake[];
  elapsedMs: number;
  score: number;
  presentsCaught: number;
  coalHits: number;
  spawnTimerMs: number;
  lastTimestamp: number | null;
  recentCoalStreak: number;
  lastSpawnX: number;
  nextItemId: number;
  bagFlashMs: number;
  shakeMs: number;
  lastReportedSecond: number;
  finished: boolean;
}

interface CatchRoundSummary {
  difficulty: ArcadeDifficulty;
  score: number;
  presents: number;
  coal: number;
  bestBefore: number | null;
}

const TAU = Math.PI * 2;
const RENDER_SCALE = 2;

const GIFT_STYLES = [
  { box: "#d42a3f", ribbon: "#ffe6a3", shadow: "#8f1326" },
  { box: "#1f8a5e", ribbon: "#fff7e9", shadow: "#0f5c3d" },
  { box: "#fff7e9", ribbon: "#d42a3f", shadow: "#c9a36b" },
  { box: "#e8a62c", ribbon: "#7a1120", shadow: "#a66e0e" },
] as const;

const COAL_SHAPE: ReadonlyArray<readonly [number, number]> = [
  [0, -1],
  [0.56, -0.82],
  [0.95, -0.34],
  [0.88, 0.26],
  [0.5, 0.84],
  [-0.06, 1],
  [-0.62, 0.76],
  [-0.95, 0.28],
  [-0.86, -0.32],
  [-0.52, -0.8],
];

const SNOW_STARS = Array.from({ length: 26 }, (_, index) => ({
  x: (index * 173 + 61) % CATCH_CANVAS_WIDTH,
  y: (index * 97 + 34) % 420,
  radius: 1 + ((index * 7) % 3),
  alpha: 0.25 + ((index * 11) % 5) * 0.1,
}));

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
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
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

function createSnow(): CatchSnowflake[] {
  return Array.from({ length: 48 }, () => ({
    x: Math.random() * CATCH_CANVAS_WIDTH,
    y: Math.random() * CATCH_CANVAS_HEIGHT,
    radius: 1.4 + Math.random() * 2.8,
    speed: 26 + Math.random() * 54,
    drift: 8 + Math.random() * 18,
    phase: Math.random() * TAU,
    alpha: 0.2 + Math.random() * 0.45,
  }));
}

function createEngine(difficulty: ArcadeDifficulty): CatchEngine {
  const config = getCatchConfig(difficulty);
  return {
    difficulty,
    config,
    bagX: clampBagX(CATCH_CANVAS_WIDTH / 2, config),
    items: [],
    particles: [],
    floatTexts: [],
    snow: createSnow(),
    elapsedMs: 0,
    score: 0,
    presentsCaught: 0,
    coalHits: 0,
    spawnTimerMs: 240,
    lastTimestamp: null,
    recentCoalStreak: 0,
    lastSpawnX: CATCH_CANVAS_WIDTH / 2,
    nextItemId: 1,
    bagFlashMs: 0,
    shakeMs: 0,
    lastReportedSecond: CATCH_ROUND_SECONDS,
    finished: false,
  };
}

function spawnCatchItem(engine: CatchEngine): void {
  const kind = chooseCatchItemKind(engine.config.coalChance, Math.random, engine.recentCoalStreak);
  engine.recentCoalStreak = kind === "coal" ? engine.recentCoalStreak + 1 : 0;
  const radius = (kind === "coal" ? 30 : 34) * (engine.difficulty === "hard" ? 0.94 : 1);
  let x = clampItemX(radius + 24 + Math.random() * (CATCH_CANVAS_WIDTH - (radius + 24) * 2), radius);
  for (let attempt = 0; attempt < 3 && Math.abs(x - engine.lastSpawnX) < 110; attempt += 1) {
    x = clampItemX(radius + 24 + Math.random() * (CATCH_CANVAS_WIDTH - (radius + 24) * 2), radius);
  }
  engine.lastSpawnX = x;
  engine.items.push({
    id: engine.nextItemId,
    kind,
    x,
    y: -radius - 18,
    radius,
    rotation: (Math.random() - 0.5) * 0.4,
    spin: (Math.random() - 0.5) * 1.1,
    styleIndex: Math.floor(Math.random() * GIFT_STYLES.length),
  });
  engine.nextItemId += 1;
}

function spawnBurst(engine: CatchEngine, x: number, y: number, kind: CatchItemKind): void {
  const presentColors = ["#ffe6a3", "#fff7e9", "#ff8a9a", "#8fe0b4", "#f7c65e"];
  const coalColors = ["#8794a2", "#5c6876", "#3a444f", "#a8b4c0"];
  const count = kind === "present" ? 14 : 9;
  for (let index = 0; index < count; index += 1) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5;
    const speed = (kind === "present" ? 110 : 70) + Math.random() * (kind === "present" ? 190 : 120);
    const lifeMs = 380 + Math.random() * 360;
    const paletteList = kind === "present" ? presentColors : coalColors;
    engine.particles.push({
      x: x + (Math.random() - 0.5) * 24,
      y: y + (Math.random() - 0.5) * 12,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      gravity: kind === "present" ? 560 : 680,
      rotation: Math.random() * TAU,
      spin: (Math.random() - 0.5) * 9,
      size: 4 + Math.random() * 6,
      color: paletteList[Math.floor(Math.random() * paletteList.length)],
      shape: kind === "present" ? (index % 3 === 0 ? "circle" : "rect") : "circle",
      lifeMs,
      maxLifeMs: lifeMs,
    });
  }
}

function drawFairyLights(ctx: CanvasRenderingContext2D): void {
  const colors = ["#ff6b78", "#ffe6a3", "#8fe0b4", "#fff7e9"];
  const swags: Array<[number, number, number, number, number, number]> = [
    [-20, 30, 170, 126, 370, 42],
    [350, 42, 540, 126, 740, 30],
  ];

  ctx.save();
  ctx.lineCap = "round";
  swags.forEach(([x0, y0, cx, cy, x1, y1], swagIndex) => {
    ctx.strokeStyle = "rgba(255, 230, 163, 0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();

    [0.16, 0.34, 0.5, 0.66, 0.84].forEach((t, bulbIndex) => {
      const inv = 1 - t;
      const x = inv * inv * x0 + 2 * inv * t * cx + t * t * x1;
      const y = inv * inv * y0 + 2 * inv * t * cy + t * t * y1 + 8;
      const color = colors[(bulbIndex + swagIndex * 2) % colors.length];
      const glow = ctx.createRadialGradient(x, y, 1, x, y, 24);
      glow.addColorStop(0, "rgba(255, 230, 163, 0.35)");
      glow.addColorStop(1, "rgba(255, 230, 163, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, 24, 0, TAU);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
      ctx.beginPath();
      ctx.arc(x - 2, y - 2.5, 2.2, 0, TAU);
      ctx.fill();
    });
  });
  ctx.restore();
}

function drawVillage(ctx: CanvasRenderingContext2D): void {
  const houses = [
    { x: 26, w: 104, h: 96, roof: 54 },
    { x: 150, w: 86, h: 74, roof: 46 },
    { x: 258, w: 118, h: 108, roof: 60 },
    { x: 404, w: 92, h: 80, roof: 48 },
    { x: 522, w: 110, h: 98, roof: 56 },
    { x: 650, w: 76, h: 70, roof: 42 },
  ];
  const baseY = 778;

  houses.forEach((house, index) => {
    const left = house.x;
    const top = baseY - house.h;
    ctx.fillStyle = index % 2 === 0 ? "#082524" : "#0a2c29";
    ctx.fillRect(left, top, house.w, house.h + 20);

    // Roof
    ctx.beginPath();
    ctx.moveTo(left - 10, top + 4);
    ctx.lineTo(left + house.w / 2, top - house.roof);
    ctx.lineTo(left + house.w + 10, top + 4);
    ctx.closePath();
    ctx.fillStyle = "#061c1c";
    ctx.fill();

    // Snow cap on the roof
    ctx.beginPath();
    ctx.moveTo(left - 8, top + 4);
    ctx.lineTo(left + house.w / 2, top - house.roof);
    ctx.lineTo(left + house.w + 8, top + 4);
    ctx.quadraticCurveTo(left + house.w * 0.72, top - 4, left + house.w * 0.5, top + 2);
    ctx.quadraticCurveTo(left + house.w * 0.24, top - 4, left - 8, top + 4);
    ctx.closePath();
    ctx.fillStyle = "#eaf6f1";
    ctx.fill();

    // Warm windows
    const windowY = top + house.h * 0.34;
    const windowSize = 16;
    const gap = 14;
    const windows = Math.max(1, Math.floor((house.w - 24) / (windowSize + gap)));
    const totalWidth = windows * windowSize + (windows - 1) * gap;
    const startX = left + (house.w - totalWidth) / 2;
    for (let windowIndex = 0; windowIndex < windows; windowIndex += 1) {
      const wx = startX + windowIndex * (windowSize + gap);
      const lit = (windowIndex + index) % 3 !== 0;
      ctx.fillStyle = lit ? "#ffd98a" : "#233f3b";
      roundedRectPath(ctx, wx, windowY, windowSize, windowSize + 4, 3);
      ctx.fill();
      if (lit) {
        ctx.strokeStyle = "rgba(122, 66, 12, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(wx + windowSize / 2, windowY);
        ctx.lineTo(wx + windowSize / 2, windowY + windowSize + 4);
        ctx.moveTo(wx, windowY + (windowSize + 4) / 2);
        ctx.lineTo(wx + windowSize, windowY + (windowSize + 4) / 2);
        ctx.stroke();
      }
    }
  });

  // Little pine silhouettes between houses
  [136, 242, 388, 506, 636].forEach((x, index) => {
    const treeHeight = 54 + (index % 2) * 18;
    ctx.fillStyle = "#0b322c";
    for (let tier = 0; tier < 3; tier += 1) {
      const width = 30 - tier * 7;
      const y = baseY - treeHeight + tier * (treeHeight * 0.28);
      ctx.beginPath();
      ctx.moveTo(x, y - 16);
      ctx.lineTo(x + width, y + 18);
      ctx.lineTo(x - width, y + 18);
      ctx.closePath();
      ctx.fill();
    }
  });
}

function drawBackground(ctx: CanvasRenderingContext2D, engine: CatchEngine): void {
  const W = CATCH_CANVAS_WIDTH;
  const H = CATCH_CANVAS_HEIGHT;

  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#041827");
  sky.addColorStop(0.5, "#082a2c");
  sky.addColorStop(1, "#0d3a2d");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Moon
  const moonGlow = ctx.createRadialGradient(590, 118, 20, 590, 118, 210);
  moonGlow.addColorStop(0, "rgba(255, 230, 163, 0.24)");
  moonGlow.addColorStop(1, "rgba(255, 230, 163, 0)");
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(590, 118, 210, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#fff2cf";
  ctx.beginPath();
  ctx.arc(590, 118, 44, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "rgba(214, 190, 140, 0.35)";
  ctx.beginPath();
  ctx.arc(576, 108, 9, 0, TAU);
  ctx.arc(604, 132, 6, 0, TAU);
  ctx.fill();

  // Distant stars
  SNOW_STARS.forEach((star) => {
    ctx.fillStyle = `rgba(255, 247, 233, ${star.alpha})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, TAU);
    ctx.fill();
  });

  drawFairyLights(ctx);
  drawVillage(ctx);

  // Snowy rooftop foreground
  const ground = ctx.createLinearGradient(0, 752, 0, H);
  ground.addColorStop(0, "#f4fbf8");
  ground.addColorStop(0.55, "#d6ece5");
  ground.addColorStop(1, "#aacfc5");
  ctx.fillStyle = ground;
  ctx.beginPath();
  ctx.moveTo(0, 774);
  ctx.bezierCurveTo(110, 752, 220, 782, 360, 770);
  ctx.bezierCurveTo(500, 758, 610, 786, 720, 764);
  ctx.lineTo(720, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(40, 806);
  ctx.bezierCurveTo(140, 790, 200, 816, 290, 804);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(430, 830);
  ctx.bezierCurveTo(520, 816, 590, 840, 680, 822);
  ctx.stroke();

  ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
  for (let index = 0; index < 16; index += 1) {
    const x = (index * 139 + 37) % W;
    const y = 800 + ((index * 53 + 21) % 84);
    ctx.beginPath();
    ctx.arc(x, y, 2 + (index % 3), 0, TAU);
    ctx.fill();
  }

  // Subtle time-progress tint along the bottom edge
  const remainingRatio = Math.max(0, 1 - engine.elapsedMs / CATCH_ROUND_MS);
  ctx.fillStyle = `rgba(4, 19, 15, ${0.2 * remainingRatio})`;
  ctx.fillRect(0, 0, W, H);
}

function drawSnowfall(ctx: CanvasRenderingContext2D, engine: CatchEngine): void {
  engine.snow.forEach((flake) => {
    ctx.fillStyle = `rgba(255, 255, 255, ${flake.alpha})`;
    ctx.beginPath();
    ctx.arc(flake.x, flake.y, flake.radius, 0, TAU);
    ctx.fill();
  });
}

function drawGift(ctx: CanvasRenderingContext2D, item: CatchItem): void {
  const style = GIFT_STYLES[item.styleIndex % GIFT_STYLES.length];
  const half = item.radius * 0.86;

  ctx.save();
  ctx.translate(item.x, item.y);
  const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 52);
  halo.addColorStop(0, "rgba(255, 230, 163, 0.22)");
  halo.addColorStop(1, "rgba(255, 230, 163, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, TAU);
  ctx.fill();

  ctx.rotate(item.rotation);
  roundedRectPath(ctx, -half, -half * 0.84, half * 2, half * 1.68, 9);
  ctx.fillStyle = style.box;
  ctx.fill();

  ctx.save();
  roundedRectPath(ctx, -half, -half * 0.84, half * 2, half * 1.68, 9);
  ctx.clip();
  ctx.fillStyle = style.ribbon;
  ctx.fillRect(-5.5, -half, 11, half * 2);
  ctx.fillRect(-half, -5, half * 2, 10);
  ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
  ctx.fillRect(-half, -half * 0.84, half * 2, 8);
  ctx.restore();

  roundedRectPath(ctx, -half, -half * 0.84, half * 2, half * 1.68, 9);
  ctx.strokeStyle = style.shadow;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Bow
  const bowY = -half * 0.84 - 4;
  ctx.lineWidth = 2;
  ctx.strokeStyle = style.shadow;
  ctx.fillStyle = style.ribbon;
  ctx.beginPath();
  ctx.ellipse(-9, bowY, 10, 7, -0.45, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(9, bowY, 10, 7, 0.45, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, bowY + 1, 4.5, 0, TAU);
  ctx.fillStyle = style.shadow;
  ctx.fill();

  // Little sparkle
  ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
  ctx.beginPath();
  ctx.arc(-half * 0.62, -half * 0.5, 2.6, 0, TAU);
  ctx.fill();

  ctx.restore();
}

function drawCoal(ctx: CanvasRenderingContext2D, item: CatchItem): void {
  const radius = item.radius;
  ctx.save();
  ctx.translate(item.x, item.y);
  const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 48);
  halo.addColorStop(0, "rgba(160, 190, 220, 0.16)");
  halo.addColorStop(1, "rgba(160, 190, 220, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 48, 0, TAU);
  ctx.fill();

  ctx.rotate(item.rotation);
  ctx.beginPath();
  COAL_SHAPE.forEach(([nx, ny], index) => {
    const x = nx * radius;
    const y = ny * radius;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();

  const fill = ctx.createLinearGradient(-radius, -radius, radius, radius);
  fill.addColorStop(0, "#66727f");
  fill.addColorStop(0.55, "#343d49");
  fill.addColorStop(1, "#141a21");
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = "#0a0e13";
  ctx.lineWidth = 2.5;
  ctx.lineJoin = "round";
  ctx.stroke();

  // Facets and cold glint
  ctx.strokeStyle = "rgba(210, 225, 240, 0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-radius * 0.58, -radius * 0.2);
  ctx.lineTo(-radius * 0.12, radius * 0.08);
  ctx.lineTo(radius * 0.46, -radius * 0.32);
  ctx.moveTo(-radius * 0.12, radius * 0.08);
  ctx.lineTo(-radius * 0.05, radius * 0.62);
  ctx.stroke();
  ctx.fillStyle = "rgba(230, 240, 250, 0.3)";
  ctx.beginPath();
  ctx.ellipse(-radius * 0.34, -radius * 0.44, radius * 0.22, radius * 0.12, -0.5, 0, TAU);
  ctx.fill();

  // Snow dusting
  ctx.fillStyle = "rgba(255, 247, 233, 0.8)";
  ctx.beginPath();
  ctx.arc(radius * 0.28, -radius * 0.56, 3.2, 0, TAU);
  ctx.arc(radius * 0.48, -radius * 0.34, 2.2, 0, TAU);
  ctx.fill();

  ctx.restore();
}

function drawBag(ctx: CanvasRenderingContext2D, engine: CatchEngine): void {
  const half = engine.config.bagWidth / 2;
  const top = getBagTop();

  ctx.save();
  ctx.translate(engine.bagX, top);

  ctx.fillStyle = "rgba(4, 19, 15, 0.28)";
  ctx.beginPath();
  ctx.ellipse(0, CATCH_BAG_HEIGHT + 2, half * 0.95, 13, 0, 0, TAU);
  ctx.fill();

  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(-half, 14);
    ctx.bezierCurveTo(-half - 4, 58, -half * 0.82, 96, -half * 0.56, 112);
    ctx.quadraticCurveTo(0, 126, half * 0.56, 112);
    ctx.bezierCurveTo(half * 0.82, 96, half + 4, 58, half, 14);
    ctx.closePath();
  };

  const bodyGradient = ctx.createLinearGradient(0, 0, 0, 124);
  bodyGradient.addColorStop(0, "#e0354a");
  bodyGradient.addColorStop(1, "#8f1326");
  bodyPath();
  ctx.fillStyle = bodyGradient;
  ctx.fill();

  ctx.save();
  bodyPath();
  ctx.clip();
  ctx.fillStyle = "rgba(255, 230, 163, 0.9)";
  ctx.fillRect(-half - 10, 36, half * 2 + 20, 11);
  ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
  ctx.fillRect(-half - 10, 47, half * 2 + 20, 3);
  ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
  ctx.beginPath();
  ctx.ellipse(-half * 0.42, 72, half * 0.24, 34, 0.35, 0, TAU);
  ctx.fill();
  ctx.restore();

  bodyPath();
  ctx.strokeStyle = "#ffe6a3";
  ctx.lineWidth = 3.5;
  ctx.lineJoin = "round";
  ctx.stroke();

  starPath(ctx, 0, 77, 5, 15, 6.6, -Math.PI / 2);
  ctx.fillStyle = "#ffe6a3";
  ctx.fill();
  ctx.strokeStyle = "#b37812";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Opening
  ctx.fillStyle = "#4a0b14";
  ctx.beginPath();
  ctx.ellipse(0, 14, half, 16, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "#ffe6a3";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 14, half, 16, 0, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = "#24050a";
  ctx.beginPath();
  ctx.ellipse(0, 16, Math.max(8, half - 10), 10, 0, 0, TAU);
  ctx.fill();

  if (engine.bagFlashMs > 0) {
    const alpha = engine.bagFlashMs / 180;
    const glow = ctx.createRadialGradient(0, 14, 10, 0, 14, half + 46);
    glow.addColorStop(0, `rgba(255, 230, 163, ${alpha * 0.4})`);
    glow.addColorStop(1, "rgba(255, 230, 163, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 14, half + 46, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 230, 163, ${alpha * 0.95})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 14, half + 9, 24, 0, 0, TAU);
    ctx.stroke();
  }

  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, engine: CatchEngine): void {
  engine.particles.forEach((particle) => {
    const alpha = Math.max(0, particle.lifeMs / particle.maxLifeMs);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(particle.x, particle.y);
    ctx.rotate(particle.rotation);
    ctx.fillStyle = particle.color;
    if (particle.shape === "rect") {
      ctx.fillRect(-particle.size / 2, -particle.size / 3, particle.size, particle.size * 0.66);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, particle.size * 0.42, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  });
}

function drawFloatTexts(ctx: CanvasRenderingContext2D, engine: CatchEngine): void {
  engine.floatTexts.forEach((floatText) => {
    const alpha = Math.min(1, Math.max(0, floatText.lifeMs / floatText.maxLifeMs) * 1.6);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '800 34px Nunito, ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.lineWidth = 6;
    ctx.strokeStyle = "rgba(4, 19, 15, 0.75)";
    ctx.lineJoin = "round";
    ctx.strokeText(floatText.text, floatText.x, floatText.y);
    ctx.fillStyle = floatText.color;
    ctx.fillText(floatText.text, floatText.x, floatText.y);
    ctx.restore();
  });
}

function renderCatchFrame(ctx: CanvasRenderingContext2D, engine: CatchEngine): void {
  const W = CATCH_CANVAS_WIDTH;
  const H = CATCH_CANVAS_HEIGHT;
  ctx.clearRect(0, 0, W, H);

  drawBackground(ctx, engine);
  drawSnowfall(ctx, engine);

  ctx.save();
  if (engine.shakeMs > 0) {
    const intensity = engine.shakeMs / 260;
    ctx.translate(Math.sin(engine.elapsedMs * 0.09) * 9 * intensity, Math.cos(engine.elapsedMs * 0.13) * 5 * intensity);
  }

  engine.items.forEach((item) => {
    if (item.kind === "present") drawGift(ctx, item);
    else drawCoal(ctx, item);
  });
  drawBag(ctx, engine);
  drawParticles(ctx, engine);
  drawFloatTexts(ctx, engine);
  ctx.restore();

  if (engine.shakeMs > 0) {
    const intensity = engine.shakeMs / 260;
    const vignette = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
    vignette.addColorStop(0, "rgba(214, 42, 63, 0)");
    vignette.addColorStop(1, `rgba(214, 42, 63, ${0.4 * intensity})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);
  }
}

export function CatchPresentsGame({
  soundEnabled,
  bestScores,
  onGameStart,
  onGameComplete,
  onSubmitScore,
  onBackToArcade,
}: CatchPresentsGameProps) {
  const [difficulty, setDifficulty] = useState<ArcadeDifficulty>("normal");
  const [phase, setPhase] = useState<CatchPhase>("setup");
  const [roundId, setRoundId] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(CATCH_ROUND_SECONDS);
  const [summary, setSummary] = useState<CatchRoundSummary | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<CatchEngine | null>(null);
  const keysRef = useRef({ left: false, right: false });
  const activePointerRef = useRef<number | null>(null);
  const bestBeforeRef = useRef<number | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  const onGameCompleteRef = useRef(onGameComplete);
  const resumeBtnRef = useRef<HTMLButtonElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    onGameCompleteRef.current = onGameComplete;
  }, [onGameComplete]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState !== "hidden") return;
      keysRef.current.left = false;
      keysRef.current.right = false;
      activePointerRef.current = null;
      setPhase((current) => (current === "playing" ? "paused" : current));
    };
    const handleWindowBlur = () => {
      keysRef.current.left = false;
      keysRef.current.right = false;
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleWindowBlur);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, []);

  useEffect(() => {
    if (phase === "playing") {
      canvasRef.current?.focus({ preventScroll: true });
    } else {
      keysRef.current.left = false;
      keysRef.current.right = false;
    }
    if (phase === "paused") {
      resumeBtnRef.current?.focus({ preventScroll: true });
    } else if (phase === "results") {
      resultHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [phase, roundId]);

  useEffect(() => {
    if (phase !== "playing") return;
    const engine = engineRef.current;
    const canvas = canvasRef.current;
    if (!engine || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
    engine.lastTimestamp = null;
    let rafId = 0;

    const step = (timestamp: number) => {
      if (engineRef.current !== engine || engine.finished) return;
      if (engine.lastTimestamp === null) engine.lastTimestamp = timestamp;
      const dtMs = Math.min(50, Math.max(0, timestamp - engine.lastTimestamp));
      engine.lastTimestamp = timestamp;
      const dt = dtMs / 1000;

      let direction = 0;
      if (keysRef.current.left) direction -= 1;
      if (keysRef.current.right) direction += 1;
      if (direction !== 0) {
        engine.bagX = clampBagX(
          engine.bagX + direction * engine.config.keyboardSpeedPxPerSec * dt,
          engine.config,
        );
      }

      engine.elapsedMs += dtMs;

      // Snow keeps drifting
      const elapsedSeconds = engine.elapsedMs / 1000;
      engine.snow.forEach((flake) => {
        flake.y += flake.speed * dt;
        flake.x += Math.sin(elapsedSeconds * 0.7 + flake.phase) * flake.drift * dt;
        if (flake.y > CATCH_CANVAS_HEIGHT + 10) {
          flake.y = -10;
          flake.x = Math.random() * CATCH_CANVAS_WIDTH;
        }
      });

      // Spawning
      engine.spawnTimerMs -= dtMs;
      if (engine.spawnTimerMs <= 0 && engine.elapsedMs < CATCH_ROUND_MS - 500) {
        spawnCatchItem(engine);
        engine.spawnTimerMs = getCatchSpawnIntervalMs(engine.config, engine.score);
      }

      // Falling items
      const fallSpeed = getCatchFallSpeed(engine.config, engine.score);
      const bagTop = getBagTop();
      for (let index = engine.items.length - 1; index >= 0; index -= 1) {
        const item = engine.items[index];
        item.y += fallSpeed * dt;
        item.rotation += item.spin * dt;

        if (isCatchCollision({ x: item.x, y: item.y, radius: item.radius }, engine.bagX, engine.config)) {
          engine.items.splice(index, 1);
          if (item.kind === "present") {
            engine.score = applyCatchScore(engine.score, "present");
            engine.presentsCaught += 1;
            engine.bagFlashMs = 180;
            engine.floatTexts.push({
              x: item.x,
              y: bagTop - 10,
              text: `+${CATCH_POINTS_PRESENT}`,
              color: "#ffe6a3",
              lifeMs: 820,
              maxLifeMs: 820,
            });
            spawnBurst(engine, item.x, bagTop - 2, "present");
            playArcadeSound("catch", soundEnabledRef.current);
            setScore(engine.score);
          } else {
            engine.score = applyCatchScore(engine.score, "coal");
            engine.coalHits += 1;
            engine.shakeMs = 260;
            engine.floatTexts.push({
              x: item.x,
              y: bagTop - 10,
              text: `${CATCH_POINTS_COAL}`,
              color: "#ff9aa5",
              lifeMs: 820,
              maxLifeMs: 820,
            });
            spawnBurst(engine, item.x, bagTop - 2, "coal");
            playArcadeSound("coal", soundEnabledRef.current);
            setScore(engine.score);
          }
          continue;
        }

        if (isCatchItemGone(item.y, item.radius)) engine.items.splice(index, 1);
      }

      // Particles
      for (let index = engine.particles.length - 1; index >= 0; index -= 1) {
        const particle = engine.particles[index];
        particle.lifeMs -= dtMs;
        if (particle.lifeMs <= 0) {
          engine.particles.splice(index, 1);
          continue;
        }
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.vy += particle.gravity * dt;
        particle.rotation += particle.spin * dt;
      }

      // Floating score text
      for (let index = engine.floatTexts.length - 1; index >= 0; index -= 1) {
        const floatText = engine.floatTexts[index];
        floatText.lifeMs -= dtMs;
        if (floatText.lifeMs <= 0) {
          engine.floatTexts.splice(index, 1);
          continue;
        }
        floatText.y -= 44 * dt;
      }

      engine.bagFlashMs = Math.max(0, engine.bagFlashMs - dtMs);
      engine.shakeMs = Math.max(0, engine.shakeMs - dtMs);

      const remainingSeconds = getCatchRemainingSeconds(engine.elapsedMs);
      if (remainingSeconds !== engine.lastReportedSecond) {
        engine.lastReportedSecond = remainingSeconds;
        setTimeLeft(remainingSeconds);
      }

      renderCatchFrame(ctx, engine);

      if (engine.elapsedMs >= CATCH_ROUND_MS) {
        engine.finished = true;
        engine.lastTimestamp = null;
        const finalSummary: CatchRoundSummary = {
          difficulty: engine.difficulty,
          score: engine.score,
          presents: engine.presentsCaught,
          coal: engine.coalHits,
          bestBefore: bestBeforeRef.current,
        };
        setSummary(finalSummary);
        setTimeLeft(0);
        setPhase("results");
        onGameCompleteRef.current("catch-presents", engine.difficulty, engine.score);
        playArcadeSound(engine.score > 0 ? "win" : "lose", soundEnabledRef.current);
        return;
      }

      rafId = window.requestAnimationFrame(step);
    };

    renderCatchFrame(ctx, engine);
    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (engineRef.current) engineRef.current.lastTimestamp = null;
    };
  }, [phase, roundId]);

  const startRound = (nextDifficulty: ArcadeDifficulty) => {
    bestBeforeRef.current = bestScores[nextDifficulty];
    engineRef.current = createEngine(nextDifficulty);
    keysRef.current = { left: false, right: false };
    activePointerRef.current = null;
    setDifficulty(nextDifficulty);
    setScore(0);
    setTimeLeft(CATCH_ROUND_SECONDS);
    setSummary(null);
    setRoundId((current) => current + 1);
    setPhase("playing");
    onGameStart();
  };

  const handlePause = () => {
    if (phase !== "playing") return;
    keysRef.current = { left: false, right: false };
    activePointerRef.current = null;
    setPhase("paused");
  };

  const handleResume = () => {
    if (phase !== "paused") return;
    playArcadeSound("click", soundEnabled);
    setPhase("playing");
  };

  const handleRestart = () => {
    playArcadeSound("click", soundEnabled);
    startRound(difficulty);
  };

  const handlePlayAgain = () => {
    playArcadeSound("click", soundEnabled);
    startRound(difficulty);
  };

  const handleChangeDifficulty = () => {
    playArcadeSound("click", soundEnabled);
    keysRef.current = { left: false, right: false };
    activePointerRef.current = null;
    engineRef.current = null;
    setSummary(null);
    setScore(0);
    setTimeLeft(CATCH_ROUND_SECONDS);
    setPhase("setup");
  };

  const updateBagFromClientX = (clientX: number) => {
    const engine = engineRef.current;
    const canvas = canvasRef.current;
    if (!engine || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    const logicalX = ((clientX - rect.left) / rect.width) * CATCH_CANVAS_WIDTH;
    engine.bagX = clampBagX(logicalX, engine.config);
  };

  const handleCanvasPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (phase !== "playing") return;
    event.preventDefault();
    canvasRef.current?.focus({ preventScroll: true });
    if (event.pointerType === "mouse") {
      updateBagFromClientX(event.clientX);
      return;
    }
    activePointerRef.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is an enhancement; dragging still works inside the canvas.
    }
    updateBagFromClientX(event.clientX);
  };

  const handleCanvasPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (phase !== "playing") return;
    if (event.pointerType === "mouse") {
      updateBagFromClientX(event.clientX);
      return;
    }
    if (activePointerRef.current !== event.pointerId) return;
    event.preventDefault();
    updateBagFromClientX(event.clientX);
  };

  const handleCanvasPointerEnd = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (activePointerRef.current !== event.pointerId) return;
    activePointerRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Already released.
    }
  };

  const handleCanvasKeyDown = (event: ReactKeyboardEvent<HTMLCanvasElement>) => {
    if (phase !== "playing") return;
    if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
      event.preventDefault();
      keysRef.current.left = true;
    } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
      event.preventDefault();
      keysRef.current.right = true;
    }
  };

  const handleCanvasKeyUp = (event: ReactKeyboardEvent<HTMLCanvasElement>) => {
    if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
      event.preventDefault();
      keysRef.current.left = false;
    } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
      event.preventDefault();
      keysRef.current.right = false;
    }
  };

  const handleCanvasBlur = () => {
    keysRef.current = { left: false, right: false };
  };

  const holdHandlers = (direction: "left" | "right") => ({
    onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (phase !== "playing") return;
      event.preventDefault();
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture failures.
      }
      keysRef.current[direction] = true;
    },
    onPointerUp: () => {
      keysRef.current[direction] = false;
    },
    onPointerCancel: () => {
      keysRef.current[direction] = false;
    },
    onLostPointerCapture: () => {
      keysRef.current[direction] = false;
    },
    onKeyDown: (event: ReactKeyboardEvent<HTMLButtonElement>) => {
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        keysRef.current[direction] = true;
      }
    },
    onKeyUp: (event: ReactKeyboardEvent<HTMLButtonElement>) => {
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        keysRef.current[direction] = false;
      }
    },
    onBlur: () => {
      keysRef.current[direction] = false;
    },
  });

  const selectedConfig = getCatchConfig(difficulty);
  const selectedBest = bestScores[difficulty];
  const isNewBest =
    summary !== null && summary.score > 0 && (summary.bestBefore === null || summary.score > summary.bestBefore);
  const bestAfterRound = bestScores[difficulty];

  if (phase === "setup") {
    return (
      <div className="cw-arcade-game cw-catch">
        <div className="cw-arcade-setup cw-glass">
          <div className="cw-arcade-setup-head">
            <span className="cw-arcade-setup-icon" aria-hidden="true">
              <Gift className="h-6 w-6" />
            </span>
            <div>
              <p className="cw-arcade-setup-kicker">Catch the Presents</p>
              <h3 className="cw-arcade-setup-title">Ready, set, catch!</h3>
              <p className="cw-arcade-setup-text">
                Keep the gift bag beneath the falling presents for sixty seconds — and give the
                cheeky lumps of coal a wide berth.
              </p>
            </div>
          </div>

          <ul className="cw-arcade-howto">
            <li>Move the gift bag with your mouse, a finger drag on the playfield, or the Left / Right arrow keys (A / D works too).</li>
            <li>Catch falling presents for +10 points each. Gifts fall faster and more often as your score climbs.</li>
            <li>Dodge the lumps of coal — each one knocks 5 points off your score.</li>
            <li>Survive all 60 seconds to finish the round and record your best score.</li>
          </ul>

          <div className="cw-catch-legend" aria-label="Scoring">
            <span className="cw-catch-legend-item cw-catch-legend-item--present">
              <Gift className="h-4 w-4" aria-hidden="true" />
              Present <strong>+{CATCH_POINTS_PRESENT}</strong>
            </span>
            <span className="cw-catch-legend-item cw-catch-legend-item--coal">
              <CircleAlert className="h-4 w-4" aria-hidden="true" />
              Coal <strong>{CATCH_POINTS_COAL}</strong>
            </span>
            <span className="cw-catch-legend-item">
              <Clock className="h-4 w-4" aria-hidden="true" />
              Round <strong>{CATCH_ROUND_SECONDS}s</strong>
            </span>
          </div>

          <DifficultyPicker
            value={difficulty}
            onChange={(next) => {
              setDifficulty(next);
              playArcadeSound("click", soundEnabled);
            }}
            label="Choose your pace"
          />
          <p className="cw-arcade-difficulty-summary">{selectedConfig.summary}</p>

          <div className="cw-arcade-setup-footer">
            <p className="cw-arcade-best-note">
              <Trophy className="h-4 w-4 flex-none" aria-hidden="true" />
              {selectedBest !== null
                ? `Your best on ${ARCADE_DIFFICULTY_LABELS[difficulty]}: ${selectedBest} points`
                : `No best score on ${ARCADE_DIFFICULTY_LABELS[difficulty]} yet — set the first one!`}
            </p>
            <button
              type="button"
              className="cw-btn cw-btn-gold cw-arcade-start-btn"
              onClick={() => {
                playArcadeSound("click", soundEnabled);
                startRound(difficulty);
              }}
            >
              <Play className="h-4 w-4" fill="currentColor" aria-hidden="true" />
              Start round
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "results" && summary) {
    return (
      <div className="cw-arcade-game cw-catch">
        <div className="cw-arcade-results cw-glass">
          <div className="cw-arcade-result-hero">
            <p className="cw-arcade-result-kicker">
              Catch the Presents <span aria-hidden="true">·</span> {ARCADE_DIFFICULTY_LABELS[summary.difficulty]}
            </p>
            <span className="cw-arcade-result-medal" aria-hidden="true">
              <Gift className="h-7 w-7" />
            </span>
            <h3 ref={resultHeadingRef} tabIndex={-1} className="cw-arcade-result-title">
              Round complete!
            </h3>
            <p className="cw-arcade-result-score">
              <strong>{summary.score}</strong>
              <span>points</span>
            </p>
            {isNewBest ? (
              <p className="cw-arcade-newbest">
                <Sparkles className="h-4 w-4 flex-none" aria-hidden="true" />
                New personal best on {ARCADE_DIFFICULTY_LABELS[summary.difficulty]}!
              </p>
            ) : (
              <p className="cw-arcade-best-note">
                <Trophy className="h-4 w-4 flex-none" aria-hidden="true" />
                Personal best on {ARCADE_DIFFICULTY_LABELS[summary.difficulty]}:{" "}
                {bestAfterRound !== null ? `${bestAfterRound} points` : "—"}
              </p>
            )}
          </div>

          <dl className="cw-arcade-result-stats">
            <div>
              <dt>Presents caught</dt>
              <dd>{summary.presents}</dd>
            </div>
            <div>
              <dt>Coal hits</dt>
              <dd>{summary.coal}</dd>
            </div>
            <div>
              <dt>Round length</dt>
              <dd>{CATCH_ROUND_SECONDS}s</dd>
            </div>
            <div>
              <dt>Difficulty</dt>
              <dd>{ARCADE_DIFFICULTY_LABELS[summary.difficulty]}</dd>
            </div>
          </dl>

          <div className="cw-arcade-result-actions">
            <button type="button" className="cw-btn cw-btn-gold" onClick={handlePlayAgain}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Play again
            </button>
            <button type="button" className="cw-btn cw-btn-ghost" onClick={handleChangeDifficulty}>
              Change difficulty
            </button>
            <button type="button" className="cw-btn cw-btn-ghost" onClick={onBackToArcade}>
              Back to Arcade
            </button>
          </div>

          <ArcadeLeaderboardForm
            key={`catch-${summary.difficulty}-${summary.score}-${roundId}`}
            gameId="catch-presents"
            difficulty={summary.difficulty}
            score={summary.score}
            onSubmit={(name) =>
              onSubmitScore({
                name,
                gameId: "catch-presents",
                difficulty: summary.difficulty,
                score: summary.score,
              })
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="cw-arcade-game cw-catch">
      <div className="cw-catch-hud" aria-label="Game status">
        <div className="cw-catch-hud-item">
          <span className="cw-catch-hud-label">Score</span>
          <strong className="cw-catch-hud-value">{score}</strong>
        </div>
        <div className="cw-catch-hud-item">
          <span className="cw-catch-hud-label">Time left</span>
          <strong className={`cw-catch-hud-value ${timeLeft <= 10 ? "is-urgent" : ""}`}>{formatClock(timeLeft)}</strong>
        </div>
        <div className="cw-catch-hud-item">
          <span className="cw-catch-hud-label">Best · {ARCADE_DIFFICULTY_LABELS[difficulty]}</span>
          <strong className="cw-catch-hud-value">{bestScores[difficulty] ?? "—"}</strong>
        </div>
      </div>

      <div className={`cw-catch-stage ${phase === "paused" ? "is-paused" : ""}`}>
        <canvas
          ref={canvasRef}
          className="cw-catch-canvas"
          width={CATCH_CANVAS_WIDTH * RENDER_SCALE}
          height={CATCH_CANVAS_HEIGHT * RENDER_SCALE}
          tabIndex={phase === "playing" ? 0 : -1}
          aria-label="Catch the Presents playfield. Move the gift bag with your mouse, a finger drag, the Left and Right arrow keys, or A and D. Catch presents and avoid coal."
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerEnd}
          onPointerCancel={handleCanvasPointerEnd}
          onKeyDown={handleCanvasKeyDown}
          onKeyUp={handleCanvasKeyUp}
          onBlur={handleCanvasBlur}
          onContextMenu={(event) => event.preventDefault()}
        />

        {phase === "paused" ? (
          <div
            className="cw-catch-pause"
            role="dialog"
            aria-labelledby="cw-catch-pause-title"
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                handleResume();
              }
            }}
          >
            <span className="cw-catch-pause-icon" aria-hidden="true">
              <Pause className="h-6 w-6" />
            </span>
            <h3 id="cw-catch-pause-title" className="cw-catch-pause-title">
              Paused
            </h3>
            <p className="cw-catch-pause-text">Take a breather — the snow will wait.</p>
            <div className="cw-catch-pause-actions">
              <button
                ref={resumeBtnRef}
                type="button"
                className="cw-btn cw-btn-gold"
                onClick={handleResume}
              >
                <Play className="h-4 w-4" fill="currentColor" aria-hidden="true" />
                Resume
              </button>
              <button type="button" className="cw-btn cw-btn-ghost" onClick={handleRestart}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Restart
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="cw-catch-controls">
        <button
          type="button"
          className="cw-catch-move-btn"
          disabled={phase !== "playing"}
          aria-label="Hold to move the gift bag left"
          {...holdHandlers("left")}
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          <span>Left</span>
        </button>

        <div className="cw-catch-action-btns">
          <button
            type="button"
            className="cw-btn cw-btn-ghost cw-btn-sm"
            onClick={handlePause}
            disabled={phase !== "playing"}
          >
            <Pause className="h-4 w-4" aria-hidden="true" />
            Pause
          </button>
          <button type="button" className="cw-btn cw-btn-ghost cw-btn-sm" onClick={handleRestart}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Restart
          </button>
        </div>

        <button
          type="button"
          className="cw-catch-move-btn"
          disabled={phase !== "playing"}
          aria-label="Hold to move the gift bag right"
          {...holdHandlers("right")}
        >
          <span>Right</span>
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <p className="cw-catch-tip">
        <Star className="h-3.5 w-3.5 flex-none" aria-hidden="true" />
        Mouse: move across the playfield · Touch: drag the playfield or hold Left / Right · Keyboard: click the
        playfield, then use ← → or A / D.
      </p>

      <p className="cw-sr-only" role="status" aria-live="polite" aria-atomic="true">
        {phase === "paused" ? "Game paused." : ""}
      </p>
    </div>
  );
}
