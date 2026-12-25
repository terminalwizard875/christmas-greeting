"use client";

import { ArrowRight, Sparkles, User } from "lucide-react";
import { playChime } from "@/lib/audio";
import type { GreetingCardData } from "@/lib/greeting";

export function GreetingIntro({
  name,
  shared,
  onEnter,
  onChangeName,
}: {
  name: string;
  shared: GreetingCardData | null;
  onEnter: () => void;
  onChangeName: () => void;
}) {
  const displayName = shared?.to || name;
  const paragraphs = shared
    ? [
        `A little Christmas note was tucked away just for you, ${shared.to}.`,
        shared.message,
        "We hope it wraps around you like a warm blanket and makes today feel a little brighter.",
      ]
    : [
        `Welcome to Christmas Greeting, ${name}. From our little corner of the North Pole to wherever you are tonight, we're so glad you stopped by.`,
        "This season is all about the people who warm our winters — the ones who share their cookies, their playlists, and their time. You're one of those people.",
        "May your home be full of laughter, your table full of good food, and your heart full of that quiet, steady joy that stays long after the decorations are packed away.",
        "Take a moment to play a carol, write a card for someone you love, and send a little warmth across the miles. The magic is yours to make.",
      ];
  const signoff = shared
    ? shared.from
      ? `With love, ${shared.from}`
      : "With love and warmest wishes"
    : "Warmest wishes, with love";

  const signoffDelay = 0.36 + paragraphs.length * 0.12;
  const actionsDelay = signoffDelay + 0.14;

  const handleEnter = () => {
    playChime(523.25);
    onEnter();
  };

  return (
    <main className="cw-stage">
      <div className="cw-stage-inner cw-greeting-wrap">
        <p className="cw-greeting-ornament cw-anim-up">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {shared ? "A Christmas note just for you" : "Christmas Greeting"}
        </p>

        <p className="cw-dearest cw-anim-up" style={{ animationDelay: "0.12s" }}>
          {shared ? `Dear ${shared.to},` : `Dearest ${name},`}
        </p>
        <h1 className="cw-greeting-headline cw-gold-text cw-anim-up" style={{ animationDelay: "0.24s" }}>
          Merry Christmas
        </h1>

        {paragraphs.map((text, index) => (
          <p
            key={index}
            className="cw-greeting-text cw-anim-up"
            style={{ animationDelay: `${0.36 + index * 0.12}s` }}
          >
            {text}
          </p>
        ))}

        <p className="cw-greeting-signoff cw-anim-up" style={{ animationDelay: `${signoffDelay}s` }}>
          {signoff}
        </p>

        <div className="cw-greeting-actions cw-anim-up" style={{ animationDelay: `${actionsDelay}s` }}>
          <button type="button" className="cw-btn cw-btn-gold" onClick={handleEnter}>
            Enter Christmas Greeting
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" className="cw-link-quiet" onClick={onChangeName}>
            <User className="h-3.5 w-3.5" aria-hidden="true" />
            Not {displayName}? Choose another name
          </button>
        </div>
      </div>
    </main>
  );
}
