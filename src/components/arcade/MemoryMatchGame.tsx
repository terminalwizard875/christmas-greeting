"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowLeft,
  Brain,
  Clock,
  Play,
  RotateCcw,
  Snowflake,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { AddLeaderboardInput, ArcadeDifficulty, DifficultyBestScores } from "@/lib/arcade";
import { ARCADE_DIFFICULTY_LABELS, formatClock } from "@/lib/arcade";
import {
  MEMORY_COMPLETE_DELAY_MS,
  MEMORY_MISMATCH_DELAY_MS,
  MEMORY_SYMBOL_LABELS,
  buildMemoryDeckForDifficulty,
  calculateMemoryScore,
  getMemoryConfig,
  isMemoryMatch,
  type MemoryCard,
} from "@/lib/arcade-memory";
import { playArcadeSound } from "@/lib/arcade-sound";
import { ArcadeLeaderboardForm } from "./ArcadeLeaderboardForm";
import { DifficultyPicker } from "./DifficultyPicker";
import { MemorySymbol } from "./MemorySymbol";

type MemoryPhase = "setup" | "playing" | "results";

type SubmitScoreResult = { ok: true; name: string } | { ok: false; error: string };

interface MemoryMatchGameProps {
  soundEnabled: boolean;
  bestScores: DifficultyBestScores;
  onGameStart: () => void;
  onGameComplete: (gameId: "memory-match", difficulty: ArcadeDifficulty, score: number) => void;
  onSubmitScore: (input: AddLeaderboardInput) => SubmitScoreResult;
  onBackToArcade: () => void;
}

interface MemorySummary {
  difficulty: ArcadeDifficulty;
  score: number;
  moves: number;
  seconds: number;
  pairs: number;
  bestBefore: number | null;
}

type BoardStyle = CSSProperties & {
  "--cw-memory-cols": string;
  "--cw-memory-cols-wide": string;
  "--cw-memory-board-width": string;
};

const DEFAULT_DIFFICULTY: ArcadeDifficulty = "normal";

