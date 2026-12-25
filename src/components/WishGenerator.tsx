"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Check,
  CircleAlert,
  Copy,
  Download,
  Feather,
  Gift,
  Heart,
  Home,
  Palette,
  Share2,
  Smile,
  Snowflake,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Users,
  Wand2,
  type LucideIcon,
} from "lucide-react";
import { copyTextToClipboard } from "@/lib/clipboard";
import {
  buildWishDraft,
  formatWishText,
  generateWish,
  parseWishDraft,
  validateWishInput,
  WISH_CATEGORIES,
  WISH_DRAFT_STORAGE_KEY,
  WISH_LIMITS,
  type GeneratedWish,
  type WishCategoryId,
} from "@/lib/wish";
import {
  buildWishFileName,
  canvasToPngBlob,
  renderWishPoster,
} from "@/lib/wish-canvas";
import {
  DEFAULT_WISH_STYLE,
  getWishFont,
  getWishTheme,
  WISH_ALIGNS,
  WISH_BORDERS,
  WISH_DECORATIONS,
  WISH_FONTS,
  WISH_THEMES,
  type WishAlign,
  type WishBorderId,
  type WishDecorationId,
  type WishFontId,
  type WishThemeId,
} from "@/lib/wish-card";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

const CATEGORY_ICONS: Record<WishCategoryId, LucideIcon> = {
  happiness: Smile,
  friendship: Users,
  family: Home,
  success: Trophy,
  peace: Feather,
  gratitude: Heart,
  dreams: Sparkles,
  general: Gift,
};

const ALIGN_ICONS: Record<WishAlign, LucideIcon> = {
  left: AlignLeft,
  center: AlignCenter,
  right: AlignRight,
};

const PREVIEW_STARS = [
  { top: "5.5%", left: "8%", size: 16, opacity: 0.9, delay: 0 },
  { top: "6%", left: "90%", size: 12, opacity: 0.8, delay: 0.6 },
  { top: "12%", left: "5%", size: 9, opacity: 0.65, delay: 1.2 },
  { top: "38%", left: "4%", size: 8, opacity: 0.55, delay: 0.3 },
  { top: "62%", left: "4.5%", size: 10, opacity: 0.6, delay: 0.9 },
  { top: "80%", left: "9%", size: 13, opacity: 0.75, delay: 1.5 },
  { top: "86%", left: "88%", size: 15, opacity: 0.85, delay: 0.4 },
  { top: "70%", left: "93%", size: 9, opacity: 0.6, delay: 1.1 },
  { top: "38%", left: "93.5%", size: 11, opacity: 0.65, delay: 0.7 },
  { top: "13%", left: "94%", size: 8, opacity: 0.55, delay: 1.8 },
] as const;

const PREVIEW_SNOWFLAKES = [
  { top: "6%", left: "9%", size: 28, opacity: 0.75, delay: 0 },
  { top: "7.5%", left: "90%", size: 20, opacity: 0.6, delay: 0.6 },
  { top: "30%", left: "4.5%", size: 16, opacity: 0.45, delay: 1.1 },
  { top: "56%", left: "94%", size: 18, opacity: 0.5, delay: 0.4 },
  { top: "78%", left: "7%", size: 22, opacity: 0.62, delay: 0.9 },
  { top: "88%", left: "88%", size: 26, opacity: 0.7, delay: 0.2 },
  { top: "90%", left: "16%", size: 14, opacity: 0.45, delay: 1.4 },
  { top: "10%", left: "48%", size: 12, opacity: 0.4, delay: 1.7 },
] as const;

