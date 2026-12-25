export type CardTheme = "classic" | "midnight" | "candy";

export interface GreetingCardData {
  to: string;
  from: string;
  message: string;
  theme: CardTheme;
}

export const CARD_THEMES: Array<{ id: CardTheme; label: string }> = [
  { id: "classic", label: "Classic Red" },
  { id: "midnight", label: "Midnight Gold" },
  { id: "candy", label: "Candy Cane" },
];

export const GREETING_LIMITS = {
  to: 40,
  from: 40,
  message: 400,
} as const;

export const DEFAULT_GREETING_MESSAGE =
  "May your days be merry, your home be warm, and your heart be full of wonder this Christmas.";

export function isCardTheme(value: unknown): value is CardTheme {
  return value === "classic" || value === "midnight" || value === "candy";
}

function parseName(raw: string | null, max: number): string | null {
  if (raw === null) return "";
  const normalized = raw.replace(/\s+/g, " ").trim();
  if (!normalized) return "";
  if (normalized.length > max) return null;
  if (/[\u0000-\u001f\u007f]/.test(normalized)) return null;
  return normalized;
}

function parseMessage(raw: string | null): string | null {
  if (raw === null) return DEFAULT_GREETING_MESSAGE;
  const normalized = raw.replace(/\r\n?/g, "\n").trim();
  if (!normalized) return DEFAULT_GREETING_MESSAGE;
  if (normalized.length > GREETING_LIMITS.message) return null;
  if (/[\u0000-\u0008\u000b-\u001f\u007f]/.test(normalized)) return null;
  return normalized;
}

/**
 * Reads a personalized greeting from URL query parameters.
 * Returns null for missing, oversized or corrupted parameters so callers can
 * gracefully fall back to the general Christmas greeting.
 */
export function parseGreetingParams(search: string): GreetingCardData | null {
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  } catch {
    return null;
  }

  const to = parseName(params.get("to"), GREETING_LIMITS.to);
  if (!to) return null;

  const fromRaw = params.get("from");
  const from = parseName(fromRaw, GREETING_LIMITS.from);
  if (from === null) return null;

  const message = parseMessage(params.get("msg"));
  if (message === null) return null;

  const themeRaw = params.get("theme");
  const theme = isCardTheme(themeRaw) ? themeRaw : "classic";

  return { to, from, message, theme };
}

export function buildShareUrl(origin: string, data: GreetingCardData): string {
  const params = new URLSearchParams();
  params.set("to", data.to.trim());
  const from = data.from.trim();
  if (from) params.set("from", from);
  const message = data.message.trim();
  if (message && message !== DEFAULT_GREETING_MESSAGE) params.set("msg", message);
  if (data.theme !== "classic") params.set("theme", data.theme);
  return `${origin.replace(/\/+$/, "")}/?${params.toString()}`;
}
