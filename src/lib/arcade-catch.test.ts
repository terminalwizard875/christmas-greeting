import { describe, expect, it } from "vitest";
import {
  CATCH_BAG_BOTTOM_MARGIN,
  CATCH_BAG_HEIGHT,
  CATCH_CANVAS_HEIGHT,
  CATCH_CANVAS_WIDTH,
  CATCH_DIFFICULTIES,
  CATCH_ITEM_RADIUS,
  CATCH_POINTS_COAL,
  CATCH_POINTS_PRESENT,
  CATCH_ROUND_MS,
  CATCH_ROUND_SECONDS,
  applyCatchScore,
  chooseCatchItemKind,
  circleIntersectsRect,
  clampBagX,
  clampItemX,
  getBagHitbox,
  getBagTop,
  getCatchConfig,
  getCatchFallSpeed,
  getCatchRemainingMs,
  getCatchRemainingSeconds,
  getCatchSpawnIntervalMs,
  isCatchCollision,
  isCatchItemGone,
} from "./arcade-catch";

describe("catch the presents configuration", () => {
  it("exposes a 60-second round with matching canvas dimensions", () => {
    expect(CATCH_ROUND_SECONDS).toBe(60);
    expect(CATCH_ROUND_MS).toBe(60000);
    expect(CATCH_CANVAS_WIDTH).toBe(720);
    expect(CATCH_CANVAS_HEIGHT).toBe(900);
    expect(CATCH_POINTS_PRESENT).toBe(10);
    expect(CATCH_POINTS_COAL).toBe(-5);
  });

  it("gets harder from easy to normal to hard", () => {
    const easy = getCatchConfig("easy");
    const normal = getCatchConfig("normal");
    const hard = getCatchConfig("hard");
    expect(easy).toBe(CATCH_DIFFICULTIES.easy);
    expect(normal).toBe(CATCH_DIFFICULTIES.normal);
    expect(hard).toBe(CATCH_DIFFICULTIES.hard);
    expect(getCatchConfig("unknown" as never)).toBe(CATCH_DIFFICULTIES.normal);

    expect(easy.spawnStartMs).toBeGreaterThan(normal.spawnStartMs);
    expect(normal.spawnStartMs).toBeGreaterThan(hard.spawnStartMs);
    expect(easy.bagWidth).toBeGreaterThan(normal.bagWidth);
    expect(normal.bagWidth).toBeGreaterThan(hard.bagWidth);
    expect(easy.coalChance).toBeLessThan(normal.coalChance);
    expect(normal.coalChance).toBeLessThan(hard.coalChance);
    expect(easy.fallStartPxPerSec).toBeLessThan(normal.fallStartPxPerSec);
    expect(normal.fallStartPxPerSec).toBeLessThan(hard.fallStartPxPerSec);
  });

  it("speeds up spawning with score but never below the minimum interval", () => {
    const config = CATCH_DIFFICULTIES.normal;
    expect(getCatchSpawnIntervalMs(config, 0)).toBe(config.spawnStartMs);
    expect(getCatchSpawnIntervalMs(config, -50)).toBe(config.spawnStartMs);
    expect(getCatchSpawnIntervalMs(config, 50)).toBeLessThan(config.spawnStartMs);
    expect(getCatchSpawnIntervalMs(config, 100000)).toBe(config.spawnMinMs);
  });

  it("speeds up falling items with score up to the maximum", () => {
    const config = CATCH_DIFFICULTIES.hard;
    expect(getCatchFallSpeed(config, 0)).toBe(config.fallStartPxPerSec);
    expect(getCatchFallSpeed(config, -10)).toBe(config.fallStartPxPerSec);
    expect(getCatchFallSpeed(config, 50)).toBeGreaterThan(config.fallStartPxPerSec);
    expect(getCatchFallSpeed(config, 100000)).toBe(config.fallMaxPxPerSec);
  });

  it("clamps coal streak so presents are never starved", () => {
    expect(chooseCatchItemKind(0.2, () => 0.1)).toBe("coal");
    expect(chooseCatchItemKind(0.2, () => 0.9)).toBe("present");
    expect(chooseCatchItemKind(0.2, () => 0, 1)).toBe("coal");
    expect(chooseCatchItemKind(0.2, () => 0, 2)).toBe("present");
    expect(chooseCatchItemKind(5, () => 0.55)).toBe("coal");
    expect(chooseCatchItemKind(-1, () => 0)).toBe("present");
  });
});

