"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Dices } from "lucide-react";
import {
  ARCADE_LEADERBOARD_KEY,
  ARCADE_SOUND_KEY,
  ARCADE_STATS_KEY,
  addLeaderboardEntry,
  createDefaultArcadeStats,
  getArcadeGameInfo,
  parseArcadeStats,
  parseLeaderboard,
  parseSoundEnabled,
  recordGameCompleted,
  recordGameStarted,
  serializeArcadeStats,
  serializeLeaderboard,
  serializeSoundEnabled,
  type AddLeaderboardInput,
  type ArcadeDifficulty,
  type ArcadeGameId,
  type ArcadeStats,
  type LeaderboardEntry,
} from "@/lib/arcade";
import { playArcadeSound } from "@/lib/arcade-sound";
import { CatchPresentsGame } from "./arcade/CatchPresentsGame";
import { ArcadeHub } from "./arcade/ArcadeHub";
import { MemoryMatchGame } from "./arcade/MemoryMatchGame";
import { SoundToggle } from "./arcade/SoundToggle";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

type SubmitScoreResult = { ok: true; name: string } | { ok: false; error: string };

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can be unavailable (private mode, full quota); the arcade still works for this visit.
  }
}

export function ChristmasArcade() {
  const [hydrated, setHydrated] = useState(false);
  const [stats, setStats] = useState<ArcadeStats>(() => createDefaultArcadeStats());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeGame, setActiveGame] = useState<ArcadeGameId | null>(null);

  const returnFocusGameRef = useRef<ArcadeGameId | null>(null);
  const gameHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      setStats(parseArcadeStats(readStorage(ARCADE_STATS_KEY)));
      setLeaderboard(parseLeaderboard(readStorage(ARCADE_LEADERBOARD_KEY)));
      setSoundEnabled(parseSoundEnabled(readStorage(ARCADE_SOUND_KEY)));
      setHydrated(true);
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    writeStorage(ARCADE_STATS_KEY, serializeArcadeStats(stats));
  }, [hydrated, stats]);

  useEffect(() => {
    if (!hydrated) return;
    writeStorage(ARCADE_LEADERBOARD_KEY, serializeLeaderboard(leaderboard));
  }, [hydrated, leaderboard]);

  useEffect(() => {
    if (!hydrated) return;
    writeStorage(ARCADE_SOUND_KEY, serializeSoundEnabled(soundEnabled));
  }, [hydrated, soundEnabled]);

  useEffect(() => {
    if (activeGame) {
      gameHeadingRef.current?.focus({ preventScroll: true });
      return;
    }
    const previousGame = returnFocusGameRef.current;
    if (previousGame) {
      returnFocusGameRef.current = null;
      document.getElementById(`cw-arcade-play-${previousGame}`)?.focus({ preventScroll: true });
    }
  }, [activeGame]);

  const handlePlay = (gameId: ArcadeGameId) => {
    returnFocusGameRef.current = null;
    setActiveGame(gameId);
  };

  const handleBackToArcade = () => {
    playArcadeSound("click", soundEnabledRef.current);
    returnFocusGameRef.current = activeGame;
    setActiveGame(null);
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next) playArcadeSound("click", true);
  };

  const handleGameStart = () => {
    setStats((previous) => recordGameStarted(previous));
  };

  const handleGameComplete = (
    gameId: ArcadeGameId,
    difficulty: ArcadeDifficulty,
    score: number,
  ) => {
    setStats((previous) => recordGameCompleted(previous, gameId, difficulty, score));
  };

  const handleSubmitScore = (input: AddLeaderboardInput): SubmitScoreResult => {
    const result = addLeaderboardEntry(leaderboard, input);
    if (!result.ok) return { ok: false, error: result.error };
    setLeaderboard(result.entries);
    return { ok: true, name: result.entry.name };
  };

  const handleClearLeaderboard = () => {
    setLeaderboard([]);
  };

  const gameInfo = activeGame ? getArcadeGameInfo(activeGame) : null;

  return (
    <section id="arcade" className="cw-section cw-section--alt cw-arcade" aria-label="Christmas Arcade">
      <div className="cw-container">
        <Reveal>
          <SectionHeading
            centered
            icon={Dices}
            eyebrow="Christmas Arcade"
            title="Two Festive Mini-Games"
            subtitle="Take a sixty-second present-catching dash or settle in for a cosy memory match. Instructions and difficulty settings are built in, best scores are saved locally, and the family leaderboard lives only on this device."
          />
        </Reveal>

        <Reveal delay={80}>
          <div className={`cw-arcade-stage ${activeGame ? "is-playing" : ""}`}>
            {activeGame && gameInfo ? (
              <div className="cw-arcade-gamebar">
                <div className="cw-arcade-gamebar-main">
                  <button
                    type="button"
                    className="cw-btn cw-btn-ghost cw-btn-sm cw-arcade-back"
                    onClick={handleBackToArcade}
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Back to Arcade
                  </button>
                  <div className="cw-arcade-gamebar-title">
                    <p className="cw-eyebrow">{gameInfo.kicker}</p>
                    <h3
                      ref={gameHeadingRef}
                      tabIndex={-1}
                      className="cw-arcade-game-title"
                    >
                      {gameInfo.title}
                    </h3>
                  </div>
                </div>
                <SoundToggle enabled={soundEnabled} onToggle={handleToggleSound} />
              </div>
            ) : null}

            {activeGame === "catch-presents" ? (
              <CatchPresentsGame
                soundEnabled={soundEnabled}
                bestScores={stats.bestScores["catch-presents"]}
                onGameStart={handleGameStart}
                onGameComplete={handleGameComplete}
                onSubmitScore={handleSubmitScore}
                onBackToArcade={handleBackToArcade}
              />
            ) : activeGame === "memory-match" ? (
              <MemoryMatchGame
                soundEnabled={soundEnabled}
                bestScores={stats.bestScores["memory-match"]}
                onGameStart={handleGameStart}
                onGameComplete={handleGameComplete}
                onSubmitScore={handleSubmitScore}
                onBackToArcade={handleBackToArcade}
              />
            ) : (
              <ArcadeHub
                soundEnabled={soundEnabled}
                onToggleSound={handleToggleSound}
                stats={stats}
                leaderboard={leaderboard}
                onPlay={handlePlay}
                onClearLeaderboard={handleClearLeaderboard}
              />
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
