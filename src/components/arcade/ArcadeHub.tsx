"use client";

import { useState } from "react";
import { CircleAlert, Dices, Gift, Play, Sparkles, Trash2, Trophy, Users } from "lucide-react";
import {
  ARCADE_DIFFICULTIES,
  ARCADE_DIFFICULTY_LABELS,
  ARCADE_GAMES,
  LEADERBOARD_VISIBLE_LIMIT,
  formatLeaderboardDate,
  getArcadeGameInfo,
  getGameBestOverall,
  getTopLeaderboard,
  type ArcadeGameId,
  type ArcadeStats,
  type LeaderboardEntry,
} from "@/lib/arcade";
import { playArcadeSound } from "@/lib/arcade-sound";
import { ArcadePreview } from "./ArcadePreview";
import { SoundToggle } from "./SoundToggle";

type LeaderboardFilter = ArcadeGameId | "all";

const LEADERBOARD_FILTERS: ReadonlyArray<{ id: LeaderboardFilter; label: string }> = [
  { id: "all", label: "All games" },
  { id: "catch-presents", label: "Catch the Presents" },
  { id: "memory-match", label: "Memory Match" },
];

export function ArcadeHub({
  soundEnabled,
  onToggleSound,
  stats,
  leaderboard,
  onPlay,
  onClearLeaderboard,
}: {
  soundEnabled: boolean;
  onToggleSound: () => void;
  stats: ArcadeStats;
  leaderboard: readonly LeaderboardEntry[];
  onPlay: (gameId: ArcadeGameId) => void;
  onClearLeaderboard: () => void;
}) {
  const [filter, setFilter] = useState<LeaderboardFilter>("all");
  const [confirmClear, setConfirmClear] = useState(false);

  const entries = getTopLeaderboard(leaderboard, filter, LEADERBOARD_VISIBLE_LIMIT);
  const filteredTotal =
    filter === "all"
      ? leaderboard.length
      : leaderboard.filter((entry) => entry.gameId === filter).length;
  const filterGame = filter === "all" ? null : getArcadeGameInfo(filter);

  const handlePlay = (gameId: ArcadeGameId) => {
    playArcadeSound("click", soundEnabled);
    onPlay(gameId);
  };

  const handleFilter = (nextFilter: LeaderboardFilter) => {
    setFilter(nextFilter);
    setConfirmClear(false);
    playArcadeSound("click", soundEnabled);
  };

  const handleClear = () => {
    setConfirmClear(false);
    onClearLeaderboard();
    playArcadeSound("click", soundEnabled);
  };

  return (
    <div className="cw-arcade-hub">
      <div className="cw-arcade-toolbar cw-glass">
        <p className="cw-arcade-toolbar-note">
          <Sparkles className="h-4 w-4 flex-none" aria-hidden="true" />
          Two quick games to play right now. Best scores, stats, and the leaderboard stay on this
          device only.
        </p>
        <SoundToggle enabled={soundEnabled} onToggle={onToggleSound} />
      </div>

      <div className="cw-arcade-grid">
        {ARCADE_GAMES.map((game) => {
          const overall = getGameBestOverall(stats, game.id);
          const overallLabel = overall ? ARCADE_DIFFICULTY_LABELS[overall.difficulty] : null;
          return (
            <article
              key={game.id}
              className={`cw-arcade-card cw-arcade-card--${game.id}`}
              aria-labelledby={`cw-arcade-card-title-${game.id}`}
            >
              <div className="cw-arcade-card-preview">
                <ArcadePreview gameId={game.id} />
              </div>
              <div className="cw-arcade-card-body">
                <p className="cw-eyebrow">{game.kicker}</p>
                <h3 id={`cw-arcade-card-title-${game.id}`} className="cw-arcade-card-title">
                  {game.title}
                </h3>
                <p className="cw-arcade-card-desc">{game.description}</p>
                <ul className="cw-arcade-card-meta" aria-label="Game highlights">
                  {game.meta.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <div className="cw-arcade-card-foot">
                  <p className="cw-arcade-card-best">
                    {overall && overallLabel ? (
                      <>
                        <Trophy className="h-4 w-4 flex-none" aria-hidden="true" />
                        <span>
                          Best: <strong>{overall.score} pts</strong> · {overallLabel}
                        </span>
                      </>
                    ) : (
                      <span>No personal best yet — be the first!</span>
                    )}
                  </p>
                  <button
                    id={`cw-arcade-play-${game.id}`}
                    type="button"
                    className="cw-btn cw-btn-primary cw-arcade-play"
                    onClick={() => handlePlay(game.id)}
                    aria-label={`Play ${game.title}`}
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Play
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="cw-arcade-panels">
        <section className="cw-arcade-panel cw-glass" aria-labelledby="cw-arcade-stats-title">
          <div className="cw-arcade-panel-head">
            <span className="cw-arcade-panel-icon" aria-hidden="true">
              <Trophy className="h-5 w-5" />
            </span>
            <div>
              <p className="cw-eyebrow">Arcade statistics</p>
              <h3 id="cw-arcade-stats-title" className="cw-arcade-panel-title">
                Your festive scorecard
              </h3>
              <p className="cw-arcade-panel-sub">
                Personal bests and game counts are saved in this browser only.
              </p>
            </div>
          </div>

          <div className="cw-arcade-stat-tiles">
            <div className="cw-arcade-stat-tile">
              <span className="cw-arcade-stat-tile-value">{stats.totalGamesPlayed}</span>
              <span className="cw-arcade-stat-tile-label">Games played</span>
            </div>
            <div className="cw-arcade-stat-tile">
              <span className="cw-arcade-stat-tile-value">{stats.totalGamesCompleted}</span>
              <span className="cw-arcade-stat-tile-label">Rounds completed</span>
            </div>
          </div>

          <div className="cw-arcade-best-list">
            {ARCADE_GAMES.map((game) => {
              const overall = getGameBestOverall(stats, game.id);
              const GameIcon = game.id === "catch-presents" ? Gift : Dices;
              return (
                <div key={game.id} className="cw-arcade-best-row">
                  <div className="cw-arcade-best-head">
                    <span className="cw-arcade-best-icon" aria-hidden="true">
                      <GameIcon className="h-4 w-4" />
                    </span>
                    <div>
                      <h4 className="cw-arcade-best-title">{game.title}</h4>
                      <p className="cw-arcade-best-overall">
                        {overall ? (
                          <>
                            Best overall: <strong>{overall.score} pts</strong> on{" "}
                            {ARCADE_DIFFICULTY_LABELS[overall.difficulty]}
                          </>
                        ) : (
                          "No completed round yet"
                        )}
                      </p>
                    </div>
                  </div>
                  <dl className="cw-arcade-best-diffs">
                    {ARCADE_DIFFICULTIES.map((difficulty) => {
                      const best = stats.bestScores[game.id][difficulty];
                      return (
                        <div key={difficulty} className="cw-arcade-best-diff">
                          <dt>{ARCADE_DIFFICULTY_LABELS[difficulty]}</dt>
                          <dd>{best === null ? "—" : `${best} pts`}</dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>
              );
            })}
          </div>
        </section>

        <section
          className="cw-arcade-panel cw-glass cw-arcade-lb"
          aria-labelledby="cw-arcade-lb-title"
        >
          <div className="cw-arcade-panel-head">
            <span className="cw-arcade-panel-icon" aria-hidden="true">
              <Users className="h-5 w-5" />
            </span>
            <div>
              <p className="cw-eyebrow">Family leaderboard</p>
              <h3 id="cw-arcade-lb-title" className="cw-arcade-panel-title">
                Top scores on this device
              </h3>
              <p className="cw-arcade-panel-sub">
                Add a display name after any round to celebrate a high score together.
              </p>
            </div>
          </div>

          <p className="cw-arcade-lb-device-note">
            <CircleAlert className="h-4 w-4 flex-none" aria-hidden="true" />
            Device-local only — names and scores are saved in this browser and never uploaded.
          </p>

          <div className="cw-arcade-lb-toolbar">
            <div className="cw-arcade-lb-filters" role="group" aria-label="Filter leaderboard by game">
              {LEADERBOARD_FILTERS.map((option) => {
                const active = option.id === filter;
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={`cw-arcade-lb-filter ${active ? "is-active" : ""}`}
                    aria-pressed={active}
                    onClick={() => handleFilter(option.id)}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            {leaderboard.length > 0 && !confirmClear ? (
              <button
                type="button"
                className="cw-btn cw-btn-ghost cw-btn-sm cw-arcade-lb-clear"
                onClick={() => setConfirmClear(true)}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Clear
              </button>
            ) : null}
          </div>

          {confirmClear && leaderboard.length > 0 ? (
            <div className="cw-arcade-lb-confirm" role="group" aria-label="Confirm clearing leaderboard">
              <p className="cw-arcade-lb-confirm-text">
                <CircleAlert className="h-4 w-4 flex-none" aria-hidden="true" />
                Clear all {leaderboard.length} leaderboard {leaderboard.length === 1 ? "score" : "scores"}? This
                removes every entry on this device and can&apos;t be undone.
              </p>
              <div className="cw-arcade-lb-confirm-actions">
                <button
                  type="button"
                  className="cw-btn cw-btn-danger cw-btn-sm"
                  onClick={handleClear}
                >
                  Yes, clear leaderboard
                </button>
                <button
                  type="button"
                  className="cw-btn cw-btn-ghost cw-btn-sm"
                  onClick={() => setConfirmClear(false)}
                >
                  Keep scores
                </button>
              </div>
            </div>
          ) : null}

          {entries.length === 0 ? (
            <div className="cw-arcade-lb-empty">
              <span className="cw-arcade-lb-empty-icon" aria-hidden="true">
                <Trophy className="h-5 w-5" />
              </span>
              <p className="cw-arcade-lb-empty-title">
                {leaderboard.length === 0
                  ? "No scores on the board yet"
                  : `No ${filterGame ? filterGame.title : ""} scores yet`}
              </p>
              <p className="cw-arcade-lb-empty-text">
                {leaderboard.length === 0
                  ? "Finish a round and add a display name to claim the top spot."
                  : "Play a round and add a display name to put the first score up."}
              </p>
            </div>
          ) : (
            <ol className="cw-arcade-lb-list" aria-label="Leaderboard scores">
              {entries.map((entry, index) => {
                const game = getArcadeGameInfo(entry.gameId);
                return (
                  <li key={entry.id} className="cw-arcade-lb-item">
                    <span
                      className={`cw-arcade-lb-rank ${
                        index < 3 ? `is-top is-rank-${index + 1}` : ""
                      }`.trim()}
                      aria-label={`Rank ${index + 1}`}
                    >
                      {index + 1}
                    </span>
                    <div className="cw-arcade-lb-main">
                      <p className="cw-arcade-lb-name">{entry.name}</p>
                      <p className="cw-arcade-lb-detail">
                        {game.title} · {ARCADE_DIFFICULTY_LABELS[entry.difficulty]}
                      </p>
                    </div>
                    <div className="cw-arcade-lb-score">
                      <p className="cw-arcade-lb-points">
                        {entry.score}
                        <small> pts</small>
                      </p>
                      <time className="cw-arcade-lb-date" dateTime={entry.date}>
                        {formatLeaderboardDate(entry.date)}
                      </time>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          {filteredTotal > entries.length ? (
            <p className="cw-arcade-lb-more">
              Showing the top {entries.length} of {filteredTotal} saved scores.
            </p>
          ) : null}
        </section>
      </div>
    </div>
  );
}