describe("catch scoring, bounds, and collisions", () => {
  it("adds points for presents and subtracts for coal without going negative", () => {
    expect(applyCatchScore(0, "present")).toBe(10);
    expect(applyCatchScore(20, "present")).toBe(30);
    expect(applyCatchScore(20, "coal")).toBe(15);
    expect(applyCatchScore(3, "coal")).toBe(0);
    expect(applyCatchScore(0, "coal")).toBe(0);
    expect(applyCatchScore(12.9, "present")).toBe(22);
  });

  it("keeps the bag and falling items inside the playfield", () => {
    const config = CATCH_DIFFICULTIES.normal;
    const half = config.bagWidth / 2;
    expect(clampBagX(-100, config)).toBe(half + 18);
    expect(clampBagX(CATCH_CANVAS_WIDTH + 100, config)).toBe(CATCH_CANVAS_WIDTH - half - 18);
    expect(clampBagX(360, config)).toBe(360);

    expect(clampItemX(0)).toBe(CATCH_ITEM_RADIUS + 16);
    expect(clampItemX(CATCH_CANVAS_WIDTH)).toBe(CATCH_CANVAS_WIDTH - CATCH_ITEM_RADIUS - 16);
    expect(clampItemX(320, 20, 400)).toBe(320);
  });

  it("computes the bag hitbox from the bottom margin", () => {
    expect(getBagTop()).toBe(CATCH_CANVAS_HEIGHT - CATCH_BAG_BOTTOM_MARGIN - CATCH_BAG_HEIGHT);
    const config = CATCH_DIFFICULTIES.easy;
    const hitbox = getBagHitbox(300, config);
    expect(hitbox.left).toBe(300 - config.bagWidth / 2);
    expect(hitbox.right).toBe(300 + config.bagWidth / 2);
    expect(hitbox.top).toBe(getBagTop() - 10);
    expect(hitbox.bottom).toBe(getBagTop() + CATCH_BAG_HEIGHT * 0.62);
  });

  it("detects circle-to-rectangle intersections", () => {
    const rect = { left: 100, right: 200, top: 300, bottom: 400 };
    expect(circleIntersectsRect(150, 350, 10, rect)).toBe(true);
    expect(circleIntersectsRect(95, 350, 10, rect)).toBe(true);
    expect(circleIntersectsRect(80, 350, 10, rect)).toBe(false);
    expect(circleIntersectsRect(150, 280, 10, rect)).toBe(false);
  });

  it("registers a catch when an item reaches the bag mouth", () => {
    const config = CATCH_DIFFICULTIES.normal;
    const bagX = 360;
    const hitbox = getBagHitbox(bagX, config);
    const itemY = hitbox.top + 10;
    expect(isCatchCollision({ x: bagX, y: itemY, radius: CATCH_ITEM_RADIUS }, bagX, config)).toBe(true);
    expect(isCatchCollision({ x: 40, y: itemY, radius: CATCH_ITEM_RADIUS }, bagX, config)).toBe(false);
    expect(isCatchCollision({ x: bagX, y: 100, radius: CATCH_ITEM_RADIUS }, bagX, config)).toBe(false);
  });

  it("marks items gone once fully below the playfield", () => {
    expect(isCatchItemGone(CATCH_CANVAS_HEIGHT + CATCH_ITEM_RADIUS + 1, CATCH_ITEM_RADIUS)).toBe(true);
    expect(isCatchItemGone(CATCH_CANVAS_HEIGHT + CATCH_ITEM_RADIUS, CATCH_ITEM_RADIUS)).toBe(false);
    expect(isCatchItemGone(500, CATCH_ITEM_RADIUS)).toBe(false);
  });

  it("computes remaining round time with clamping", () => {
    expect(getCatchRemainingMs(0)).toBe(CATCH_ROUND_MS);
    expect(getCatchRemainingMs(15000)).toBe(45000);
    expect(getCatchRemainingMs(70000)).toBe(0);
    expect(getCatchRemainingMs(-500)).toBe(CATCH_ROUND_MS);

    expect(getCatchRemainingSeconds(0)).toBe(60);
    expect(getCatchRemainingSeconds(59500)).toBe(1);
    expect(getCatchRemainingSeconds(60000)).toBe(0);
    expect(getCatchRemainingSeconds(99999)).toBe(0);
  });
});
