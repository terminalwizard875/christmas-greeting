import { describe, expect, it } from "vitest";
import {
  CAPTION_MAX_SIZE,
  CAPTION_MIN_SIZE,
  PHOTO_BOOTH_HEIGHT,
  PHOTO_BOOTH_WIDTH,
  PHOTO_CAPTION_MAX,
  PHOTO_FRAMES,
  PHOTO_MAX_BYTES,
  STICKER_DEFAULT_SIZE,
  STICKER_MAX_SIZE,
  STICKER_MIN_SIZE,
  STICKER_OPTIONS,
  applyCaptionPatch,
  applyStickerPatch,
  buildPhotoFileName,
  createDefaultDoc,
  createSticker,
  formatFileSize,
  normalizePhotoMime,
  normalizeRotation,
  validatePhotoFile,
} from "./photo-booth";

describe("photo booth configuration", () => {
  it("exposes the eight required frame designs with unique ids and labels", () => {
    expect(PHOTO_FRAMES).toHaveLength(8);
    expect(new Set(PHOTO_FRAMES.map((frame) => frame.id)).size).toBe(8);
    expect(PHOTO_FRAMES.map((frame) => frame.label)).toEqual([
      "Royal Gold",
      "Classic Christmas Red",
      "Emerald Pine",
      "Snowy Winter",
      "Golden Stars",
      "Candy Cane",
      "Christmas Lights",
      "Minimal Festive",
    ]);
  });

  it("exposes all ten required sticker categories with unique ids", () => {
    expect(STICKER_OPTIONS).toHaveLength(10);
    expect(new Set(STICKER_OPTIONS.map((sticker) => sticker.id)).size).toBe(10);
    expect(STICKER_OPTIONS.map((sticker) => sticker.label)).toEqual([
      "Snowflake",
      "Christmas Tree",
      "Star",
      "Gift Box",
      "Bell",
      "Candy Cane",
      "Ornament",
      "Festive Ribbon",
      "Santa Hat",
      "Reindeer",
    ]);
  });

  it("creates a complete default document", () => {
    const doc = createDefaultDoc();
    expect(doc.frameId).toBe("royal-gold");
    expect(doc.stickers).toEqual([]);
    expect(doc.caption.text).toBe("Merry Christmas!");
    expect(doc.caption.x).toBe(PHOTO_BOOTH_WIDTH / 2);
    expect(doc.caption.y).toBeLessThan(PHOTO_BOOTH_HEIGHT);
    expect(doc.caption.shadow).toBe(true);
  });
});

describe("photo file validation", () => {
  it("accepts JPEG, PNG, and WebP MIME types", () => {
    expect(validatePhotoFile({ name: "a.jpg", type: "image/jpeg", size: 1200 })).toEqual({
      ok: true,
      mime: "image/jpeg",
    });
    expect(validatePhotoFile({ name: "a.png", type: "image/png", size: 1200 })).toEqual({
      ok: true,
      mime: "image/png",
    });
    expect(validatePhotoFile({ name: "a.webp", type: "image/webp", size: 1200 })).toEqual({
      ok: true,
      mime: "image/webp",
    });
  });

  it("infers a supported MIME type from the extension when the browser leaves it blank", () => {
    expect(normalizePhotoMime("", "Holiday.JPG")).toBe("image/jpeg");
    expect(normalizePhotoMime("application/octet-stream", "tree.webp")).toBe("image/webp");
    expect(normalizePhotoMime("", "photo.gif")).toBeNull();
  });

  it("rejects unsupported, empty, and oversized files with useful messages", () => {
    const unsupported = validatePhotoFile({ name: "photo.gif", type: "image/gif", size: 1000 });
    expect(unsupported.ok).toBe(false);
    if (!unsupported.ok) expect(unsupported.error).toContain("JPEG, PNG, or WebP");

    const empty = validatePhotoFile({ name: "photo.png", type: "image/png", size: 0 });
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.error).toContain("empty");

    const huge = validatePhotoFile({ name: "photo.jpg", type: "image/jpeg", size: PHOTO_MAX_BYTES + 1 });
    expect(huge.ok).toBe(false);
    if (!huge.ok) {
      expect(huge.error).toContain("20 MB");
      expect(huge.error).toContain("under");
    }
  });

  it("accepts a file exactly at the size limit", () => {
    expect(validatePhotoFile({ name: "photo.png", type: "image/png", size: PHOTO_MAX_BYTES }).ok).toBe(true);
  });
});

