import { ARCADE_DIFFICULTY_LABELS, type ArcadeDifficulty } from "./arcade";

export const MEMORY_SYMBOLS = [
  "tree",
  "santa-hat",
  "snowman",
  "gift",
  "reindeer",
  "bell",
  "snowflake",
  "candy-cane",
  "star",
  "stocking",
  "gingerbread",
  "wreath",
  "ornament",
  "holly",
  "candle",
  "mittens",
  "drum",
  "snow-globe",
] as const;

export type MemorySymbolId = (typeof MEMORY_SYMBOLS)[number];

export const MEMORY_SYMBOL_LABELS: Record<MemorySymbolId, string> = {
  tree: "Christmas tree",
  "santa-hat": "Santa hat",
  snowman: "Snowman",
  gift: "Gift box",
  reindeer: "Reindeer",
  bell: "Bell",
  snowflake: "Snowflake",
  "candy-cane": "Candy cane",
  star: "Star",
  stocking: "Stocking",
  gingerbread: "Gingerbread person",
  wreath: "Wreath",
  ornament: "Bauble",
  holly: "Holly sprig",
  candle: "Candle",
  mittens: "Mittens",
  drum: "Drum",
  "snow-globe": "Snow globe",
};

export interface MemoryDifficultyConfig {
  id: ArcadeDifficulty;
  label: string;
  pairs: number;
  columns: number;
  columnsWide: number;
  summary: string;
}

export const MEMORY_DIFFICULTIES: Record<ArcadeDifficulty, MemoryDifficultyConfig> = {
  easy: {
    id: "easy",
    label: ARCADE_DIFFICULTY_LABELS.easy,
    pairs: 8,
    columns: 4,
    columnsWide: 4,
    summary: "8 pairs · a gentle warm-up",
  },
  normal: {
    id: "normal",
    label: ARCADE_DIFFICULTY_LABELS.normal,
    pairs: 12,
    columns: 4,
    columnsWide: 6,
    summary: "12 pairs · a proper festive challenge",
  },
  hard: {
    id: "hard",
    label: ARCADE_DIFFICULTY_LABELS.hard,
    pairs: 18,
    columns: 4,
    columnsWide: 6,
    summary: "18 pairs · every symbol in the box",
  },
};

export const MEMORY_MISMATCH_DELAY_MS = 850;
export const MEMORY_COMPLETE_DELAY_MS = 700;

export interface MemoryCard {
  id: string;
  symbol: MemorySymbolId;
}

export function getMemoryConfig(difficulty: ArcadeDifficulty): MemoryDifficultyConfig {
  return MEMORY_DIFFICULTIES[difficulty] ?? MEMORY_DIFFICULTIES.normal;
}

export function getMemoryPairCount(difficulty: ArcadeDifficulty): number {
  return getMemoryConfig(difficulty).pairs;
}

export function shuffleWithRng<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomValue = rng();
    const bounded = Number.isFinite(randomValue) ? Math.min(Math.max(randomValue, 0), 0.999999999) : 0;
    const swapIndex = Math.floor(bounded * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function buildMemoryDeck(pairs: number, rng: () => number = Math.random): MemoryCard[] {
  const pairCount = Math.min(MEMORY_SYMBOLS.length, Math.max(1, Math.floor(pairs)));
  const selectedSymbols = MEMORY_SYMBOLS.slice(0, pairCount);
  const deck: MemoryCard[] = [];
  selectedSymbols.forEach((symbol) => {
    deck.push({ id: `${symbol}-a`, symbol }, { id: `${symbol}-b`, symbol });
  });
  return shuffleWithRng(deck, rng);
}

export function buildMemoryDeckForDifficulty(
  difficulty: ArcadeDifficulty,
  rng: () => number = Math.random,
): MemoryCard[] {
  return buildMemoryDeck(getMemoryPairCount(difficulty), rng);
}

export function isMemoryMatch(first: MemoryCard, second: MemoryCard): boolean {
  return first.id !== second.id && first.symbol === second.symbol;
}

export function calculateMemoryScore(pairs: number, moves: number, seconds: number): number {
  const safePairs = Math.max(1, Math.floor(Number.isFinite(pairs) ? pairs : 1));
  const safeMoves = Math.max(safePairs, Math.floor(Number.isFinite(moves) ? moves : safePairs));
  const safeSeconds = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const base = safePairs * 120;
  const movePenalty = (safeMoves - safePairs) * 6;
  const timePenalty = safeSeconds * 2;
  return Math.max(50, base - movePenalty - timePenalty);
}
