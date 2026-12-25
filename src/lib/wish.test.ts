import { describe, expect, it } from "vitest";
import {
  WISH_CATEGORIES,
  WISH_DRAFT_STORAGE_KEY,
  WISH_DRAFT_VERSION,
  WISH_LIMITS,
  buildWishDraft,
  formatWishText,
  generateWish,
  getWishCategory,
  isWishCategoryId,
  normalizeName,
  normalizeWishMessage,
  parseWishDraft,
  validateWishInput,
  type GeneratedWish,
  type WishCategoryId,
  type WishDraftFields,
} from "./wish";
import { DEFAULT_WISH_STYLE, WISH_FONTS, WISH_THEMES } from "./wish-card";

const EXPECTED_CATEGORIES: WishCategoryId[] = [
  "happiness",
  "friendship",
  "family",
  "success",
  "peace",
  "gratitude",
  "dreams",
  "general",
];

function fixedRandom(...values: number[]) {
  let index = 0;
  return () => {
    const value = values[index] ?? values[values.length - 1] ?? 0;
    index += 1;
    return value;
  };
}

function sampleWish(overrides: Partial<GeneratedWish> = {}): GeneratedWish {
  return {
    category: "happiness",
    categoryLabel: "Happiness",
    recipient: "Maya",
    sender: "Alex",
    salutation: "Dear Maya,",
    intro: "I wanted to wrap a little extra joy up for you this Christmas.",
    body: "May your days be merry and bright.",
    closing: "May this season bring you every reason to smile.",
    signoff: "With love, Alex",
    source: "custom",
    createdAt: 1_800_000_000_000,
    ...overrides,
  };
}

describe("wish categories", () => {
  it("defines all eight categories with original, non-empty content", () => {
    expect(WISH_CATEGORIES.map((category) => category.id)).toEqual(EXPECTED_CATEGORIES);
    for (const category of WISH_CATEGORIES) {
      expect(category.label.length).toBeGreaterThan(0);
      expect(category.description.length).toBeGreaterThan(0);
      expect(category.templates.length).toBeGreaterThanOrEqual(3);
      expect(category.intros.length).toBeGreaterThanOrEqual(2);
      expect(category.closings.length).toBeGreaterThanOrEqual(2);
      for (const text of [...category.templates, ...category.intros, ...category.closings]) {
        expect(text.trim().length).toBeGreaterThan(20);
      }
    }
  });

  it("keeps category templates distinct across categories", () => {
    const templates = WISH_CATEGORIES.flatMap((category) => [...category.templates]);
    expect(new Set(templates).size).toBe(templates.length);
    expect(isWishCategoryId("peace")).toBe(true);
    expect(isWishCategoryId("unknown")).toBe(false);
    expect(getWishCategory("family").label).toBe("Family");
  });
});

