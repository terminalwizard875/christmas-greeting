"use client";

import { Volume2, VolumeX } from "lucide-react";

export function SoundToggle({
  enabled,
  onToggle,
  className = "",
}: {
  enabled: boolean;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`cw-btn cw-btn-ghost cw-btn-sm cw-sound-toggle ${className}`.trim()}
      onClick={onToggle}
      aria-pressed={enabled}
      aria-label={
        enabled
          ? "Sound effects on. Activate to mute sound effects."
          : "Sound effects off. Activate to turn sound effects on."
      }
    >
      {enabled ? (
        <Volume2 className="h-4 w-4" aria-hidden="true" />
      ) : (
        <VolumeX className="h-4 w-4" aria-hidden="true" />
      )}
      <span>{enabled ? "Sound on" : "Sound off"}</span>
    </button>
  );
}
