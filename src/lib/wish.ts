import {
  isWishAlign,
  isWishBorderId,
  isWishDecorationId,
  isWishFontId,
  isWishThemeId,
  type WishAlign,
  type WishBorderId,
  type WishDecorationId,
  type WishFontId,
  type WishThemeId,
} from "./wish-card";

export type WishCategoryId =
  | "happiness"
  | "friendship"
  | "family"
  | "success"
  | "peace"
  | "gratitude"
  | "dreams"
  | "general";

export interface WishCategory {
  id: WishCategoryId;
  label: string;
  description: string;
  templates: readonly string[];
  intros: readonly string[];
  closings: readonly string[];
}

export const WISH_CATEGORIES: readonly WishCategory[] = [
  {
    id: "happiness",
    label: "Happiness",
    description: "Bright, cheerful wishes full of laughter and light",
    templates: [
      "May your Christmas be filled with the kind of laughter that makes your cheeks ache and your heart feel lighter than snow. I hope every little moment of the season brings you a brand-new reason to smile.",
      "Here's to twinkling lights, warm cocoa, and days that feel like a favourite song. May happiness find you in the small, ordinary moments and stay with you long after the tree is packed away.",
      "I wish you a Christmas full of silly traditions, joyful surprises, and the happy kind of chaos that makes a house feel alive. May your days be bright and your worries light.",
      "May your holidays overflow with good food, better company, and the kind of joy you can't help but share. Wishing you a thousand little reasons to smile this Christmas and always.",
    ],
    intros: [
      "I wanted to wrap a little extra joy up for you this Christmas.",
      "Here's a wish sent especially to brighten your season.",
    ],
    closings: [
      "May this season bring you every reason to smile.",
      "Wishing you a Christmas that sparkles with joy.",
    ],
  },
  {
    id: "friendship",
    label: "Friendship",
    description: "Warm wishes for the friends who feel like family",
    templates: [
      "Thank you for being the friend who shows up with snacks, listens without judgment, and makes even an ordinary Tuesday feel like an adventure. This Christmas, I'm grateful for every laugh we've shared and every memory we still have to make.",
      "They say friends are the family we choose — and I'd choose you every single time. May your holiday be warm, your celebrations lively, and your year ahead full of people who value you the way you deserve.",
      "Distance and busy schedules may keep us apart, but our friendship always picks up right where we left off. Wishing you a Christmas full of love, laughter, and at least one story worth retelling for years.",
      "Here's to inside jokes, late-night chats, and a friendship that makes every season brighter. May your holidays be merry and your new year be filled with wonderful surprises.",
    ],
    intros: [
      "A little Christmas note for a friend who means the world.",
      "Sending you festive cheer and a reminder of just how much your friendship matters.",
    ],
    closings: [
      "So glad to walk through every season with you as a friend.",
      "Wishing you a merry Christmas and a year of unforgettable moments together.",
    ],
  },
  {
    id: "family",
    label: "Family",
    description: "Heartfelt wishes for the people who make home home",
    templates: [
      "Home is wherever we gather, and this Christmas I'm counting my blessings one name at a time. May our time together be filled with familiar stories, second helpings, and the kind of warmth that only family can bring.",
      "Thank you for the traditions you keep, the lessons you share, and the love that holds us together through every season. Wishing you a peaceful, joyful Christmas and a new year blessed with health and happiness.",
      "From the kitchen chaos to the quiet moments by the tree, these are the memories I treasure most. May your Christmas be full of love, laughter, and the people who know you best.",
      "Family is the greatest gift under any tree. I hope this Christmas brings us closer, fills our home with laughter, and gives us another year of precious moments to look back on.",
    ],
    intros: [
      "To someone who makes our family what it is — warm, loving, and full of heart:",
      "With all the love a family can hold, I send you this Christmas wish:",
    ],
    closings: [
      "May your home always be filled with love and laughter.",
      "Wishing you health, happiness, and a table surrounded by the people you love.",
    ],
  },
  {
    id: "success",
    label: "Success",
    description: "Encouraging wishes for achievements big and small",
    templates: [
      "Your hard work and determination have brought you so far, and I can't wait to see everything you accomplish next. May this Christmas recharge your spirit and the new year open doors you never knew were waiting.",
      "Here's to bold goals, brave choices, and all the exciting things ahead. Wishing you a holiday season full of well-earned rest and a year of growth, opportunity, and victories worth celebrating.",
      "May every plan you've been building gain momentum this coming year, and may success arrive in ways that bring you joy, not just applause. Wishing you a brilliant Christmas and an even brighter new year.",
      "You have a gift for turning big dreams into real results. This Christmas, I hope you pause to celebrate how far you've come — and look forward to the many achievements still ahead.",
    ],
    intros: [
      "A toast to you and the wonderful things on your horizon:",
      "Sending a little festive encouragement as you step into a brand-new year:",
    ],
    closings: [
      "May the new year bring you continued success and moments of real joy.",
      "Wishing you a holiday filled with rest and a year full of wins.",
    ],
  },
  {
    id: "peace",
    label: "Peace",
    description: "Gentle wishes for calm, rest, and quiet contentment",
    templates: [
      "In the middle of the tinsel and the to-do lists, I hope you find quiet moments to breathe, reflect, and simply be. May the peace of Christmas settle gently over your home and stay in your heart all year long.",
      "I wish you calm mornings, restful evenings, and the kind of peace that makes every problem feel a little smaller. May this season bring harmony to your days and gentleness to your thoughts.",
      "May the lights of Christmas remind you that even the darkest nights can be warm and bright. Wishing you a season of stillness, comfort, and quiet contentment.",
      "Here's to a Christmas without rush, filled with soft music, slow conversations, and a heart at rest. May peace be the gift you carry into the new year.",
    ],
    intros: [
      "Let this be a gentle pause in your busy season:",
      "A quiet, heartfelt wish for you this Christmas:",
    ],
    closings: [
      "Peace, comfort, and calm be with you now and in the year ahead.",
      "May your days be peaceful and your heart feel light.",
    ],
  },
  {
    id: "gratitude",
    label: "Gratitude",
    description: "Thankful wishes for someone who makes life brighter",
    templates: [
      "Thank you for the kindness you show, the help you give without being asked, and the difference you make simply by being you. I'm so grateful to have you in my life, this Christmas and every day.",
      "The year has had its challenges, but thinking of you makes my list of blessings a long one. Thank you for your patience, your generosity, and your warmth — they mean more than words can say.",
      "I may not say it often enough, so here it is in Christmas lights: thank you. For the laughter, the support, and every little moment you've made brighter. Wishing you all the joy you freely give to others.",
      "Some gifts can't be wrapped, and your kindness is one of them. Thank you for everything you do — I hope this Christmas returns to you a measure of the happiness you bring.",
    ],
    intros: [
      "With a grateful heart, I wanted to send you this note:",
      "This Christmas, I'm counting my blessings — and you are high on the list.",
    ],
    closings: [
      "Thank you for being a bright spot in my year.",
      "Wishing you a Christmas as wonderful as the love you share.",
    ],
  },
  {
    id: "dreams",
    label: "Dreams & Aspirations",
    description: "Inspiring wishes for the dreams you're chasing",
    templates: [
      "May your boldest dreams find their courage this coming year, and may every small step take you closer to the life you've been imagining. This Christmas, believe in the magic of your own potential.",
      "Stars guide travellers, and your dreams guide you. I hope this season fills you with fresh inspiration and the confidence to chase what makes your heart come alive.",
      "Here's to the plans you've been sketching, the places you've been dreaming of, and the person you're becoming. May the new year reward your faith and turn your wishes into beginnings.",
      "Never stop reaching for the version of your life that lights you up. May this Christmas renew your hope and your determination, and may next year bring you closer than ever to your dreams.",
    ],
    intros: [
      "A little stardust for the dreams you're chasing:",
      "Sending a wish as big and bright as the plans in your heart:",
    ],
    closings: [
      "Keep reaching — the best chapters are still ahead.",
      "May your dreams grow brighter all through the new year.",
    ],
  },
  {
    id: "general",
    label: "General Christmas Wishes",
    description: "Classic festive wishes for anyone on your list",
    templates: [
      "May your Christmas be merry and bright, and may the new year be kind to all of your hopes. Wishing you warm meals, full hearts, and a home filled with laughter.",
      "Wishing you a Christmas wrapped in love, tied with laughter, and topped with a bow of good health. May the season bring you everything you've been quietly hoping for.",
      "From our home to yours, may this Christmas be everything you wish for and more. Enjoy every twinkling light, every sweet treat, and every moment with the people you love.",
      "May the magic of Christmas stay with you all year long — in the kind words you hear, the warm moments you share, and the surprises around every corner. Merry Christmas and a happy new year!",
    ],
    intros: [
      "Warmest Christmas wishes, sent your way:",
      "With all the brightness of the season, here is a Christmas wish for you:",
    ],
    closings: [
      "Merry Christmas and a joyful new year!",
      "May the season be merry, bright, and full of love.",
    ],
  },
] as const;

