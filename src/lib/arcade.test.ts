import { describe, expect, it } from "vitest";
import {
  ARCADE_DIFFICULTIES,
  ARCADE_GAME_IDS,
  ARCADE_GAMES,
  LEADERBOARD_MAX_ENTRIES,
  PLAYER_NAME_MAX,
  addLeaderboardEntry,
  createDefaultArcadeStats,
  formatClock,
  formatLeaderboardDate,
  getArcadeGameInfo,
  getBestScore,
  getGameBestOverall,
  getTopLeaderboard,
  isArcadeDifficulty,
  isArcadeGameId,
  normalizeLeaderboard,
  parseArcadeStats,
  parseLeaderboard,
  parseSoundEnabled,
  recordGameCompleted,
  recordGameStarted,
  sanitizePlayerName,
  serializeArcadeStats,
  serializeLeaderboard,
  serializeSoundEnabled,
  type ArcadeStats,
  type LeaderboardEntry,
} from "./arcade";

describe("arcade catalog", () => {
  it("lists the two games and three difficulties", () => {
    expect(ARCADE_GAME_IDS).toEqual(["catch-presents", "memory-match"]);
    expect(ARCADE_DIFFICULTIES).toEqual(["easy", "normal", "hard"]);
    expect(ARCADE_GAMES).toHaveLength(2);
    for (const game of ARCADE_GAMES) {
      expect(game.title.length).toBeGreaterThan(3);
      expect(game.kicker.length).toBeGreaterThan(3);
      expect(game.description.length).toBeGreaterThan(20);
      expect(game.meta.length).toBeGreaterThan(0);
      expect(game.howTo.length).toBeGreaterThan(0);
    }
  });

  it("guards ids and falls back to the first game", () => {
    expect(isArcadeGameId("catch-presents")).toBe(true);
    expect(isArcadeGameId("sliding-puzzle")).toBe(false);
    expect(isArcadeDifficulty("easy")).toBe(true);
    expect(isArcadeDifficulty("insane")).toBe(false);
    expect(isArcadeDifficulty(null)).toBe(false);
    expect(getArcadeGameInfo("memory-match").id).toBe("memory-match");
    expect(getArcadeGameInfo("unknown" as never).id).toBe(ARCADE_GAMES[0].id);
  });
});

describe("arcade stats", () => {
  it("starts empty and round-trips through storage", () => {
    const stats = createDefaultArcadeStats();
    expect(stats.totalGamesPlayed).toBe(0);
    expect(stats.totalGamesCompleted).toBe(0);
    expect(getBestScore(stats, "catch-presents", "normal")).toBeNull();
    expect(getGameBestOverall(stats, "memory-match")).toBeNull();

    const parsed = parseArcadeStats(serializeArcadeStats(stats));
    expect(parsed).toEqual(stats);
  });

  it("sanitises malformed stored values", () => {
    expect(parseArcadeStats(null)).toEqual(createDefaultArcadeStats());
    expect(parseArcadeStats("oops")).toEqual(createDefaultArcadeStats());
    expect(parseArcadeStats("[]")).toEqual(createDefaultArcadeStats());

    const parsed = parseArcadeStats(
      JSON.stringify({
        totalGamesPlayed: 3.9,
        totalGamesCompleted: 9,
        bestScores: {
          "catch-presents": { easy: 120.8, normal: -4, hard: "90" },
          "memory-match": { easy: 42, normal: null, hard: Number.NaN },
          "sliding-puzzle": { easy: 999 },
        },
      }),
    );
    expect(parsed.totalGamesPlayed).toBe(3);
    expect(parsed.totalGamesCompleted).toBe(3);
    expect(parsed.bestScores["catch-presents"]).toEqual({ easy: 120, normal: null, hard: null });
    expect(parsed.bestScores["memory-match"]).toEqual({ easy: 42, normal: null, hard: null });
    expect(parsed.bestScores).not.toHaveProperty("sliding-puzzle");
  });

  it("records starts and completed rounds with personal bests per difficulty", () => {
    let stats: ArcadeStats = createDefaultArcadeStats();
    stats = recordGameStarted(stats);
    expect(stats.totalGamesPlayed).toBe(1);
    expect(stats.totalGamesCompleted).toBe(0);

    stats = recordGameCompleted(stats, "catch-presents", "normal", 150.9);
    expect(stats.totalGamesCompleted).toBe(1);
    expect(getBestScore(stats, "catch-presents", "normal")).toBe(150);

    stats = recordGameCompleted(stats, "catch-presents", "normal", 90);
    expect(getBestScore(stats, "catch-presents", "normal")).toBe(150);

    stats = recordGameCompleted(stats, "catch-presents", "hard", 220);
    expect(getBestScore(stats, "catch-presents", "hard")).toBe(220);
    expect(getBestScore(stats, "catch-presents", "normal")).toBe(150);
    expect(getBestScore(stats, "catch-presents", "easy")).toBeNull();

    const other = recordGameCompleted(stats, "memory-match", "easy", -50);
    expect(getBestScore(other, "memory-match", "easy")).toBe(0);
    expect(other.bestScores["catch-presents"]).toEqual(stats.bestScores["catch-presents"]);
  });

  it("reports the overall best across difficulties", () => {
    const stats = recordGameCompleted(createDefaultArcadeStats(), "memory-match", "easy", 400);
    const harder = recordGameCompleted(stats, "memory-match", "hard", 900);
    expect(getGameBestOverall(stats, "memory-match")).toEqual({ score: 400, difficulty: "easy" });
    expect(getGameBestOverall(harder, "memory-match")).toEqual({ score: 900, difficulty: "hard" });
  });
});