const PREVIEW_PARTICLES = [
  { x: 7, y: 16, size: 7, delay: 0, duration: 4.6 },
  { x: 18, y: 8, size: 5, delay: 1.2, duration: 5.4 },
  { x: 31, y: 13, size: 4, delay: 2.1, duration: 4.2 },
  { x: 48, y: 6, size: 6, delay: 0.6, duration: 5.8 },
  { x: 66, y: 11, size: 4, delay: 1.8, duration: 4.9 },
  { x: 82, y: 7, size: 6, delay: 0.2, duration: 5.2 },
  { x: 93, y: 18, size: 5, delay: 2.4, duration: 4.4 },
  { x: 4, y: 42, size: 4, delay: 1.5, duration: 5.6 },
  { x: 96, y: 46, size: 5, delay: 0.8, duration: 4.8 },
  { x: 10, y: 68, size: 5, delay: 2.7, duration: 4.5 },
  { x: 92, y: 72, size: 4, delay: 1.1, duration: 5.3 },
  { x: 22, y: 88, size: 6, delay: 0.4, duration: 4.7 },
  { x: 40, y: 94, size: 4, delay: 2.9, duration: 5.1 },
  { x: 58, y: 90, size: 5, delay: 1.6, duration: 4.3 },
  { x: 76, y: 93, size: 4, delay: 0.9, duration: 5.7 },
  { x: 89, y: 84, size: 6, delay: 2.2, duration: 4.9 },
] as const;

type EnvelopeState = "idle" | "opening" | "revealed";
type CopyStatus = "idle" | "copied";
type DownloadStatus = "idle" | "working" | "downloaded";
type ShareStatus = "idle" | "sharing" | "shared" | "copied-fallback";
interface Feedback {
  kind: "success" | "error";
  message: string;
}

function HollySprig({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 110 80" aria-hidden="true" focusable="false">
      <path d="M10 50 C 16 26, 36 10, 66 10 C 52 28, 34 42, 10 50 Z" fill="#2e9163" />
      <path d="M12 52 C 34 36, 62 32, 90 38 C 68 50, 42 56, 12 52 Z" fill="#1f714d" />
      <path d="M14 54 C 32 52, 56 58, 72 72 C 48 70, 28 64, 14 54 Z" fill="#277b55" />
      <path d="M22 42 C 36 28, 48 20, 60 14" fill="none" stroke="#b9ecd1" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M24 46 C 46 40, 66 38, 82 39" fill="none" stroke="#b9ecd1" strokeOpacity="0.45" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M22 56 C 38 57, 54 62, 66 69" fill="none" stroke="#b9ecd1" strokeOpacity="0.45" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="20" cy="58" r="8" fill="#e6394b" />
      <circle cx="17" cy="56" r="2.4" fill="#ffb3bb" opacity="0.8" />
      <circle cx="33" cy="64" r="7.5" fill="#c92034" />
      <circle cx="31" cy="62" r="2.2" fill="#ffb3bb" opacity="0.7" />
      <circle cx="28" cy="50" r="7" fill="#f05a69" />
      <circle cx="26" cy="48" r="2" fill="#ffd0d5" opacity="0.75" />
    </svg>
  );
}