describe("generateWish", () => {
  it("uses a category template when the message is left blank", () => {
    for (const category of WISH_CATEGORIES) {
      const wish = generateWish({ message: "   ", category: category.id, recipient: "", sender: "Alex" }, () => 0);
      expect(wish.category).toBe(category.id);
      expect(wish.categoryLabel).toBe(category.label);
      expect(wish.body).toBe(category.templates[0]);
      expect(wish.intro).toBe(category.intros[0]);
      expect(wish.closing).toBe(category.closings[0]);
      expect(wish.source).toBe("template");
      expect(wish.salutation).toBe("Dear friend,");
      expect(wish.signoff).toBe("With love, Alex");
    }
  });

  it("holds every category's template when message is omitted", () => {
    for (const category of WISH_CATEGORIES) {
      const wish = generateWish({ message: "", category: category.id }, fixedRandom(0.5, 0.5, 0.5));
      expect(category.templates).toContain(wish.body);
      expect(category.intros).toContain(wish.intro);
      expect(category.closings).toContain(wish.closing);
      expect(wish.source).toBe("template");
    }
  });

  it("keeps the visitor's own words verbatim in the wish body", () => {
    const original = "Merry Christmas, Sam!\nI hope this year brings you quiet mornings, loud laughter & every good thing.";
    const wish = generateWish(
      { message: `  \r\n${original.replace(/\n/g, "\r\n")}\r\n  `, category: "friendship", recipient: "Sam", sender: "Alex" },
      () => 0,
    );
    expect(wish.source).toBe("custom");
    expect(wish.body).toBe(original);
    expect(wish.body).toContain("quiet mornings, loud laughter & every good thing.");
    expect(wish.intro).not.toBe(wish.body);
    expect(wish.closing).not.toBe(wish.body);
  });

  it("adds a festive intro and closing around custom text", () => {
    const message = "Wishing you the coziest Christmas ever.";
    const wish = generateWish({ message, category: "peace", recipient: "Maya", sender: "Alex" }, () => 0);
    const category = getWishCategory("peace");
    expect(wish.body).toBe(message);
    expect(wish.intro).toBe(category.intros[0]);
    expect(wish.closing).toBe(category.closings[0]);
    expect(wish.salutation).toBe("Dear Maya,");
    expect(wish.signoff).toBe("With love, Alex");
  });

  it("personalizes the salutation and signoff only when names are provided", () => {
    const named = generateWish(
      { message: "Warm wishes!", category: "general", recipient: "  Grandma   Rose ", sender: "  Uncle   Alex " },
      () => 0,
    );
    expect(named.recipient).toBe("Grandma Rose");
    expect(named.sender).toBe("Uncle Alex");
    expect(named.salutation).toBe("Dear Grandma Rose,");
    expect(named.signoff).toBe("With love, Uncle Alex");

    const anonymous = generateWish({ message: "Warm wishes!", category: "general" }, () => 0);
    expect(anonymous.salutation).toBe("Dear friend,");
    expect(anonymous.signoff).toBe("With love and warmest wishes");
  });

  it("clamps out-of-range random values to valid template indexes", () => {
    const last = generateWish({ message: "", category: "gratitude" }, () => 0.9999999);
    const category = getWishCategory("gratitude");
    expect(last.body).toBe(category.templates[category.templates.length - 1]);
    const fallback = generateWish({ message: "", category: "gratitude" }, () => Number.NaN);
    expect(fallback.body).toBe(category.templates[0]);
  });

  it("rejects invalid input instead of silently replacing a message", () => {
    expect(() =>
      generateWish({ message: "x".repeat(WISH_LIMITS.message + 1), category: "general" }),
    ).toThrow(/500 characters/);
    expect(() => generateWish({ message: "Bad\u0000text", category: "general" })).toThrow();
    expect(() => generateWish({ message: "Hi", category: "nope" as WishCategoryId })).toThrow();
  });
});

describe("validateWishInput", () => {
  it("normalizes whitespace and line endings", () => {
    const result = validateWishInput({
      message: "  Line one\r\nLine two  ",
      category: "happiness",
      recipient: "  Maya   Rose ",
      sender: " Alex ",
    });
    expect(result).toEqual({
      ok: true,
      data: {
        message: "Line one\nLine two",
        category: "happiness",
        recipient: "Maya Rose",
        sender: "Alex",
      },
    });
    expect(normalizeWishMessage(" a \r\n b ")).toBe("a \n b");
    expect(normalizeName(undefined)).toBe("");
  });

  it("accepts an empty message and empty optional names", () => {
    expect(validateWishInput({ message: "", category: "general" })).toEqual({
      ok: true,
      data: { message: "", category: "general", recipient: "", sender: "" },
    });
  });

  it("reports the offending field and a friendly error", () => {
    const longMessage = validateWishInput({ message: "a".repeat(WISH_LIMITS.message + 1), category: "general" });
    expect(longMessage.ok).toBe(false);
    if (!longMessage.ok) {
      expect(longMessage.field).toBe("message");
      expect(longMessage.error).toContain("500");
    }

    const longRecipient = validateWishInput({
      message: "Hi",
      category: "general",
      recipient: "a".repeat(WISH_LIMITS.recipient + 1),
    });
    expect(longRecipient.ok).toBe(false);
    if (!longRecipient.ok) expect(longRecipient.field).toBe("recipient");

    const longSender = validateWishInput({
      message: "Hi",
      category: "general",
      sender: "a".repeat(WISH_LIMITS.sender + 1),
    });
    expect(longSender.ok).toBe(false);
    if (!longSender.ok) expect(longSender.field).toBe("sender");

    const unsafe = validateWishInput({ message: "Bell\u0007here", category: "general" });
    expect(unsafe.ok).toBe(false);
    if (!unsafe.ok) expect(unsafe.field).toBe("message");

    const badCategory = validateWishInput({ message: "Hi", category: "nope" as WishCategoryId });
    expect(badCategory.ok).toBe(false);
    if (!badCategory.ok) expect(badCategory.field).toBe("category");
  });
});

