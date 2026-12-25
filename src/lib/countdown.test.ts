import { describe, expect, it } from "vitest";
import { getChristmasCountdown, pad2 } from "./countdown";

describe("getChristmasCountdown", () => {
  it("counts down to December 25 of the current year", () => {
    const result = getChristmasCountdown(new Date(2026, 11, 1, 0, 0, 0));
    expect(result.isChristmas).toBe(false);
    expect(result).toMatchObject({ days: 24, hours: 0, minutes: 0, seconds: 0 });
    expect(result.target.getFullYear()).toBe(2026);
  });

  it("computes days, hours, minutes and seconds on Christmas Eve", () => {
    const result = getChristmasCountdown(new Date(2026, 11, 24, 12, 30, 15));
    expect(result).toMatchObject({ isChristmas: false, days: 0, hours: 11, minutes: 29, seconds: 45 });
  });

  it("counts the final second", () => {
    expect(getChristmasCountdown(new Date(2026, 11, 24, 23, 59, 59))).toMatchObject({
      isChristmas: false,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 1,
    });
  });

  it("switches to celebratory mode on and after Christmas Day", () => {
    const onChristmas = getChristmasCountdown(new Date(2026, 11, 25, 0, 0, 0));
    expect(onChristmas.isChristmas).toBe(true);
    expect(onChristmas).toMatchObject({ days: 0, hours: 0, minutes: 0, seconds: 0 });

    const boxingDay = getChristmasCountdown(new Date(2026, 11, 26, 9, 30, 0));
    expect(boxingDay.isChristmas).toBe(true);
  });

  it("rolls over to next year's Christmas after the season", () => {
    const result = getChristmasCountdown(new Date(2027, 0, 1, 0, 0, 0));
    expect(result.isChristmas).toBe(false);
    expect(result.target.getFullYear()).toBe(2027);
    expect(result.days).toBe(358);
  });
});

describe("pad2", () => {
  it("pads single digits", () => {
    expect(pad2(0)).toBe("00");
    expect(pad2(9)).toBe("09");
    expect(pad2(24)).toBe("24");
  });
});
