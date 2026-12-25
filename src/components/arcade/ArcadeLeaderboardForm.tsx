"use client";

import { useState, type FormEvent } from "react";
import { Check, CircleAlert, Trophy } from "lucide-react";
import {
  ARCADE_DIFFICULTY_LABELS,
  PLAYER_NAME_MAX,
  type ArcadeDifficulty,
  type ArcadeGameId,
} from "@/lib/arcade";

type SubmitScoreResult = { ok: true; name: string } | { ok: false; error: string };

export function ArcadeLeaderboardForm({
  gameId,
  difficulty,
  score,
  onSubmit,
}: {
  gameId: ArcadeGameId;
  difficulty: ArcadeDifficulty;
  score: number;
  onSubmit: (name: string) => SubmitScoreResult;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [savedName, setSavedName] = useState<string | null>(null);

  const inputId = `cw-arcade-lb-name-${gameId}`;
  const errorId = `cw-arcade-lb-error-${gameId}`;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = onSubmit(name);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    setSavedName(result.name);
  };

  if (savedName) {
    return (
      <div className="cw-arcade-lb-saved" role="status">
        <span className="cw-arcade-lb-saved-icon" aria-hidden="true">
          <Check className="h-4 w-4" />
        </span>
        <div>
          <p className="cw-arcade-lb-saved-title">
            <strong>{savedName}</strong> is on the family leaderboard with {score} points!
          </p>
          <p className="cw-share-hint">
            Saved on this device only — it isn&apos;t uploaded or shared anywhere.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form className="cw-arcade-lb-form" onSubmit={handleSubmit} noValidate>
      <div className="cw-arcade-lb-form-head">
        <span className="cw-arcade-lb-form-icon" aria-hidden="true">
          <Trophy className="h-4 w-4" />
        </span>
        <div>
          <p className="cw-label">Add {score} points to the family leaderboard</p>
          <p className="cw-share-hint">Pick a display name — it stays on this device only.</p>
        </div>
      </div>
      <div className="cw-arcade-lb-row">
        <label htmlFor={inputId} className="cw-sr-only">
          Leaderboard display name
        </label>
        <input
          id={inputId}
          type="text"
          className="cw-input"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            if (error) setError(null);
          }}
          placeholder="e.g. Alex (or a nickname)"
          maxLength={PLAYER_NAME_MAX}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
        <button type="submit" className="cw-btn cw-btn-primary">
          <Trophy className="h-4 w-4" aria-hidden="true" />
          Save score
        </button>
      </div>
      <div className="cw-arcade-lb-meta">
        <span className="cw-share-hint">
          {ARCADE_DIFFICULTY_LABELS[difficulty]} · Local only, never uploaded
        </span>
        <span className="cw-counter">
          {name.length} / {PLAYER_NAME_MAX}
        </span>
      </div>
      {error ? (
        <p id={errorId} className="cw-arcade-lb-error" role="alert">
          <CircleAlert className="h-4 w-4 flex-none" aria-hidden="true" />
          {error}
        </p>
      ) : null}
    </form>
  );
}
