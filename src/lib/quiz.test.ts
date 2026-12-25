import { describe, expect, it } from "vitest";
import {
  FESTIVE_SPIRITS,
  QUIZ_QUESTIONS,
  QUIZ_QUESTION_COUNT,
  buildQuizResultText,
  getFestiveSpirit,
  isFestiveSpiritId,
  scoreFestiveQuiz,
  type FestiveSpiritId,
} from "./quiz";

describe("festive spirit quiz data", () => {
  it("defines four unique festive spirits with complete palettes", () => {
    expect(FESTIVE_SPIRITS).toHaveLength(4);
    const ids = FESTIVE_SPIRITS.map((spirit) => spirit.id);
    expect(new Set(ids).size).toBe(4);

    for (const spirit of FESTIVE_SPIRITS) {
      expect(spirit.name.length).toBeGreaterThan(0);
      expect(spirit.tagline.length).toBeGreaterThan(0);
      expect(spirit.description.length).toBeGreaterThan(20);
      expect(spirit.traits).toHaveLength(3);
      expect(spirit.treat.length).toBeGreaterThan(10);

      expect(spirit.palette.bg1).toMatch(/^#[0-9a-f]{6}$/i);
      expect(spirit.palette.bg2).toMatch(/^#[0-9a-f]{6}$/i);
      expect(spirit.palette.accent).toMatch(/^#[0-9a-f]{6}$/i);
      expect(spirit.palette.ink).toMatch(/^#[0-9a-f]{6}$/i);
      expect(spirit.palette.muted).toMatch(/^#[0-9a-f]{6}$/i);
      expect(spirit.palette.card).toMatch(/^#[0-9a-f]{6}$/i);
      expect(spirit.palette.glow).toMatch(/^rgba\(/);
      expect(spirit.palette.accentSoft).toMatch(/^rgba\(/);
    }
  });

  it("defines six questions with four unique options covering every spirit", () => {
    expect(QUIZ_QUESTION_COUNT).toBe(6);
    expect(QUIZ_QUESTIONS).toHaveLength(QUIZ_QUESTION_COUNT);

    const questionIds = new Set<string>();
    const optionIds = new Set<string>();
    const coveredSpirits = new Set<FestiveSpiritId>();

    for (const question of QUIZ_QUESTIONS) {
      expect(questionIds.has(question.id)).toBe(false);
      questionIds.add(question.id);
      expect(question.prompt.length).toBeGreaterThan(10);
      expect(question.options).toHaveLength(4);

      for (const option of question.options) {
        expect(optionIds.has(option.id)).toBe(false);
        optionIds.add(option.id);
        expect(option.label.length).toBeGreaterThan(5);
        expect(isFestiveSpiritId(option.spiritId)).toBe(true);
        coveredSpirits.add(option.spiritId);
      }
    }

    expect(coveredSpirits.size).toBe(FESTIVE_SPIRITS.length);
  });

  it("looks up spirits and validates ids", () => {
    for (const spirit of FESTIVE_SPIRITS) {
      expect(getFestiveSpirit(spirit.id)).toBe(spirit);
    }
    expect(getFestiveSpirit("nope" as FestiveSpiritId)).toBe(FESTIVE_SPIRITS[0]);
    expect(isFestiveSpiritId("cozy-elf")).toBe(true);
    expect(isFestiveSpiritId("grinch")).toBe(false);
    expect(isFestiveSpiritId(null)).toBe(false);
    expect(isFestiveSpiritId(undefined)).toBe(false);
  });
});

describe("scoreFestiveQuiz", () => {
  it("picks the spirit with the most answers", () => {
    const result = scoreFestiveQuiz([
      "snow-dreamer",
      "snow-dreamer",
      "cozy-elf",
      "jolly-spark",
      "snow-dreamer",
      "midnight-caroler",
    ]);
    expect(result.spiritId).toBe("snow-dreamer");
    expect(result.spirit.id).toBe("snow-dreamer");
    expect(result.totalAnswers).toBe(6);
    expect(result.tied).toBe(false);
    expect(result.scores).toEqual({
      "cozy-elf": 1,
      "jolly-spark": 1,
      "snow-dreamer": 3,
      "midnight-caroler": 1,
    });
  });

  it("breaks ties using the earliest chosen spirit", () => {
    const result = scoreFestiveQuiz(["midnight-caroler", "jolly-spark", "jolly-spark", "midnight-caroler"]);
    expect(result.spiritId).toBe("midnight-caroler");
    expect(result.tied).toBe(true);
    expect(result.scores["jolly-spark"]).toBe(2);
    expect(result.scores["midnight-caroler"]).toBe(2);
  });

  it("ignores invalid answer values and handles an empty list", () => {
    const result = scoreFestiveQuiz(["cozy-elf", "not-a-spirit" as FestiveSpiritId, "jolly-spark"]);
    expect(result.totalAnswers).toBe(2);
    expect(result.scores["cozy-elf"]).toBe(1);
    expect(result.scores["jolly-spark"]).toBe(1);
    expect(result.tied).toBe(true);
    expect(result.spiritId).toBe("cozy-elf");

    const empty = scoreFestiveQuiz([]);
    expect(empty.totalAnswers).toBe(0);
    expect(empty.tied).toBe(true);
    expect(empty.spiritId).toBe(FESTIVE_SPIRITS[0].id);
  });
});

describe("buildQuizResultText", () => {
  it("includes the spirit summary and traits without a link when no origin is given", () => {
    const spirit = getFestiveSpirit("jolly-spark");
    const text = buildQuizResultText(spirit);
    expect(text).toContain(`I'm ${spirit.name} — ${spirit.tagline}`);
    expect(text).toContain(spirit.description);
    expect(text).toContain(spirit.traits.join(" · "));
    expect(text).toContain(spirit.treat);
    expect(text).not.toContain("Take the quiz:");
  });

  it("appends a quiz link with trailing slashes trimmed", () => {
    const spirit = getFestiveSpirit("cozy-elf");
    const text = buildQuizResultText(spirit, "https://example.com///");
    expect(text).toContain("Take the quiz: https://example.com/#quiz");
  });
});
