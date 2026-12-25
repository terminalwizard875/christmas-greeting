import { describe, expect, it } from "vitest";
import {
  MEMORY_COMPLETE_DELAY_MS,
  MEMORY_DIFFICULTIES,
  MEMORY_MISMATCH_DELAY_MS,
  MEMORY_SYMBOLS,
  MEMORY_SYMBOL_LABELS,
  buildMemoryDeck,
  buildMemoryDeckForDifficulty,
  calculateMemoryScore,
  getMemoryConfig,
  getMemoryPairCount,
  isMemoryMatch,
  shuffleWithRng,
  type MemoryCard,
} from "./arcade-memory";

function seededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe("memory match symbols and difficulties", () => {
  it("defines eighteen unique symbols with labels", () => {
    expect(MEMORY_SYMBOLS).toHaveLength(18);
    expect(new Set(MEMORY_SYMBOLS).size).toBe(18);
    for (const symbol of MEMORY_SYMBOLS) {
      expect(MEMORY_SYMBOL_LABELS[symbol].length).toBeGreaterThan(2);
    }
  });

  it("maps easy, normal, and hard to 8, 12, and 18 pairs", () => {
    expect(MEMORY_DIFFICULTIES.easy.pairs).toBe(8);
    expect(MEMORY_DIFFICULTIES.normal.pairs).toBe(12);
    expect(MEMORY_DIFFICULTIES.hard.pairs).toBe(18);
    expect(getMemoryPairCount("easy")).toBe(8);
    expect(getMemoryPairCount("normal")).toBe(12);
    expect(getMemoryPairCount("hard")).toBe(18);
    expect(getMemoryConfig("unknown" as never)).toBe(MEMORY_DIFFICULTIES.normal);
    expect(MEMORY_MISMATCH_DELAY_MS).toBeGreaterThan(0);
    expect(MEMORY_COMPLETE_DELAY_MS).toBeGreaterThan(0);
  });
});

describe("shuffleWithRng and deck building", () => {
  it("shuffles deterministically without mutating the source", () => {
    const source = [1, 2, 3, 4, 5, 6];
    const first = shuffleWithRng(source, seededRng(7));
    const second = shuffleWithRng(source, seededRng(7));
    expect(source).toEqual([1, 2, 3, 4, 5, 6]);
    expect(first).toEqual(second);
    expect([...first].sort((a, b) => a - b)).toEqual(source);
  });

  it("tolerates out-of-range random values", () => {
    const source = ["a", "b", "c", "d"];
    const result = shuffleWithRng(source, () => 5);
    expect([...result].sort()).toEqual([...source].sort());
    const nanResult = shuffleWithRng(source, () => Number.NaN);
    expect([...nanResult].sort()).toEqual([...source].sort());
  });

  it("builds a deck with each symbol appearing exactly twice", () => {
    for (const difficulty of ["easy", "normal", "hard"] as const) {
      const pairs = getMemoryPairCount(difficulty);
      const deck = buildMemoryDeckForDifficulty(difficulty, seededRng(42));
      expect(deck).toHaveLength(pairs * 2);
      expect(new Set(deck.map((card) => card.id)).size).toBe(pairs * 2);

      const counts = new Map<string, number>();
      for (const card of deck) counts.set(card.symbol, (counts.get(card.symbol) ?? 0) + 1);
      expect(counts.size).toBe(pairs);
      for (const count of counts.values()) expect(count).toBe(2);
    }
  });

  it("uses the first symbols for smaller decks and clamps pair counts", () => {
    const deck = buildMemoryDeck(3, seededRng(1));
    expect(new Set(deck.map((card) => card.symbol))).toEqual(new Set(MEMORY_SYMBOLS.slice(0, 3)));

    expect(buildMemoryDeck(0)).toHaveLength(2);
    expect(buildMemoryDeck(99)).toHaveLength(MEMORY_SYMBOLS.length * 2);
    expect(buildMemoryDeck(5.8)).toHaveLength(10);
  });
});

describe("memory matching and scoring", () => {
  const cardA: MemoryCard = { id: "tree-a", symbol: "tree" };
  const cardB: MemoryCard = { id: "tree-b", symbol: "tree" };
  const cardC: MemoryCard = { id: "gift-a", symbol: "gift" };

  it("matches only distinct cards with the same symbol", () => {
    expect(isMemoryMatch(cardA, cardB)).toBe(true);
    expect(isMemoryMatch(cardA, cardA)).toBe(false);
    expect(isMemoryMatch(cardA, cardC)).toBe(false);
  });

  it("rewards fewer moves and faster finishes, with a score floor", () => {
    expect(calculateMemoryScore(8, 8, 0)).toBe(960);
    expect(calculateMemoryScore(8, 12, 10)).toBe(960 - 4 * 6 - 10 * 2);
    expect(calculateMemoryScore(12, 12, 0)).toBe(1440);
    expect(calculateMemoryScore(18, 18, 0)).toBe(2160);
    expect(calculateMemoryScore(8, 100000, 100000)).toBe(50);
    expect(calculateMemoryScore(0, 0, 0)).toBe(120);
    expect(calculateMemoryScore(Number.NaN, Number.NaN, Number.NaN)).toBe(120);
    expect(calculateMemoryScore(8, 2, 0)).toBe(960);
    expect(calculateMemoryScore(8, 8, -10)).toBe(960);
  });
});
