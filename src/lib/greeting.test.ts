import { describe, expect, it } from "vitest";
import {
  DEFAULT_GREETING_MESSAGE,
  buildShareUrl,
  parseGreetingParams,
  type GreetingCardData,
} from "./greeting";

describe("parseGreetingParams", () => {
  it("parses a complete personalized greeting", () => {
    const search = "?to=Maya&from=Alex&msg=Warm+wishes+to+you&theme=candy";
    expect(parseGreetingParams(search)).toEqual({
      to: "Maya",
      from: "Alex",
      message: "Warm wishes to you",
      theme: "candy",
    });
  });

  it("fills friendly defaults for optional fields", () => {
    expect(parseGreetingParams("to=Sam")).toEqual({
      to: "Sam",
      from: "",
      message: DEFAULT_GREETING_MESSAGE,
      theme: "classic",
    });
    expect(parseGreetingParams("to=Sam&msg=%20%20")).toEqual({
      to: "Sam",
      from: "",
      message: DEFAULT_GREETING_MESSAGE,
      theme: "classic",
    });
  });

  it("falls back to the classic theme for unknown themes", () => {
    expect(parseGreetingParams("to=Sam&theme=neon")?.theme).toBe("classic");
  });

  it("rejects missing, empty or corrupted recipient parameters", () => {
    expect(parseGreetingParams("")).toBeNull();
    expect(parseGreetingParams("from=Alex&msg=Hi")).toBeNull();
    expect(parseGreetingParams("to=%20%20")).toBeNull();
    expect(parseGreetingParams(`to=${"a".repeat(41)}`)).toBeNull();
    expect(parseGreetingParams("to=Bad%00Name")).toBeNull();
    expect(parseGreetingParams("to=Sam&from=" + "b".repeat(41))).toBeNull();
    expect(parseGreetingParams(`to=Sam&msg=${"c".repeat(401)}`)).toBeNull();
    expect(parseGreetingParams("to=Sam&msg=Bad%07Bell")).toBeNull();
  });

  it("handles multi-line messages and special characters", () => {
    const result = parseGreetingParams("to=Sam&msg=Line+one%0ALine+two+%26+more");
    expect(result?.message).toBe("Line one\nLine two & more");
  });
});

describe("buildShareUrl", () => {
  it("round-trips a personalized card", () => {
    const card: GreetingCardData = {
      to: "Maya Rose",
      from: "Uncle Alex",
      message: "Wishing you cocoa, snow & endless laughter!\nMerry Christmas.",
      theme: "midnight",
    };
    const url = buildShareUrl("https://christmas.example", card);
    expect(url.startsWith("https://christmas.example/?")).toBe(true);
    const parsed = parseGreetingParams(new URL(url).search);
    expect(parsed).toEqual(card);
  });

  it("omits defaults to keep links short", () => {
    const url = buildShareUrl("https://christmas.example/", {
      to: "Maya",
      from: "",
      message: DEFAULT_GREETING_MESSAGE,
      theme: "classic",
    });
    expect(url).toBe("https://christmas.example/?to=Maya");
  });
});