describe("formatWishText", () => {
  it("joins salutation, intro, body, closing and signoff with blank lines", () => {
    expect(formatWishText(sampleWish())).toBe(
      [
        "Dear Maya,",
        "I wanted to wrap a little extra joy up for you this Christmas.",
        "May your days be merry and bright.",
        "May this season bring you every reason to smile.",
        "With love, Alex",
      ].join("\n\n"),
    );
  });

  it("preserves multi-line user text inside the formatted wish", () => {
    const wish = sampleWish({ body: "First line.\nSecond line." });
    expect(formatWishText(wish)).toContain("First line.\nSecond line.");
  });
});

describe("wish drafts", () => {
  const fields: WishDraftFields = {
    message: "Warmest wishes to you!",
    category: "friendship",
    recipient: "Maya",
    theme: "midnight",
    font: "script",
    align: "left",
    decoration: "holly",
    border: "ornate",
    wish: sampleWish(),
  };

  it("round-trips a complete draft through JSON", () => {
    const raw = JSON.stringify(buildWishDraft(fields));
    expect(parseWishDraft(raw)).toEqual(fields);
    const stored = JSON.parse(raw) as { version: number; savedAt: string };
    expect(stored.version).toBe(WISH_DRAFT_VERSION);
    expect(Number.isNaN(Date.parse(stored.savedAt))).toBe(false);
  });

  it("round-trips a draft that has no generated wish yet", () => {
    const partial = { ...fields, wish: null };
    expect(parseWishDraft(JSON.stringify(buildWishDraft(partial)))).toEqual(partial);
  });

  it("returns null for missing, corrupt, outdated or malformed drafts", () => {
    expect(parseWishDraft(null)).toBeNull();
    expect(parseWishDraft("")).toBeNull();
    expect(parseWishDraft("{not json")).toBeNull();
    expect(parseWishDraft("[]")).toBeNull();
    expect(parseWishDraft(JSON.stringify({ ...buildWishDraft(fields), version: 99 }))).toBeNull();
    expect(parseWishDraft(JSON.stringify({ ...buildWishDraft(fields), theme: "neon" }))).toBeNull();
    expect(parseWishDraft(JSON.stringify({ ...buildWishDraft(fields), font: "comic" }))).toBeNull();
    expect(parseWishDraft(JSON.stringify({ ...buildWishDraft(fields), align: "justify" }))).toBeNull();
    expect(parseWishDraft(JSON.stringify({ ...buildWishDraft(fields), decoration: "tinsel" }))).toBeNull();
    expect(parseWishDraft(JSON.stringify({ ...buildWishDraft(fields), border: "thick" }))).toBeNull();
    expect(parseWishDraft(JSON.stringify({ ...buildWishDraft(fields), category: "unknown" }))).toBeNull();
    expect(parseWishDraft(JSON.stringify({ ...buildWishDraft(fields), message: "x".repeat(501) }))).toBeNull();
    expect(parseWishDraft(JSON.stringify({ ...buildWishDraft(fields), recipient: "x".repeat(41) }))).toBeNull();
    expect(parseWishDraft(JSON.stringify({ ...buildWishDraft(fields), message: "bad\u0000" }))).toBeNull();
    expect(parseWishDraft(JSON.stringify({ ...buildWishDraft(fields), wish: { body: "incomplete" } }))).toBeNull();
  });

  it("uses a dedicated storage key", () => {
    expect(WISH_DRAFT_STORAGE_KEY).toBe("christmas-greeting:wish-draft");
    expect(WISH_DRAFT_STORAGE_KEY).not.toBe("christmas-greeting:name");
  });
});

describe("wish customization presets", () => {
  it("includes all five required themes and curated fonts", () => {
    expect(WISH_THEMES.map((theme) => theme.label)).toEqual([
      "Royal Gold",
      "Emerald Christmas",
      "Classic Red",
      "Snowy Winter",
      "Midnight Celebration",
    ]);
    expect(WISH_THEMES).toHaveLength(5);
    expect(WISH_THEMES.every((theme) => theme.bg1 && theme.bg2 && theme.fg && theme.accent)).toBe(true);
    expect(WISH_FONTS.length).toBeGreaterThanOrEqual(4);
    expect(WISH_FONTS.every((font) => font.css.length > 0 && font.previewSize.length > 0)).toBe(true);
    expect(DEFAULT_WISH_STYLE.theme).toBe("emerald");
  });
});