function DecorationLayer({ decoration }: { decoration: WishDecorationId }) {
  if (decoration === "none") return null;

  if (decoration === "stars") {
    return (
      <div className="cw-wishgen-deco" aria-hidden="true">
        {PREVIEW_STARS.map((star, index) => (
          <Star
            key={index}
            className="cw-wishgen-deco-item cw-wishgen-deco-item--star"
            fill="currentColor"
            strokeWidth={1}
            style={{
              top: star.top,
              left: star.left,
              width: star.size,
              height: star.size,
              opacity: star.opacity,
              animationDelay: `${star.delay}s`,
            }}
          />
        ))}
      </div>
    );
  }

  if (decoration === "snowflakes") {
    return (
      <div className="cw-wishgen-deco" aria-hidden="true">
        {PREVIEW_SNOWFLAKES.map((flake, index) => (
          <Snowflake
            key={index}
            className="cw-wishgen-deco-item cw-wishgen-deco-item--flake"
            strokeWidth={1.3}
            style={{
              top: flake.top,
              left: flake.left,
              width: flake.size,
              height: flake.size,
              opacity: flake.opacity,
              animationDelay: `${flake.delay}s`,
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <>
      <HollySprig className="cw-wishgen-holly cw-wishgen-holly--a" />
      <HollySprig className="cw-wishgen-holly cw-wishgen-holly--b" />
    </>
  );
}

function themeStyle(theme: WishThemeId, font: WishFontId): CSSProperties {
  const themeConfig = getWishTheme(theme);
  const fontConfig = getWishFont(font);
  return {
    "--wish-bg-1": themeConfig.bg1,
    "--wish-bg-2": themeConfig.bg2,
    "--wish-glow": themeConfig.glow,
    "--wish-fg": themeConfig.fg,
    "--wish-muted": themeConfig.muted,
    "--wish-accent": themeConfig.accent,
    "--wish-frame": themeConfig.frame,
    "--wish-frame-soft": themeConfig.frameSoft,
    "--wish-decor": themeConfig.decor,
    "--wish-line-height": String(fontConfig.lineHeight),
    fontFamily: fontConfig.css,
    fontSize: fontConfig.previewSize,
  } as CSSProperties;
}

export function WishGenerator({ viewerName }: { viewerName: string }) {
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState<WishCategoryId>("general");
  const [recipient, setRecipient] = useState("");
  const [theme, setTheme] = useState<WishThemeId>(DEFAULT_WISH_STYLE.theme);
  const [font, setFont] = useState<WishFontId>(DEFAULT_WISH_STYLE.font);
  const [align, setAlign] = useState<WishAlign>(DEFAULT_WISH_STYLE.align);
  const [decoration, setDecoration] = useState<WishDecorationId>(DEFAULT_WISH_STYLE.decoration);
  const [border, setBorder] = useState<WishBorderId>(DEFAULT_WISH_STYLE.border);

  const [generated, setGenerated] = useState<GeneratedWish | null>(null);
  const [envelope, setEnvelope] = useState<EnvelopeState>("idle");
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");
  const [downloadStatus, setDownloadStatus] = useState<DownloadStatus>("idle");
  const [shareStatus, setShareStatus] = useState<ShareStatus>("idle");

  const [hydrated, setHydrated] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);

  const envelopeTimer = useRef<number | null>(null);
  const copyTimer = useRef<number | null>(null);
  const downloadTimer = useRef<number | null>(null);
  const shareTimer = useRef<number | null>(null);

  const senderName = viewerName.replace(/\s+/g, " ").trim();
  const trimmedRecipient = recipient.replace(/\s+/g, " ").trim();
  const normalizedMessage = message.replace(/\r\n?/g, "\n").trim();
  const hasWishContent = message.trim().length > 0 || recipient.trim().length > 0 || generated !== null;
  const isOpening = envelope === "opening";
  const actionsDisabled = !generated || isOpening;

  const selectedCategory = WISH_CATEGORIES.find((item) => item.id === category) ?? WISH_CATEGORIES[WISH_CATEGORIES.length - 1];
  const wishIsStale =
    generated !== null &&
    (generated.category !== category ||
      generated.recipient !== trimmedRecipient ||
      generated.sender !== senderName ||
      (normalizedMessage ? generated.body !== normalizedMessage : generated.source === "custom"));

  useEffect(() => {
    const init = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(WISH_DRAFT_STORAGE_KEY);
        const draft = parseWishDraft(raw);
        if (draft) {
          setMessage(draft.message);
          setCategory(draft.category);
          setRecipient(draft.recipient);
          setTheme(draft.theme);
          setFont(draft.font);
          setAlign(draft.align);
          setDecoration(draft.decoration);
          setBorder(draft.border);
          setGenerated(draft.wish);
          setEnvelope(draft.wish ? "revealed" : "idle");
          setHasDraft(true);
          setDraftNotice(
            draft.wish
              ? "Welcome back — your saved wish card was restored."
              : "Welcome back — your unfinished wish draft was restored.",
          );
        }
      } catch {
        // Local storage can be blocked; the generator still works for this visit.
      }
      setHydrated(true);
    }, 0);

    return () => {
      window.clearTimeout(init);
      for (const timer of [envelopeTimer, copyTimer, downloadTimer, shareTimer]) {
        if (timer.current !== null) window.clearTimeout(timer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      try {
        if (!hasWishContent) {
          window.localStorage.removeItem(WISH_DRAFT_STORAGE_KEY);
          setHasDraft(false);
          return;
        }
        const draft = buildWishDraft({
          message,
          category,
          recipient,
          theme,
          font,
          align,
          decoration,
          border,
          wish: generated,
        });
        window.localStorage.setItem(WISH_DRAFT_STORAGE_KEY, JSON.stringify(draft));
        setHasDraft(true);
      } catch {
        // Ignore quota or privacy-mode errors; the form remains usable.
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [hydrated, hasWishContent, message, category, recipient, theme, font, align, decoration, border, generated]);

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

  const dismissDraftNotice = () => {
    if (draftNotice) setDraftNotice(null);
  };

  const handleCreate = () => {
    if (isOpening) return;
    const validation = validateWishInput({ message, category, recipient, sender: senderName });
    if (!validation.ok) {
      setFormError(validation.error);
      setFeedback(null);
      const targetId =
        validation.field === "message"
          ? "cw-wishgen-message"
          : validation.field === "recipient"
            ? "cw-wishgen-recipient"
            : "cw-wishgen-create";
      window.setTimeout(() => document.getElementById(targetId)?.focus(), 0);
      return;
    }

    setFormError(null);
    setFeedback(null);
    setDraftNotice(null);
    clearActionTimers();
    setCopyStatus("idle");
    setDownloadStatus("idle");
    setShareStatus("idle");

    const nextWish = generateWish({
      message: validation.data.message,
      category: validation.data.category,
      recipient: validation.data.recipient,
      sender: validation.data.sender,
    });
    setGenerated(nextWish);

    if (envelopeTimer.current !== null) {
      window.clearTimeout(envelopeTimer.current);
      envelopeTimer.current = null;
    }

    const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (prefersReducedMotion) {
      setEnvelope("revealed");
      setLiveAnnouncement("Your Christmas wish is ready. You can download it, copy the text, or share it.");
      return;
    }

    setEnvelope("opening");
    envelopeTimer.current = window.setTimeout(() => {
      envelopeTimer.current = null;
      setEnvelope("revealed");
      setLiveAnnouncement("Your Christmas wish is ready. You can download it, copy the text, or share it.");
    }, 680);
  };

  const handleCopy = async () => {
    if (!generated || actionsDisabled) return;
    const ok = await copyTextToClipboard(formatWishText(generated));
    setCopyStatus(ok ? "copied" : "idle");
    setFeedback(
      ok
        ? { kind: "success", message: "Wish copied to your clipboard." }
        : { kind: "error", message: "Couldn't copy automatically. Please select the wish text and copy it manually." },
    );
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    if (ok) copyTimer.current = window.setTimeout(() => setCopyStatus("idle"), 2400);
  };

  const handleDownload = async () => {
    if (!generated || actionsDisabled || downloadStatus === "working") return;
    setDownloadStatus("working");
    setFeedback(null);
    if (downloadTimer.current !== null) {
      window.clearTimeout(downloadTimer.current);
      downloadTimer.current = null;
    }
    try {
      const canvas = await renderWishPoster(generated, { theme, font, align, decoration, border });
      const blob = await canvasToPngBlob(canvas);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = buildWishFileName(generated.recipient);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setDownloadStatus("downloaded");
      setFeedback({ kind: "success", message: "Wish card downloaded as a high-resolution PNG." });
      downloadTimer.current = window.setTimeout(() => setDownloadStatus("idle"), 2600);
    } catch {
      setDownloadStatus("idle");
      setFeedback({ kind: "error", message: "We couldn't create the PNG image. Please try again." });
    }
  };

  const handleShare = async () => {
    if (!generated || actionsDisabled || shareStatus === "sharing") return;
    const text = formatWishText(generated);
    const title = generated.recipient ? `A Christmas wish for ${generated.recipient}` : "A Christmas wish for you";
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
        setFeedback({ kind: "success", message: "Wish shared!" });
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
          ? "Sharing wasn't available, so we copied your wish to the clipboard instead."
          : "Sharing isn't supported in this browser, so we copied your wish to the clipboard instead.",
      });
      shareTimer.current = window.setTimeout(() => setShareStatus("idle"), 3400);
    } else {
      setShareStatus("idle");
      setFeedback({
        kind: "error",
        message: "Sharing isn't available here, and copying failed. You can download the PNG or copy the wish manually.",
      });
    }
  };

  const handleDeleteDraft = () => {
    try {
      window.localStorage.removeItem(WISH_DRAFT_STORAGE_KEY);
    } catch {
      // Nothing else to clear when storage is unavailable.
    }
    if (envelopeTimer.current !== null) {
      window.clearTimeout(envelopeTimer.current);
      envelopeTimer.current = null;
    }
    clearActionTimers();
    setMessage("");
    setCategory("general");
    setRecipient("");
    setTheme(DEFAULT_WISH_STYLE.theme);
    setFont(DEFAULT_WISH_STYLE.font);
    setAlign(DEFAULT_WISH_STYLE.align);
    setDecoration(DEFAULT_WISH_STYLE.decoration);
    setBorder(DEFAULT_WISH_STYLE.border);
    setGenerated(null);
    setEnvelope("idle");
    setFormError(null);
    setFeedback(null);
    setCopyStatus("idle");
    setDownloadStatus("idle");
    setShareStatus("idle");
    setLiveAnnouncement("");
    setHasDraft(false);
    setDraftNotice("Saved draft deleted.");
  };

  return (
    <section id="wishes" className="cw-section">
      <div className="cw-container">
        <Reveal>
          <SectionHeading
            centered
            icon={Sparkles}
            eyebrow="Christmas wish generator"
            title="Make a Christmas Wish"
            subtitle="Write a wish in your own words — or pick a category and let a little holiday magic write one for you. Then style your card and send it to someone special."
          />
        </Reveal>

        <div className="cw-wishgen-layout">
          <Reveal>
            <form className="cw-glass cw-form-card cw-wishgen-form" onSubmit={(event) => {
              event.preventDefault();
              handleCreate();
            }} noValidate>
              <div>
                <span className="cw-label" id="cw-wishgen-category-label">
                  Wish category
                </span>
                <div className="cw-wishgen-categories" role="group" aria-labelledby="cw-wishgen-category-label">
                  {WISH_CATEGORIES.map((item) => {
                    const Icon = CATEGORY_ICONS[item.id];
                    const active = category === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`cw-wishgen-category ${active ? "is-active" : ""}`}
                        aria-pressed={active}
                        onClick={() => {
                          setCategory(item.id);
                          dismissDraftNotice();
                        }}
                      >
                        <span className="cw-wishgen-category-icon" aria-hidden="true">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="cw-share-hint cw-wishgen-category-hint">
                  {selectedCategory.description}. Leave your message blank to use one of these wishes.
                </p>
              </div>

              <div>
                <div className="cw-wishgen-label-row">
                  <label htmlFor="cw-wishgen-message" className="cw-label">
                    Your wish or message <span className="cw-wishgen-optional">(optional)</span>
                  </label>
                  <span className="cw-counter">
                    {message.length} / {WISH_LIMITS.message}
                  </span>
                </div>
                <textarea
                  id="cw-wishgen-message"
                  className="cw-input"
                  value={message}
                  onChange={(event) => {
                    setMessage(event.target.value);
                    dismissDraftNotice();
                  }}
                  placeholder="Write the wish that's on your heart…"
                  maxLength={WISH_LIMITS.message}
                  rows={5}
                  aria-describedby="cw-wishgen-message-hint"
                />
                <p id="cw-wishgen-message-hint" className="cw-share-hint cw-wishgen-field-hint">
                  Your own words are always kept exactly as written — we only add a festive opening and closing around
                  them.
                </p>
              </div>

              <div>
                <label htmlFor="cw-wishgen-recipient" className="cw-label">
                  Recipient&apos;s name <span className="cw-wishgen-optional">(optional)</span>
                </label>
                <input
                  id="cw-wishgen-recipient"
                  type="text"
                  className="cw-input"
                  value={recipient}
                  onChange={(event) => {
                    setRecipient(event.target.value);
                    dismissDraftNotice();
                  }}
                  placeholder="e.g. Grandma Rose"
                  maxLength={WISH_LIMITS.recipient}
                  autoComplete="off"
                  aria-describedby="cw-wishgen-from-hint"
                />
                <p id="cw-wishgen-from-hint" className="cw-share-hint cw-wishgen-field-hint">
                  {senderName ? `Your card will be signed by ${senderName}.` : "Your card will be signed with warm wishes."}
                </p>
              </div>

              <div>
                <button
                  id="cw-wishgen-create"
                  type="submit"
                  className="cw-btn cw-btn-gold cw-wishgen-create"
                  disabled={isOpening}
                >
                  {isOpening ? (
                    <>
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      Creating…
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-4 w-4" aria-hidden="true" />
                      Create My Wish
                    </>
                  )}
                </button>
                {formError ? (
                  <p className="cw-field-error cw-wishgen-form-error" role="alert">
                    <CircleAlert className="mt-0.5 h-3.5 w-3.5 flex-none" aria-hidden="true" />
                    <span>{formError}</span>
                  </p>
                ) : null}
              </div>

              <div className="cw-wishgen-draft">
                <div className="cw-wishgen-draft-bar">
                  <p className="cw-wishgen-draft-note">
                    {hasDraft
                      ? "Draft saved automatically on this device."
                      : "Unfinished wishes are saved on this device as you type."}
                  </p>
                  {hasDraft ? (
                    <button type="button" className="cw-btn cw-btn-ghost cw-btn-sm" onClick={handleDeleteDraft}>
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete saved draft
                    </button>
                  ) : null}
                </div>
                {draftNotice ? (
                  <p className="cw-wishgen-draft-notice" role="status">
                    {draftNotice}
                  </p>
                ) : null}
              </div>
            </form>
          </Reveal>

          <Reveal delay={120}>
            <div className="cw-preview-col cw-wishgen-preview-col">
              <div className="cw-wishgen-stage">
                {generated && envelope === "revealed" ? (
                  <div className="cw-wishgen-particles" aria-hidden="true">
                    {PREVIEW_PARTICLES.map((particle, index) => (
                      <span
                        key={index}
                        className="cw-wishgen-particle"
                        style={
                          {
                            "--p-x": `${particle.x}%`,
                            "--p-y": `${particle.y}%`,
                            "--p-size": `${particle.size}px`,
                            "--p-delay": `${particle.delay}s`,
                            "--p-dur": `${particle.duration}s`,
                          } as CSSProperties
                        }
                      />
                    ))}
                  </div>
                ) : null}

                {envelope !== "revealed" ? (
                  <>
                    <div className={`cw-wishgen-envelope ${isOpening ? "is-opening" : ""}`} aria-hidden="true">
                      <div className="cw-wishgen-envelope-body">
                        <span className="cw-wishgen-envelope-flap" />
                        <span className="cw-wishgen-envelope-seal">
                          <Star className="h-4 w-4" fill="currentColor" strokeWidth={1.5} />
                        </span>
                      </div>
                    </div>
                    <p className="cw-wishgen-stage-caption">
                      {isOpening ? (
                        "A little Christmas magic is on its way…"
                      ) : (
                        <>
                          Write a wish or pick a category, then press <strong>Create My Wish</strong>.
                        </>
                      )}
                    </p>
                  </>
                ) : null}

                {generated && envelope === "revealed" ? (
                  <article
                    key={generated.createdAt}
                    className={`cw-wishgen-letter cw-wishgen-align-${align} cw-wishgen-border-${border}`}
                    style={themeStyle(theme, font)}
                    aria-label={`Christmas wish${generated.recipient ? ` for ${generated.recipient}` : ""}`}
                  >
                    <span className="cw-wishgen-frame cw-wishgen-frame-a" aria-hidden="true" />
                    <span className="cw-wishgen-frame cw-wishgen-frame-b" aria-hidden="true" />
                    {border === "ornate" ? (
                      <>
                        <Sparkles className="cw-wishgen-corner cw-wishgen-corner--tl" aria-hidden="true" />
                        <Sparkles className="cw-wishgen-corner cw-wishgen-corner--tr" aria-hidden="true" />
                        <Sparkles className="cw-wishgen-corner cw-wishgen-corner--bl" aria-hidden="true" />
                        <Sparkles className="cw-wishgen-corner cw-wishgen-corner--br" aria-hidden="true" />
                      </>
                    ) : null}
                    <DecorationLayer decoration={decoration} />

                    <p className="cw-wishgen-kicker">A Christmas Wish</p>
                    <h3 className="cw-wishgen-salutation">{generated.salutation}</h3>
                    <div className="cw-wishgen-rule" aria-hidden="true">
                      <span />
                      <Star className="h-3.5 w-3.5" fill="currentColor" strokeWidth={1} />
                      <span />
                    </div>
                    <p className="cw-wishgen-intro">{generated.intro}</p>
                    <p className="cw-wishgen-body">{generated.body}</p>
                    <p className="cw-wishgen-closing">{generated.closing}</p>
                    <p className="cw-wishgen-signoff">{generated.signoff}</p>
                    <p className="cw-wishgen-brand">Christmas Greeting</p>
                  </article>
                ) : null}
              </div>

              {wishIsStale ? (
                <p className="cw-wishgen-stale" role="status">
                  Your details changed — press <strong>Create My Wish</strong> to refresh the card with your latest
                  words.
                </p>
              ) : null}

              <div className="cw-wishgen-actions" role="group" aria-label="Wish actions">
                <button
                  type="button"
                  className="cw-btn cw-btn-gold cw-btn-sm"
                  onClick={() => void handleDownload()}
                  disabled={actionsDisabled || downloadStatus === "working"}
                  aria-busy={downloadStatus === "working"}
                >
                  {downloadStatus === "downloaded" ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Downloaded!
                    </>
                  ) : downloadStatus === "working" ? (
                    <>
                      <Download className="h-4 w-4" aria-hidden="true" />
                      Preparing PNG…
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" aria-hidden="true" />
                      Download PNG
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="cw-btn cw-btn-ghost cw-btn-sm"
                  onClick={() => void handleCopy()}
                  disabled={actionsDisabled}
                >
                  {copyStatus === "copied" ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      Copy wish
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="cw-btn cw-btn-ghost cw-btn-sm"
                  onClick={() => void handleShare()}
                  disabled={actionsDisabled || shareStatus === "sharing"}
                  aria-busy={shareStatus === "sharing"}
                >
                  {shareStatus === "shared" ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Shared!
                    </>
                  ) : shareStatus === "sharing" ? (
                    <>
                      <Share2 className="h-4 w-4" aria-hidden="true" />
                      Sharing…
                    </>
                  ) : shareStatus === "copied-fallback" ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Copied instead
                    </>
                  ) : (
                    <>
                      <Share2 className="h-4 w-4" aria-hidden="true" />
                      Share wish
                    </>
                  )}
                </button>
              </div>

              {feedback ? (
                <p
                  className={`cw-wishgen-feedback ${feedback.kind === "error" ? "is-error" : "is-success"}`}
                  role={feedback.kind === "error" ? "alert" : "status"}
                >
                  {feedback.kind === "error" ? (
                    <CircleAlert className="mt-0.5 h-4 w-4 flex-none" aria-hidden="true" />
                  ) : (
                    <Check className="mt-0.5 h-4 w-4 flex-none" aria-hidden="true" />
                  )}
                  <span>{feedback.message}</span>
                </p>
              ) : null}

              <span className="sr-only" role="status" aria-live="polite">
                {liveAnnouncement}
              </span>

              <div className="cw-glass cw-wishgen-customizer">
                <h3 className="cw-wishgen-customizer-title">
                  <Palette className="h-4 w-4 text-[var(--cw-gold-2)]" aria-hidden="true" />
                  Customize your card
                </h3>

                <div className="cw-wishgen-option-group">
                  <span className="cw-label" id="cw-wishgen-theme-label">
                    Card background
                  </span>
                  <div className="cw-wishgen-chips" role="group" aria-labelledby="cw-wishgen-theme-label">
                    {WISH_THEMES.map((option) => {
                      const active = theme === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          className={`cw-wishgen-chip ${active ? "is-active" : ""}`}
                          aria-pressed={active}
                          onClick={() => {
                            setTheme(option.id);
                            dismissDraftNotice();
                          }}
                        >
                          <span className="cw-wishgen-swatch" style={{ background: option.swatch }} aria-hidden="true" />
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="cw-wishgen-option-group">
                  <span className="cw-label" id="cw-wishgen-font-label">
                    Font style
                  </span>
                  <div className="cw-wishgen-chips" role="group" aria-labelledby="cw-wishgen-font-label">
                    {WISH_FONTS.map((option) => {
                      const active = font === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          className={`cw-wishgen-chip ${active ? "is-active" : ""}`}
                          aria-pressed={active}
                          onClick={() => {
                            setFont(option.id);
                            dismissDraftNotice();
                          }}
                        >
                          <span className="cw-wishgen-font-sample" style={{ fontFamily: option.css }} aria-hidden="true">
                            Aa
                          </span>
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="cw-wishgen-option-row">
                  <div className="cw-wishgen-option-group">
                    <span className="cw-label" id="cw-wishgen-align-label">
                      Text alignment
                    </span>
                    <div className="cw-wishgen-chips" role="group" aria-labelledby="cw-wishgen-align-label">
                      {WISH_ALIGNS.map((option) => {
                        const Icon = ALIGN_ICONS[option.id];
                        const active = align === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            className={`cw-wishgen-chip ${active ? "is-active" : ""}`}
                            aria-pressed={active}
                            onClick={() => {
                              setAlign(option.id);
                              dismissDraftNotice();
                            }}
                          >
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="cw-wishgen-option-group">
                    <span className="cw-label" id="cw-wishgen-border-label">
                      Border style
                    </span>
                    <div className="cw-wishgen-chips" role="group" aria-labelledby="cw-wishgen-border-label">
                      {WISH_BORDERS.map((option) => {
                        const active = border === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            className={`cw-wishgen-chip ${active ? "is-active" : ""}`}
                            aria-pressed={active}
                            onClick={() => {
                              setBorder(option.id);
                              dismissDraftNotice();
                            }}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="cw-wishgen-option-group">
                  <span className="cw-label" id="cw-wishgen-deco-label">
                    Decorative Christmas elements
                  </span>
                  <div className="cw-wishgen-chips" role="group" aria-labelledby="cw-wishgen-deco-label">
                    {WISH_DECORATIONS.map((option) => {
                      const active = decoration === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          className={`cw-wishgen-chip ${active ? "is-active" : ""}`}
                          aria-pressed={active}
                          onClick={() => {
                            setDecoration(option.id);
                            dismissDraftNotice();
                          }}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
