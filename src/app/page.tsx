import { Suspense } from "react";
import { ChristmasWonder } from "@/components/ChristmasWonder";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <main className="cw-stage">
          <div className="cw-stage-inner">
            <p className="cw-eyebrow">Christmas Greeting</p>
            <h1 className="cw-gate-title cw-gold-text">Merry Christmas</h1>
            <p className="cw-gate-sub">Warming up the fireplace and fluffing the snow…</p>
          </div>
        </main>
      }
    >
      <ChristmasWonder />
    </Suspense>
  );
}
