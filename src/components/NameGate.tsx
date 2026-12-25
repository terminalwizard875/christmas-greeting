"use client";

import { useRef, useState, type FormEvent } from "react";
import { ArrowRight, Lock, Music2, Snowflake } from "lucide-react";

const NAME_MAX = 40;

export function NameGate({
  initialName,
  onContinue,
}: {
  initialName: string;
  onContinue: (name: string) => void;
}) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const clean = name.replace(/\s+/g, " ").trim();
    if (!clean) {
      setError("Please tell us your name so we can personalize your greeting.");
      inputRef.current?.focus();
      return;
    }
    if (clean.length > NAME_MAX) {
      setError(`Keep your name under ${NAME_MAX} characters.`);
      inputRef.current?.focus();
      return;
    }
    setError(null);
    onContinue(clean);
  };

  return (
    <main className="cw-stage">
      <div className="cw-stage-inner">
        <div className="cw-gate-emblem" aria-hidden="true">
          <Snowflake className="h-9 w-9" />
        </div>

        <p className="cw-eyebrow cw-anim-up">Christmas Greeting</p>
        <h1 className="cw-gate-title cw-gold-text cw-anim-up" style={{ animationDelay: "0.1s" }}>
          Merry Christmas
        </h1>
        <p className="cw-gate-sub cw-anim-up" style={{ animationDelay: "0.2s" }}>
          Before the snow starts falling, tell us who&apos;s here tonight — we have a heartfelt greeting waiting just
          for you.
        </p>

        <div className="cw-glass cw-gate-card cw-anim-up" style={{ animationDelay: "0.3s" }}>
          <form className="cw-gate-form" onSubmit={handleSubmit} noValidate>
            <div>
              <label htmlFor="cw-viewer-name" className="cw-label" style={{ textAlign: "center" }}>
                What should we call you?
              </label>
              <input
                ref={inputRef}
                id="cw-viewer-name"
                type="text"
                className="cw-input"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (error) setError(null);
                }}
                placeholder="Your name or nickname"
                maxLength={NAME_MAX}
                autoComplete="given-name"
                autoCapitalize="words"
                autoFocus
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "cw-gate-error" : undefined}
              />
            </div>

            {error ? (
              <p id="cw-gate-error" className="cw-field-error" role="alert" style={{ justifyContent: "center" }}>
                {error}
              </p>
            ) : null}

            <button type="submit" className="cw-btn cw-btn-gold">
              Unwrap the magic
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>

        <div className="cw-gate-footnote cw-anim-up" style={{ animationDelay: "0.42s" }}>
          <span>
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            No account needed
          </span>
          <span>
            <Music2 className="h-3.5 w-3.5" aria-hidden="true" />
            Music waits for your tap
          </span>
        </div>
      </div>
    </main>
  );
}