export function MemoryMatchGame({
  soundEnabled,
  bestScores,
  onGameStart,
  onGameComplete,
  onSubmitScore,
  onBackToArcade,
}: MemoryMatchGameProps) {
  const [difficulty, setDifficulty] = useState<ArcadeDifficulty>(DEFAULT_DIFFICULTY);
  const [phase, setPhase] = useState<MemoryPhase>("setup");
  const [roundId, setRoundId] = useState(0);
  const [deck, setDeck] = useState<MemoryCard[]>([]);
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [startedAt, setStartedAt] = useState(false);
  const [locked, setLocked] = useState(false);
  const [summary, setSummary] = useState<MemorySummary | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const soundEnabledRef = useRef(soundEnabled);
  const onGameCompleteRef = useRef(onGameComplete);
  const bestBeforeRef = useRef<number | null>(null);
  const timerStartRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const flipTimerRef = useRef<number | null>(null);
  const completeTimerRef = useRef<number | null>(null);
  const boardHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement | null>(null);

  const config = getMemoryConfig(difficulty);
  const setupBest = bestScores[difficulty];

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    onGameCompleteRef.current = onGameComplete;
  }, [onGameComplete]);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current !== null) window.clearTimeout(flipTimerRef.current);
      if (completeTimerRef.current !== null) window.clearTimeout(completeTimerRef.current);
      flipTimerRef.current = null;
      completeTimerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (phase !== "playing" || !startedAt) return;
    if (timerStartRef.current === null) timerStartRef.current = performance.now();
    const tick = () => {
      const startValue = timerStartRef.current;
      if (startValue === null) return;
      const value = Math.max(0, performance.now() - startValue);
      elapsedRef.current = value;
      setElapsedMs(value);
    };
    const intervalId = window.setInterval(tick, 250);
    return () => window.clearInterval(intervalId);
  }, [phase, startedAt, roundId]);

  useEffect(() => {
    if (phase === "playing") {
      boardHeadingRef.current?.focus({ preventScroll: true });
    } else if (phase === "results") {
      resultHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [phase, roundId]);

  const clearPendingTimers = () => {
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
    if (completeTimerRef.current !== null) {
      window.clearTimeout(completeTimerRef.current);
      completeTimerRef.current = null;
    }
  };

  const startRound = (nextDifficulty: ArcadeDifficulty) => {
    clearPendingTimers();
    const nextDeck = buildMemoryDeckForDifficulty(nextDifficulty);
    bestBeforeRef.current = bestScores[nextDifficulty] ?? null;
    timerStartRef.current = null;
    elapsedRef.current = 0;
    setDifficulty(nextDifficulty);
    setDeck(nextDeck);
    setFlippedIds([]);
    setMatchedIds([]);
    setMoves(0);
    setElapsedMs(0);
    setStartedAt(false);
    setLocked(false);
    setSummary(null);
    setAnnouncement("");
    setRoundId((value) => value + 1);
    setPhase("playing");
    onGameStart();
  };

  const goToSetup = () => {
    clearPendingTimers();
    timerStartRef.current = null;
    elapsedRef.current = 0;
    setPhase("setup");
    setDeck([]);
    setFlippedIds([]);
    setMatchedIds([]);
    setMoves(0);
    setElapsedMs(0);
    setStartedAt(false);
    setLocked(false);
    setSummary(null);
    setAnnouncement("");
  };

  const handleDifficultyChange = (nextDifficulty: ArcadeDifficulty) => {
    setDifficulty(nextDifficulty);
    playArcadeSound("click", soundEnabledRef.current);
  };

  const handleCardClick = (card: MemoryCard) => {
    if (phase !== "playing" || locked) return;
    if (matchedIds.includes(card.id) || flippedIds.includes(card.id)) return;

    if (!startedAt) setStartedAt(true);

    if (flippedIds.length === 0) {
      playArcadeSound("flip", soundEnabledRef.current);
      setFlippedIds([card.id]);
      return;
    }

    const firstCard = deck.find((deckCard) => deckCard.id === flippedIds[0]);
    if (!firstCard) {
      setFlippedIds([card.id]);
      return;
    }

    const nextMoves = moves + 1;
    setMoves(nextMoves);
    const label = MEMORY_SYMBOL_LABELS[card.symbol];

    if (isMemoryMatch(firstCard, card)) {
      const nextMatchedIds = [...matchedIds, firstCard.id, card.id];
      const totalPairs = Math.floor(deck.length / 2);
      const remainingPairs = totalPairs - nextMatchedIds.length / 2;
      setFlippedIds([]);
      setMatchedIds(nextMatchedIds);
      playArcadeSound("match", soundEnabledRef.current);

      if (remainingPairs <= 0) {
        setLocked(true);
        setStartedAt(false);
        setAnnouncement(`All ${totalPairs} pairs matched!`);
        const finalSeconds = Math.max(0, Math.floor(elapsedRef.current / 1000));
        setElapsedMs(finalSeconds * 1000);
        const score = calculateMemoryScore(totalPairs, nextMoves, finalSeconds);
        const finishDifficulty = difficulty;
        completeTimerRef.current = window.setTimeout(() => {
          completeTimerRef.current = null;
          setSummary({
            difficulty: finishDifficulty,
            score,
            moves: nextMoves,
            seconds: finalSeconds,
            pairs: totalPairs,
            bestBefore: bestBeforeRef.current,
          });
          setLocked(false);
          setPhase("results");
          onGameCompleteRef.current("memory-match", finishDifficulty, score);
          playArcadeSound("win", soundEnabledRef.current);
        }, MEMORY_COMPLETE_DELAY_MS);
        return;
      }

      setAnnouncement(
        `Match! ${label}. ${remainingPairs} ${remainingPairs === 1 ? "pair" : "pairs"} left.`,
      );
      return;
    }

    setFlippedIds([firstCard.id, card.id]);
    setLocked(true);
    setAnnouncement(`No match on move ${nextMoves}. Turning both cards back over.`);
    playArcadeSound("miss", soundEnabledRef.current);
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    flipTimerRef.current = window.setTimeout(
      () => {
        flipTimerRef.current = null;
        setFlippedIds([]);
        setLocked(false);
      },
      reducedMotion ? 500 : MEMORY_MISMATCH_DELAY_MS,
    );
  };

  const boardStyle: BoardStyle = {
    "--cw-memory-cols": String(config.columns),
    "--cw-memory-cols-wide": String(config.columnsWide),
    "--cw-memory-board-width": config.pairs <= 8 ? "600px" : config.pairs <= 12 ? "720px" : "820px",
  };

  const matchedPairs = matchedIds.length / 2;
  const pairsRemaining = Math.max(0, Math.floor(deck.length / 2) - matchedPairs);
  const displaySeconds = Math.floor(elapsedMs / 1000);
  const isCelebrating = phase === "playing" && deck.length > 0 && matchedIds.length === deck.length;

  if (phase === "setup") {
    return (
      <div className="cw-memory cw-arcade-game">
        <section className="cw-arcade-setup cw-glass" aria-labelledby="cw-memory-setup-title">
          <div className="cw-arcade-setup-head">
            <span className="cw-arcade-setup-icon" aria-hidden="true">
              <Brain className="h-6 w-6" />
            </span>
            <div>
              <p className="cw-arcade-setup-kicker">Christmas Memory Match</p>
              <h3 id="cw-memory-setup-title" className="cw-arcade-setup-title">
                Find every festive pair
              </h3>
              <p className="cw-arcade-setup-text">
                Flip two cards at a time to reveal festive symbols. Remember where each one
                hides and clear the whole board.
              </p>
            </div>
          </div>

          <ol className="cw-arcade-howto">
            <li>Choose a difficulty — Easy, Normal, or Hard.</li>
            <li>Flip two cards to test for a matching pair.</li>
            <li>Matched pairs stay face up; other cards turn back after a short pause.</li>
            <li>Match every pair to finish. Fewer moves and a quicker time earn a higher score.</li>
          </ol>

          <div className="cw-memory-setup-panel">
            <DifficultyPicker
              value={difficulty}
              onChange={handleDifficultyChange}
              label="Choose your challenge"
            />
            <p className="cw-arcade-difficulty-summary">{config.summary}</p>
          </div>

          <div className="cw-arcade-setup-footer">
            <p className="cw-arcade-best-note">
              <Trophy className="h-4 w-4 flex-none" aria-hidden="true" />
              {setupBest !== null
                ? `Your best on ${ARCADE_DIFFICULTY_LABELS[difficulty]}: ${setupBest} points`
                : `No best score on ${ARCADE_DIFFICULTY_LABELS[difficulty]} yet — set the first one!`}
            </p>
            <button
              type="button"
              className="cw-btn cw-btn-gold cw-arcade-start-btn"
              onClick={() => startRound(difficulty)}
            >
              <Play className="h-4 w-4" fill="currentColor" aria-hidden="true" />
              Start game
            </button>
          </div>
          <p className="cw-arcade-setup-note">
            No countdown — the elapsed clock only shapes your final score.
          </p>
        </section>
      </div>
    );
  }

  if (phase === "playing") {
    return (
      <div className="cw-memory cw-arcade-game" style={boardStyle}>
        <div className="cw-memory-hud">
          <div className="cw-memory-hud-stats">
            <div className="cw-memory-stat">
              <span className="cw-memory-stat-label">Moves</span>
              <span className="cw-memory-stat-value">{moves}</span>
            </div>
            <div className="cw-memory-stat">
              <span className="cw-memory-stat-label">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Time
              </span>
              <span className="cw-memory-stat-value">{formatClock(displaySeconds)}</span>
            </div>
            <div className="cw-memory-stat">
              <span className="cw-memory-stat-label">Pairs left</span>
              <span className="cw-memory-stat-value">{pairsRemaining}</span>
            </div>
            <div className="cw-memory-stat">
              <span className="cw-memory-stat-label">
                Personal best · {ARCADE_DIFFICULTY_LABELS[difficulty]}
              </span>
              <span className="cw-memory-stat-value cw-memory-stat-value--small">
                {bestScores[difficulty] === null ? "—" : bestScores[difficulty]}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="cw-btn cw-btn-ghost cw-btn-sm cw-memory-restart"
            onClick={() => startRound(difficulty)}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Restart
          </button>
        </div>

        <div className="cw-memory-board-head">
          <h3 ref={boardHeadingRef} tabIndex={-1} className="cw-memory-board-title">
            Match the pairs
            <span className="cw-memory-board-meta">
              {ARCADE_DIFFICULTY_LABELS[difficulty]} · {config.pairs} pairs
            </span>
          </h3>
          <p className="cw-memory-hint" id="cw-memory-hint">
            Flip two cards at a time. Matched pairs stay face up.
          </p>
        </div>

        <div
          className={`cw-memory-board ${isCelebrating ? "is-complete" : ""}`}
          role="group"
          aria-label={`Memory card board with ${config.pairs} pairs`}
          aria-describedby="cw-memory-hint"
        >
          {deck.map((card, index) => {
            const matched = matchedIds.includes(card.id);
            const flipped = flippedIds.includes(card.id);
            const faceUp = matched || flipped;
            const wrong = !matched && flipped && flippedIds.length === 2;
            const label = MEMORY_SYMBOL_LABELS[card.symbol];
            const accessibleLabel = matched
              ? `${label}, matched`
              : faceUp
                ? `${label}, face up`
                : `Card ${index + 1}, face down`;
            return (
              <button
                key={card.id}
                type="button"
                className={`cw-memory-card ${faceUp ? "is-flipped" : ""} ${matched ? "is-matched" : ""} ${wrong ? "is-wrong" : ""}`}
                aria-label={accessibleLabel}
                onClick={() => handleCardClick(card)}
              >
                <span className="cw-memory-card-inner" aria-hidden="true">
                  <span className="cw-memory-card-face cw-memory-card-back">
                    <Snowflake className="cw-memory-card-back-icon" />
                  </span>
                  <span className="cw-memory-card-face cw-memory-card-front">
                    <MemorySymbol symbol={card.symbol} />
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <p className="cw-memory-footnote">
          Matched {matchedPairs} of {config.pairs} pairs
          {locked && !isCelebrating ? " · take a breath, the cards are turning back" : ""}
        </p>

        <p className="cw-sr-only" role="status" aria-live="polite" aria-atomic="true">
          {announcement}
        </p>
      </div>
    );
  }

  if (!summary) return null;

  const resultLabel = ARCADE_DIFFICULTY_LABELS[summary.difficulty];
  const isNewBest = summary.bestBefore === null || summary.score > summary.bestBefore;
  const bestAfterRound = Math.max(bestScores[summary.difficulty] ?? 0, summary.score);

  return (
    <div className="cw-memory cw-arcade-game">
      <section className="cw-arcade-results cw-glass" aria-labelledby="cw-memory-results-title">
        <div className="cw-arcade-result-hero">
          <p className="cw-arcade-result-kicker">
            Memory Match <span aria-hidden="true">·</span> {resultLabel}
          </p>
          <span className="cw-arcade-result-medal" aria-hidden="true">
            <Trophy className="h-7 w-7" />
          </span>
          <h3
            id="cw-memory-results-title"
            ref={resultHeadingRef}
            tabIndex={-1}
            className="cw-arcade-result-title"
          >
            All pairs matched!
          </h3>
          <p className="cw-arcade-result-score">
            <strong>{summary.score}</strong>
            <span>points</span>
          </p>
          {isNewBest ? (
            <p className="cw-arcade-newbest">
              <Sparkles className="h-4 w-4 flex-none" aria-hidden="true" />
              New personal best on {resultLabel}!
            </p>
          ) : (
            <p className="cw-arcade-best-note">
              <Trophy className="h-4 w-4 flex-none" aria-hidden="true" />
              Personal best on {resultLabel}: {bestAfterRound} points
            </p>
          )}
        </div>

        <dl className="cw-arcade-result-stats">
          <div>
            <dt>Pairs matched</dt>
            <dd>
              {summary.pairs} / {summary.pairs}
            </dd>
          </div>
          <div>
            <dt>Moves</dt>
            <dd>{summary.moves}</dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd>{formatClock(summary.seconds)}</dd>
          </div>
          <div>
            <dt>Difficulty</dt>
            <dd>{resultLabel}</dd>
          </div>
        </dl>

        <div className="cw-arcade-result-actions">
          <button
            type="button"
            className="cw-btn cw-btn-gold"
            onClick={() => startRound(summary.difficulty)}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Play again
          </button>
          <button type="button" className="cw-btn cw-btn-ghost" onClick={goToSetup}>
            Change difficulty
          </button>
          <button type="button" className="cw-btn cw-btn-ghost" onClick={onBackToArcade}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Arcade
          </button>
        </div>

        <ArcadeLeaderboardForm
          key={`memory-${summary.difficulty}-${summary.score}-${roundId}`}
          gameId="memory-match"
          difficulty={summary.difficulty}
          score={summary.score}
          onSubmit={(name) =>
            onSubmitScore({
              name,
              gameId: "memory-match",
              difficulty: summary.difficulty,
              score: summary.score,
            })
          }
        />
      </section>
    </div>
  );
}
