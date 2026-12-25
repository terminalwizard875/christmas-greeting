import { describe, expect, it } from "vitest";
import {
  BUCKET_CUSTOM_MAX,
  BUCKET_ITEMS,
  BUCKET_STORAGE_KEY,
  BUCKET_TITLE_MAX,
  addCustomBucketItem,
  createDefaultBucketState,
  getBucketProgress,
  isBucketItemChecked,
  parseBucketListState,
  removeCustomBucketItem,
  resetBucketProgress,
  sanitizeBucketTitle,
  serializeBucketListState,
  toggleBucketItem,
  type BucketListState,
} from "./bucket-list";

function stateWithCustom(titles: string[]): BucketListState {
  return {
    checkedIds: [],
    customItems: titles.map((title, index) => ({ id: `custom-${index}`, title })),
  };
}

describe("bucket list catalog and defaults", () => {
  it("provides twelve unique traditions with icons", () => {
    expect(BUCKET_ITEMS).toHaveLength(12);
    expect(new Set(BUCKET_ITEMS.map((item) => item.id)).size).toBe(12);
    for (const item of BUCKET_ITEMS) {
      expect(item.title.length).toBeGreaterThan(3);
      expect(item.hint.length).toBeGreaterThan(3);
      expect(item.icon.length).toBeGreaterThan(1);
    }
    expect(BUCKET_STORAGE_KEY).toContain("bucket-list");
  });

  it("creates an empty default state", () => {
    expect(createDefaultBucketState()).toEqual({ checkedIds: [], customItems: [] });
  });
});

describe("bucket title sanitising", () => {
  it("trims, collapses whitespace, strips control characters, and caps length", () => {
    expect(sanitizeBucketTitle("  Build   a\u0000snowman \n tonight  ")).toBe("Build a snowman tonight");
    expect(sanitizeBucketTitle(`   ${"x".repeat(120)}   `)).toHaveLength(BUCKET_TITLE_MAX);
    expect(sanitizeBucketTitle("   \t\n  ")).toBe("");
    expect(sanitizeBucketTitle("A <b>bold</b> tradition")).toBe("A <b>bold</b> tradition");
  });
});

describe("bucket list persistence", () => {
  it("parses valid state, dedupes ids, and drops unknown entries", () => {
    const raw = JSON.stringify({
      checkedIds: ["decorate-tree", "decorate-tree", "unknown", 42, "custom-1"],
      customItems: [
        { id: "custom-1", title: "  Make a snow lantern  " },
        { id: "custom-1", title: "Duplicate id" },
        { id: "custom-2", title: "" },
        { id: "decorate-tree", title: "Collides with catalog" },
        { id: "", title: "No id" },
        "bad",
      ],
    });
    const parsed = parseBucketListState(raw);
    expect(parsed.customItems).toEqual([{ id: "custom-1", title: "Make a snow lantern" }]);
    expect(parsed.checkedIds).toEqual(["decorate-tree", "custom-1"]);
  });

  it("returns defaults for missing or malformed data", () => {
    expect(parseBucketListState(null)).toEqual(createDefaultBucketState());
    expect(parseBucketListState("not json")).toEqual(createDefaultBucketState());
    expect(parseBucketListState("[]")).toEqual(createDefaultBucketState());
    expect(parseBucketListState("42")).toEqual(createDefaultBucketState());
  });

  it("caps restored custom items at the limit", () => {
    const customItems = Array.from({ length: BUCKET_CUSTOM_MAX + 5 }, (_, index) => ({
      id: `custom-${index}`,
      title: `Tradition ${index}`,
    }));
    const parsed = parseBucketListState(JSON.stringify({ checkedIds: [], customItems }));
    expect(parsed.customItems).toHaveLength(BUCKET_CUSTOM_MAX);
  });

  it("round-trips state through serialisation", () => {
    const state: BucketListState = {
      checkedIds: ["bake-cookies", "custom-1"],
      customItems: [{ id: "custom-1", title: "Make a snow lantern" }],
    };
    expect(parseBucketListState(serializeBucketListState(state))).toEqual(state);
  });
});