export const WISH_LIMITS = {
  message: 500,
  recipient: 40,
  sender: 40,
} as const;

export const WISH_DRAFT_STORAGE_KEY = "christmas-greeting:wish-draft";
export const WISH_DRAFT_VERSION = 1;

export interface WishInput {
  message: string;
  category: WishCategoryId;
  recipient?: string;
  sender?: string;
}

export interface ValidatedWishInput {
  message: string;
  category: WishCategoryId;
  recipient: string;
  sender: string;
}

export type WishValidationResult =
  | { ok: true; data: ValidatedWishInput }
  | { ok: false; field: "message" | "recipient" | "sender" | "category"; error: string };

export interface GeneratedWish {
  category: WishCategoryId;
  categoryLabel: string;
  recipient: string;
  sender: string;
  salutation: string;
  intro: string;
  body: string;
  closing: string;
  signoff: string;
  source: "custom" | "template";
  createdAt: number;
}

export interface WishDraftFields {
  message: string;
  category: WishCategoryId;
  recipient: string;
  theme: WishThemeId;
  font: WishFontId;
  align: WishAlign;
  decoration: WishDecorationId;
  border: WishBorderId;
  wish: GeneratedWish | null;
}

export interface WishDraft extends WishDraftFields {
  version: typeof WISH_DRAFT_VERSION;
  savedAt: string;
}

