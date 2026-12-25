"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { getChristmasCountdown, pad2 } from "@/lib/countdown";

const TILES = [
  { key: "days", label: "Days", pad: false },
  { key: "hours", label: "Hours", pad: true },
  { key: "minutes", label: "Minutes", pad: true },
  { key: "seconds", label: "Seconds", pad: true },
] as const;

export function Countdown() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const start = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(id);
    };
  }, []);

  if (!now) {
    return (
      <div className="cw-countdown" role="timer" aria-label="Countdown to Christmas">
        <p className="cw-countdown-label">Counting down to Christmas</p>
        <div className="cw-countdown-grid">
          {TILES.map((tile) => (
            <div key={tile.key} className="cw-count-tile">
              <span className="cw-count-value">--</span>
              <span className="cw-count-unit">{tile.label}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const info = getChristmasCountdown(now);

  if (info.isChristmas) {
    return (
      <div className="cw-countdown" role="timer" aria-label="Countdown to Christmas">
        <div className="cw-countdown-celebrate">
          <p className="cw-celebrate-title">
            <Sparkles className="h-6 w-6 text-[var(--cw-gold-2)]" aria-hidden="true" />
            Merry Christmas!
            <Sparkles className="h-6 w-6 text-[var(--cw-gold-2)]" aria-hidden="true" />
          </p>
          <p className="cw-celebrate-sub">The wait is over — let the magic fill your day.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="cw-countdown" role="timer" aria-label="Countdown to Christmas">
      <p className="cw-countdown-label">Counting down to Christmas</p>
      <div className="cw-countdown-grid" aria-live="off">
        {TILES.map((tile, index) => {
          const value = info[tile.key];
          return (
            <div key={tile.key} className="flex items-center gap-1 sm:gap-2">
              {index > 0 ? (
                <span className="cw-count-sep" aria-hidden="true">
                  :
                </span>
              ) : null}
              <div className="cw-count-tile">
                <span className="cw-count-value">{tile.pad ? pad2(value) : value}</span>
                <span className="cw-count-unit">{tile.label}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
