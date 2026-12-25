export type BucketIconId =
  | "tree"
  | "cookie"
  | "film"
  | "card"
  | "lights"
  | "cocoa"
  | "gift"
  | "music"
  | "game"
  | "camera"
  | "phone"
  | "surprise";

export interface BucketListItemDefinition {
  id: string;
  title: string;
  hint: string;
  icon: BucketIconId;
}

export interface CustomBucketItem {
  id: string;
  title: string;
}

export interface BucketListState {
  checkedIds: string[];
  customItems: CustomBucketItem[];
}

export const BUCKET_STORAGE_KEY = "christmas-greeting:bucket-list:v1";
export const BUCKET_TITLE_MAX = 80;
export const BUCKET_CUSTOM_MAX = 20;

export const BUCKET_ITEMS: readonly BucketListItemDefinition[] = [
  {
    id: "decorate-tree",
    title: "Decorate the tree together",
    hint: "Let everyone hang at least one ornament.",
    icon: "tree",
  },
  {
    id: "bake-cookies",
    title: "Bake a batch of Christmas cookies",
    hint: "Sprinkles are mandatory.",
    icon: "cookie",
  },
  {
    id: "cosy-film",
    title: "Watch a festive film in cosy pyjamas",
    hint: "Blankets and popcorn strongly encouraged.",
    icon: "film",
  },
  {
    id: "handwritten-card",
    title: "Send a handwritten Christmas card",
    hint: "A few kind words go a long way.",
    icon: "card",
  },
  {
    id: "twinkle-walk",
    title: "Take a walk through twinkling lights",
    hint: "Bundle up and follow the brightest street.",
    icon: "lights",
  },
  {
    id: "hot-chocolate",
    title: "Make hot chocolate with all the toppings",
    hint: "Marshmallows, cream, and a dusting of cocoa.",
    icon: "cocoa",
  },
  {
    id: "give-back",
    title: "Donate a gift or food to a local charity",
    hint: "Share a little of the season's warmth.",
    icon: "gift",
  },
  {
    id: "carol-singalong",
    title: "Sing along to a Christmas playlist",
    hint: "No singing talent required.",
    icon: "music",
  },
  {
    id: "board-games",
    title: "Host a board-game night",
    hint: "Friendly rivalry is part of the tradition.",
    icon: "game",
  },
  {
    id: "festive-photo",
    title: "Take a festive family photo",
    hint: "Try the Photo Booth to add a frame and stickers.",
    icon: "camera",
  },
  {
    id: "phone-call",
    title: "Call someone you haven't spoken to in a while",
    hint: "Wish them a merry season.",
    icon: "phone",
  },
  {
    id: "surprise-treat",
    title: "Leave a surprise treat for someone",
    hint: "A small anonymous gift on a doorstep.",
    icon: "surprise",
  },
] as const;

const KNOWN_ITEM_IDS = new Set(BUCKET_ITEMS.map((item) => item.id));

export function createDefaultBucketState(): BucketListState {
  return { checkedIds: [], customItems: [] };
}

export function sanitizeBucketTitle(raw: string): string {
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, BUCKET_TITLE_MAX);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseBucketListState(raw: string | null): BucketListState {
  if (!raw) return createDefaultBucketState();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return createDefaultBucketState();

    const customItems: CustomBucketItem[] = [];
    const seenCustomIds = new Set<string>();
    if (Array.isArray(parsed.customItems)) {
      for (const item of parsed.customItems) {
        if (customItems.length >= BUCKET_CUSTOM_MAX) break;
        if (!isRecord(item)) continue;
        const id = typeof item.id === "string" ? item.id.trim().slice(0, 64) : "";
        const title = typeof item.title === "string" ? sanitizeBucketTitle(item.title) : "";
        if (!id || !title || seenCustomIds.has(id) || KNOWN_ITEM_IDS.has(id)) continue;
        seenCustomIds.add(id);
        customItems.push({ id, title });
      }
    }

    const validIds = new Set<string>([...KNOWN_ITEM_IDS, ...seenCustomIds]);
    const checkedIds: string[] = [];
    const seenChecked = new Set<string>();
    if (Array.isArray(parsed.checkedIds)) {
      for (const value of parsed.checkedIds) {
        if (typeof value !== "string") continue;
        if (!validIds.has(value) || seenChecked.has(value)) continue;
        seenChecked.add(value);
        checkedIds.push(value);
      }
    }

    return { checkedIds, customItems };
  } catch {
    return createDefaultBucketState();
  }
}

export function serializeBucketListState(state: BucketListState): string {
  return JSON.stringify({
    checkedIds: state.checkedIds,
    customItems: state.customItems,
  });
}

export function isBucketItemChecked(state: BucketListState, id: string): boolean {
  return state.checkedIds.includes(id);
}

export function toggleBucketItem(state: BucketListState, id: string): BucketListState {
  if (isBucketItemChecked(state, id)) {
    return { ...state, checkedIds: state.checkedIds.filter((itemId) => itemId !== id) };
  }
  return { ...state, checkedIds: [...state.checkedIds, id] };
}

export function resetBucketProgress(state: BucketListState): BucketListState {
  return { ...state, checkedIds: [] };
}

function createCustomId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `custom-${crypto.randomUUID()}`;
  }
  return `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export type AddBucketResult =
  | { ok: true; state: BucketListState }
  | { ok: false; error: string };

export function addCustomBucketItem(state: BucketListState, rawTitle: string): AddBucketResult {
  const title = sanitizeBucketTitle(rawTitle);
  if (!title) {
    return { ok: false, error: "Write a tradition to add to your list." };
  }
  if (state.customItems.length >= BUCKET_CUSTOM_MAX) {
    return {
      ok: false,
      error: `Your list is full (${BUCKET_CUSTOM_MAX} custom traditions). Remove one to add another.`,
    };
  }
  const normalized = title.toLowerCase();
  const existsOnCatalog = BUCKET_ITEMS.some((item) => item.title.toLowerCase() === normalized);
  const existsInCustom = state.customItems.some((item) => item.title.toLowerCase() === normalized);
  if (existsOnCatalog || existsInCustom) {
    return { ok: false, error: "That tradition is already on your list." };
  }
  const item: CustomBucketItem = { id: createCustomId(), title };
  return { ok: true, state: { ...state, customItems: [...state.customItems, item] } };
}

export function removeCustomBucketItem(state: BucketListState, id: string): BucketListState {
  if (!state.customItems.some((item) => item.id === id)) return state;
  return {
    checkedIds: state.checkedIds.filter((itemId) => itemId !== id),
    customItems: state.customItems.filter((item) => item.id !== id),
  };
}

export interface BucketProgress {
  total: number;
  done: number;
  percent: number;
}

export function getBucketProgress(state: BucketListState): BucketProgress {
  const allIds = [...BUCKET_ITEMS.map((item) => item.id), ...state.customItems.map((item) => item.id)];
  const valid = new Set(allIds);
  const done = state.checkedIds.filter((id) => valid.has(id)).length;
  const total = allIds.length;
  return {
    total,
    done,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
  };
}