describe("sticker helpers", () => {
  it("places new stickers inside the canvas and spacing them out", () => {
    const first = createSticker("star", "sticker-1", 0);
    const second = createSticker("star", "sticker-2", 1);
    expect(first.id).toBe("sticker-1");
    expect(first.size).toBe(STICKER_DEFAULT_SIZE);
    expect(first.x).toBeGreaterThan(0);
    expect(first.x).toBeLessThan(PHOTO_BOOTH_WIDTH);
    expect(first.y).toBeGreaterThan(0);
    expect(first.y).toBeLessThan(PHOTO_BOOTH_HEIGHT);
    expect(second.x === first.x && second.y === first.y).toBe(false);
  });

  it("normalizes rotation into (-180, 180]", () => {
    expect(normalizeRotation(0)).toBe(0);
    expect(normalizeRotation(190)).toBe(-170);
    expect(normalizeRotation(-190)).toBe(170);
    expect(normalizeRotation(540)).toBe(180);
    expect(normalizeRotation(-540)).toBe(180);
    expect(normalizeRotation(360)).toBe(0);
    expect(normalizeRotation(Number.NaN)).toBe(0);
  });

  it("clamps sticker position and size while keeping the rotation normalized", () => {
    const base = createSticker("gift", "gift-1", 0);
    const patched = applyStickerPatch(base, { x: -500, y: 9999, size: 9999, rotation: 270 });
    expect(patched.x).toBe(0);
    expect(patched.y).toBe(PHOTO_BOOTH_HEIGHT);
    expect(patched.size).toBe(STICKER_MAX_SIZE);
    expect(patched.rotation).toBe(-90);

    const tiny = applyStickerPatch(base, { size: 1 });
    expect(tiny.size).toBe(STICKER_MIN_SIZE);
  });
});

describe("caption helpers", () => {
  it("truncates overly long text, validates fields, and clamps size and position", () => {
    const base = createDefaultDoc().caption;
    const patched = applyCaptionPatch(base, {
      text: "x".repeat(500),
      fontId: "modern",
      color: "#ABC",
      size: 9,
      align: "right",
      x: -100,
      y: 99999,
    });
    expect(patched.text).toHaveLength(PHOTO_CAPTION_MAX);
    expect(patched.fontId).toBe("modern");
    expect(patched.color).toBe("#aabbcc");
    expect(patched.size).toBe(CAPTION_MIN_SIZE);
    expect(patched.align).toBe("right");
    expect(patched.x).toBeGreaterThan(0);
    expect(patched.y).toBe(PHOTO_BOOTH_HEIGHT - 70);

    const high = applyCaptionPatch(base, { size: 999, color: "not-a-color", x: 5000 });
    expect(high.size).toBe(CAPTION_MAX_SIZE);
    expect(high.color).toBe(base.color);
    expect(high.x).toBe(PHOTO_BOOTH_WIDTH - 40);
  });
});

describe("formatting and export file names", () => {
  it("formats byte sizes for display", () => {
    expect(formatFileSize(0)).toBe("0 KB");
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2048)).toBe("2 KB");
    expect(formatFileSize(5 * 1024 * 1024)).toBe("5 MB");
    expect(formatFileSize(2.5 * 1024 * 1024)).toBe("2.5 MB");
  });

  it("builds a safe PNG file name from the uploaded photo name", () => {
    expect(buildPhotoFileName("Family Photo.JPG")).toBe("christmas-photo-family-photo.png");
    expect(buildPhotoFileName("Zoë's Holiday.png")).toBe("christmas-photo-zoe-s-holiday.png");
    expect(buildPhotoFileName("")).toBe("christmas-photo-studio.png");
    expect(buildPhotoFileName("!!!.png")).toBe("christmas-photo-studio.png");
    expect(buildPhotoFileName(`${"a".repeat(80)}.png`)).toHaveLength("christmas-photo-".length + 32 + ".png".length);
  });
});
