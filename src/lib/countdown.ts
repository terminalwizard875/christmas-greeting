export interface ChristmasCountdown {
  isChristmas: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  target: Date;
}

/**
 * Counts down to December 25 of the current year. Once Christmas Day arrives
 * (on or after December 25) the countdown switches to celebratory mode for
 * the rest of the season; from January 1 it counts down to the next Christmas.
 */
export function getChristmasCountdown(now: Date = new Date()): ChristmasCountdown {
  const christmas = new Date(now.getFullYear(), 11, 25, 0, 0, 0, 0);

  if (now.getTime() >= christmas.getTime()) {
    return { isChristmas: true, days: 0, hours: 0, minutes: 0, seconds: 0, target: christmas };
  }

  const totalSeconds = Math.floor((christmas.getTime() - now.getTime()) / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { isChristmas: false, days, hours, minutes, seconds, target: christmas };
}

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}
