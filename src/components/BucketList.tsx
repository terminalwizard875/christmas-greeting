"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Camera,
  Check,
  CircleAlert,
  Coffee,
  Cookie,
  Dices,
  Film,
  Gift,
  Lightbulb,
  ListChecks,
  Mail,
  Music,
  PackageOpen,
  PhoneCall,
  Plus,
  RotateCcw,
  Sparkles,
  TreePine,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  addCustomBucketItem,
  BUCKET_CUSTOM_MAX,
  BUCKET_ITEMS,
  BUCKET_STORAGE_KEY,
  BUCKET_TITLE_MAX,
  createDefaultBucketState,
  getBucketProgress,
  isBucketItemChecked,
  parseBucketListState,
  removeCustomBucketItem,
  resetBucketProgress,
  serializeBucketListState,
  toggleBucketItem,
  type BucketIconId,
  type BucketListState,
} from "@/lib/bucket-list";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

const BUCKET_ICONS: Record<BucketIconId, LucideIcon> = {
  tree: TreePine,
  cookie: Cookie,
  film: Film,
  card: Mail,
  lights: Lightbulb,
  cocoa: Coffee,
  gift: Gift,
  music: Music,
  game: Dices,
  camera: Camera,
  phone: PhoneCall,
  surprise: PackageOpen,
};

