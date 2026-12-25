import { describe, expect, it } from "vitest";
import { computeCoverCrop, wrapCaptionLines } from "./photo-booth-render";

const measureByCharacter = (widthPerCharacter: number) => (text: string) => text.length * widthPerCharacter;

describe("wrapCaptionLines", () => {
  it("wraps a caption at word boundaries without losing content", () => {
    const lines = wrapCaptionLines("Merry Christmas and happy new year", 150, measureByCharacter(10));
    expect(lines).toEqual(["Merry Christmas", "and happy new", "year"]);
    expect(lines.join(" ")).toBe("Merry Christmas and happy new year");
  });

  it("keeps short captions on one line", () => {
    expect(wrapCaptionLines("Warm Wishes!", 300, measureByCharacter(10))).toEqual(["Warm Wishes!"]);
  });

  it("honors explicit newlines and blank lines", () => {
    expect(wrapCaptionLines("Merry\r\nChristmas\n\nWishes", 300, measureByCharacter(10))).toEqual([
      "Merry",
      "Christmas",
      "",
      "Wishes",
    ]);
  });

  it("breaks a single long word across lines", () => {
    expect(wrapCaptionLines("abcdefghij", 40, measureByCharacter(10))).toEqual(["abcd", "efgh", "ij"]);
  });

  it("keeps long words intact when the line already has content", () => {
    expect(wrapCaptionLines("hi abcdefghij", 50, measureByCharacter(10))).toEqual(["hi", "abcde", "fghij"]);
  });

  it("returns a single empty line for empty or whitespace-only input", () => {
    expect(wrapCaptionLines("", 200, measureByCharacter(10))).toEqual([""]);
    expect(wrapCaptionLines("    ", 200, measureByCharacter(10))).toEqual([""]);
  });

  it("handles zero or tiny maximum widths without infinite loops", () => {
    const lines = wrapCaptionLines("abcdef", 0, measureByCharacter(10));
    expect(lines.join("")).toBe("abcdef");
    expect(lines.length).toBeGreaterThan(0);
  });

  it("groups words that exactly fill the available width", () => {
    expect(wrapCaptionLines("aaa bbb ccc", 70, measureByCharacter(10))).toEqual(["aaa bbb", "ccc"]);
  });
});

describe("computeCoverCrop", () => {
  it("crops the sides of a landscape photo to cover a portrait target", () => {
    const crop = computeCoverCrop(4000, 2000, 1080, 1350);
    expect(crop.sh).toBeCloseTo(2000);
    expect(crop.sw).toBeCloseTo(1600);
    expect(crop.sx).toBeCloseTo(1200);
    expect(crop.sy).toBeCloseTo(0);
  });

  it("crops the top and bottom of a portrait photo to cover a portrait target", () => {
    const crop = computeCoverCrop(2000, 4000, 1080, 1350);
    expect(crop.sw).toBeCloseTo(2000);
    expect(crop.sh).toBeCloseTo(2500);
    expect(crop.sx).toBeCloseTo(0);
    expect(crop.sy).toBeCloseTo(750);
  });

  it("returns the full image when the aspect ratios match", () => {
    const crop = computeCoverCrop(800, 1000, 1080, 1350);
    expect(crop.sx).toBeCloseTo(0);
    expect(crop.sy).toBeCloseTo(0);
    expect(crop.sw).toBeCloseTo(800);
    expect(crop.sh).toBeCloseTo(1000);
  });

  it("preserves the target aspect ratio for square sources", () => {
    const crop = computeCoverCrop(1200, 1200, 1080, 1350);
    expect(crop.sw / crop.sh).toBeCloseTo(1080 / 1350);
    expect(crop.sx).toBeGreaterThan(0);
    expect(crop.sy).toBeCloseTo(0);
  });

  it("stays centered inside the source image", () => {
    const crop = computeCoverCrop(3000, 1999, 1080, 1350);
    expect(crop.sx * 2 + crop.sw).toBeCloseTo(3000);
    expect(crop.sy * 2 + crop.sh).toBeCloseTo(1999);
  });

  it("never returns a zero-sized crop for degenerate dimensions", () => {
    const crop = computeCoverCrop(0, 0, 1080, 1350);
    expect(crop.sw).toBeGreaterThan(0);
    expect(crop.sh).toBeGreaterThan(0);
  });
});
