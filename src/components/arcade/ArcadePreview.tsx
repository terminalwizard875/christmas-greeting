import type { ArcadeGameId } from "@/lib/arcade";

export function ArcadePreview({ gameId }: { gameId: ArcadeGameId }) {
  if (gameId === "catch-presents") return <CatchPreview />;
  return <MemoryPreview />;
}

function CatchPreview() {
  return (
    <svg
      viewBox="0 0 400 200"
      className="cw-arcade-preview-art"
      role="presentation"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="cw-arcade-preview-catch-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#04130f" />
          <stop offset="58%" stopColor="#0f3b2e" />
          <stop offset="100%" stopColor="#1f5d4a" />
        </linearGradient>
        <radialGradient id="cw-arcade-preview-catch-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffe6a3" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffe6a3" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="200" fill="url(#cw-arcade-preview-catch-sky)" />
      <circle cx="330" cy="44" r="46" fill="url(#cw-arcade-preview-catch-glow)" />
      <circle cx="330" cy="44" r="20" fill="#fff3cf" />
      <circle cx="338" cy="38" r="16" fill="#0f3b2e" opacity="0.2" />
      {[
        [36, 28, 1.4],
        [82, 44, 1.8],
        [132, 22, 1.2],
        [196, 38, 1.6],
        [246, 20, 1.3],
        [286, 62, 1.6],
        [368, 84, 1.4],
        [56, 72, 1.2],
        [160, 62, 1.5],
      ].map(([x, y, r], index) => (
        <circle key={index} cx={x} cy={y} r={r} fill="#fff7e9" opacity="0.75" />
      ))}

      {/* Fairy light swag */}
      <path
        d="M0 30C70 62 140 62 200 34c62-29 136-20 200 10"
        fill="none"
        stroke="#f7c65e"
        strokeWidth="1.6"
        opacity="0.6"
      />
      {[36, 82, 130, 178, 226, 274, 322, 366].map((x, index) => (
        <circle
          key={x}
          cx={x}
          cy={index < 4 ? 46 + (index === 3 ? 0 : index * 4) : 34 + (7 - index) * 3}
          r="4"
          fill={index % 2 === 0 ? "#f7c65e" : "#e3413b"}
          opacity="0.9"
        />
      ))}

      {/* Snowy ground and roofline */}
      <path d="M0 176c48-12 92-6 138 2 52 9 104-2 152-7 42-4 78 0 110 8v21H0z" fill="#eaf4f8" />
      <path d="M0 190c70-8 150-2 220 2 70 4 130-2 180-6v14H0z" fill="#fff" opacity="0.75" />
      <g fill="#0b2a22">
        <path d="M24 178l20-44 20 44z" />
        <path d="M52 172l16-34 16 34z" />
        <path d="M336 176l22-50 22 50z" />
        <path d="M312 178l15-32 15 32z" />
      </g>
      <g fill="#134b3a">
        <path d="M28 162l16-32 16 32z" />
        <path d="M340 160l18-36 18 36z" />
      </g>

      {/* Falling presents */}
      <g transform="rotate(-12 108 76)">
        <rect x="88" y="60" width="42" height="34" rx="5" fill="#d6283a" stroke="#8f1326" strokeWidth="2" />
        <rect x="104" y="60" width="9" height="34" fill="#ffe6a3" />
        <rect x="88" y="72" width="42" height="7" fill="#ffe6a3" />
        <path d="M108 60c-6-12-20-12-19-2 0 5 10 4 19 2z" fill="#ffe6a3" />
        <path d="M108 60c6-12 20-12 19-2 0 5-10 4-19 2z" fill="#ffe6a3" />
        <circle cx="108" cy="56" r="4.5" fill="#fff3cf" />
      </g>
      <g transform="rotate(10 258 62)">
        <rect x="238" y="46" width="38" height="32" rx="5" fill="#1f8a5e" stroke="#0f5c3d" strokeWidth="2" />
        <rect x="253" y="46" width="8" height="32" fill="#fff7e9" />
        <rect x="238" y="57" width="38" height="6" fill="#fff7e9" />
        <path d="M257 46c-5-10-17-10-16-2 0 4 8 4 16 2z" fill="#fff7e9" />
        <path d="M257 46c5-10 17-10 16-2 0 4-8 4-16 2z" fill="#fff7e9" />
      </g>

      {/* Coal */}
      <g transform="translate(318 102) rotate(14)">
        <path
          d="M-16 4-10-14-1-10 9-17 17-5 14 9 4 16-9 12-16 10z"
          fill="#2a2f36"
          stroke="#4a525c"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M-7-6l7 3M3 2l8-4M-4 8l5 3" stroke="#737d89" strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* Gift bag */}
      <g>
        <ellipse cx="200" cy="188" rx="58" ry="7" fill="#04130f" opacity="0.35" />
        <path d="M162 144h76l14 40h-104z" fill="#b0182a" />
        <path d="M156 138h88l-4 12h-80z" fill="#f7c65e" />
        <path d="M176 138c0-16 48-16 48 0" fill="none" stroke="#ffe6a3" strokeWidth="4" strokeLinecap="round" />
        <rect x="162" y="156" width="76" height="8" fill="#ffe6a3" opacity="0.85" />
        <path
          d="M200 164l4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3-9.3-4.9-9.3 4.9 1.8-10.3-7.5-7.3 10.4-1.5z"
          fill="#ffe6a3"
        />
        <path d="M170 182h60" stroke="#8f1326" strokeWidth="2" opacity="0.5" />
      </g>
    </svg>
  );
}

function MemoryPreview() {
  const cards = [
    { x: 46, y: 42, rotate: -10, back: true },
    { x: 112, y: 26, rotate: -4, back: false, kind: "tree" },
    { x: 186, y: 20, rotate: 2, back: true },
    { x: 250, y: 24, rotate: 7, back: false, kind: "gift" },
    { x: 74, y: 108, rotate: -6, back: false, kind: "star" },
    { x: 146, y: 100, rotate: 0, back: true },
    { x: 220, y: 102, rotate: 5, back: false, kind: "snowflake" },
    { x: 292, y: 96, rotate: 11, back: true },
  ] as const;

  return (
    <svg
      viewBox="0 0 400 200"
      className="cw-arcade-preview-art"
      role="presentation"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="cw-arcade-preview-memory-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#082019" />
          <stop offset="55%" stopColor="#123c30" />
          <stop offset="100%" stopColor="#2b1220" />
        </linearGradient>
        <radialGradient id="cw-arcade-preview-memory-glow" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#ffe6a3" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#ffe6a3" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cw-arcade-preview-memory-back" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1f7447" />
          <stop offset="100%" stopColor="#0d3b2b" />
        </linearGradient>
        <linearGradient id="cw-arcade-preview-memory-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffdf7" />
          <stop offset="100%" stopColor="#f8ead2" />
        </linearGradient>
      </defs>
      <rect width="400" height="200" fill="url(#cw-arcade-preview-memory-sky)" />
      <ellipse cx="200" cy="96" rx="190" ry="100" fill="url(#cw-arcade-preview-memory-glow)" />
      {[
        [24, 24, 1.5],
        [370, 34, 1.8],
        [342, 14, 1.2],
        [34, 170, 1.4],
        [378, 160, 1.6],
        [66, 16, 1.2],
      ].map(([x, y, r], index) => (
        <circle key={index} cx={x} cy={y} r={r} fill="#fff7e9" opacity="0.7" />
      ))}

      {cards.map((card, index) => (
        <g
          key={index}
          transform={`translate(${card.x} ${card.y}) rotate(${card.rotate} 32 40)`}
        >
          <rect x="0" y="0" width="64" height="80" rx="10" fill="#03100c" opacity="0.4" />
          <rect
            x="0"
            y="-3"
            width="64"
            height="80"
            rx="10"
            fill={card.back ? "url(#cw-arcade-preview-memory-back)" : "url(#cw-arcade-preview-memory-front)"}
            stroke={card.back ? "#f7c65e" : "#e7c98f"}
            strokeWidth="2.5"
            opacity={card.back ? 0.95 : 1}
          />
          {card.back ? (
            <g
              stroke="#ffe6a3"
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
              opacity="0.85"
              transform="translate(32 37)"
            >
              <path d="M0-16V16M-14-8 14 8M14-8-14 8" />
              <path d="M0-16l-4-4M0-16l4-4M0 16l-4 4M0 16l4 4" />
              <circle r="4" fill="#1f7447" />
            </g>
          ) : (
            <MemoryPreviewIcon kind={card.kind} />
          )}
        </g>
      ))}
    </svg>
  );
}

function MemoryPreviewIcon({ kind }: { kind: "tree" | "gift" | "star" | "snowflake" }) {
  switch (kind) {
    case "tree":
      return (
        <g transform="translate(32 38)">
          <rect x="-4" y="14" width="8" height="9" rx="2" fill="#8a5a2b" />
          <path d="M0-21-13-4h26z" fill="#2f8b57" />
          <path d="M0-11-17 9h34z" fill="#1f7447" />
          <path d="M0 1-20 24h40z" fill="#155c37" />
          <path d="M0-25l2.2 4.8 5.2.7-3.8 3.6.9 5.2L0-13.2l-4.5 2.5.9-5.2-3.8-3.6 5.2-.7z" fill="#f7c65e" />
          <circle cx="-8" cy="14" r="2.2" fill="#e3413b" />
          <circle cx="9" cy="10" r="2.2" fill="#f7c65e" />
        </g>
      );
    case "gift":
      return (
        <g transform="translate(32 39)">
          <path d="M0-8c-5-12-18-12-18-2 0 6 10 5 18 2z" fill="#f7c65e" />
          <path d="M0-8c5-12 18-12 18-2 0 6-10 5-18 2z" fill="#f7c65e" />
          <rect x="-16" y="2" width="32" height="21" rx="4" fill="#c92f38" />
          <rect x="-20" y="-7" width="40" height="11" rx="3" fill="#e3554d" />
          <rect x="-4" y="-7" width="8" height="30" fill="#f7c65e" />
          <rect x="-16" y="10" width="32" height="5" fill="#f7c65e" />
        </g>
      );
    case "star":
      return (
        <g transform="translate(32 38)">
          <path
            d="M0-21 6-6l16 1-12 10 4 16L0 12l-14 9 4-16-12-10 16-1z"
            fill="#f7c65e"
            stroke="#d9a441"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M0-13 3-7l7 .4" fill="none" stroke="#fff3cf" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    case "snowflake":
      return (
        <g transform="translate(32 39)" stroke="#3b8fc4" strokeWidth="2.8" strokeLinecap="round" fill="none">
          <path d="M0-20V20M-17-10 17 10M17-10-17 10" />
          <path d="M0-20l-5-5M0-20l5-5M0 20l-5 5M0 20l5 5" />
          <circle r="4" fill="#e8f6ff" stroke="#3b8fc4" strokeWidth="2.4" />
        </g>
      );
    default:
      return null;
  }
}
