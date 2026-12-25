"use client";

import { useId } from "react";
import { ARCADE_DIFFICULTIES, ARCADE_DIFFICULTY_LABELS, type ArcadeDifficulty } from "@/lib/arcade";

export function DifficultyPicker({
  value,
  onChange,
  label = "Difficulty",
  disabled = false,
}: {
  value: ArcadeDifficulty;
  onChange: (difficulty: ArcadeDifficulty) => void;
  label?: string;
  disabled?: boolean;
}) {
  const labelId = useId();
  return (
    <div className="cw-arcade-picker">
      <span className="cw-label" id={labelId}>
        {label}
      </span>
      <div className="cw-arcade-difficulty-row" role="group" aria-labelledby={labelId}>
        {ARCADE_DIFFICULTIES.map((difficulty) => {
          const active = difficulty === value;
          return (
            <button
              key={difficulty}
              type="button"
              className={`cw-arcade-difficulty-btn ${active ? "is-active" : ""}`}
              aria-pressed={active}
              disabled={disabled}
              onClick={() => onChange(difficulty)}
            >
              {ARCADE_DIFFICULTY_LABELS[difficulty]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
