"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, CircleAlert, Copy, Mail, Sparkles, Star } from "lucide-react";
import {
  buildShareUrl,
  CARD_THEMES,
  DEFAULT_GREETING_MESSAGE,
  GREETING_LIMITS,
  type CardTheme,
  type GreetingCardData,
} from "@/lib/greeting";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

const THEME_SWATCHES: Record<CardTheme, string> = {
  classic: "linear-gradient(135deg, #ef4652, #9f1626)",
  midnight: "linear-gradient(135deg, #0d3b52, #04141f)",
  candy: "linear-gradient(135deg, #fff8ec, #f0b8c4)",
};

type CopyState = "idle" | "copied" | "error";

function legacyCopy(text: string): boolean {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(area);
  return ok;
}

export function GreetingGenerator({ shared }: { shared: GreetingCardData | null }) {
  const [to, setTo] = useState(shared?.to ?? "");
  const [from, setFrom] = useState(shared?.from ?? "");
  const [message, setMessage] = useState(shared?.message ?? DEFAULT_GREETING_MESSAGE);
  const [theme, setTheme] = useState<CardTheme>(shared?.theme ?? "classic");
  const [origin, setOrigin] = useState("");
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const copyTimer = useRef<number | null>(null);

  useEffect(() => {
    const init = window.setTimeout(() => setOrigin(window.location.origin), 0);
    return () => {
      window.clearTimeout(init);
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    };
  }, []);

  const recipient = to.trim();
  const sender = from.trim();
  const effectiveMessage = message.trim() || DEFAULT_GREETING_MESSAGE;

  const shareUrl = useMemo(() => {
    if (!origin || !recipient) return "";
    return buildShareUrl(origin, { to: recipient, from: sender, message: effectiveMessage, theme });
  }, [origin, recipient, sender, effectiveMessage, theme]);

  const handleCopy = async () => {
    if (!shareUrl) return;
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        ok = true;
      } else {
        ok = legacyCopy(shareUrl);
      }
    } catch {
      ok = legacyCopy(shareUrl);
    }
    setCopyState(ok ? "copied" : "error");
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopyState("idle"), 2400);
  };

  return (
    <section id="cards" className="cw-section cw-section--alt">
      <div className="cw-container">
        <Reveal>
          <SectionHeading
            centered
            icon={Mail}
            eyebrow="Personalized greetings"
            title="Send a little Christmas magic"
            subtitle="Write a note, choose a card style, and watch your greeting come to life. Then copy the share link and send it to someone you love."
          />
        </Reveal>

        <div className="cw-cards-layout">
          <Reveal>
            <div className="cw-glass cw-form-card">
              <div className="cw-form-grid">
                <div>
                  <label htmlFor="cw-card-to" className="cw-label">
                    Recipient&apos;s name
                  </label>
                  <input
                    id="cw-card-to"
                    type="text"
                    className="cw-input"
                    value={to}
                    onChange={(event) => setTo(event.target.value)}
                    placeholder="e.g. Grandma Rose"
                    maxLength={GREETING_LIMITS.to}
                    autoComplete="off"
                  />
                </div>
                <div>
                  <label htmlFor="cw-card-from" className="cw-label">
                    Your name
                  </label>
                  <input
                    id="cw-card-from"
                    type="text"
                    className="cw-input"
                    value={from}
                    onChange={(event) => setFrom(event.target.value)}
                    placeholder="e.g. Alex (optional)"
                    maxLength={GREETING_LIMITS.from}
                    autoComplete="off"
                  />
                </div>
              </div>

              <div>
                <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "0.75rem" }}>
                  <label htmlFor="cw-card-message" className="cw-label" style={{ marginBottom: 0 }}>
                    Your message
                  </label>
                  <span className="cw-counter" style={{ marginTop: 0 }}>
                    {message.length} / {GREETING_LIMITS.message}
                  </span>
                </div>
                <textarea
                  id="cw-card-message"
                  className="cw-input"
                  style={{ marginTop: "0.5rem" }}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder={DEFAULT_GREETING_MESSAGE}
                  maxLength={GREETING_LIMITS.message}
                  rows={4}
                />
              </div>

              <div>
                <span className="cw-label" id="cw-card-theme-label">
                  Card style
                </span>
                <div className="cw-theme-grid" role="group" aria-labelledby="cw-card-theme-label">
                  {CARD_THEMES.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className={`cw-theme-btn ${theme === option.id ? "is-active" : ""}`}
                      aria-pressed={theme === option.id}
                      onClick={() => setTheme(option.id)}
                    >
                      <span className="cw-theme-swatch" style={{ background: THEME_SWATCHES[option.id] }} aria-hidden="true" />
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="cw-share-box">
                <label htmlFor="cw-card-share" className="cw-label" style={{ marginBottom: 0 }}>
                  Shareable link
                </label>
                <div className="cw-share-row">
                  <input
                    id="cw-card-share"
                    type="text"
                    className="cw-share-input"
                    readOnly
                    value={shareUrl}
                    placeholder="Add a recipient's name to generate a link"
                    onFocus={(event) => event.target.select()}
                  />
                  <button
                    type="button"
                    className="cw-btn cw-btn-gold cw-btn-sm"
                    onClick={() => void handleCopy()}
                    disabled={!shareUrl}
                  >
                    {copyState === "copied" ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy link
                      </>
                    )}
                  </button>
                </div>
                {copyState === "error" ? (
                  <p className="cw-field-error" role="alert">
                    <CircleAlert className="mt-0.5 h-3.5 w-3.5 flex-none" aria-hidden="true" />
                    Couldn&apos;t copy automatically — select the link above and copy it manually.
                  </p>
                ) : (
                  <p className="cw-share-hint">
                    {recipient
                      ? "Anyone who opens this link gets a personalized greeting from you first — no account needed."
                      : "Add a recipient's name and a shareable link appears here."}
                  </p>
                )}
                <span className="sr-only" role="status" aria-live="polite">
                  {copyState === "copied" ? "Share link copied to clipboard" : ""}
                </span>
              </div>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="cw-preview-col">
              <div className={`cw-card-shell ${shared ? "is-highlighted" : ""}`}>
                {shared ? (
                  <span className="cw-card-ribbon">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    A personalized card for you
                  </span>
                ) : null}
                <div className={`cw-card-surface cw-card-theme-${theme}`}>
                  <p className="cw-card-kicker">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    Christmas Greeting
                  </p>
                  <h3 className="cw-card-title">{recipient ? `Dear ${recipient},` : "Merry Christmas!"}</h3>
                  <span className="cw-card-rule" aria-hidden="true">
                    <Star className="h-3.5 w-3.5" />
                  </span>
                  <p className="cw-card-body">{effectiveMessage}</p>
                  <p className="cw-card-signoff">{sender ? `With love, ${sender}` : "With love and warm wishes"}</p>
                </div>
              </div>
              <p className="cw-share-hint" style={{ textAlign: "center" }}>
                {shared
                  ? "This card was pre-filled from your personal link and will be highlighted whenever it's opened."
                  : "The card updates as you type. Recipients see it highlighted as soon as they open your link."}
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
