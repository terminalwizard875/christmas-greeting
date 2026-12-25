"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ChangeEvent,
  type DragEvent as ReactDragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  Camera,
  Check,
  CircleAlert,
  Download,
  Eye,
  ImagePlus,
  LoaderCircle,
  Lock,
  Maximize2,
  Move,
  Redo2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Trash2,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import {
  DEFAULT_CAPTION,
  HISTORY_LIMIT,
  PHOTO_ACCEPT,
  PHOTO_BOOTH_HEIGHT,
  PHOTO_BOOTH_WIDTH,
  PHOTO_EXPORT_SCALE,
  PHOTO_FRAMES,
  PHOTO_MAX_BYTES,
  PHOTO_MAX_SOURCE_SIDE,
  PHOTO_MIME_LABELS,
  PHOTO_PREVIEW_HEIGHT,
  PHOTO_PREVIEW_WIDTH,
  applyCaptionPatch,
  applyStickerPatch,
  buildPhotoFileName,
  createDefaultDoc,
  createSticker,
  formatFileSize,
  getCaptionFont,
  getStickerOption,
  validatePhotoFile,
  type CaptionAlign,
  type CaptionFontId,
  type CaptionState,
  type LoadedPhoto,
  type PhotoBoothDoc,
  type PhotoBoothFrameId,
  type PhotoMime,
  type Sticker,
  type StickerKind,
} from "@/lib/photo-booth";
import {
  ensurePhotoBoothFont,
  measureCaptionBox,
  paintPhotoBooth,
  photoBoothCanvasToPngBlob,
  renderPhotoBooth,
} from "@/lib/photo-booth-render";
import { PhotoBoothPanel } from "./PhotoBoothPanel";
import { PhotoBoothPreviewDialog, type PhotoBoothFeedback } from "./PhotoBoothPreviewDialog";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

interface HistoryState {
  past: PhotoBoothDoc[];
  present: PhotoBoothDoc;
  future: PhotoBoothDoc[];
  liveBase: PhotoBoothDoc | null;
}

interface CaptionMeasurement {
  text: string;
  fontId: CaptionFontId;
  size: number;
  align: CaptionAlign;
  width: number;
  height: number;
}

interface Announcement {
  id: number;
  message: string;
}

function captionEquals(a: CaptionState, b: CaptionState): boolean {
  return (
    a.text === b.text &&
    a.fontId === b.fontId &&
    a.color === b.color &&
    a.size === b.size &&
    a.align === b.align &&
    a.x === b.x &&
    a.y === b.y &&
    a.shadow === b.shadow
  );
}

function stickerEquals(a: Sticker, b: Sticker): boolean {
  return (
    a.id === b.id &&
    a.kind === b.kind &&
    a.x === b.x &&
    a.y === b.y &&
    a.size === b.size &&
    a.rotation === b.rotation
  );
}

function buildStageLabel(photo: LoadedPhoto | null, doc: PhotoBoothDoc): string {
  const frameLabel = PHOTO_FRAMES.find((frame) => frame.id === doc.frameId)?.label ?? "Festive";
  if (!photo) {
    return "Empty photo studio preview. Upload a photo to begin decorating.";
  }
  const stickerCount = doc.stickers.length;
  const stickerText = `${stickerCount} sticker${stickerCount === 1 ? "" : "s"}`;
  const captionText = doc.caption.text.trim();
  return `Photo preview of ${photo.name} with the ${frameLabel} frame, ${stickerText}${
    captionText ? `, and the caption "${captionText}"` : ""
  }.`;
}

function decodeWithImageElement(
  file: File,
  meta: { name: string; mime: PhotoMime; bytes: number },
): Promise<LoadedPhoto> {
  const url = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      URL.revokeObjectURL(url);
      const width = image.naturalWidth || image.width;
      const height = image.naturalHeight || image.height;
      if (!width || !height) {
        reject(new Error("empty-image"));
        return;
      }
      if (Math.max(width, height) > PHOTO_MAX_SOURCE_SIDE) {
        const ratio = PHOTO_MAX_SOURCE_SIDE / Math.max(width, height);
        const targetWidth = Math.max(1, Math.round(width * ratio));
        const targetHeight = Math.max(1, Math.round(height * ratio));
        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("canvas-unavailable"));
          return;
        }
        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = "high";
        context.drawImage(image, 0, 0, targetWidth, targetHeight);
        resolve({
          ...meta,
          width,
          height,
          source: canvas,
          sourceWidth: targetWidth,
          sourceHeight: targetHeight,
          close: () => {
            canvas.width = 0;
            canvas.height = 0;
          },
        });
        return;
      }
      resolve({
        ...meta,
        width,
        height,
        source: image,
        sourceWidth: width,
        sourceHeight: height,
      });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode-failed"));
    };
    image.src = url;
  });
}