describe("leaderboard names and entries", () => {
  it("sanitises player names against markup, control characters, and length", () => {
    expect(sanitizePlayerName("  <script>alert(1)</script> Alex  ")).toBe("scriptalert(1)/script Al");
    expect(sanitizePlayerName("  <script>alert(1)</script> Alex  ")).toHaveLength(PLAYER_NAME_MAX);
    expect(sanitizePlayerName("A\u0000l\u200bex\ufeff")).toBe("A l ex");
    expect(sanitizePlayerName("   ")).toBe("");
    expect(sanitizePlayerName(`  ${"a".repeat(40)}  `)).toHaveLength(PLAYER_NAME_MAX);
    expect(sanitizePlayerName("A\nB\tC")).toBe("A B C");
  });

  it("adds a sanitised entry, floors the score, and returns sorted entries", () => {
    const first = addLeaderboardEntry([], {
      name: "  <b>Alex</b>  ",
      gameId: "catch-presents",
      difficulty: "normal",
      score: 130.9,
      date: "2026-12-25T10:00:00.000Z",
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.entry.name).toBe("bAlex/b");
    expect(first.entry.score).toBe(130);
    expect(first.entry.date).toBe("2026-12-25T10:00:00.000Z");
    expect(first.entry.id).toMatch(/^lb-/);

    const second = addLeaderboardEntry(first.entries, {
      name: "Sam",
      gameId: "memory-match",
      difficulty: "easy",
      score: 500,
      date: "2026-12-25T11:00:00.000Z",
    });
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.entries.map((entry) => entry.name)).toEqual(["Sam", "bAlex/b"]);
  });

  it("rejects empty names and invalid scores", () => {
    expect(addLeaderboardEntry([], { name: "   ", gameId: "catch-presents", difficulty: "easy", score: 10 }).ok).toBe(
      false,
    );
    expect(
      addLeaderboardEntry([], {
        name: "Alex",
        gameId: "catch-presents",
        difficulty: "easy",
        score: Number.NaN,
      }).ok,
    ).toBe(false);
    expect(
      addLeaderboardEntry([], {
        name: "Alex",
        gameId: "sliding-puzzle" as never,
        difficulty: "easy",
        score: 10,
      }).ok,
    ).toBe(false);
    expect(
      addLeaderboardEntry([], {
        name: "Alex",
        gameId: "memory-match",
        difficulty: "insane" as never,
        score: 10,
      }).ok,
    ).toBe(false);
  });

  it("normalises ordering by score, then earliest date, then id", () => {
    const entries: LeaderboardEntry[] = [
      { id: "c", name: "C", gameId: "catch-presents", difficulty: "easy", score: 50, date: "2026-12-03T00:00:00.000Z" },
      { id: "b", name: "B", gameId: "catch-presents", difficulty: "easy", score: 90, date: "2026-12-02T00:00:00.000Z" },
      { id: "a", name: "A", gameId: "memory-match", difficulty: "hard", score: 50, date: "2026-12-01T00:00:00.000Z" },
      { id: "d", name: "D", gameId: "memory-match", difficulty: "easy", score: 90, date: "2026-12-01T00:00:00.000Z" },
    ];
    expect(normalizeLeaderboard(entries).map((entry) => entry.id)).toEqual(["d", "b", "a", "c"]);
  });

  it("caps stored and visible entries", () => {
    const entries: LeaderboardEntry[] = Array.from({ length: LEADERBOARD_MAX_ENTRIES + 12 }, (_, index) => ({
      id: `entry-${index}`,
      name: `Player ${index}`,
      gameId: index % 2 === 0 ? "catch-presents" : "memory-match",
      difficulty: "normal",
      score: index,
      date: "2026-12-25T00:00:00.000Z",
    }));
    const normalized = normalizeLeaderboard(entries);
    expect(normalized).toHaveLength(LEADERBOARD_MAX_ENTRIES);
    expect(normalized[0].score).toBe(LEADERBOARD_MAX_ENTRIES + 11);
    expect(serializeLeaderboard(entries).match(/"id"/g)).toHaveLength(LEADERBOARD_MAX_ENTRIES);
  });

  it("filters and limits the top entries", () => {
    const entries: LeaderboardEntry[] = [
      { id: "1", name: "A", gameId: "catch-presents", difficulty: "easy", score: 80, date: "2026-12-01T00:00:00.000Z" },
      { id: "2", name: "B", gameId: "memory-match", difficulty: "easy", score: 300, date: "2026-12-02T00:00:00.000Z" },
      { id: "3", name: "C", gameId: "catch-presents", difficulty: "hard", score: 120, date: "2026-12-03T00:00:00.000Z" },
    ];
    expect(getTopLeaderboard(entries).map((entry) => entry.id)).toEqual(["2", "3", "1"]);
    expect(getTopLeaderboard(entries, "catch-presents").map((entry) => entry.id)).toEqual(["3", "1"]);
    expect(getTopLeaderboard(entries, "memory-match", 1).map((entry) => entry.id)).toEqual(["2"]);
    expect(getTopLeaderboard(entries, "all", 0)).toEqual([]);
  });

  it("parses stored leaderboards and restores missing ids or dates", () => {
    expect(parseLeaderboard(null)).toEqual([]);
    expect(parseLeaderboard("bad json")).toEqual([]);
    expect(parseLeaderboard('{"a":1}')).toEqual([]);

    const parsed = parseLeaderboard(
      JSON.stringify([
        { id: "x", name: "<b>Alex</b>", gameId: "catch-presents", difficulty: "normal", score: 90.7, date: "2026-12-25T10:00:00Z" },
        { id: "x", name: "Duplicate", gameId: "catch-presents", difficulty: "normal", score: 99 },
        { name: "No id", gameId: "memory-match", difficulty: "hard", score: 400, date: "not a date" },
        { name: "Bad game", gameId: "sliding-puzzle", difficulty: "easy", score: 10 },
        { name: "   ", gameId: "memory-match", difficulty: "easy", score: 10 },
        { id: "neg", name: "Negative", gameId: "memory-match", difficulty: "easy", score: -5 },
        "nope",
      ]),
    );
    expect(parsed).toHaveLength(2);
    expect(parsed[0].name).toBe("No id");
    expect(parsed[0].id).toBe("lb-restored-1");
    expect(parsed[0].date).toBe("1970-01-01T00:00:00.000Z");
    expect(parsed[1].name).toBe("bAlex/b");
    expect(parsed[1].score).toBe(90);
  });
});

describe("formatting and sound preference", () => {
  it("formats leaderboard dates in UTC", () => {
    expect(formatLeaderboardDate("2026-12-25T23:30:00.000Z")).toBe("25 Dec 2026");
    expect(formatLeaderboardDate("2026-01-01T00:00:00.000Z")).toBe("1 Jan 2026");
    expect(formatLeaderboardDate("not a date")).toBe("—");
  });

  it("stores sound preference with a default-on behaviour", () => {
    expect(parseSoundEnabled(null)).toBe(true);
    expect(parseSoundEnabled("on")).toBe(true);
    expect(parseSoundEnabled("off")).toBe(false);
    expect(serializeSoundEnabled(true)).toBe("on");
    expect(serializeSoundEnabled(false)).toBe("off");
  });

  it("formats clocks safely", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(9)).toBe("0:09");
    expect(formatClock(60)).toBe("1:00");
    expect(formatClock(65.9)).toBe("1:05");
    expect(formatClock(-4)).toBe("0:00");
    expect(formatClock(Number.NaN)).toBe("0:00");
  });
});