const UNSAFE_TEXT = /[\u0000-\u0008\u000b-\u001f\u007f]/;
const UNSAFE_SINGLE_LINE = /[\u0000-\u001f\u007f]/;

export function isWishCategoryId(value: unknown): value is WishCategoryId {
  return WISH_CATEGORIES.some((category) => category.id === value);
}

export function getWishCategory(id: WishCategoryId): WishCategory {
  return WISH_CATEGORIES.find((category) => category.id === id) ?? WISH_CATEGORIES[WISH_CATEGORIES.length - 1];
}

export function normalizeWishMessage(raw: string): string {
  return raw.replace(/\r\n?/g, "\n").trim();
}

export function normalizeName(raw: string | undefined): string {
  return (raw ?? "").replace(/\s+/g, " ").trim();
}

export function validateWishInput(input: WishInput): WishValidationResult {
  if (!isWishCategoryId(input.category)) {
    return { ok: false, field: "category", error: "Please choose a wish category." };
  }

  const message = normalizeWishMessage(typeof input.message === "string" ? input.message : "");
  if (message.length > WISH_LIMITS.message) {
    return {
      ok: false,
      field: "message",
      error: `Please keep your wish to ${WISH_LIMITS.message} characters or fewer (it's currently ${message.length}).`,
    };
  }
  if (UNSAFE_TEXT.test(message)) {
    return { ok: false, field: "message", error: "Your wish contains characters we can't display. Please remove them and try again." };
  }

  const recipient = normalizeName(typeof input.recipient === "string" ? input.recipient : "");
  if (recipient.length > WISH_LIMITS.recipient) {
    return {
      ok: false,
      field: "recipient",
      error: `Recipient's name must be ${WISH_LIMITS.recipient} characters or fewer.`,
    };
  }
  if (UNSAFE_SINGLE_LINE.test(recipient)) {
    return { ok: false, field: "recipient", error: "Recipient's name contains characters we can't display." };
  }

  const sender = normalizeName(typeof input.sender === "string" ? input.sender : "");
  if (sender.length > WISH_LIMITS.sender) {
    return { ok: false, field: "sender", error: `Your name must be ${WISH_LIMITS.sender} characters or fewer.` };
  }
  if (UNSAFE_SINGLE_LINE.test(sender)) {
    return { ok: false, field: "sender", error: "Your name contains characters we can't display." };
  }

  return { ok: true, data: { message, category: input.category, recipient, sender } };
}

