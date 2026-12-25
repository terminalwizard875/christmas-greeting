import { ARCADE_DIFFICULTY_LABELS, type ArcadeDifficulty } from "./arcade";

export const CATCH_CANVAS_WIDTH = 720;
export const CATCH_CANVAS_HEIGHT = 900;
export const CATCH_ROUND_SECONDS = 60;
export const CATCH_ROUND_MS = CATCH_ROUND_SECONDS * 1000;
export const CATCH_POINTS_PRESENT = 10;
export const CATCH_POINTS_COAL = -5;
export const CATCH_BAG_HEIGHT = 116;
export const CATCH_BAG_BOTTOM_MARGIN = 26;
export const CATCH_ITEM_RADIUS = 34;

export type CatchItemKind = "present" | "coal";

export interface CatchDifficultyConfig {
  id: ArcadeDifficulty;
  label: string;
  summary: string;
  spawnStartMs: number;
  spawnMinMs: number;
  spawnDecayMsPerPoint: number;
  fallStartPxPerSec: number;
  fallMaxPxPerSec: number;
  fallGainPerPoint: number;
  coalChance: number;
  bagWidth: number;
  keyboardSpeedPxPerSec: number;
}

export const CATCH_DIFFICULTIES: Record<ArcadeDifficulty, CatchDifficultyConfig> = {
  easy: {
    id: "easy",
    label: ARCADE_DIFFICULTY_LABELS.easy,
    summary: "Gentle pace, wider bag, and fewer lumps of coal.",
    spawnStartMs: 950,
    spawnMinMs: 600,
    spawnDecayMsPerPoint: 1.0,
    fallStartPxPerSec: 185,
    fallMaxPxPerSec: 330,
    fallGainPerPoint: 0.45,
    coalChance: 0.16,
    bagWidth: 156,
    keyboardSpeedPxPerSec: 560,
  },
  normal: {
    id: "normal",
    label: ARCADE_DIFFICULTY_LABELS.normal,
    summary: "A steady festive flurry with a few more surprises.",
    spawnStartMs: 800,
    spawnMinMs: 440,
    spawnDecayMsPerPoint: 1.4,
    fallStartPxPerSec: 240,
    fallMaxPxPerSec: 440,
    fallGainPerPoint: 0.65,
    coalChance: 0.22,
    bagWidth: 138,
    keyboardSpeedPxPerSec: 640,
  },
  hard: {
    id: "hard",
    label: ARCADE_DIFFICULTY_LABELS.hard,
    summary: "Fast, packed, and plenty of coal. Bring quick hands.",
    spawnStartMs: 640,
    spawnMinMs: 320,
    spawnDecayMsPerPoint: 1.9,
    fallStartPxPerSec: 305,
    fallMaxPxPerSec: 560,
    fallGainPerPoint: 0.85,
    coalChance: 0.28,
    bagWidth: 120,
    keyboardSpeedPxPerSec: 720,
  },
};

export function getCatchConfig(difficulty: ArcadeDifficulty): CatchDifficultyConfig {
  return CATCH_DIFFICULTIES[difficulty] ?? CATCH_DIFFICULTIES.normal;
}

export function getCatchSpawnIntervalMs(config: CatchDifficultyConfig, score: number): number {
  const safeScore = Math.max(0, score);
  return Math.max(config.spawnMinMs, config.spawnStartMs - safeScore * config.spawnDecayMsPerPoint);
}

export function getCatchFallSpeed(config: CatchDifficultyConfig, score: number): number {
  const safeScore = Math.max(0, score);
  return Math.min(config.fallMaxPxPerSec, config.fallStartPxPerSec + safeScore * config.fallGainPerPoint);
}

export function applyCatchScore(currentScore: number, kind: CatchItemKind): number {
  const delta = kind === "present" ? CATCH_POINTS_PRESENT : CATCH_POINTS_COAL;
  return Math.max(0, Math.max(0, Math.floor(currentScore)) + delta);
}

export function clampBagX(x: number, config: CatchDifficultyConfig, width = CATCH_CANVAS_WIDTH): number {
  const margin = 18;
  const half = config.bagWidth / 2;
  const min = half + margin;
  const max = Math.max(min, width - half - margin);
  return Math.min(max, Math.max(min, x));
}

export function clampItemX(x: number, radius = CATCH_ITEM_RADIUS, width = CATCH_CANVAS_WIDTH): number {
  const margin = 16;
  const min = radius + margin;
  const max = Math.max(min, width - radius - margin);
  return Math.min(max, Math.max(min, x));
}

export function getBagTop(): number {
  return CATCH_CANVAS_HEIGHT - CATCH_BAG_BOTTOM_MARGIN - CATCH_BAG_HEIGHT;
}

export interface CatchRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface CatchItemHit {
  x: number;
  y: number;
  radius: number;
}

export function getBagHitbox(bagX: number, config: CatchDifficultyConfig): CatchRect {
  const top = getBagTop();
  return {
    left: bagX - config.bagWidth / 2,
    right: bagX + config.bagWidth / 2,
    top: top - 10,
    bottom: top + CATCH_BAG_HEIGHT * 0.62,
  };
}

export function circleIntersectsRect(
  cx: number,
  cy: number,
  radius: number,
  rect: CatchRect,
): boolean {
  const nearestX = Math.min(rect.right, Math.max(rect.left, cx));
  const nearestY = Math.min(rect.bottom, Math.max(rect.top, cy));
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy <= radius * radius;
}

export function isCatchCollision(
  item: CatchItemHit,
  bagX: number,
  config: CatchDifficultyConfig,
): boolean {
  return circleIntersectsRect(item.x, item.y, item.radius, getBagHitbox(bagX, config));
}

export function isCatchItemGone(y: number, radius: number, height = CATCH_CANVAS_HEIGHT): boolean {
  return y - radius > height;
}

export function getCatchRemainingMs(elapsedMs: number, durationMs = CATCH_ROUND_MS): number {
  return Math.max(0, durationMs - Math.max(0, elapsedMs));
}

export function getCatchRemainingSeconds(elapsedMs: number, durationMs = CATCH_ROUND_MS): number {
  return Math.ceil(getCatchRemainingMs(elapsedMs, durationMs) / 1000);
}

export function chooseCatchItemKind(
  coalChance: number,
  random: () => number,
  recentCoalStreak = 0,
): CatchItemKind {
  if (recentCoalStreak >= 2) return "present";
  const chance = Math.min(0.6, Math.max(0, coalChance));
  return random() < chance ? "coal" : "present";
}
