"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  Copy,
  Download,
  RotateCcw,
  Share2,
  Sparkles,
  Star,
} from "lucide-react";
import { copyTextToClipboard } from "@/lib/clipboard";
import {
  buildQuizResultText,
  isFestiveSpiritId,
  QUIZ_QUESTIONS,
  QUIZ_QUESTION_COUNT,
  scoreFestiveQuiz,
  type FestiveSpiritId,
  type QuizOption,
  type QuizScoreResult,
} from "@/lib/quiz";
import {
  buildQuizCardFileName,
  renderQuizResultCard,
} from "@/lib/quiz-card";
import { canvasToPngBlob } from "@/lib/wish-canvas";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

type CopyStatus = "idle" | "copied";
type DownloadStatus = "idle" | "working" | "downloaded";
type ShareStatus = "idle" | "sharing" | "shared" | "copied-fallback";

interface Feedback {
  kind: "success" | "error";
  message: string;
}

interface SpiritCardVars extends CSSProperties {
  "--qs-bg1": string;
  "--qs-bg2": string;
  "--qs-glow": string;
  "--qs-accent": string;
  "--qs-accent-soft": string;
  "--qs-ink": string;
  "--qs-muted": string;
  "--qs-card": string;
}

function SpiritEmblem({ spiritId }: { spiritId: FestiveSpiritId }) {
  if (spiritId === "cozy-elf") {
    return (
      <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        <g fill="none" stroke="rgba(255,247,233,0.78)" strokeWidth="5" strokeLinecap="round">
          <path d="M72 66 C64 56 80 50 72 38" />
          <path d="M99 60 C91 50 107 44 99 30" />
          <path d="M124 64 C116 54 132 48 125 36" />
        </g>
        <path d="M132 103 a23 23 0 0 1 0 40" fill="none" stroke="#fff7e9" strokeWidth="9" strokeLinecap="round" />
        <rect x="44" y="84" width="90" height="70" rx="14" fill="#fff7e9" />
        <rect x="47" y="112" width="84" height="17" rx="3" fill="#c92034" />
        <rect x="47" y="130" width="84" height="4" fill="#ffe6a3" />
        <ellipse cx="89" cy="84" rx="45" ry="13" fill="#ffe6a3" />
        <ellipse cx="89" cy="84.5" rx="38" ry="9" fill="#6b3a22" />
        <rect x="64" y="78" width="20" height="12" rx="6" fill="#fffdf7" transform="rotate(-8 74 84)" />
        <rect x="86" y="80" width="20" height="12" rx="6" fill="#fff4dd" transform="rotate(7 96 86)" />
        <rect x="105" y="77" width="18" height="11" rx="5" fill="#fffdf7" transform="rotate(-5 114 82)" />
        <path d="M56 100 h8" stroke="rgba(255,255,255,0.75)" strokeWidth="5" strokeLinecap="round" />
        <g fill="var(--qs-accent)">
          <path d="M40 46 l4 9 9 4 -9 4 -4 9 -4 -9 -9 -4 9 -4 z" />
          <path d="M156 66 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 z" opacity="0.8" />
          <path d="M54 158 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 z" opacity="0.65" />
        </g>
      </svg>
    );
  }

  if (spiritId === "jolly-spark") {
    return (
      <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        <g strokeLinecap="round" fill="none">
          <path d="M44 62 C54 44 70 54 66 38" stroke="#ffe4a3" strokeWidth="4.5" />
          <path d="M158 58 C168 40 146 38 156 26" stroke="#fff7e9" strokeWidth="4" />
          <path d="M42 138 C54 152 60 138 68 152" stroke="#8fe0b4" strokeWidth="4" />
        </g>
        <g>
          <rect x="54" y="34" width="12" height="8" rx="2" fill="#ffe4a3" transform="rotate(28 60 38)" />
          <rect x="142" y="38" width="11" height="8" rx="2" fill="#fff7e9" transform="rotate(-24 147 42)" />
          <rect x="160" y="96" width="11" height="8" rx="2" fill="#8fe0b4" transform="rotate(45 165 100)" />
          <rect x="34" y="100" width="10" height="8" rx="2" fill="#fff7e9" transform="rotate(-18 39 104)" />
          <rect x="134" y="152" width="12" height="8" rx="2" fill="#ffe4a3" transform="rotate(24 140 156)" />
          <rect x="52" y="150" width="11" height="8" rx="2" fill="#ffb3bb" transform="rotate(-35 57 154)" />
          <rect x="92" y="26" width="11" height="8" rx="2" fill="#ffb3bb" transform="rotate(12 97 30)" />
          <circle cx="150" cy="72" r="4" fill="#8fe0b4" />
          <circle cx="48" cy="80" r="4.5" fill="#ffb3bb" />
          <circle cx="114" cy="166" r="4" fill="#fff7e9" />
        </g>
        <polygon
          points="100,50 113.5,82 147.6,85 121.9,107.5 129.4,141 100,123.5 70.6,141 78.1,107.5 52.4,85 86.5,82"
          fill="var(--qs-accent)"
          stroke="#f0b24a"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <circle cx="88" cy="94" r="4" fill="#7a1120" />
        <circle cx="112" cy="94" r="4" fill="#7a1120" />
        <path d="M84 107 Q100 121 116 107" fill="none" stroke="#7a1120" strokeWidth="4" strokeLinecap="round" />
        <circle cx="79" cy="103" r="4" fill="rgba(255,128,128,0.5)" />
        <circle cx="121" cy="103" r="4" fill="rgba(255,128,128,0.5)" />
      </svg>
    );
  }

  if (spiritId === "snow-dreamer") {
    const arm = (
      <g>
        <line x1="100" y1="100" x2="100" y2="40" />
        <line x1="100" y1="62" x2="91" y2="53" />
        <line x1="100" y1="62" x2="109" y2="53" />
        <line x1="100" y1="49" x2="94" y2="43" />
        <line x1="100" y1="49" x2="106" y2="43" />
      </g>
    );
    return (
      <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        <g stroke="#f2fbff" strokeWidth="5.5" strokeLinecap="round" fill="none">
          {arm}
          <g transform="rotate(60 100 100)">{arm}</g>
          <g transform="rotate(120 100 100)">{arm}</g>
          <g transform="rotate(180 100 100)">{arm}</g>
          <g transform="rotate(240 100 100)">{arm}</g>
          <g transform="rotate(300 100 100)">{arm}</g>
        </g>
        <g fill="#ffffff">
          <circle cx="100" cy="40" r="4" />
          <circle cx="152" cy="70" r="4" />
          <circle cx="152" cy="130" r="4" />
          <circle cx="100" cy="160" r="4" />
          <circle cx="48" cy="130" r="4" />
          <circle cx="48" cy="70" r="4" />
        </g>
        <circle cx="100" cy="100" r="9" fill="var(--qs-accent)" stroke="rgba(255,255,255,0.8)" strokeWidth="2" />
        <g fill="var(--qs-accent)">
          <path d="M38 44 l3.5 8 8 3.5 -8 3.5 -3.5 8 -3.5 -8 -8 -3.5 8 -3.5 z" opacity="0.85" />
          <path d="M158 150 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 z" opacity="0.7" />
          <path d="M162 40 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 z" fill="#ffffff" opacity="0.7" />
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <defs>
        <mask id="cw-quiz-moon-mask">
          <rect x="0" y="0" width="200" height="200" fill="white" />
          <circle cx="108" cy="82" r="36" fill="black" />
        </mask>
      </defs>
      <circle cx="88" cy="98" r="43" fill="var(--qs-accent)" mask="url(#cw-quiz-moon-mask)" />
      <g fill="var(--qs-accent)">
        <path d="M124 44 l5 11 11 5 -11 5 -5 11 -5 -11 -11 -5 11 -5 z" />
        <path d="M164 80 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 z" opacity="0.8" />
        <path d="M38 48 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 z" opacity="0.65" />
        <path d="M42 144 l3.5 8 8 3.5 -8 3.5 -3.5 8 -3.5 -8 -8 -3.5 8 -3.5 z" opacity="0.8" />
      </g>
      <g fill="var(--qs-ink)">
        <ellipse cx="126" cy="122" rx="9" ry="6.5" transform="rotate(-20 126 122)" />
        <rect x="131" y="88" width="4.5" height="34" rx="2" />
        <path d="M131 88 C140 92 146 98 143 108" fill="none" stroke="var(--qs-ink)" strokeWidth="4.5" strokeLinecap="round" />
        <ellipse cx="150" cy="146" rx="7" ry="5" transform="rotate(-20 150 146)" />
        <rect x="154" y="120" width="3.5" height="26" rx="1.75" />
        <path d="M154 120 C161 123 165 128 163 135" fill="none" stroke="var(--qs-ink)" strokeWidth="3.5" strokeLinecap="round" />
      </g>
      <g fill="rgba(244,246,255,0.75)">
        <circle cx="70" cy="148" r="2.6" />
        <circle cx="166" cy="42" r="2.4" />
        <circle cx="152" cy="114" r="2.2" />
      </g>
    </svg>
  );
}

export function FestiveSpiritQuiz() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Array<string | null>>(() => QUIZ_QUESTIONS.map(() => null));
  const [locked, setLocked] = useState(false);
  const [result, setResult] = useState<QuizScoreResult | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");
  const [downloadStatus, setDownloadStatus] = useState<DownloadStatus>("idle");
  const [shareStatus, setShareStatus] = useState<ShareStatus>("idle");

  const advanceTimer = useRef<number | null>(null);
  const copyTimer = useRef<number | null>(null);
  const downloadTimer = useRef<number | null>(null);
  const shareTimer = useRef<number | null>(null);
  const promptRef = useRef<HTMLHeadingElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const hasMounted = useRef(false);

  const clearActionTimers = () => {
    if (copyTimer.current !== null) {
      window.clearTimeout(copyTimer.current);
      copyTimer.current = null;
    }
    if (downloadTimer.current !== null) {
      window.clearTimeout(downloadTimer.current);
      downloadTimer.current = null;
    }
    if (shareTimer.current !== null) {
      window.clearTimeout(shareTimer.current);
      shareTimer.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (advanceTimer.current !== null) window.clearTimeout(advanceTimer.current);
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
      if (downloadTimer.current !== null) window.clearTimeout(downloadTimer.current);
      if (shareTimer.current !== null) window.clearTimeout(shareTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }
    if (result) resultHeadingRef.current?.focus({ preventScroll: true });
    else if (step > 0) promptRef.current?.focus({ preventScroll: true });
  }, [step, result]);

  const question = QUIZ_QUESTIONS[step] ?? QUIZ_QUESTIONS[0];
  const selectedOptionId = answers[step] ?? null;

  const finishQuiz = (nextAnswers: Array<string | null>) => {
    const spiritChoices: FestiveSpiritId[] = [];
    nextAnswers.forEach((optionId, index) => {
      if (!optionId) return;
      const questionItem = QUIZ_QUESTIONS[index];
      const option = questionItem?.options.find((item) => item.id === optionId);
      if (option && isFestiveSpiritId(option.spiritId)) spiritChoices.push(option.spiritId);
    });
    const scored = scoreFestiveQuiz(spiritChoices);
    setResult(scored);
    setLocked(false);
    setLiveAnnouncement(
      `Your festive spirit is ${scored.spirit.name}. ${scored.spirit.tagline} You can download your result card or share it.`,
    );
  };

  const handleSelect = (option: QuizOption) => {
    if (locked || result) return;
    const nextAnswers = [...answers];
    nextAnswers[step] = option.id;
    setAnswers(nextAnswers);
    setLocked(true);
    if (advanceTimer.current !== null) window.clearTimeout(advanceTimer.current);
    const isLastQuestion = step === QUIZ_QUESTIONS.length - 1;
    const prefersReducedMotion =
      typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    advanceTimer.current = window.setTimeout(
      () => {
        advanceTimer.current = null;
        if (isLastQuestion) {
          finishQuiz(nextAnswers);
        } else {
          setStep((current) => Math.min(current + 1, QUIZ_QUESTIONS.length - 1));
          setLocked(false);
        }
      },
      prefersReducedMotion ? 120 : 300,
    );
  };

  const handleBack = () => {
    if (step === 0 || locked || result) return;
    if (advanceTimer.current !== null) {
      window.clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    }
    setLocked(false);
    setStep((current) => Math.max(0, current - 1));
  };

  const resetQuiz = () => {
    if (advanceTimer.current !== null) {
      window.clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    }
    clearActionTimers();
    setResult(null);
    setStep(0);
    setAnswers(QUIZ_QUESTIONS.map(() => null));
    setLocked(false);
    setFeedback(null);
    setCopyStatus("idle");
    setDownloadStatus("idle");
    setShareStatus("idle");
    setLiveAnnouncement("Quiz restarted. Question 1 of 6.");
    hasMounted.current = false;
  };

  const getShareOrigin = () => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}${window.location.pathname}`;
  };

  const actionsDisabled = downloadStatus === "working" || shareStatus === "sharing";

  const handleCopy = async () => {
    if (!result || actionsDisabled) return;
    const ok = await copyTextToClipboard(buildQuizResultText(result.spirit, getShareOrigin()));
    setCopyStatus(ok ? "copied" : "idle");
    setFeedback(
      ok
        ? { kind: "success", message: "Result copied to your clipboard." }
        : { kind: "error", message: "Couldn't copy automatically. Please download the card or copy the text manually." },
    );
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    if (ok) copyTimer.current = window.setTimeout(() => setCopyStatus("idle"), 2400);
  };

  const handleDownload = async () => {
    if (!result || actionsDisabled) return;
    setDownloadStatus("working");
    setFeedback(null);
    if (downloadTimer.current !== null) {
      window.clearTimeout(downloadTimer.current);
      downloadTimer.current = null;
    }
    try {
      const canvas = await renderQuizResultCard(result.spirit);
      const blob = await canvasToPngBlob(canvas);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = buildQuizCardFileName(result.spiritId);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setDownloadStatus("downloaded");
      setFeedback({ kind: "success", message: "Result card downloaded as a high-resolution PNG." });
      downloadTimer.current = window.setTimeout(() => setDownloadStatus("idle"), 2600);
    } catch {
      setDownloadStatus("idle");
      setFeedback({ kind: "error", message: "We couldn't create the result card image. Please try again." });
    }
  };

  const handleShare = async () => {
    if (!result || actionsDisabled) return;
    const text = buildQuizResultText(result.spirit, getShareOrigin());
    const title = `I'm ${result.spirit.name} — which festive spirit are you?`;
    if (shareTimer.current !== null) {
      window.clearTimeout(shareTimer.current);
      shareTimer.current = null;
    }

    const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
    if (canShare) {
      setShareStatus("sharing");
      setFeedback(null);
      try {
        await navigator.share({ title, text });
        setShareStatus("shared");
        setFeedback({ kind: "success", message: "Result shared!" });
        shareTimer.current = window.setTimeout(() => setShareStatus("idle"), 2600);
        return;
      } catch (error) {
        const name = (error as { name?: string } | null)?.name;
        if (name === "AbortError") {
          setShareStatus("idle");
          return;
        }
        // Fall through to the clipboard fallback below.
      }
    }

    const ok = await copyTextToClipboard(text);
    if (ok) {
      setShareStatus("copied-fallback");
      setFeedback({
        kind: "success",
        message: canShare
          ? "Sharing wasn't available, so we copied your result to the clipboard instead."
          : "Sharing isn't supported in this browser, so we copied your result to the clipboard instead.",
      });
      shareTimer.current = window.setTimeout(() => setShareStatus("idle"), 3400);
    } else {
      setShareStatus("idle");
      setFeedback({
        kind: "error",
        message: "Sharing isn't available here, and copying failed. You can download the result card instead.",
      });
    }
  };

  const spirit = result?.spirit ?? null;
  const cardStyle: SpiritCardVars | undefined = spirit
    ? {
        "--qs-bg1": spirit.palette.bg1,
        "--qs-bg2": spirit.palette.bg2,
        "--qs-glow": spirit.palette.glow,
        "--qs-accent": spirit.palette.accent,
        "--qs-accent-soft": spirit.palette.accentSoft,
        "--qs-ink": spirit.palette.ink,
        "--qs-muted": spirit.palette.muted,
        "--qs-card": spirit.palette.card,
      }
    : undefined;

  const progressPercent = ((step + 1) / QUIZ_QUESTION_COUNT) * 100;

  return (
    <section id="quiz" className="cw-section cw-section--alt cw-quiz">
      <div className="cw-container">
        <Reveal>
          <SectionHeading
            centered
            icon={Sparkles}
            eyebrow="Festive spirit quiz"
            title="Which Festive Spirit Are You?"
            subtitle="Six-question holiday personality quiz, with a locally rendered result card you can download or share. No sign-up, no uploads — just a little festive self-discovery."
          />
        </Reveal>

        <Reveal>
          <div className="cw-quiz-shell">
            {!result || !spirit ? (
              <div className="cw-quiz-flow">
                <div className="cw-quiz-progress">
                  <div className="cw-quiz-progress-meta">
                    <span className="cw-quiz-progress-step">
                      Question {step + 1} <span>of {QUIZ_QUESTION_COUNT}</span>
                    </span>
                    <span className="cw-quiz-progress-hint">Pick the answer that feels most like you</span>
                  </div>
                  <div
                    className="cw-quiz-progress-track"
                    role="progressbar"
                    aria-label="Quiz progress"
                    aria-valuemin={1}
                    aria-valuemax={QUIZ_QUESTION_COUNT}
                    aria-valuenow={step + 1}
                    aria-valuetext={`Question ${step + 1} of ${QUIZ_QUESTION_COUNT}`}
                  >
                    <span className="cw-quiz-progress-fill" style={{ width: `${progressPercent}%` }} />
                  </div>
                </div>

                <div className="cw-quiz-question" key={question.id}>
                  <h3 ref={promptRef} tabIndex={-1} className="cw-quiz-prompt">
                    {question.prompt}
                  </h3>
                  <div className="cw-quiz-options" role="group" aria-label={question.prompt}>
                    {question.options.map((option, index) => {
                      const selected = selectedOptionId === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          className={`cw-quiz-option ${selected ? "is-selected" : ""}`}
                          aria-pressed={selected}
                          disabled={locked && !selected}
                          onClick={() => handleSelect(option)}
                        >
                          <span className="cw-quiz-option-letter" aria-hidden="true">
                            {String.fromCharCode(65 + index)}
                          </span>
                          <span className="cw-quiz-option-label">{option.label}</span>
                          <span className="cw-quiz-option-mark" aria-hidden="true">
                            {selected ? <Check className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="cw-quiz-nav">
                  <button
                    type="button"
                    className="cw-btn cw-btn-ghost cw-btn-sm"
                    onClick={handleBack}
                    disabled={step === 0 || locked}
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Back
                  </button>
                  <p className="cw-quiz-nav-note">Just for fun — your answers stay on this device.</p>
                </div>
              </div>
            ) : (
              <div className="cw-quiz-result">
                <article className="cw-quiz-card" style={cardStyle} aria-label={`Your result: ${spirit.name}`}>
                  <span className="cw-quiz-card-glow" aria-hidden="true" />
                  <span className="cw-quiz-card-snow" aria-hidden="true">
                    {Array.from({ length: 14 }).map((_, index) => (
                      <i key={index} />
                    ))}
                  </span>
                  <p className="cw-quiz-card-eyebrow">Which festive spirit are you?</p>
                  <div className="cw-quiz-emblem">
                    <SpiritEmblem spiritId={spirit.id} />
                  </div>
                  <p className="cw-quiz-card-label">Your festive spirit is</p>
                  <h3 ref={resultHeadingRef} tabIndex={-1} className="cw-quiz-card-name">
                    {spirit.name}
                  </h3>
                  <p className="cw-quiz-card-tagline">{spirit.tagline}</p>
                  <div className="cw-quiz-card-divider" aria-hidden="true">
                    <span />
                    <Star className="h-4 w-4" fill="currentColor" />
                    <span />
                  </div>
                  <p className="cw-quiz-card-desc">{spirit.description}</p>
                  <ul className="cw-quiz-traits" aria-label="Your festive traits">
                    {spirit.traits.map((trait) => (
                      <li key={trait}>{trait}</li>
                    ))}
                  </ul>
                  <p className="cw-quiz-treat">{spirit.treat}</p>
                  <p className="cw-quiz-card-footer">
                    Christmas Greeting <span aria-hidden="true">·</span> Find your festive spirit
                  </p>
                </article>

                <div className="cw-quiz-result-panel">
                  <div className="cw-quiz-result-intro">
                    <p className="cw-quiz-result-kicker">
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      Your result is ready
                    </p>
                    <p className="cw-quiz-result-copy">
                      {result.tied
                        ? "It was a close call! Your first pick broke the tie — and it suits you."
                        : `You leaned into ${spirit.name} across your six answers.`}{" "}
                      Save the card, share it with friends, or retake the quiz to see another side of your festive
                      spirit.
                    </p>
                  </div>

                  <div className="cw-quiz-actions">
                    <button
                      type="button"
                      className="cw-btn cw-btn-gold"
                      onClick={handleDownload}
                      disabled={actionsDisabled}
                    >
                      {downloadStatus === "downloaded" ? (
                        <Check className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Download className="h-4 w-4" aria-hidden="true" />
                      )}
                      {downloadStatus === "working"
                        ? "Creating card…"
                        : downloadStatus === "downloaded"
                          ? "Downloaded PNG"
                          : "Download result card"}
                    </button>
                    <button
                      type="button"
                      className="cw-btn cw-btn-ghost"
                      onClick={handleShare}
                      disabled={actionsDisabled}
                    >
                      {shareStatus === "shared" ? (
                        <Check className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Share2 className="h-4 w-4" aria-hidden="true" />
                      )}
                      {shareStatus === "sharing" ? "Sharing…" : "Share result"}
                    </button>
                    <button
                      type="button"
                      className="cw-btn cw-btn-ghost"
                      onClick={handleCopy}
                      disabled={actionsDisabled}
                    >
                      {copyStatus === "copied" ? (
                        <Check className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Copy className="h-4 w-4" aria-hidden="true" />
                      )}
                      {copyStatus === "copied" ? "Copied!" : "Copy result text"}
                    </button>
                    <button
                      type="button"
                      className="cw-btn cw-btn-ghost"
                      onClick={resetQuiz}
                      disabled={actionsDisabled}
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      Retake quiz
                    </button>
                  </div>

                  {feedback ? (
                    <p
                      className={`cw-quiz-feedback is-${feedback.kind}`}
                      role={feedback.kind === "error" ? "alert" : "status"}
                    >
                      {feedback.kind === "error" ? (
                        <CircleAlert className="h-4 w-4 flex-none" aria-hidden="true" />
                      ) : (
                        <Sparkles className="h-4 w-4 flex-none" aria-hidden="true" />
                      )}
                      {feedback.message}
                    </p>
                  ) : null}

                  <p className="cw-quiz-result-note">
                    The card is drawn right in your browser and downloads as a ready-to-share PNG. Nothing is uploaded
                    anywhere.
                  </p>
                </div>
              </div>
            )}

            <p className="cw-sr-only" role="status" aria-live="polite">
              {liveAnnouncement}
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
