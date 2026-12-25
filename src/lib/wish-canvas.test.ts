import { describe, expect, it } from "vitest";
import { buildWishFileName, wrapTextLines } from "./wish-canvas";

const measureByCharacter = (widthPerCharacter: number) => (text: string) => text.length * widthPerCharacter;

describe("wrapTextLines", () => {
  it("wraps words at word boundaries without losing content", () => {
    const lines = wrapTextLines("hello world again", 110, measureByCharacter(10));
    expect(lines).toEqual(["hello world", "again"]);
    expect(lines.join(" ")).toBe("hello world again");
  });

  it("packs as many words as fit on each line", () => {
    expect(wrapTextLines("a bb ccc dddd", 60, measureByCharacter(10))).toEqual(["a bb", "ccc", "dddd"]);
  });

  it("preserves explicit line breaks and blank lines", () => {
    expect(wrapTextLines("one line\r\ntwo line\n\nthree", 200, measureByCharacter(10))).toEqual([
      "one line",
      "two line",
      "",
      "three",
    ]);
  });

  it("breaks words that are longer than the available width", () => {
    expect(wrapTextLines("abcdefghij", 40, measureByCharacter(10))).toEqual(["abcd", "efgh", "ij"]);
  });

  it("returns a single empty line for empty or whitespace input", () => {
    expect(wrapTextLines("", 100, measureByCharacter(10))).toEqual([""]);
    expect(wrapTextLines("   \n  ", 100, measureByCharacter(10))).toEqual(["", ""]);
  });

  it("never returns an empty array", () => {
    expect(wrapTextLines("x", 0, measureByCharacter(10)).length).toBeGreaterThan(0);
  });
});

describe("buildWishFileName", () => {
  it("builds a safe, readable PNG file name", () => {
    expect(buildWishFileName("Grandma Rose")).toBe("christmas-wish-grandma-rose.png");
    expect(buildWishFileName("  Maya  ")).toBe("christmas-wish-maya.png");
    expect(buildWishFileName("Zoë")).toBe("christmas-wish-zoe.png");
  });

  it("falls back to a friendly name for empty or symbol-only recipients", () => {
    expect(buildWishFileName("")).toBe("christmas-wish-friend.png");
    expect(buildWishFileName("!!!")).toBe("christmas-wish-friend.png");
  });

  it("limits long names", () => {
    const name = buildWishFileName("a".repeat(80));
    expect(name.startsWith("christmas-wish-")).toBe(true);
    expect(name.length).toBeLessThanOrEqual("christmas-wish-".length + 32 + ".png".length);
  });
});