async function decodePhotoFile(file: File, mime: PhotoMime): Promise<LoadedPhoto> {
  const meta = { name: file.name?.trim() || "holiday-photo", mime, bytes: file.size };

  if (typeof createImageBitmap === "function") {
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await createImageBitmap(file);
      const originalWidth = bitmap.width;
      const originalHeight = bitmap.height;
      if (originalWidth <= 0 || originalHeight <= 0) {
        bitmap.close();
        bitmap = null;
        throw new Error("empty-image");
      }
      const maxSide = Math.max(originalWidth, originalHeight);
      if (maxSide > PHOTO_MAX_SOURCE_SIDE) {
        const ratio = PHOTO_MAX_SOURCE_SIDE / maxSide;
        const targetWidth = Math.max(1, Math.round(originalWidth * ratio));
        const targetHeight = Math.max(1, Math.round(originalHeight * ratio));
        const sourceBitmap = bitmap;
        bitmap = null;
        try {
          const resized = await createImageBitmap(sourceBitmap, {
            resizeWidth: targetWidth,
            resizeHeight: targetHeight,
            resizeQuality: "high",
          });
          sourceBitmap.close();
          return {
            ...meta,
            width: originalWidth,
            height: originalHeight,
            source: resized,
            sourceWidth: resized.width,
            sourceHeight: resized.height,
            close: () => resized.close(),
          };
        } catch {
          const canvas = document.createElement("canvas");
          canvas.width = targetWidth;
          canvas.height = targetHeight;
          const context = canvas.getContext("2d");
          if (!context) {
            sourceBitmap.close();
            throw new Error("canvas-unavailable");
          }
          context.imageSmoothingEnabled = true;
          context.imageSmoothingQuality = "high";
          context.drawImage(sourceBitmap, 0, 0, targetWidth, targetHeight);
          sourceBitmap.close();
          return {
            ...meta,
            width: originalWidth,
            height: originalHeight,
            source: canvas,
            sourceWidth: targetWidth,
            sourceHeight: targetHeight,
            close: () => {
              canvas.width = 0;
              canvas.height = 0;
            },
          };
        }
      }
      const decoded = bitmap;
      bitmap = null;
      return {
        ...meta,
        width: originalWidth,
        height: originalHeight,
        source: decoded,
        sourceWidth: originalWidth,
        sourceHeight: originalHeight,
        close: () => decoded.close(),
      };
    } catch {
      if (bitmap) {
        try {
          bitmap.close();
        } catch {
          // The bitmap was already released.
        }
        bitmap = null;
      }
    }
  }

  return decodeWithImageElement(file, meta);
}

function runPointerGesture(
  event: ReactPointerEvent<HTMLElement>,
  onMove: (moveEvent: PointerEvent) => void,
  onEnd: () => void,
): void {
  if (event.pointerType === "mouse" && event.button !== 0) return;
  event.preventDefault();
  event.stopPropagation();
  const target = event.currentTarget;
  const pointerId = event.pointerId;
  try {
    target.focus({ preventScroll: true });
  } catch {
    // Focus is a progressive enhancement for keyboard users.
  }
  try {
    target.setPointerCapture(pointerId);
  } catch {
    // Pointer capture is not supported everywhere; window listeners still work.
  }
  const handleMove = (moveEvent: PointerEvent) => {
    if (moveEvent.pointerId !== pointerId) return;
    moveEvent.preventDefault();
    onMove(moveEvent);
  };
  const finish = (finishEvent: PointerEvent) => {
    if (finishEvent.pointerId !== pointerId) return;
    window.removeEventListener("pointermove", handleMove);
    window.removeEventListener("pointerup", finish);
    window.removeEventListener("pointercancel", finish);
    try {
      if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
    } catch {
      // The element may have unmounted during the gesture.
    }
    onEnd();
  };
  window.addEventListener("pointermove", handleMove, { passive: false });
  window.addEventListener("pointerup", finish);
  window.addEventListener("pointercancel", finish);
}

