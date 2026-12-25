"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Check,
  Frame,
  Palette,
  Sticker as StickerIcon,
  Trash2,
  Type,
  type LucideIcon,
} from "lucide-react";
import {
  CAPTION_ALIGNS,
  CAPTION_COLORS,
  CAPTION_FONTS,
  CAPTION_MAX_SIZE,
  CAPTION_MIN_SIZE,
  CAPTION_PRESETS,
  CAPTION_X_MAX,
  CAPTION_X_MIN,
  CAPTION_Y_MAX,
  CAPTION_Y_MIN,
  PHOTO_BOOTH_HEIGHT,
  PHOTO_BOOTH_WIDTH,
  PHOTO_CAPTION_MAX,
  PHOTO_FRAMES,
  STICKER_MAX_SIZE,
  STICKER_MIN_SIZE,
  STICKER_OPTIONS,
  getStickerOption,
  type CaptionAlign,
  type CaptionFontId,
  type CaptionState,
  type PhotoBoothDoc,
  type PhotoBoothFrameId,
  type Sticker,
  type StickerKind,
} from "@/lib/photo-booth";
import { paintFrameThumbnail, paintStickerThumbnail } from "@/lib/photo-booth-render";

type PanelTab = "frames" | "stickers" | "text";

const TABS: readonly { id: PanelTab; label: string; icon: LucideIcon }[] = [
  { id: "frames", label: "Frames", icon: Frame },
  { id: "stickers", label: "Stickers", icon: StickerIcon },
  { id: "text", label: "Text", icon: Type },
];

const ALIGN_ICONS: Record<CaptionAlign, LucideIcon> = {
  left: AlignLeft,
  center: AlignCenter,
  right: AlignRight,
};

function FrameThumbCanvas({ frameId }: { frameId: PhotoBoothFrameId }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) paintFrameThumbnail(canvas, frameId);
  }, [frameId]);

  return <canvas ref={canvasRef} width={144} height={180} className="cw-pb-frame-canvas" aria-hidden="true" />;
}

function StickerThumbCanvas({ kind }: { kind: StickerKind }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) paintStickerThumbnail(canvas, kind);
  }, [kind]);

  return <canvas ref={canvasRef} width={96} height={96} className="cw-pb-sticker-canvas" aria-hidden="true" />;
}

