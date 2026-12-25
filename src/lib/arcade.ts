export type ArcadeGameId = "catch-presents" | "memory-match";
export type ArcadeDifficulty = "easy" | "normal" | "hard";

export const ARCADE_GAME_IDS: readonly ArcadeGameId[] = ["catch-presents", "memory-match"];
export const ARCADE_DIFFICULTIES: readonly ArcadeDifficulty[] = ["easy", "normal", "hard"];

export const ARCADE_DIFFICULTY_LABELS: Record<ArcadeDifficulty, string> = {
  easy: "Easy",
  normal: "Normal",
  hard: "Hard",
};

export interface ArcadeGameInfo {
  id: ArcadeGameId;
  title: string;
  kicker: string;
  description: string;
  meta: readonly string[];
  howTo: readonly string[];
}

export const ARCADE_GAMES: readonly ArcadeGameInfo[] = [
  {
    id: "catch-presents",
    title: "Catch the Presents",
    kicker: "60-second gift grab",
    description:
      "Slide your gift bag along the snowy rooftops, catch as many falling presents as you can, and dodge the cheeky lumps of coal.",
    meta: ["60-second round", "Mouse, touch & keyboard", "Easy · Normal · Hard"],
    howTo: [
      "Slide the gift bag with your mouse, a finger drag, or the Left / Right arrow keys (or A and D).",
      "Catch falling presents for +10 points each. They fall faster and more often as your score climbs.",
      "Avoid the lumps of coal — each one costs 5 points.",
      "Pause or restart whenever you like. Finish the round to record your score and personal best.",
    ],
  },
  {
    id: "memory-match",
    title: "Christmas Memory Match",
    kicker: "Festive pairs",
    description:
      "Flip the cards, remember where each festive symbol is hiding, and match every pair in as few moves as you can.",
    meta: ["8 · 12 · 18 pairs", "Gentle elapsed timer", "No countdown pressure"],
    howTo: [
      "Flip two cards at a time to find a matching pair of festive symbols.",
      "Matched cards stay face up. A mismatched pair flips back after a short pause.",
      "Clear the board to stop the clock. Fewer moves and a faster finish earn a higher score.",
      "Choose Easy for 8 pairs, Normal for 12, or Hard for all 18.",
    ],
  },
] as const;

export function isArcadeGameId(value: unknown): value is ArcadeGameId {
  return ARCADE_GAME_IDS.includes(value as ArcadeGameId);
}

export function isArcadeDifficulty(value: unknown): value is ArcadeDifficulty {
  return ARCADE_DIFFICULTIES.includes(value as ArcadeDifficulty);
}

export function getArcadeGameInfo(id: ArcadeGameId): ArcadeGameInfo {
  return ARCADE_GAMES.find((game) => game.id === id) ?? ARCADE_GAMES[0];
}

export const ARCADE_STATS_KEY = "christmas-greeting:arcade-stats:v1";
export const ARCADE_LEADERBOARD_KEY = "christmas-greeting:arcade-leaderboard:v1";
export const ARCADE_SOUND_KEY = "christmas-greeting:arcade-sound:v1";
export const PLAYER_NAME_MAX = 24;
export const LEADERBOARD_MAX_ENTRIES = 50;
export const LEADERBOARD_VISIBLE_LIMIT = 10;

export type DifficultyBestScores = Record<ArcadeDifficulty, number | null>;
export type ArcadeBestScores = Record<ArcadeGameId, DifficultyBestScores>;

export interface ArcadeStats {
  totalGamesPlayed: number;
  totalGamesCompleted: number;
  bestScores: ArcadeBestScores;
}

function createEmptyBestScores(): ArcadeBestScores {
  return {
    "catch-presents": { easy: null, normal: null, hard: null },
    "memory-match": { easy: null, normal: null, hard: null },
  };
}

export function createDefaultArcadeStats(): ArcadeStats {
  return {
    totalGamesPlayed: 0,
    totalGamesCompleted: 0,
    bestScores: createEmptyBestScores(),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toNonNegativeInt(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  return Math.floor(value);
}

export function parseArcadeStats(raw: string | null): ArcadeStats {
  const empty = createDefaultArcadeStats();
  if (!raw) return empty;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return empty;

    const stats = createDefaultArcadeStats();
    stats.totalGamesPlayed = toNonNegativeInt(parsed.totalGamesPlayed) ?? 0;
    stats.totalGamesCompleted = Math.min(
      toNonNegativeInt(parsed.totalGamesCompleted) ?? 0,
      stats.totalGamesPlayed,
    );

    if (isRecord(parsed.bestScores)) {
      for (const gameId of ARCADE_GAME_IDS) {
        const gameScores = parsed.bestScores[gameId];
        if (!isRecord(gameScores)) continue;
        for (const difficulty of ARCADE_DIFFICULTIES) {
          const best = toNonNegativeInt(gameScores[difficulty]);
          if (best !== null) stats.bestScores[gameId][difficulty] = best;
        }
      }
    }

    return stats;
  } catch {
    return empty;
  }
}

export function serializeArcadeStats(stats: ArcadeStats): string {
  return JSON.stringify({
    totalGamesPlayed: stats.totalGamesPlayed,
    totalGamesCompleted: stats.totalGamesCompleted,
    bestScores: stats.bestScores,
  });
}

export function recordGameStarted(stats: ArcadeStats): ArcadeStats {
  return { ...stats, totalGamesPlayed: stats.totalGamesPlayed + 1 };
}

export function recordGameCompleted(
  stats: ArcadeStats,
  gameId: ArcadeGameId,
  difficulty: ArcadeDifficulty,
  score: number,
): ArcadeStats {
  const safeScore = Math.max(0, Math.floor(Number.isFinite(score) ? score : 0));
  const previous = stats.bestScores[gameId][difficulty];
  const nextBest = previous === null || safeScore > previous ? safeScore : previous;
  return {
    ...stats,
    totalGamesCompleted: stats.totalGamesCompleted + 1,
    bestScores: {
      ...stats.bestScores,
      [gameId]: { ...stats.bestScores[gameId], [difficulty]: nextBest },
    },
  };
}

export function getBestScore(
  stats: ArcadeStats,
  gameId: ArcadeGameId,
  difficulty: ArcadeDifficulty,
): number | null {
  return stats.bestScores[gameId][difficulty];
}

export interface BestScoreSummary {
  score: number;
  difficulty: ArcadeDifficulty;
}

export function getGameBestOverall(stats: ArcadeStats, gameId: ArcadeGameId): BestScoreSummary | null {
  let best: BestScoreSummary | null = null;
  for (const difficulty of ARCADE_DIFFICULTIES) {
    const score = stats.bestScores[gameId][difficulty];
    if (score === null) continue;
    if (best === null || score > best.score) best = { score, difficulty };
  }
  return best;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  gameId: ArcadeGameId;
  difficulty: ArcadeDifficulty;
  score: number;
  date: string;
}

export function sanitizePlayerName(raw: string): string {
  return raw
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200d\ufeff]/g, " ")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, PLAYER_NAME_MAX)
    .trim();
}