function pick<T>(items: readonly T[], random: () => number): T {
  const raw = random();
  const normalized = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.999999) : 0;
  return items[Math.floor(normalized * items.length)];
}

/**
 * Builds a wish around the visitor's own words. When a message is supplied it
 * is kept verbatim (apart from normalising line endings and outer whitespace)
 * in the wish body; templates are only used when the message is left blank.
 */
export function generateWish(input: WishInput, random: () => number = Math.random): GeneratedWish {
  const checked = validateWishInput(input);
  if (!checked.ok) {
    throw new Error(checked.error);
  }

  const { message, category, recipient, sender } = checked.data;
  const config = getWishCategory(category);
  const customMessage = message.length > 0;
  const body = customMessage ? message : pick(config.templates, random);

  return {
    category,
    categoryLabel: config.label,
    recipient,
    sender,
    salutation: recipient ? `Dear ${recipient},` : "Dear friend,",
    intro: pick(config.intros, random),
    body,
    closing: pick(config.closings, random),
    signoff: sender ? `With love, ${sender}` : "With love and warmest wishes",
    source: customMessage ? "custom" : "template",
    createdAt: Date.now(),
  };
}

export function formatWishText(wish: GeneratedWish): string {
  return [wish.salutation, wish.intro, wish.body, wish.closing, wish.signoff].filter(Boolean).join("\n\n");
}

export function buildWishDraft(fields: WishDraftFields): WishDraft {
  return {
    ...fields,
    version: WISH_DRAFT_VERSION,
    savedAt: new Date().toISOString(),
  };
}

function isSafeString(value: unknown, max: number): value is string {
  return typeof value === "string" && value.length <= max && !UNSAFE_TEXT.test(value);
}

function parseGeneratedWish(value: unknown): GeneratedWish | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Record<string, unknown>;
  if (!isWishCategoryId(candidate.category)) return null;
  const stringFields = ["categoryLabel", "recipient", "sender", "salutation", "intro", "body", "closing", "signoff"] as const;
  for (const field of stringFields) {
    if (!isSafeString(candidate[field], 2000)) return null;
  }
  if (candidate.source !== "custom" && candidate.source !== "template") return null;
  if (typeof candidate.createdAt !== "number" || !Number.isFinite(candidate.createdAt)) return null;

  return {
    category: candidate.category,
    categoryLabel: candidate.categoryLabel as string,
    recipient: candidate.recipient as string,
    sender: candidate.sender as string,
    salutation: candidate.salutation as string,
    intro: candidate.intro as string,
    body: candidate.body as string,
    closing: candidate.closing as string,
    signoff: candidate.signoff as string,
    source: candidate.source,
    createdAt: candidate.createdAt,
  };
}

/**
 * Validates a draft read from localStorage. Corrupt, outdated or partial data
 * returns null so the caller can fall back to a clean form.
 */
export function parseWishDraft(raw: string | null): WishDraftFields | null {
  if (!raw) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!value || typeof value !== "object") return null;
  const candidate = value as Record<string, unknown>;
  if (candidate.version !== WISH_DRAFT_VERSION) return null;
  if (!isSafeString(candidate.message, WISH_LIMITS.message)) return null;
  if (!isWishCategoryId(candidate.category)) return null;
  if (!isSafeString(candidate.recipient, WISH_LIMITS.recipient)) return null;
  if (!isWishThemeId(candidate.theme)) return null;
  if (!isWishFontId(candidate.font)) return null;
  if (!isWishAlign(candidate.align)) return null;
  if (!isWishDecorationId(candidate.decoration)) return null;
  if (!isWishBorderId(candidate.border)) return null;

  const wish = candidate.wish === null || candidate.wish === undefined ? null : parseGeneratedWish(candidate.wish);
  if (candidate.wish !== null && candidate.wish !== undefined && wish === null) return null;

  return {
    message: candidate.message,
    category: candidate.category,
    recipient: candidate.recipient,
    theme: candidate.theme,
    font: candidate.font,
    align: candidate.align,
    decoration: candidate.decoration,
    border: candidate.border,
    wish,
  };
}