export function PhotoBooth() {
  const [history, setHistory] = useState<HistoryState>(() => ({
    past: [],
    present: createDefaultDoc(),
    future: [],
    liveBase: null,
  }));
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [photo, setPhoto] = useState<LoadedPhoto | null>(null);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [feedback, setFeedback] = useState<PhotoBoothFeedback | null>(null);
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const [captionBox, setCaptionBox] = useState<CaptionMeasurement | null>(null);

  const photoRef = useRef<LoadedPhoto | null>(null);
  const loadSeqRef = useRef(0);
  const stickerSeqRef = useRef(0);
  const announcementSeqRef = useRef(0);
  const mountedRef = useRef(true);
  const downloadingRef = useRef(false);
  const dragDepthRef = useRef(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const downloadUrlRef = useRef<string | null>(null);
  const downloadUrlTimerRef = useRef<number | null>(null);
  const downloadedTimerRef = useRef<number | null>(null);

  const doc = history.present;
  const selectedSticker = doc.stickers.find((sticker) => sticker.id === selectedStickerId) ?? null;
  const liveDirty = history.liveBase !== null && history.liveBase !== doc;
  const canUndo = history.past.length > 0 || liveDirty;
  const canRedo = history.future.length > 0 && !liveDirty;

  const announce = useCallback((message: string) => {
    announcementSeqRef.current += 1;
    setAnnouncement({ id: announcementSeqRef.current, message });
  }, []);

  const beginLiveEdit = useCallback(() => {
    setHistory((current) => (current.liveBase === null ? { ...current, liveBase: current.present } : current));
  }, []);

  const updateLiveDoc = useCallback((updater: (current: PhotoBoothDoc) => PhotoBoothDoc) => {
    setHistory((current) => {
      const base = current.liveBase ?? current.present;
      const next = updater(current.present);
      if (next === current.present) return current;
      return { ...current, present: next, liveBase: base };
    });
  }, []);

  const endLiveEdit = useCallback(() => {
    setHistory((current) => {
      if (current.liveBase === null) return current;
      if (current.present === current.liveBase) return { ...current, liveBase: null };
      return {
        past: [...current.past, current.liveBase].slice(-HISTORY_LIMIT),
        present: current.present,
        future: [],
        liveBase: null,
      };
    });
  }, []);

  const commitDoc = useCallback((updater: (current: PhotoBoothDoc) => PhotoBoothDoc) => {
    setHistory((current) => {
      let past = current.past;
      let future = current.future;
      let changed = false;
      if (current.liveBase !== null && current.present !== current.liveBase) {
        past = [...past, current.liveBase].slice(-HISTORY_LIMIT);
        future = [];
        changed = true;
      }
      const next = updater(current.present);
      if (next !== current.present) {
        return {
          past: [...past, current.present].slice(-HISTORY_LIMIT),
          present: next,
          future: [],
          liveBase: null,
        };
      }
      if (!changed && current.liveBase === null) return current;
      return { past, present: current.present, future, liveBase: null };
    });
  }, []);

  const commitSticker = useCallback(
    (id: string, patch: (sticker: Sticker) => Partial<Sticker>) => {
      commitDoc((current) => {
        let changed = false;
        const stickers = current.stickers.map((sticker) => {
          if (sticker.id !== id) return sticker;
          const next = applyStickerPatch(sticker, patch(sticker));
          if (stickerEquals(sticker, next)) return sticker;
          changed = true;
          return next;
        });
        return changed ? { ...current, stickers } : current;
      });
    },
    [commitDoc],
  );

  const commitCaptionPatch = useCallback(
    (patch: Partial<CaptionState>) => {
      commitDoc((current) => {
        const next = applyCaptionPatch(current.caption, patch);
        if (captionEquals(next, current.caption)) return current;
        return { ...current, caption: next };
      });
    },
    [commitDoc],
  );

  const undo = useCallback(() => {
    if (!canUndo) return;
    setSelectedStickerId(null);
    setHistory((current) => {
      let past = current.past;
      let future = current.future;
      if (current.liveBase !== null && current.present !== current.liveBase) {
        past = [...past, current.liveBase].slice(-HISTORY_LIMIT);
        future = [];
      }
      const previous = past[past.length - 1];
      if (!previous) {
        return current.liveBase === null ? current : { ...current, past, future, liveBase: null };
      }
      return {
        past: past.slice(0, -1),
        present: previous,
        future: [current.present, ...future].slice(0, HISTORY_LIMIT),
        liveBase: null,
      };
    });
    announce("Undid the last change.");
  }, [announce, canUndo]);

  const redo = useCallback(() => {
    if (!canRedo) return;
    setSelectedStickerId(null);
    setHistory((current) => {
      const next = current.future[0];
      if (!next) return current.liveBase === null ? current : { ...current, liveBase: null };
      return {
        past: [...current.past, current.present].slice(-HISTORY_LIMIT),
        present: next,
        future: current.future.slice(1),
        liveBase: null,
      };
    });
    announce("Redid the change.");
  }, [announce, canRedo]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (previewOpen) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      const isTextEntry = Boolean(
        target &&
          (target.isContentEditable ||
            target.tagName === "TEXTAREA" ||
            (target.tagName === "INPUT" &&
              !["range", "color", "checkbox", "radio", "button", "file"].includes(
                (target as HTMLInputElement).type,
              ))),
      );
      if (event.key === "Escape" && selectedStickerId && !isTextEntry) {
        setSelectedStickerId(null);
        return;
      }
      if (!(event.metaKey || event.ctrlKey) || isTextEntry) return;
      const key = event.key.toLowerCase();
      if (key === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      } else if (key === "y") {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewOpen, redo, selectedStickerId, undo]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      loadSeqRef.current += 1;
      photoRef.current?.close?.();
      photoRef.current = null;
      if (downloadUrlTimerRef.current !== null) {
        window.clearTimeout(downloadUrlTimerRef.current);
        downloadUrlTimerRef.current = null;
      }
      if (downloadedTimerRef.current !== null) {
        window.clearTimeout(downloadedTimerRef.current);
        downloadedTimerRef.current = null;
      }
      if (downloadUrlRef.current) {
        URL.revokeObjectURL(downloadUrlRef.current);
        downloadUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const paint = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const context = canvas.getContext("2d");
      if (!context) return;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.setTransform(canvas.width / PHOTO_BOOTH_WIDTH, 0, 0, canvas.height / PHOTO_BOOTH_HEIGHT, 0, 0);
      paintPhotoBooth(context, { doc, photo });
    };
    paint();
    ensurePhotoBoothFont(doc.caption.fontId)
      .then(() => {
        if (!cancelled) paint();
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [doc, photo]);

  const captionText = doc.caption.text;
  const captionFontId = doc.caption.fontId;
  const captionSize = doc.caption.size;
  const captionAlign = doc.caption.align;

  useEffect(() => {
    let cancelled = false;
    if (!captionText.trim()) return;
    ensurePhotoBoothFont(captionFontId)
      .then(() => {
        if (cancelled) return;
        const box = measureCaptionBox({
          text: captionText,
          fontId: captionFontId,
          size: captionSize,
          align: captionAlign,
        });
        setCaptionBox((previous) =>
          previous &&
          previous.text === captionText &&
          previous.fontId === captionFontId &&
          previous.size === captionSize &&
          previous.align === captionAlign &&
          previous.width === box.width &&
          previous.height === box.height
            ? previous
            : {
                text: captionText,
                fontId: captionFontId,
                size: captionSize,
                align: captionAlign,
                width: box.width,
                height: box.height,
              },
        );
      })
      .catch(() => {
        if (cancelled) return;
        const box = measureCaptionBox({
          text: captionText,
          fontId: captionFontId,
          size: captionSize,
          align: captionAlign,
        });
        setCaptionBox((previous) =>
          previous &&
          previous.text === captionText &&
          previous.fontId === captionFontId &&
          previous.size === captionSize &&
          previous.align === captionAlign &&
          previous.width === box.width &&
          previous.height === box.height
            ? previous
            : {
                text: captionText,
                fontId: captionFontId,
                size: captionSize,
                align: captionAlign,
                width: box.width,
                height: box.height,
              },
        );
      });
    return () => {
      cancelled = true;
    };
  }, [captionAlign, captionFontId, captionSize, captionText]);

  const openPicker = useCallback(() => {
    if (downloadingRef.current) return;
    fileInputRef.current?.click();
  }, []);

  const handlePhotoFile = useCallback(async (file: File) => {
    if (downloadingRef.current) return;
    const seq = ++loadSeqRef.current;
    const validation = validatePhotoFile(file);
    if (!validation.ok) {
      if (mountedRef.current) {
        setPhotoLoading(false);
        setFeedback({ kind: "error", message: validation.error });
      }
      return;
    }
    if (mountedRef.current) {
      setPhotoLoading(true);
      setFeedback(null);
    }
    try {
      const loaded = await decodePhotoFile(file, validation.mime);
      if (seq !== loadSeqRef.current) {
        loaded.close?.();
        return;
      }
      const previous = photoRef.current;
      photoRef.current = loaded;
      if (mountedRef.current) {
        setPhoto(loaded);
        setFeedback({ kind: "success", message: `${loaded.name} is ready in your studio.` });
      }
      previous?.close?.();
    } catch {
      if (seq !== loadSeqRef.current) return;
      if (mountedRef.current) {
        setFeedback({
          kind: "error",
          message:
            "We couldn't open that photo. It may be damaged or use an unsupported format. Please try another JPEG, PNG, or WebP image.",
        });
      }
    } finally {
      if (seq === loadSeqRef.current && mountedRef.current) setPhotoLoading(false);
    }
  }, []);

  const handleFileInputChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files && event.target.files[0] ? event.target.files[0] : null;
      event.target.value = "";
      if (file) void handlePhotoFile(file);
    },
    [handlePhotoFile],
  );

  const handleRemovePhoto = useCallback(() => {
    if (downloadingRef.current) return;
    loadSeqRef.current += 1;
    setPhotoLoading(false);
    const previous = photoRef.current;
    photoRef.current = null;
    previous?.close?.();
    setPhoto(null);
    setFeedback({
      kind: "success",
      message: "Photo removed. Your frame, stickers, and caption are still here.",
    });
  }, []);

  const handleFrameChange = useCallback(
    (frameId: PhotoBoothFrameId) => {
      if (doc.frameId === frameId) return;
      commitDoc((current) => (current.frameId === frameId ? current : { ...current, frameId }));
      const label = PHOTO_FRAMES.find((frame) => frame.id === frameId)?.label ?? "New";
      announce(`${label} frame applied. Your stickers and caption are unchanged.`);
    },
    [announce, commitDoc, doc.frameId],
  );

  const handleAddSticker = useCallback(
    (kind: StickerKind) => {
      stickerSeqRef.current += 1;
      const id = `sticker-${Date.now().toString(36)}-${stickerSeqRef.current}`;
      commitDoc((current) => ({
        ...current,
        stickers: [...current.stickers, createSticker(kind, id, current.stickers.length)],
      }));
      setSelectedStickerId(id);
      announce(
        `${getStickerOption(kind).label} sticker added. Drag it to move, or use the gold handles to resize and rotate.`,
      );
    },
    [announce, commitDoc],
  );

  const removeSticker = useCallback(
    (id: string, label: string) => {
      commitDoc((current) => {
        if (!current.stickers.some((sticker) => sticker.id === id)) return current;
        return { ...current, stickers: current.stickers.filter((sticker) => sticker.id !== id) };
      });
      setSelectedStickerId((current) => (current === id ? null : current));
      announce(`${label} removed.`);
    },
    [announce, commitDoc],
  );

  const handleRemoveSelected = useCallback(() => {
    if (!selectedSticker) return;
    removeSticker(selectedSticker.id, getStickerOption(selectedSticker.kind).label);
  }, [removeSticker, selectedSticker]);

  const handleReset = useCallback(() => {
    setSelectedStickerId(null);
    commitDoc((current) => {
      const next = createDefaultDoc();
      if (JSON.stringify(current) === JSON.stringify(next)) return current;
      return next;
    });
    announce("Design reset to the starting frame and caption. Your photograph is still here.");
  }, [announce, commitDoc]);

  const handleStickerLive = useCallback(
    (id: string, patch: Partial<Sticker>) => {
      updateLiveDoc((current) => {
        let changed = false;
        const stickers = current.stickers.map((sticker) => {
          if (sticker.id !== id) return sticker;
          const next = applyStickerPatch(sticker, patch);
          if (stickerEquals(sticker, next)) return sticker;
          changed = true;
          return next;
        });
        return changed ? { ...current, stickers } : current;
      });
    },
    [updateLiveDoc],
  );

  const handleCaptionLive = useCallback(
    (patch: Partial<CaptionState>) => {
      updateLiveDoc((current) => {
        const next = applyCaptionPatch(current.caption, patch);
        if (captionEquals(next, current.caption)) return current;
        return { ...current, caption: next };
      });
    },
    [updateLiveDoc],
  );

  const handleCaptionCommit = useCallback(
    (patch: Partial<CaptionState>) => {
      commitCaptionPatch(patch);
      if (typeof patch.text === "string") {
        const trimmed = patch.text.trim();
        announce(trimmed ? `Caption set to "${trimmed}".` : "Caption cleared.");
      } else if (patch.fontId) {
        announce(`${getCaptionFont(patch.fontId).label} font applied.`);
      } else if (patch.color) {
        announce("Caption color updated.");
      } else if (patch.align) {
        announce(`Caption aligned ${patch.align}.`);
      } else if (typeof patch.shadow === "boolean") {
        announce(patch.shadow ? "Text shadow turned on." : "Text shadow turned off.");
      }
    },
    [announce, commitCaptionPatch],
  );

  const handleDownload = useCallback(async () => {
    if (!photo || photoLoading || downloadingRef.current) return;
    endLiveEdit();
    downloadingRef.current = true;
    setDownloading(true);
    setDownloaded(false);
    setFeedback(null);
    if (downloadedTimerRef.current !== null) {
      window.clearTimeout(downloadedTimerRef.current);
      downloadedTimerRef.current = null;
    }
    let exportCanvas: HTMLCanvasElement | null = null;
    try {
      exportCanvas = await renderPhotoBooth({ doc, photo, scale: PHOTO_EXPORT_SCALE });
      const blob = await photoBoothCanvasToPngBlob(exportCanvas);
      const url = URL.createObjectURL(blob);
      if (downloadUrlTimerRef.current !== null) {
        window.clearTimeout(downloadUrlTimerRef.current);
        downloadUrlTimerRef.current = null;
      }
      if (downloadUrlRef.current) {
        URL.revokeObjectURL(downloadUrlRef.current);
        downloadUrlRef.current = null;
      }
      downloadUrlRef.current = url;
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = buildPhotoFileName(photo.name);
      anchor.rel = "noopener";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      downloadUrlTimerRef.current = window.setTimeout(() => {
        if (downloadUrlRef.current === url) {
          URL.revokeObjectURL(url);
          downloadUrlRef.current = null;
        }
        downloadUrlTimerRef.current = null;
      }, 4000);
      if (!mountedRef.current) return;
      setDownloaded(true);
      setFeedback({ kind: "success", message: "Your high-resolution PNG is downloading." });
      downloadedTimerRef.current = window.setTimeout(() => {
        downloadedTimerRef.current = null;
        if (mountedRef.current) setDownloaded(false);
      }, 2600);
    } catch {
      if (mountedRef.current) {
        setFeedback({ kind: "error", message: "We couldn't create the PNG image. Please try again." });
      }
    } finally {
      if (exportCanvas) {
        exportCanvas.width = 0;
        exportCanvas.height = 0;
      }
      downloadingRef.current = false;
      if (mountedRef.current) setDownloading(false);
    }
  }, [doc, endLiveEdit, photo, photoLoading]);

  const openPreview = useCallback(() => {
    if (!photo || photoLoading) return;
    endLiveEdit();
    setSelectedStickerId(null);
    setFeedback(null);
    setPreviewOpen(true);
  }, [endLiveEdit, photo, photoLoading]);

  const closePreview = useCallback(() => setPreviewOpen(false), []);

  const getStagePoint = (clientX: number, clientY: number) => {
    const stage = stageRef.current;
    if (!stage) return null;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * PHOTO_BOOTH_WIDTH,
      y: ((clientY - rect.top) / rect.height) * PHOTO_BOOTH_HEIGHT,
    };
  };

  const startStickerDrag = (event: ReactPointerEvent<HTMLButtonElement>, sticker: Sticker) => {
    const start = getStagePoint(event.clientX, event.clientY);
    if (!start) return;
    setSelectedStickerId(sticker.id);
    endLiveEdit();
    beginLiveEdit();
    const offsetX = start.x - sticker.x;
    const offsetY = start.y - sticker.y;
    runPointerGesture(
      event,
      (moveEvent) => {
        const point = getStagePoint(moveEvent.clientX, moveEvent.clientY);
        if (!point) return;
        handleStickerLive(sticker.id, { x: point.x - offsetX, y: point.y - offsetY });
      },
      endLiveEdit,
    );
  };

  const startStickerResize = (event: ReactPointerEvent<HTMLButtonElement>, sticker: Sticker) => {
    const start = getStagePoint(event.clientX, event.clientY);
    if (!start) return;
    setSelectedStickerId(sticker.id);
    endLiveEdit();
    beginLiveEdit();
    const centerX = sticker.x;
    const centerY = sticker.y;
    const startDistance = Math.max(1, Math.hypot(start.x - centerX, start.y - centerY));
    runPointerGesture(
      event,
      (moveEvent) => {
        const point = getStagePoint(moveEvent.clientX, moveEvent.clientY);
        if (!point) return;
        const distance = Math.hypot(point.x - centerX, point.y - centerY);
        handleStickerLive(sticker.id, { size: sticker.size * (distance / startDistance) });
      },
      endLiveEdit,
    );
  };

  const startStickerRotate = (event: ReactPointerEvent<HTMLButtonElement>, sticker: Sticker) => {
    const start = getStagePoint(event.clientX, event.clientY);
    if (!start) return;
    setSelectedStickerId(sticker.id);
    endLiveEdit();
    beginLiveEdit();
    const startAngle = Math.atan2(start.y - sticker.y, start.x - sticker.x);
    runPointerGesture(
      event,
      (moveEvent) => {
        const point = getStagePoint(moveEvent.clientX, moveEvent.clientY);
        if (!point) return;
        const angle = Math.atan2(point.y - sticker.y, point.x - sticker.x);
        handleStickerLive(sticker.id, {
          rotation: sticker.rotation + ((angle - startAngle) * 180) / Math.PI,
        });
      },
      endLiveEdit,
    );
  };

  const startTextDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const start = getStagePoint(event.clientX, event.clientY);
    if (!start) return;
    setSelectedStickerId(null);
    endLiveEdit();
    beginLiveEdit();
    const offsetX = start.x - doc.caption.x;
    const offsetY = start.y - doc.caption.y;
    runPointerGesture(
      event,
      (moveEvent) => {
        const point = getStagePoint(moveEvent.clientX, moveEvent.clientY);
        if (!point) return;
        handleCaptionLive({ x: point.x - offsetX, y: point.y - offsetY });
      },
      endLiveEdit,
    );
  };

  const handleStickerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, sticker: Sticker) => {
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      event.stopPropagation();
      removeSticker(sticker.id, getStickerOption(sticker.kind).label);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setSelectedStickerId(null);
      event.currentTarget.blur();
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopPropagation();
      setSelectedStickerId(sticker.id);
      return;
    }
    const step = event.shiftKey ? 24 : 8;
    const dx = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
    const dy = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
    if (!dx && !dy) return;
    event.preventDefault();
    event.stopPropagation();
    setSelectedStickerId(sticker.id);
    commitSticker(sticker.id, (currentSticker) => ({
      x: currentSticker.x + dx,
      y: currentSticker.y + dy,
    }));
  };

  const handleResizeKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, sticker: Sticker) => {
    const step = event.shiftKey ? 30 : 10;
    const delta =
      event.key === "ArrowUp" || event.key === "ArrowRight"
        ? step
        : event.key === "ArrowDown" || event.key === "ArrowLeft"
          ? -step
          : 0;
    if (!delta) return;
    event.preventDefault();
    event.stopPropagation();
    commitSticker(sticker.id, (currentSticker) => ({ size: currentSticker.size + delta }));
  };

  const handleRotateKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, sticker: Sticker) => {
    const step = event.shiftKey ? 15 : 5;
    const delta =
      event.key === "ArrowRight" || event.key === "ArrowUp"
        ? step
        : event.key === "ArrowLeft" || event.key === "ArrowDown"
          ? -step
          : 0;
    if (!delta) return;
    event.preventDefault();
    event.stopPropagation();
    commitSticker(sticker.id, (currentSticker) => ({ rotation: currentSticker.rotation + delta }));
  };

  const handleTextKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.blur();
      return;
    }
    const step = event.shiftKey ? 24 : 8;
    const dx = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
    const dy = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
    if (!dx && !dy) return;
    event.preventDefault();
    event.stopPropagation();
    commitDoc((current) => {
      const next = applyCaptionPatch(current.caption, {
        x: current.caption.x + dx,
        y: current.caption.y + dy,
      });
      return captionEquals(next, current.caption) ? current : { ...current, caption: next };
    });
  };

  const isFileDrag = (event: ReactDragEvent<HTMLElement>): boolean =>
    Array.from(event.dataTransfer?.types ?? []).includes("Files");

  const handleDragEnter = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!isFileDrag(event) || downloadingRef.current) return;
    event.preventDefault();
    dragDepthRef.current += 1;
    if (!dragActive) setDragActive(true);
  };

  const handleDragOver = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!isFileDrag(event) || downloadingRef.current) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  };

  const handleDragLeave = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!dragActive) return;
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setDragActive(false);
  };

  const handleDrop = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    dragDepthRef.current = 0;
    setDragActive(false);
    if (downloadingRef.current) return;
    const file = event.dataTransfer.files && event.dataTransfer.files.length > 0 ? event.dataTransfer.files[0] : null;
    if (!file) {
      setFeedback({
        kind: "error",
        message: "We couldn't read that drop. Please choose a JPEG, PNG, or WebP photo.",
      });
      return;
    }
    void handlePhotoFile(file);
  };

  const handleStagePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.target === canvasRef.current || event.target === event.currentTarget) {
      endLiveEdit();
      setSelectedStickerId(null);
    }
  };

  const captionInteractive =
    doc.caption.text.trim().length > 0 &&
    captionBox !== null &&
    captionBox.text === captionText &&
    captionBox.fontId === captionFontId &&
    captionBox.size === captionSize &&
    captionBox.align === captionAlign;
  const measuredCaption = captionInteractive && captionBox ? captionBox : null;
  const showEmptyPrompt =
    !photo &&
    doc.stickers.length === 0 &&
    doc.caption.text === DEFAULT_CAPTION.text &&
    doc.caption.x === DEFAULT_CAPTION.x &&
    doc.caption.y === DEFAULT_CAPTION.y;

  const textHitStyle: CSSProperties = {
    left: `${(doc.caption.x / PHOTO_BOOTH_WIDTH) * 100}%`,
    top: `${(doc.caption.y / PHOTO_BOOTH_HEIGHT) * 100}%`,
    width: `${(((measuredCaption?.width ?? 1) + 56) / PHOTO_BOOTH_WIDTH) * 100}%`,
    height: `${(((measuredCaption?.height ?? 1) + 40) / PHOTO_BOOTH_HEIGHT) * 100}%`,
  };

  const stickerStyle = (sticker: Sticker): CSSProperties => ({
    left: `${(sticker.x / PHOTO_BOOTH_WIDTH) * 100}%`,
    top: `${(sticker.y / PHOTO_BOOTH_HEIGHT) * 100}%`,
    width: `${(sticker.size / PHOTO_BOOTH_WIDTH) * 100}%`,
    height: `${(sticker.size / PHOTO_BOOTH_HEIGHT) * 100}%`,
    transform: `translate(-50%, -50%) rotate(${sticker.rotation}deg)`,
  });

  return (
    <section
      id="photo-booth"
      className={`cw-section cw-pb ${previewOpen ? "is-preview-open" : ""}`}
      aria-label="Your Christmas Photo Studio"
    >
      <div className="cw-container">
        <Reveal>
          <SectionHeading
            centered
            eyebrow="Christmas photo booth"
            title="Your Christmas Photo Studio"
            subtitle="Upload a favourite photo, dress it with a festive frame, stickers, and a personal message, then download a keepsake PNG. Every edit happens locally in your browser."
            icon={Camera}
          />
        </Reveal>

        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          <span key={announcement?.id ?? 0}>{announcement?.message ?? ""}</span>
        </span>

        <input
          ref={fileInputRef}
          type="file"
          accept={PHOTO_ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          disabled={downloading || photoLoading}
          onChange={handleFileInputChange}
        />

        <div
          className="cw-pb-layout"
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="cw-pb-main">
            <div className="cw-glass cw-pb-photo-card">
              {photo ? (
                <div className="cw-pb-photo-bar">
                  <div className="cw-pb-photo-info">
                    <span className="cw-pb-photo-icon" aria-hidden="true">
                      <Camera className="h-5 w-5" />
                    </span>
                    <div className="cw-pb-photo-meta">
                      <p className="cw-pb-photo-name" title={photo.name}>
                        {photo.name}
                      </p>
                      <p className="cw-pb-photo-dims">
                        {photo.width} &times; {photo.height} px &middot; {formatFileSize(photo.bytes)} &middot;{" "}
                        {PHOTO_MIME_LABELS[photo.mime]}
                      </p>
                    </div>
                  </div>
                  <div className="cw-pb-photo-actions">
                    <button
                      type="button"
                      className="cw-btn cw-btn-ghost cw-btn-sm"
                      onClick={openPicker}
                      disabled={downloading || photoLoading}
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Replace photo
                    </button>
                    <button
                      type="button"
                      className="cw-btn cw-btn-ghost cw-btn-sm"
                      onClick={handleRemovePhoto}
                      disabled={downloading || photoLoading}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div className={`cw-pb-dropzone ${dragActive ? "is-dragging" : ""}`}>
                  <span className="cw-pb-drop-icon" aria-hidden="true">
                    <ImagePlus className="h-7 w-7" />
                  </span>
                  <div className="cw-pb-drop-copy">
                    <p className="cw-pb-drop-title">Drop your favourite photo here</p>
                    <p className="cw-pb-drop-text">
                      JPEG, PNG, or WebP up to {formatFileSize(PHOTO_MAX_BYTES)}. Edited on this device, never uploaded.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="cw-btn cw-btn-gold"
                    onClick={openPicker}
                    disabled={downloading || photoLoading}
                  >
                    {photoLoading ? (
                      <LoaderCircle className="cw-pb-spin h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Upload className="h-4 w-4" aria-hidden="true" />
                    )}
                    {photoLoading ? "Loading…" : "Choose photo"}
                  </button>
                </div>
              )}
              {photoLoading ? (
                <p className="cw-pb-loading-line">
                  <LoaderCircle className="cw-pb-spin h-4 w-4" aria-hidden="true" />
                  Preparing your photo…
                </p>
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

            <div className="cw-glass cw-pb-toolbar" role="toolbar" aria-label="Photo editing controls">
              <div className="cw-pb-toolbar-group">
                <button
                  type="button"
                  className="cw-btn cw-btn-ghost cw-btn-sm"
                  onClick={undo}
                  disabled={!canUndo}
                  title="Undo (Ctrl+Z)"
                  aria-label="Undo last change"
                >
                  <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Undo
                </button>
                <button
                  type="button"
                  className="cw-btn cw-btn-ghost cw-btn-sm"
                  onClick={redo}
                  disabled={!canRedo}
                  title="Redo (Ctrl+Shift+Z or Ctrl+Y)"
                  aria-label="Redo change"
                >
                  <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Redo
                </button>
                <button
                  type="button"
                  className="cw-btn cw-btn-ghost cw-btn-sm"
                  onClick={handleReset}
                  title="Reset frame, stickers, and caption (keeps your photo)"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset
                </button>
                <button
                  type="button"
                  className="cw-btn cw-btn-ghost cw-btn-sm"
                  onClick={handleRemoveSelected}
                  disabled={!selectedSticker}
                  title="Remove selected decoration"
                  aria-label="Remove selected decoration"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove sticker
                </button>
              </div>
              <div className="cw-pb-toolbar-group">
                <button
                  type="button"
                  className="cw-btn cw-btn-ghost cw-btn-sm"
                  onClick={openPreview}
                  disabled={!photo || photoLoading}
                  title="Preview final composition"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Preview
                </button>
                <button
                  type="button"
                  className="cw-btn cw-btn-gold cw-btn-sm"
                  onClick={() => void handleDownload()}
                  disabled={!photo || photoLoading || downloading}
                  aria-busy={downloading}
                >
                  {downloading ? (
                    <LoaderCircle className="cw-pb-spin h-3.5 w-3.5" aria-hidden="true" />
                  ) : downloaded ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {downloading ? "Preparing PNG…" : downloaded ? "PNG downloaded" : "Download PNG"}
                </button>
              </div>
            </div>

            <div className="cw-glass cw-pb-stage-card">
              <div
                ref={stageRef}
                className={`cw-pb-stage ${dragActive ? "is-dragging" : ""} ${photo ? "has-photo" : "is-empty"}`}
                aria-busy={photoLoading}
                onPointerDown={handleStagePointerDown}
              >
                <canvas
                  ref={canvasRef}
                  className="cw-pb-canvas"
                  width={PHOTO_PREVIEW_WIDTH}
                  height={PHOTO_PREVIEW_HEIGHT}
                  role="img"
                  aria-label={buildStageLabel(photo, doc)}
                />

                {showEmptyPrompt ? (
                  <div className="cw-pb-empty" aria-hidden="true">
                    <span className="cw-pb-empty-icon">
                      <Camera className="h-6 w-6" />
                    </span>
                    <p className="cw-pb-empty-title">Your photo will appear here</p>
                    <p className="cw-pb-empty-text">Add a JPEG, PNG, or WebP to start decorating.</p>
                  </div>
                ) : null}

                <div className="cw-pb-overlays">
                  {captionInteractive ? (
                    <button
                      type="button"
                      className="cw-pb-text-hit"
                      style={textHitStyle}
                      aria-label={`Caption: ${doc.caption.text.trim()}. Drag to move, or use the arrow keys.`}
                      onPointerDown={startTextDrag}
                      onKeyDown={handleTextKeyDown}
                    />
                  ) : null}

                  {doc.stickers.map((sticker) => {
                    const selected = selectedStickerId === sticker.id;
                    const label = getStickerOption(sticker.kind).label;
                    return (
                      <div
                        key={sticker.id}
                        className={`cw-pb-sticker-layer ${selected ? "is-selected" : ""}`}
                        style={stickerStyle(sticker)}
                      >
                        <button
                          type="button"
                          className="cw-pb-sticker-hit"
                          aria-label={`${label} sticker${selected ? ", selected" : ""}. Drag or use arrow keys to move; press Delete to remove.`}
                          aria-pressed={selected}
                          onFocus={() => setSelectedStickerId(sticker.id)}
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedStickerId(sticker.id);
                          }}
                          onPointerDown={(event) => startStickerDrag(event, sticker)}
                          onKeyDown={(event) => handleStickerKeyDown(event, sticker)}
                        />
                        {selected ? (
                          <>
                            <button
                              type="button"
                              className="cw-pb-handle cw-pb-handle-rotate"
                              aria-label={`Rotate ${label}. Use arrow keys to rotate.`}
                              onPointerDown={(event) => startStickerRotate(event, sticker)}
                              onKeyDown={(event) => handleRotateKeyDown(event, sticker)}
                            >
                              <RotateCw className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="cw-pb-handle cw-pb-handle-resize"
                              aria-label={`Resize ${label}. Use arrow keys to resize.`}
                              onPointerDown={(event) => startStickerResize(event, sticker)}
                              onKeyDown={(event) => handleResizeKeyDown(event, sticker)}
                            >
                              <Maximize2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="cw-pb-handle cw-pb-handle-remove"
                              aria-label={`Remove ${label} sticker`}
                              onClick={(event) => {
                                event.stopPropagation();
                                removeSticker(sticker.id, label);
                              }}
                            >
                              <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                {dragActive ? (
                  <div className="cw-pb-drop-overlay" aria-hidden="true">
                    <Upload className="h-7 w-7" />
                    <p>{photo ? "Drop to replace your photo" : "Drop your photo here"}</p>
                  </div>
                ) : null}

                {photoLoading ? (
                  <div className="cw-pb-loading-overlay" aria-hidden="true">
                    <LoaderCircle className="cw-pb-spin h-5 w-5" />
                    <span>Preparing photo…</span>
                  </div>
                ) : null}
              </div>

              <p className="cw-pb-tip">
                <Move className="h-3.5 w-3.5 flex-none" aria-hidden="true" />
                Drag a sticker or the caption to position it. Select a sticker to reveal its resize, rotate, and remove
                handles.
              </p>
            </div>

            <p className="cw-pb-privacy">
              <Lock className="h-4 w-4 flex-none" aria-hidden="true" />
              Everything stays on this device. Your photo is never uploaded or permanently saved.
            </p>
          </div>

          <aside className="cw-pb-side" aria-label="Photo editing tools">
            <PhotoBoothPanel
              doc={doc}
              selectedSticker={selectedSticker}
              onFrameChange={handleFrameChange}
              onAddSticker={handleAddSticker}
              onRemoveSelected={handleRemoveSelected}
              onStickerLive={handleStickerLive}
              onCaptionLive={handleCaptionLive}
              onCaptionCommit={handleCaptionCommit}
              onBeginLiveEdit={beginLiveEdit}
              onEndLiveEdit={endLiveEdit}
            />
          </aside>
        </div>
      </div>

      {previewOpen && photo ? (
        <PhotoBoothPreviewDialog
          doc={doc}
          photo={photo}
          downloading={downloading}
          downloaded={downloaded}
          feedback={feedback}
          onDownload={() => void handleDownload()}
          onClose={closePreview}
        />
      ) : null}
    </section>
  );
}