describe("bucket toggling, resetting, and custom items", () => {
  it("toggles an item on and off without mutating the original state", () => {
    const initial = createDefaultBucketState();
    const checked = toggleBucketItem(initial, "bake-cookies");
    expect(isBucketItemChecked(checked, "bake-cookies")).toBe(true);
    expect(initial.checkedIds).toEqual([]);

    const unchecked = toggleBucketItem(checked, "bake-cookies");
    expect(isBucketItemChecked(unchecked, "bake-cookies")).toBe(false);
  });

  it("clears ticks but keeps custom traditions on reset", () => {
    const state: BucketListState = {
      checkedIds: ["bake-cookies", "custom-0"],
      customItems: [{ id: "custom-0", title: "Make a snow lantern" }],
    };
    const reset = resetBucketProgress(state);
    expect(reset.checkedIds).toEqual([]);
    expect(reset.customItems).toEqual(state.customItems);
  });

  it("adds a sanitised custom item with a generated id", () => {
    const result = addCustomBucketItem(createDefaultBucketState(), "  Make a snow lantern  ");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.customItems).toHaveLength(1);
    expect(result.state.customItems[0].title).toBe("Make a snow lantern");
    expect(result.state.customItems[0].id).toMatch(/^custom-/);
  });

  it("rejects blank, duplicate, and over-limit additions", () => {
    const base = createDefaultBucketState();
    const blank = addCustomBucketItem(base, "   \n  ");
    expect(blank.ok).toBe(false);

    const duplicateCatalog = addCustomBucketItem(base, BUCKET_ITEMS[0].title.toUpperCase());
    expect(duplicateCatalog.ok).toBe(false);

    const withCustom = stateWithCustom(["Make a snow lantern"]);
    const duplicateCustom = addCustomBucketItem(withCustom, "make a SNOW lantern");
    expect(duplicateCustom.ok).toBe(false);

    const full = stateWithCustom(Array.from({ length: BUCKET_CUSTOM_MAX }, (_, index) => `Tradition ${index}`));
    const overLimit = addCustomBucketItem(full, "One more");
    expect(overLimit.ok).toBe(false);
    if (!overLimit.ok) expect(overLimit.error).toContain(String(BUCKET_CUSTOM_MAX));
  });

  it("removes a custom item and its tick, leaving unknown ids untouched", () => {
    const state: BucketListState = {
      checkedIds: ["bake-cookies", "custom-0"],
      customItems: [
        { id: "custom-0", title: "Make a snow lantern" },
        { id: "custom-1", title: "Build a snowman" },
      ],
    };
    const removed = removeCustomBucketItem(state, "custom-0");
    expect(removed.customItems.map((item) => item.id)).toEqual(["custom-1"]);
    expect(removed.checkedIds).toEqual(["bake-cookies"]);
    expect(removeCustomBucketItem(removed, "missing")).toBe(removed);
  });
});

describe("getBucketProgress", () => {
  it("counts only valid ids across catalog and custom items", () => {
    const state: BucketListState = {
      checkedIds: ["bake-cookies", "custom-0", "ghost"],
      customItems: [{ id: "custom-0", title: "Make a snow lantern" }],
    };
    expect(getBucketProgress(state)).toEqual({ total: 13, done: 2, percent: 15 });
    expect(getBucketProgress(createDefaultBucketState())).toEqual({ total: 12, done: 0, percent: 0 });
  });

  it("reaches 100 percent when every tradition is ticked", () => {
    const customItems = [{ id: "custom-0", title: "Make a snow lantern" }];
    const checkedIds = [...BUCKET_ITEMS.map((item) => item.id), "custom-0"];
    expect(getBucketProgress({ checkedIds, customItems })).toEqual({ total: 13, done: 13, percent: 100 });
  });
});
