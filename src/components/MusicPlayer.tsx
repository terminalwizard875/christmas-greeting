"use client";

import { useEffect, useRef, useState } from "react";
import { Music2, Pause, Play, SkipForward, Volume2, VolumeX } from "lucide-react";
import { CAROLS, MusicBox } from "@/lib/audio";

export function MusicPlayer() {
  const boxRef = useRef<MusicBox | null>(null);
  const [playing, setPlaying] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [volume, setVolume] = useState(0.55);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const box = new MusicBox();
    boxRef.current = box;
    return () => {
      box.destroy();
      boxRef.current = null;
    };
  }, []);

  useEffect(() => {
    boxRef.current?.setVolume(muted ? 0 : volume);
  }, [volume, muted]);

  const togglePlay = async () => {
    const box = boxRef.current;
    if (!box) return;
    if (playing) {
      await box.pause();
      setPlaying(false);
      return;
    }
    box.setVolume(muted ? 0 : volume);
    await box.play();
    setPlaying(box.isPlaying);
  };

  const nextTrack = () => {
    const box = boxRef.current;
    if (!box) return;
    const next = (trackIndex + 1) % CAROLS.length;
    box.setTrack(next);
    setTrackIndex(next);
  };

  const carol = CAROLS[trackIndex];

  return (
    <div className="cw-glass cw-music">
      <button
        type="button"
        className="cw-music-play"
        onClick={() => void togglePlay()}
        aria-label={playing ? "Pause holiday music" : "Play holiday music"}
        aria-pressed={playing}
      >
        {playing ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="ml-0.5 h-5 w-5" aria-hidden="true" />}
      </button>

      <div className="cw-music-meta">
        <span className="cw-music-kicker">
          <Music2 className="h-3 w-3" aria-hidden="true" />
          Holiday music
          <span className={`cw-eq ${playing ? "" : "is-paused"}`} aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
        </span>
        <p className="cw-music-title">{carol.title}</p>
        <p className="cw-music-mood">{playing ? carol.mood : "Press play for a music-box carol"}</p>
      </div>

      <button type="button" className="cw-music-btn" onClick={nextTrack} aria-label="Next carol" title="Next carol">
        <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        className="cw-music-btn"
        onClick={() => setMuted((value) => !value)}
        aria-label={muted ? "Unmute music" : "Mute music"}
        aria-pressed={muted}
        title={muted ? "Unmute" : "Mute"}
      >
        {muted ? <VolumeX className="h-3.5 w-3.5" aria-hidden="true" /> : <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />}
      </button>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={muted ? 0 : volume}
        onChange={(event) => {
          const next = Number(event.target.value);
          setMuted(false);
          setVolume(next);
        }}
        className="cw-range hidden sm:block"
        aria-label="Music volume"
      />
    </div>
  );
}