function createLeaderboardId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `lb-${crypto.randomUUID()}`;
  }
  return `lb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function normalizeLeaderboard(entries: readonly LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const timeDiff = Date.parse(a.date) - Date.parse(b.date);
      if (Number.isFinite(timeDiff) && timeDiff !== 0) return timeDiff;
      return a.id.localeCompare(b.id);
    })
    .slice(0, LEADERBOARD_MAX_ENTRIES);
}

export function parseLeaderboard(raw: string | null): LeaderboardEntry[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const entries: LeaderboardEntry[] = [];
    const seenIds = new Set<string>();

    for (const item of parsed) {
      if (!isRecord(item)) continue;
      const name = typeof item.name === "string" ? sanitizePlayerName(item.name) : "";
      if (!name) continue;
      if (!isArcadeGameId(item.gameId) || !isArcadeDifficulty(item.difficulty)) continue;
      const score = toNonNegativeInt(item.score);
      if (score === null) continue;

      const candidateId = typeof item.id === "string" ? item.id.trim().slice(0, 80) : "";
      const id = candidateId || `lb-restored-${entries.length}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);

      const parsedTime = typeof item.date === "string" ? Date.parse(item.date) : Number.NaN;
      const date = Number.isFinite(parsedTime) ? new Date(parsedTime).toISOString() : new Date(0).toISOString();

      entries.push({ id, name, gameId: item.gameId, difficulty: item.difficulty, score, date });
    }

    return normalizeLeaderboard(entries);
  } catch {
    return [];
  }
}

export function serializeLeaderboard(entries: readonly LeaderboardEntry[]): string {
  return JSON.stringify(entries.slice(0, LEADERBOARD_MAX_ENTRIES));
}

export interface AddLeaderboardInput {
  name: string;
  gameId: ArcadeGameId;
  difficulty: ArcadeDifficulty;
  score: number;
  date?: string;
}

export type AddLeaderboardResult =
  | { ok: true; entries: LeaderboardEntry[]; entry: LeaderboardEntry }
  | { ok: false; error: string };

export function addLeaderboardEntry(
  entries: readonly LeaderboardEntry[],
  input: AddLeaderboardInput,
): AddLeaderboardResult {
  const name = sanitizePlayerName(input.name);
  if (!name) return { ok: false, error: "Enter a name for the leaderboard." };
  if (!isArcadeGameId(input.gameId) || !isArcadeDifficulty(input.difficulty)) {
    return { ok: false, error: "That score can't be saved to the leaderboard." };
  }
  if (typeof input.score !== "number" || !Number.isFinite(input.score)) {
    return { ok: false, error: "That score can't be saved to the leaderboard." };
  }

  const parsedTime = input.date ? Date.parse(input.date) : Number.NaN;
  const date = Number.isFinite(parsedTime) ? new Date(parsedTime).toISOString() : new Date().toISOString();
  const entry: LeaderboardEntry = {
    id: createLeaderboardId(),
    name,
    gameId: input.gameId,
    difficulty: input.difficulty,
    score: Math.max(0, Math.floor(input.score)),
    date,
  };

  return { ok: true, entries: normalizeLeaderboard([...entries, entry]), entry };
}

export function getTopLeaderboard(
  entries: readonly LeaderboardEntry[],
  filter: ArcadeGameId | "all" = "all",
  limit = LEADERBOARD_VISIBLE_LIMIT,
): LeaderboardEntry[] {
  const sorted = normalizeLeaderboard(entries);
  const filtered = filter === "all" ? sorted : sorted.filter((entry) => entry.gameId === filter);
  return filtered.slice(0, Math.max(0, limit));
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatLeaderboardDate(iso: string): string {
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return "—";
  const date = new Date(time);
  return `${date.getUTCDate()} ${MONTH_NAMES[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function parseSoundEnabled(raw: string | null): boolean {
  return raw !== "off";
}

export function serializeSoundEnabled(enabled: boolean): string {
  return enabled ? "on" : "off";
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