export function PhotoBoothPanel({
  doc,
  selectedSticker,
  onFrameChange,
  onAddSticker,
  onRemoveSelected,
  onStickerLive,
  onCaptionLive,
  onCaptionCommit,
  onBeginLiveEdit,
  onEndLiveEdit,
}: {
  doc: PhotoBoothDoc;
  selectedSticker: Sticker | null;
  onFrameChange: (frameId: PhotoBoothFrameId) => void;
  onAddSticker: (kind: StickerKind) => void;
  onRemoveSelected: () => void;
  onStickerLive: (id: string, patch: Partial<Sticker>) => void;
  onCaptionLive: (patch: Partial<CaptionState>) => void;
  onCaptionCommit: (patch: Partial<CaptionState>) => void;
  onBeginLiveEdit: () => void;
  onEndLiveEdit: () => void;
}) {
  const [activeTab, setActiveTab] = useState<PanelTab>("frames");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const currentIndex = TABS.findIndex((tab) => tab.id === activeTab);
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (currentIndex + 1) % TABS.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (currentIndex - 1 + TABS.length) % TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = TABS.length - 1;
    }
    if (nextIndex === null) return;
    event.preventDefault();
    const nextTab = TABS[nextIndex];
    setActiveTab(nextTab.id);
    tabRefs.current[nextIndex]?.focus();
  };

  const caption = doc.caption;
  const selectedLabel = selectedSticker ? getStickerOption(selectedSticker.kind).label : null;

  return (
    <div className="cw-glass cw-pb-panel">
      <div className="cw-pb-tabs" role="tablist" aria-label="Photo editing tools">
        {TABS.map((tab, index) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              id={`cw-pb-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`cw-pb-panel-${tab.id}`}
              tabIndex={active ? 0 : -1}
              className={`cw-pb-tab ${active ? "is-active" : ""}`}
              onClick={() => {
                onEndLiveEdit();
                setActiveTab(tab.id);
              }}
              onKeyDown={handleTabKeyDown}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div
        className="cw-pb-tabpanel"
        id={`cw-pb-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`cw-pb-tab-${activeTab}`}
      >
        {activeTab === "frames" ? (
          <>
            <div className="cw-pb-frame-grid">
              {PHOTO_FRAMES.map((frame) => {
                const active = doc.frameId === frame.id;
                return (
                  <button
                    key={frame.id}
                    type="button"
                    className={`cw-pb-frame-card ${active ? "is-active" : ""}`}
                    aria-pressed={active}
                    onClick={() => onFrameChange(frame.id)}
                    title={frame.description}
                  >
                    <span className="cw-pb-frame-thumb">
                      <FrameThumbCanvas frameId={frame.id} />
                      {active ? (
                        <span className="cw-pb-frame-check" aria-hidden="true">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      ) : null}
                    </span>
                    <span className="cw-pb-frame-name">{frame.label}</span>
                    <span className="cw-pb-frame-desc">{frame.description}</span>
                  </button>
                );
              })}
            </div>
            <p className="cw-pb-panel-hint">
              Switching frames keeps every sticker and your caption exactly where you placed them.
            </p>
          </>
        ) : null}

        {activeTab === "stickers" ? (
          <>
            <p className="cw-pb-panel-hint">
              Choose a decoration to add it to your photo. Drag it to move, use the corner handles to resize and rotate,
              or select it and press Delete.
            </p>
            <div className="cw-pb-sticker-grid">
              {STICKER_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className="cw-pb-sticker-add"
                  onClick={() => onAddSticker(option.id)}
                  aria-label={`Add ${option.label} sticker`}
                >
                  <StickerThumbCanvas kind={option.id} />
                  <span>{option.label}</span>
                </button>
              ))}
            </div>

            {selectedSticker && selectedLabel ? (
              <div className="cw-pb-selected">
                <div className="cw-pb-selected-head">
                  <div>
                    <p className="cw-eyebrow">Selected decoration</p>
                    <p className="cw-pb-selected-name">{selectedLabel}</p>
                  </div>
                  <button
                    type="button"
                    className="cw-btn cw-btn-ghost cw-btn-sm"
                    onClick={onRemoveSelected}
                    aria-label={`Remove ${selectedLabel}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </button>
                </div>

                <div className="cw-pb-field">
                  <label htmlFor="cw-pb-sticker-size" className="cw-label cw-pb-label-row">
                    <span>Size</span>
                    <span className="cw-pb-value">{Math.round(selectedSticker.size)} px</span>
                  </label>
                  <input
                    id="cw-pb-sticker-size"
                    type="range"
                    className="cw-pb-range"
                    min={STICKER_MIN_SIZE}
                    max={STICKER_MAX_SIZE}
                    step={2}
                    value={Math.round(selectedSticker.size)}
                    aria-valuetext={`${Math.round(selectedSticker.size)} pixels`}
                    onPointerDown={onBeginLiveEdit}
                    onFocus={onBeginLiveEdit}
                    onBlur={onEndLiveEdit}
                    onChange={(event) => onStickerLive(selectedSticker.id, { size: Number(event.target.value) })}
                  />
                </div>

                <div className="cw-pb-field">
                  <label htmlFor="cw-pb-sticker-rotation" className="cw-label cw-pb-label-row">
                    <span>Rotation</span>
                    <span className="cw-pb-value">{Math.round(selectedSticker.rotation)}&deg;</span>
                  </label>
                  <input
                    id="cw-pb-sticker-rotation"
                    type="range"
                    className="cw-pb-range"
                    min={-180}
                    max={180}
                    step={1}
                    value={Math.round(selectedSticker.rotation)}
                    aria-valuetext={`${Math.round(selectedSticker.rotation)} degrees`}
                    onPointerDown={onBeginLiveEdit}
                    onFocus={onBeginLiveEdit}
                    onBlur={onEndLiveEdit}
                    onChange={(event) => onStickerLive(selectedSticker.id, { rotation: Number(event.target.value) })}
                  />
                </div>

                <p className="cw-pb-panel-hint cw-pb-panel-hint--tight">
                  With a sticker focused on the photo, arrow keys nudge it, Shift + arrows move faster, and Delete
                  removes it.
                </p>
              </div>
            ) : (
              <div className="cw-pb-selected-empty">
                <p>Select a sticker on the photo to change its size and rotation.</p>
              </div>
            )}
          </>
        ) : null}

        {activeTab === "text" ? (
          <>
            <div className="cw-pb-field">
              <div className="cw-pb-label-row">
                <label htmlFor="cw-pb-caption-text" className="cw-label">
                  Caption text
                </label>
                <span className="cw-pb-counter">
                  {caption.text.length} / {PHOTO_CAPTION_MAX}
                </span>
              </div>
              <textarea
                id="cw-pb-caption-text"
                className="cw-input cw-pb-textarea"
                rows={3}
                maxLength={PHOTO_CAPTION_MAX}
                value={caption.text}
                placeholder="Write a festive message…"
                onFocus={onBeginLiveEdit}
                onBlur={onEndLiveEdit}
                onChange={(event) => onCaptionLive({ text: event.target.value })}
              />
            </div>

            <div className="cw-pb-field">
              <p className="cw-label" id="cw-pb-presets-label">
                Quick captions
              </p>
              <div className="cw-pb-chips" role="group" aria-labelledby="cw-pb-presets-label">
                {CAPTION_PRESETS.map((preset) => {
                  const active = caption.text === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      className={`cw-pb-chip ${active ? "is-active" : ""}`}
                      aria-pressed={active}
                      onClick={() => onCaptionCommit({ text: preset })}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="cw-pb-field">
              <p className="cw-label" id="cw-pb-fonts-label">
                Font style
              </p>
              <div className="cw-pb-font-grid" role="group" aria-labelledby="cw-pb-fonts-label">
                {CAPTION_FONTS.map((font) => {
                  const active = caption.fontId === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      className={`cw-pb-font-btn ${active ? "is-active" : ""}`}
                      aria-pressed={active}
                      onClick={() => onCaptionCommit({ fontId: font.id as CaptionFontId })}
                      title={`${font.label} caption font`}
                    >
                      <span
                        className="cw-pb-font-sample"
                        style={{ fontFamily: font.css, fontWeight: font.weight }}
                        aria-hidden="true"
                      >
                        Aa
                      </span>
                      <span className="cw-pb-font-name">{font.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="cw-pb-field">
              <p className="cw-label">Caption color</p>
              <div className="cw-pb-colors">
                {CAPTION_COLORS.map((color) => {
                  const active = caption.color.toLowerCase() === color.value;
                  return (
                    <button
                      key={color.value}
                      type="button"
                      className={`cw-pb-swatch ${active ? "is-active" : ""}`}
                      style={{ backgroundColor: color.value }}
                      aria-label={`${color.label} caption color`}
                      aria-pressed={active}
                      title={color.label}
                      onClick={() => onCaptionCommit({ color: color.value })}
                    >
                      {active ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                    </button>
                  );
                })}
                <label className="cw-pb-color-custom">
                  <Palette className="h-4 w-4" aria-hidden="true" />
                  <span className="cw-pb-color-custom-label">Custom</span>
                  <input
                    type="color"
                    value={caption.color}
                    aria-label="Custom caption color"
                    onPointerDown={onBeginLiveEdit}
                    onFocus={onBeginLiveEdit}
                    onBlur={onEndLiveEdit}
                    onChange={(event) => onCaptionLive({ color: event.target.value })}
                  />
                </label>
              </div>
            </div>

            <div className="cw-pb-toggle-row">
              <div>
                <p className="cw-pb-control-title">Text shadow</p>
                <p className="cw-pb-control-hint">A soft shadow keeps the caption readable on bright photos.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={caption.shadow}
                aria-label="Toggle caption text shadow"
                className={`cw-switch ${caption.shadow ? "is-on" : ""}`}
                onClick={() => onCaptionCommit({ shadow: !caption.shadow })}
              >
                <span />
              </button>
            </div>

            <div className="cw-pb-field">
              <label htmlFor="cw-pb-caption-size" className="cw-label cw-pb-label-row">
                <span>Text size</span>
                <span className="cw-pb-value">{Math.round(caption.size)} px</span>
              </label>
              <input
                id="cw-pb-caption-size"
                type="range"
                className="cw-pb-range"
                min={CAPTION_MIN_SIZE}
                max={CAPTION_MAX_SIZE}
                step={1}
                value={Math.round(caption.size)}
                aria-valuetext={`${Math.round(caption.size)} pixels`}
                onPointerDown={onBeginLiveEdit}
                onFocus={onBeginLiveEdit}
                onBlur={onEndLiveEdit}
                onChange={(event) => onCaptionLive({ size: Number(event.target.value) })}
              />
            </div>

            <div className="cw-pb-field">
              <p className="cw-label" id="cw-pb-align-label">
                Alignment
              </p>
              <div className="cw-pb-segment" role="group" aria-labelledby="cw-pb-align-label">
                {CAPTION_ALIGNS.map((align) => {
                  const Icon = ALIGN_ICONS[align.id];
                  const active = caption.align === align.id;
                  return (
                    <button
                      key={align.id}
                      type="button"
                      className={`cw-pb-segment-btn ${active ? "is-active" : ""}`}
                      aria-pressed={active}
                      onClick={() => onCaptionCommit({ align: align.id })}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{align.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="cw-pb-field">
              <label htmlFor="cw-pb-caption-x" className="cw-label cw-pb-label-row">
                <span>Horizontal position</span>
                <span className="cw-pb-value">{Math.round((caption.x / PHOTO_BOOTH_WIDTH) * 100)}%</span>
              </label>
              <input
                id="cw-pb-caption-x"
                type="range"
                className="cw-pb-range"
                min={CAPTION_X_MIN}
                max={CAPTION_X_MAX}
                step={2}
                value={Math.round(caption.x)}
                aria-valuetext={`${Math.round((caption.x / PHOTO_BOOTH_WIDTH) * 100)} percent from the left`}
                onPointerDown={onBeginLiveEdit}
                onFocus={onBeginLiveEdit}
                onBlur={onEndLiveEdit}
                onChange={(event) => onCaptionLive({ x: Number(event.target.value) })}
              />
            </div>

            <div className="cw-pb-field">
              <label htmlFor="cw-pb-caption-y" className="cw-label cw-pb-label-row">
                <span>Vertical position</span>
                <span className="cw-pb-value">{Math.round((caption.y / PHOTO_BOOTH_HEIGHT) * 100)}%</span>
              </label>
              <input
                id="cw-pb-caption-y"
                type="range"
                className="cw-pb-range"
                min={CAPTION_Y_MIN}
                max={CAPTION_Y_MAX}
                step={2}
                value={Math.round(caption.y)}
                aria-valuetext={`${Math.round((caption.y / PHOTO_BOOTH_HEIGHT) * 100)} percent from the top`}
                onPointerDown={onBeginLiveEdit}
                onFocus={onBeginLiveEdit}
                onBlur={onEndLiveEdit}
                onChange={(event) => onCaptionLive({ y: Number(event.target.value) })}
              />
            </div>

            <p className="cw-pb-panel-hint cw-pb-panel-hint--tight">
              You can also drag the caption directly on the photo, or focus it and use the arrow keys.
            </p>
          </>
        ) : null}
      </div>
    </div>
  );
}
