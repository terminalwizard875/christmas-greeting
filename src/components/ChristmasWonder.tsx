"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Snowflake } from "lucide-react";
import { parseGreetingParams, type GreetingCardData } from "@/lib/greeting";
import { GreetingApp } from "./GreetingApp";
import { GreetingIntro } from "./GreetingIntro";
import { NameGate } from "./NameGate";
import { Snowfall } from "./Snowfall";

const NAME_STORAGE_KEY = "christmas-greeting:name";
const NAME_MAX = 40;

type Phase = "loading" | "gate" | "greeting" | "app";

function readStoredName(): string {
  try {
    const raw = window.localStorage.getItem(NAME_STORAGE_KEY) ?? "";
    const clean = raw.replace(/\s+/g, " ").trim();
    if (!clean || clean.length > NAME_MAX) return "";
    return clean;
  } catch {
    return "";
  }
}

function storeName(name: string): void {
  try {
    window.localStorage.setItem(NAME_STORAGE_KEY, name);
  } catch {
    // Storage is unavailable; the name still lasts for this visit.
  }
}

export function ChristmasWonder() {
  const searchParams = useSearchParams();
  const sharedFromUrl = useMemo(() => parseGreetingParams(searchParams.toString()), [searchParams]);

  const [phase, setPhase] = useState<Phase>("loading");
  const [viewerName, setViewerName] = useState("");
  const [initialName, setInitialName] = useState("");
  const [activeShared, setActiveShared] = useState<GreetingCardData | null>(null);
  const [snowOn, setSnowOn] = useState(true);

  useEffect(() => {
    const init = window.setTimeout(() => {
      if (sharedFromUrl) {
        setViewerName(sharedFromUrl.to);
        setActiveShared(sharedFromUrl);
        setPhase("greeting");
        return;
      }
      const stored = readStoredName();
      setInitialName(stored);
      setPhase("gate");
    }, 0);
    return () => window.clearTimeout(init);
  }, [sharedFromUrl]);

  useEffect(() => {
    if (phase === "gate" || phase === "greeting") window.scrollTo({ top: 0, behavior: "auto" });
  }, [phase]);

  const handleContinue = useCallback((name: string) => {
    const clean = name.replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
    if (!clean) return;
    storeName(clean);
    setViewerName(clean);
    setInitialName(clean);
    setPhase("greeting");
  }, []);

  const handleEnter = useCallback(() => {
    setPhase("app");
  }, []);

  const handleChangeName = useCallback(() => {
    setActiveShared(null);
    setPhase("gate");
    try {
      window.history.replaceState(null, "", "/");
    } catch {
      // Ignore history failures; the gate still opens.
    }
  }, []);

  const handleToggleSnow = useCallback(() => {
    setSnowOn((value) => !value);
  }, []);

  if (phase === "loading") {
    return (
      <>
        <Snowfall enabled={snowOn} />
        <main className="cw-stage">
          <div className="cw-stage-inner">
            <div className="cw-gate-emblem" aria-hidden="true">
              <Snowflake className="h-9 w-9" />
            </div>
            <p className="cw-eyebrow">Christmas Greeting</p>
            <h1 className="cw-gate-title cw-gold-text">Merry Christmas</h1>
            <p className="cw-gate-sub">Warming up the fireplace and fluffing the snow…</p>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Snowfall enabled={snowOn} />
      {phase === "gate" ? <NameGate initialName={initialName} onContinue={handleContinue} /> : null}
      {phase === "greeting" ? (
        <GreetingIntro
          name={viewerName}
          shared={activeShared}
          onEnter={handleEnter}
          onChangeName={handleChangeName}
        />
      ) : null}
      {phase === "app" ? (
        <GreetingApp
          viewerName={viewerName}
          shared={activeShared}
          snowOn={snowOn}
          onToggleSnow={handleToggleSnow}
          onChangeName={handleChangeName}
        />
      ) : null}
    </>
  );
}
