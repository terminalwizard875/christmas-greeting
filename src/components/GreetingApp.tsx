"use client";

import { Gift, Mail, Snowflake, Sparkles, User } from "lucide-react";
import type { GreetingCardData } from "@/lib/greeting";
import { BucketList } from "./BucketList";
import { ChristmasArcade } from "./ChristmasArcade";
import { Countdown } from "./Countdown";
import { FestiveSpiritQuiz } from "./FestiveSpiritQuiz";
import { GreetingGenerator } from "./GreetingGenerator";
import { MusicPlayer } from "./MusicPlayer";
import { PhotoBooth } from "./PhotoBooth";
import { WishGenerator } from "./WishGenerator";

const NAV_ITEMS = [
  { href: "#top", label: "Home" },
  { href: "#cards", label: "Card" },
  { href: "#wishes", label: "Wish" },
  { href: "#photo-booth", label: "Photo Booth" },
  { href: "#quiz", label: "Quiz" },
  { href: "#bucket-list", label: "Bucket List" },
  { href: "#arcade", label: "Arcade" },
];

export function GreetingApp({
  viewerName,
  shared,
  snowOn,
  onToggleSnow,
  onChangeName,
}: {
  viewerName: string;
  shared: GreetingCardData | null;
  snowOn: boolean;
  onToggleSnow: () => void;
  onChangeName: () => void;
}) {
  return (
    <>
      <header className="cw-header">
        <div className="cw-container flex items-center justify-between gap-3 px-5 py-3">
          <a href="#top" className="cw-brand" aria-label="Christmas Greeting — back to top">
            <span className="cw-brand-mark" aria-hidden="true">
              <Gift className="h-4 w-4" />
            </span>
            <span className="cw-brand-name cw-display">Christmas Greeting</span>
          </a>

          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Sections">
            {NAV_ITEMS.map((item) => (
              <a key={item.href} href={item.href} className="cw-nav-link">
                {item.label}
              </a>
            ))}
          </nav>

          <button
            type="button"
            className="cw-name-chip"
            onClick={onChangeName}
            title="Change your name"
            aria-label={`Change name (currently ${viewerName})`}
          >
            <User className="h-3.5 w-3.5 flex-none text-[var(--cw-gold-2)]" aria-hidden="true" />
            <span className="truncate">{viewerName}</span>
          </button>
        </div>

        <nav className="cw-mobile-nav" aria-label="Sections on mobile">
          {NAV_ITEMS.map((item) => (
            <a key={item.href} href={item.href} className="cw-nav-link whitespace-nowrap">
              {item.label}
            </a>
          ))}
        </nav>
      </header>

      <main>
        <section id="top" className="cw-hero">
          <div className="cw-hero-glow" aria-hidden="true" />
          <span className="cw-hanging cw-hanging--red" style={{ left: "8%", animationDelay: "0s" }} aria-hidden="true" />
          <span
            className="cw-hanging cw-hanging--gold"
            style={{ left: "16%", height: "150px", animationDelay: "-1.8s" }}
            aria-hidden="true"
          />
          <span
            className="cw-hanging cw-hanging--green"
            style={{ left: "86%", height: "138px", animationDelay: "-3.2s" }}
            aria-hidden="true"
          />
          <span
            className="cw-hanging cw-hanging--red"
            style={{ left: "93%", height: "104px", animationDelay: "-0.9s" }}
            aria-hidden="true"
          />

          <div className="cw-container cw-centered">
            <p className="cw-hero-emblem cw-anim-up">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Christmas Greeting
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </p>

            <h1 className="cw-hero-title cw-gold-text cw-anim-up" style={{ animationDelay: "0.1s" }}>
              Merry Christmas
            </h1>

            <p className="cw-hero-welcome cw-anim-up" style={{ animationDelay: "0.2s" }}>
              So glad you&apos;re here, {viewerName}.
            </p>

            <p className="cw-hero-sub cw-anim-up" style={{ animationDelay: "0.3s" }}>
              Snow is falling and a carol is waiting. Play a song, make a card for someone you love, and stay as long
              as you like.
            </p>

            <div className="cw-hero-actions cw-anim-up" style={{ animationDelay: "0.4s" }}>
              <a href="#cards" className="cw-btn cw-btn-primary">
                <Mail className="h-4 w-4" aria-hidden="true" />
                Create a greeting card
              </a>
            </div>

            <div className="cw-hero-controls cw-anim-up" style={{ animationDelay: "0.5s" }}>
              <MusicPlayer />
              <div className="cw-glass cw-music-snow">
                <Snowflake className="h-4 w-4 flex-none text-[var(--cw-gold-2)]" aria-hidden="true" />
                <span>Snowfall</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={snowOn}
                  aria-label="Toggle snowfall"
                  className={`cw-switch ${snowOn ? "is-on" : ""}`}
                  onClick={onToggleSnow}
                >
                  <span />
                </button>
              </div>
            </div>

            <div className="cw-anim-up" style={{ animationDelay: "0.6s" }}>
              <Countdown />
            </div>
          </div>

          <svg
            className="cw-hero-landscape"
            viewBox="0 0 1440 150"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="cwHillA" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0d3a2c" />
                <stop offset="100%" stopColor="#04130f" />
              </linearGradient>
              <linearGradient id="cwHillB" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(255,247,233,0.18)" />
                <stop offset="100%" stopColor="rgba(255,247,233,0)" />
              </linearGradient>
            </defs>
            <path d="M0 86 Q 180 36 360 78 T 720 74 T 1080 82 T 1440 58 L 1440 150 L 0 150 Z" fill="url(#cwHillA)" />
            <path d="M0 114 Q 240 74 470 104 T 920 100 T 1440 92 L 1440 150 L 0 150 Z" fill="url(#cwHillB)" />
            <g fill="#07241b">
              <path d="M188 92 L 204 52 L 220 92 Z" />
              <path d="M232 96 L 244 66 L 256 96 Z" />
              <path d="M1130 88 L 1148 44 L 1166 88 Z" />
              <path d="M1178 92 L 1190 62 L 1202 92 Z" />
              <path d="M1288 84 L 1300 56 L 1312 84 Z" />
            </g>
            <g fill="rgba(255,247,233,0.22)">
              <path d="M197 70 L 204 52 L 211 70 Z" />
              <path d="M1140 64 L 1148 44 L 1156 64 Z" />
              <path d="M1296 70 L 1300 56 L 1304 70 Z" />
            </g>
          </svg>
        </section>

        <GreetingGenerator shared={shared} />
        <WishGenerator viewerName={viewerName} />
        <PhotoBooth />
        <FestiveSpiritQuiz />
        <BucketList />
        <ChristmasArcade />
      </main>

      <footer className="cw-footer">
        <div className="cw-container">
          <p className="cw-display cw-footer-title">Merry Christmas, {viewerName}</p>
          <p className="cw-footer-text">
            Made with warmth, snowfall, and a little too much cocoa. Come back anytime the season needs a little
            sparkle.
          </p>
          <nav className="cw-footer-links" aria-label="Footer">
            <a href="#cards">Create a card</a>
            <a href="#wishes">Make a wish</a>
            <a href="#photo-booth">Photo booth</a>
            <a href="#quiz">Festive quiz</a>
            <a href="#bucket-list">Bucket list</a>
            <a href="#arcade">Christmas Arcade</a>
            <a href="#top">Back to top</a>
          </nav>
          <div className="cw-credit-box">
            <span className="cw-credit-mark" aria-hidden="true">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <p className="cw-credit-line">
              Created by <strong>terminalwizard875</strong> <span className="cw-credit-alias">aliased as</span>{" "}
              <strong>Rejo Anto</strong>
            </p>
            <p className="cw-credit-copy">&copy; 2026 Rejo Anto. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
