"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, CircleAlert, Download, LoaderCircle, X } from "lucide-react";
import {
  PHOTO_BOOTH_HEIGHT,
  PHOTO_BOOTH_WIDTH,
  PHOTO_EXPORT_SCALE,
  type LoadedPhoto,
  type PhotoBoothDoc,
} from "@/lib/photo-booth";
import { ensurePhotoBoothFont, paintPhotoBooth } from "@/lib/photo-booth-render";

export interface PhotoBoothFeedback {
  kind: "success" | "error";
  message: string;
}

export function PhotoBoothPreviewDialog({
  doc,
  photo,
  downloading,
  downloaded,
  feedback,
  onDownload,
  onClose,
}: {
  doc: PhotoBoothDoc;
  photo: LoadedPhoto;
  downloading: boolean;
  downloaded: boolean;
  feedback: PhotoBoothFeedback | null;
  onDownload: () => void;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [renderState, setRenderState] = useState<"rendering" | "ready" | "error">("rendering");

  useEffect(() => {
    let cancelled = false;
    ensurePhotoBoothFont(doc.caption.fontId)
      .then(() => {
        if (cancelled) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setRenderState("error");
          return;
        }
        if (canvas.width !== PHOTO_BOOTH_WIDTH || canvas.height !== PHOTO_BOOTH_HEIGHT) {
          canvas.width = PHOTO_BOOTH_WIDTH;
          canvas.height = PHOTO_BOOTH_HEIGHT;
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        paintPhotoBooth(ctx, { doc, photo });
        if (!cancelled) setRenderState("ready");
      })
      .catch(() => {
        if (!cancelled) setRenderState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [doc, photo]);

  useEffect(() => {
    const previousActive = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getAttribute("aria-hidden") !== "true");
      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (!(active instanceof Node) || !panel.contains(active)) {
        event.preventDefault();
        first.focus();
        return;
      }
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousActive?.focus({ preventScroll: true });
    };
  }, [onClose]);

  return (
    <div
      className="cw-pb-modal"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="cw-pb-modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cw-pb-modal-title"
        aria-describedby="cw-pb-modal-desc"
        tabIndex={-1}
      >
        <div className="cw-pb-modal-head">
          <div>
            <p className="cw-eyebrow">Final preview</p>
            <h3 id="cw-pb-modal-title" className="cw-pb-modal-title cw-display">
              Your finished Christmas photo
            </h3>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="cw-btn cw-btn-ghost cw-btn-icon"
            onClick={onClose}
            aria-label="Close final preview"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p id="cw-pb-modal-desc" className="cw-pb-modal-desc">
          Check the composition before saving. Your PNG uses this exact layout, including the frame, stickers, and
          caption.
        </p>

        <div className="cw-pb-modal-stage" aria-busy={renderState === "rendering"}>
          <canvas
            ref={canvasRef}
            className="cw-pb-modal-canvas"
            width={PHOTO_BOOTH_WIDTH}
            height={PHOTO_BOOTH_HEIGHT}
            role="img"
            aria-label="Final composition preview of your Christmas photo"
          />
          {renderState === "rendering" ? (
            <div className="cw-pb-modal-state" role="status">
              <LoaderCircle className="cw-pb-spin h-5 w-5" aria-hidden="true" />
              <span>Polishing your photo…</span>
            </div>
          ) : null}
          {renderState === "error" ? (
            <div className="cw-pb-modal-state is-error" role="alert">
              <CircleAlert className="h-5 w-5" aria-hidden="true" />
              <span>We couldn&apos;t render the final preview. Please close this window and try again.</span>
            </div>
          ) : null}
        </div>

        {feedback ? (
          <p
            className={`cw-pb-feedback ${feedback.kind === "error" ? "is-error" : "is-success"}`}
            role={feedback.kind === "error" ? "alert" : "status"}
          >
            {feedback.kind === "error" ? (
              <CircleAlert className="h-4 w-4 flex-none" aria-hidden="true" />
            ) : (
              <Check className="h-4 w-4 flex-none" aria-hidden="true" />
            )}
            <span>{feedback.message}</span>
          </p>
        ) : null}

        <div className="cw-pb-modal-actions">
          <button type="button" className="cw-btn cw-btn-ghost" onClick={onClose}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to editing
          </button>
          <button
            type="button"
            className="cw-btn cw-btn-gold"
            onClick={onDownload}
            disabled={downloading}
            aria-busy={downloading}
          >
            {downloading ? (
              <LoaderCircle className="cw-pb-spin h-4 w-4" aria-hidden="true" />
            ) : downloaded ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" aria-hidden="true" />
            )}
            {downloading ? "Preparing PNG…" : downloaded ? "PNG downloaded" : "Download high-resolution PNG"}
          </button>
        </div>
        <p className="cw-pb-modal-hint">
          PNG · {PHOTO_BOOTH_WIDTH * PHOTO_EXPORT_SCALE} × {PHOTO_BOOTH_HEIGHT * PHOTO_EXPORT_SCALE} px · saved
          straight to your device
        </p>
      </div>
    </div>
  );
}