export function BucketList() {
  const [state, setState] = useState<BucketListState>(createDefaultBucketState);
  const [hydrated, setHydrated] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        setState(parseBucketListState(window.localStorage.getItem(BUCKET_STORAGE_KEY)));
      } catch {
        setState(createDefaultBucketState());
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(BUCKET_STORAGE_KEY, serializeBucketListState(state));
    } catch {
      // Ignore quota or privacy-mode errors; the list remains usable for this visit.
    }
  }, [state, hydrated]);

  const progress = getBucketProgress(state);
  const allDone = progress.total > 0 && progress.done === progress.total;

  const handleToggle = (id: string, title: string) => {
    const wasChecked = isBucketItemChecked(state, id);
    setState((current) => toggleBucketItem(current, id));
    setNotice("");
    setAnnouncement(`${title} ${wasChecked ? "unchecked" : "checked off"}.`);
    if (confirmReset && wasChecked) setConfirmReset(false);
  };

  const handleAdd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = addCustomBucketItem(state, newTitle);
    if (!result.ok) {
      setAddError(result.error);
      return;
    }
    const added = result.state.customItems[result.state.customItems.length - 1];
    setState(result.state);
    setNewTitle("");
    setAddError(null);
    setNotice(added ? `Added “${added.title}” to your list.` : "Added to your list.");
    setAnnouncement(added ? `Added ${added.title} to your bucket list.` : "Added to your bucket list.");
  };

  const handleRemove = (id: string, title: string) => {
    setState((current) => removeCustomBucketItem(current, id));
    setNotice(`Removed “${title}”.`);
    setAnnouncement(`Removed ${title} from your bucket list.`);
  };

  const handleReset = () => {
    setState((current) => resetBucketProgress(current));
    setConfirmReset(false);
    setNotice("Tick progress cleared. Your custom traditions are still here.");
    setAnnouncement("Bucket list tick progress cleared. Custom traditions were kept.");
  };

  return (
    <section id="bucket-list" className="cw-section cw-bucket">
      <div className="cw-container">
        <Reveal>
          <SectionHeading
            centered
            icon={ListChecks}
            eyebrow="Christmas bucket list"
            title="A Cosy Christmas Bucket List"
            subtitle="Twelve little traditions to tick off together — plus room for your own. Every tick and custom idea is saved right here in this browser."
          />
        </Reveal>

        <Reveal>
          <div className="cw-bucket-shell">
            <div className="cw-glass cw-bucket-progress-card">
              <div className="cw-bucket-progress-top">
                <div>
                  <p className="cw-bucket-progress-label">Season&apos;s progress</p>
                  <p className="cw-bucket-progress-count">
                    {hydrated ? (
                      <>
                        <strong>{progress.done}</strong> of <strong>{progress.total}</strong> traditions ticked off
                      </>
                    ) : (
                      "Loading your list…"
                    )}
                  </p>
                </div>
                <span className="cw-bucket-percent" aria-hidden="true">
                  {hydrated ? `${progress.percent}%` : "—"}
                </span>
              </div>
              <div
                className="cw-bucket-progress-track"
                role="progressbar"
                aria-label="Bucket list progress"
                aria-valuemin={0}
                aria-valuemax={progress.total}
                aria-valuenow={progress.done}
                aria-valuetext={`${progress.done} of ${progress.total} traditions ticked off`}
              >
                <span className="cw-bucket-progress-fill" style={{ width: `${progress.percent}%` }} />
              </div>
              {allDone ? (
                <p className="cw-bucket-complete">
                  <Sparkles className="h-4 w-4 flex-none" aria-hidden="true" />
                  Everything&apos;s ticked off — a very merry season indeed.
                </p>
              ) : (
                <p className="cw-bucket-saved">
                  <Check className="h-3.5 w-3.5 flex-none" aria-hidden="true" />
                  Saved in this browser only. No account, no cloud.
                </p>
              )}
            </div>

            <ul className="cw-bucket-grid" aria-label="Christmas traditions">
              {BUCKET_ITEMS.map((item) => {
                const Icon = BUCKET_ICONS[item.icon];
                const checked = isBucketItemChecked(state, item.id);
                return (
                  <li key={item.id} className={`cw-bucket-item ${checked ? "is-done" : ""}`}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      className="cw-bucket-toggle"
                      onClick={() => handleToggle(item.id, item.title)}
                    >
                      <span className="cw-bucket-item-icon" aria-hidden="true">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="cw-bucket-item-text">
                        <span className="cw-bucket-item-title">{item.title}</span>
                        <span className="cw-bucket-item-hint">{item.hint}</span>
                      </span>
                      <span className="cw-bucket-check" aria-hidden="true">
                        <Check className="h-4 w-4" />
                      </span>
                    </button>
                  </li>
                );
              })}

              {state.customItems.map((item) => {
                const checked = isBucketItemChecked(state, item.id);
                return (
                  <li key={item.id} className={`cw-bucket-item cw-bucket-item--custom ${checked ? "is-done" : ""}`}>
                    <div className="cw-bucket-custom-row">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        className="cw-bucket-toggle"
                        onClick={() => handleToggle(item.id, item.title)}
                      >
                        <span className="cw-bucket-item-icon" aria-hidden="true">
                          <Sparkles className="h-5 w-5" />
                        </span>
                        <span className="cw-bucket-item-text">
                          <span className="cw-bucket-item-title">{item.title}</span>
                          <span className="cw-bucket-item-hint">Your own tradition</span>
                        </span>
                        <span className="cw-bucket-check" aria-hidden="true">
                          <Check className="h-4 w-4" />
                        </span>
                      </button>
                      <button
                        type="button"
                        className="cw-bucket-remove"
                        aria-label={`Remove ${item.title}`}
                        onClick={() => handleRemove(item.id, item.title)}
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="cw-glass cw-bucket-add-card">
              <form className="cw-bucket-add" onSubmit={handleAdd} noValidate>
                <label htmlFor="cw-bucket-new" className="cw-label">
                  Add your own tradition
                </label>
                <div className="cw-bucket-add-row">
                  <input
                    id="cw-bucket-new"
                    type="text"
                    className="cw-input"
                    value={newTitle}
                    onChange={(event) => {
                      setNewTitle(event.target.value);
                      if (addError) setAddError(null);
                    }}
                    placeholder="e.g. Build a snowman with the neighbours"
                    maxLength={BUCKET_TITLE_MAX}
                    autoComplete="off"
                    aria-invalid={addError ? true : undefined}
                    aria-describedby={addError ? "cw-bucket-add-error cw-bucket-add-hint" : "cw-bucket-add-hint"}
                  />
                  <button type="submit" className="cw-btn cw-btn-primary cw-bucket-add-btn">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add to list
                  </button>
                </div>
                <div className="cw-bucket-add-meta">
                  <p id="cw-bucket-add-hint" className="cw-share-hint">
                    {state.customItems.length} of {BUCKET_CUSTOM_MAX} custom items used
                  </p>
                  <span className="cw-counter">
                    {newTitle.length} / {BUCKET_TITLE_MAX}
                  </span>
                </div>
                {addError ? (
                  <p id="cw-bucket-add-error" className="cw-bucket-error" role="alert">
                    <CircleAlert className="h-4 w-4 flex-none" aria-hidden="true" />
                    {addError}
                  </p>
                ) : null}
              </form>

              <div className="cw-bucket-footer">
                <div className="cw-bucket-footer-copy">
                  {notice ? (
                    <p className="cw-bucket-notice">
                      <Sparkles className="h-3.5 w-3.5 flex-none" aria-hidden="true" />
                      {notice}
                    </p>
                  ) : (
                    <p className="cw-share-hint">Custom traditions stay in your list even when you reset your ticks.</p>
                  )}
                </div>

                {confirmReset ? (
                  <div className="cw-bucket-confirm" role="group" aria-label="Confirm resetting tick progress">
                    <span>Clear all {progress.done} ticks? Custom items will stay.</span>
                    <button type="button" className="cw-btn cw-btn-primary cw-btn-sm" onClick={handleReset}>
                      Yes, clear ticks
                    </button>
                    <button
                      type="button"
                      className="cw-btn cw-btn-ghost cw-btn-sm"
                      onClick={() => setConfirmReset(false)}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="cw-btn cw-btn-ghost cw-btn-sm"
                    onClick={() => setConfirmReset(true)}
                    disabled={progress.done === 0}
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    Reset ticks
                  </button>
                )}
              </div>
            </div>

            <p className="cw-sr-only" role="status" aria-live="polite">
              {announcement}
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
