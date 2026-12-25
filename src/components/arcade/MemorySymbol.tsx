import type { MemorySymbolId } from "@/lib/arcade-memory";

export function MemorySymbol({
  symbol,
  className = "",
}: {
  symbol: MemorySymbolId;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`cw-memory-symbol ${className}`.trim()}
      aria-hidden="true"
      focusable="false"
    >
      {renderSymbol(symbol)}
    </svg>
  );
}

function renderSymbol(symbol: MemorySymbolId) {
  switch (symbol) {
    case "tree":
      return (
        <>
          <rect x="28" y="49" width="8" height="10" rx="2" fill="#8a5a2b" />
          <path d="M32 11 21 26h22z" fill="#2f8b57" />
          <path d="M32 20 17 38h30z" fill="#1f7447" />
          <path d="M32 31 13 51h38z" fill="#155c37" />
          <path
            d="m32 4 2.3 5 5.4.7-4 3.8 1 5.4L32 16.3 27.3 18.9l1-5.4-4-3.8 5.4-.7z"
            fill="#f7c65e"
          />
          <circle cx="25" cy="46" r="2" fill="#e3413b" />
          <circle cx="39" cy="42" r="2" fill="#f7c65e" />
          <circle cx="31" cy="33" r="2" fill="#fff7e9" />
          <circle cx="42" cy="49" r="2" fill="#e3413b" />
          <circle cx="20" cy="36" r="1.6" fill="#ffe6a3" />
        </>
      );
    case "santa-hat":
      return (
        <>
          <path d="M17 43C20 26 32 13 46 14c-5 7-7 18-6 29z" fill="#d6283a" />
          <path
            d="M23 40c2-9 8-16 15-19"
            fill="none"
            stroke="#ffd98a"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M15 41h36c2.2 0 4 2 4 5v2.5c0 2.8-1.8 4.5-4 4.5H15c-2.2 0-4-1.7-4-4.5V46c0-3 1.8-5 4-5z"
            fill="#fff7e9"
            stroke="#e7d7ba"
            strokeWidth="1.5"
          />
          <circle cx="48" cy="14" r="6.2" fill="#fff7e9" stroke="#e7d7ba" strokeWidth="1.5" />
        </>
      );
    case "snowman":
      return (
        <>
          <ellipse cx="32" cy="51" rx="16" ry="10" fill="#f4fbff" stroke="#b9d8ea" strokeWidth="1.5" />
          <circle cx="32" cy="35" r="11" fill="#f4fbff" stroke="#b9d8ea" strokeWidth="1.5" />
          <circle cx="32" cy="19" r="8" fill="#f4fbff" stroke="#b9d8ea" strokeWidth="1.5" />
          <rect x="22" y="9" width="20" height="4" rx="2" fill="#233247" />
          <rect x="25" y="3" width="14" height="8" rx="2" fill="#233247" />
          <path d="M40 17l8 4-8 3z" fill="#f08a2c" />
          <circle cx="29" cy="18" r="1.5" fill="#233247" />
          <circle cx="35" cy="18" r="1.5" fill="#233247" />
          <path d="M25 29c5 3 9 3 14 0l1 4c-6 4-10 4-16 0z" fill="#d6283a" />
          <path d="M39 33l4 6h-4z" fill="#b0182a" />
          <circle cx="32" cy="38" r="1.6" fill="#233247" />
          <circle cx="32" cy="43" r="1.6" fill="#233247" />
          <path d="M23 32l-5-3M41 32l5-3" stroke="#8a5a2b" strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
    case "gift":
      return (
        <>
          <path d="M32 26c-4-11-17-11-17-2 0 5 9 4 17 2z" fill="#f7c65e" />
          <path d="M32 26c4-11 17-11 17-2 0 5-9 4-17 2z" fill="#f7c65e" />
          <rect x="14" y="35" width="36" height="23" rx="3" fill="#c92f38" />
          <rect x="10" y="26" width="44" height="10" rx="3" fill="#e3554d" />
          <rect x="29" y="26" width="6" height="32" fill="#f7c65e" />
          <rect x="14" y="44" width="36" height="4.5" fill="#f7c65e" />
          <circle cx="32" cy="25" r="3.2" fill="#ffe6a3" />
        </>
      );
    case "reindeer":
      return (
        <>
          <path
            d="M22 17c-3-5-7-6-10-4M24 14c-2-6-6-8-10-8M42 17c3-5 7-6 10-4M40 14c2-6 6-8 10-8"
            stroke="#8a5a2b"
            strokeWidth="3.2"
            fill="none"
            strokeLinecap="round"
          />
          <ellipse cx="32" cy="36" rx="14" ry="16" fill="#a86a3d" />
          <ellipse cx="20" cy="28" rx="5.5" ry="4" transform="rotate(-32 20 28)" fill="#a86a3d" />
          <ellipse cx="44" cy="28" rx="5.5" ry="4" transform="rotate(32 44 28)" fill="#a86a3d" />
          <ellipse cx="31" cy="47" rx="11" ry="8.5" fill="#d9a878" />
          <circle cx="32" cy="46" r="4.6" fill="#e3413b" />
          <circle cx="26" cy="34" r="2" fill="#233247" />
          <circle cx="38" cy="34" r="2" fill="#233247" />
          <circle cx="26.7" cy="33.4" r="0.6" fill="#fff" />
          <circle cx="38.7" cy="33.4" r="0.6" fill="#fff" />
        </>
      );
    case "snowflake":
      return (
        <>
          <g stroke="#3b8fc4" strokeWidth="3.2" strokeLinecap="round" fill="none">
            <path d="M32 8v48M11 20l42 24M53 20 11 44" />
            <path d="m32 16-5-5M32 16l5-5M32 48l-5 5M32 48l5 5" />
            <path d="m18 24-1.5-6.5M18 24l-6.5 1.5M46 40l1.5 6.5M46 40l6.5-1.5" />
            <path d="m46 24 1.5-6.5M46 24l6.5 1.5M18 40l-1.5 6.5M18 40l-6.5-1.5" />
          </g>
          <circle cx="32" cy="32" r="4" fill="#e8f6ff" stroke="#3b8fc4" strokeWidth="2.5" />
        </>
      );
    case "candy-cane":
      return (
        <>
          <path
            d="M40 54V26c0-11-9-17-17-15-8 2-11 10-9 17"
            fill="none"
            stroke="#e2cfb2"
            strokeWidth="15"
            strokeLinecap="round"
          />
          <path
            d="M40 54V26c0-11-9-17-17-15-8 2-11 10-9 17"
            fill="none"
            stroke="#fff7e9"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M40 54V26c0-11-9-17-17-15-8 2-11 10-9 17"
            fill="none"
            stroke="#d6283a"
            strokeWidth="12"
            strokeDasharray="5 8"
            strokeLinecap="butt"
          />
        </>
      );
    case "star":
      return (
        <>
          <path
            d="M32 6l5.6 16 17.4.8-13.8 11 4.8 16.7L32 41.4 18 50.5l4.8-16.7L9 22.8 26.4 22z"
            fill="#f7c65e"
            stroke="#d9a441"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M32 14l3.6 10.4 11 .5-8.8 7"
            fill="none"
            stroke="#fff3cf"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.85"
          />
        </>
      );
    case "stocking":
      return (
        <>
          <path
            d="M46 12c4-6 11-5 10 2"
            fill="none"
            stroke="#d8c3a1"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M29 18h18v22c0 5 3 7 8 9 4 2 4 8 0 10-3 2-7 1-11 0l-9-3c-6-2-9-6-9-12V37c0-3 1-5 2-7 1-3 1-7 1-12z"
            fill="#d6283a"
            stroke="#a81c2d"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M55 50c3.5 2 3.5 7 0 9"
            fill="none"
            stroke="#fff7e9"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.6"
          />
          <path
            d="M38 22v8M34.5 24l7 4M41.5 24l-7 4"
            stroke="#ffe6a3"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <rect x="25" y="10" width="26" height="10" rx="5" fill="#fff7e9" stroke="#e2d2b8" strokeWidth="1.5" />
        </>
      );
    case "gingerbread":
      return (
        <>
          <path
            d="M24 29 12 39M40 29l12 10M27 45l-4 10M37 45l4 10"
            stroke="#b97a45"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <circle cx="32" cy="15" r="9" fill="#b97a45" />
          <rect x="23" y="23" width="18" height="23" rx="8" fill="#b97a45" />
          <path d="M32 24l-5-3v6zM32 24l5-3v6z" fill="#1f7447" />
          <circle cx="28.5" cy="14" r="1.6" fill="#3a2413" />
          <circle cx="35.5" cy="14" r="1.6" fill="#3a2413" />
          <path
            d="M28 18.5c2.5 2 5.5 2 8 0"
            fill="none"
            stroke="#fff7e9"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="32" cy="30" r="2" fill="#d6283a" />
          <circle cx="32" cy="36" r="2" fill="#d6283a" />
        </>
      );
    case "wreath":
      return (
        <>
          <circle cx="32" cy="31" r="19" fill="none" stroke="#1f7447" strokeWidth="9" />
          <circle
            cx="32"
            cy="31"
            r="19"
            fill="none"
            stroke="#2f8b57"
            strokeWidth="4"
            strokeDasharray="6 7"
            strokeLinecap="round"
          />
          <circle cx="23" cy="18" r="2.4" fill="#e3413b" />
          <circle cx="43" cy="21" r="2.4" fill="#e3413b" />
          <circle cx="47" cy="38" r="2.4" fill="#e3413b" />
          <circle cx="20" cy="41" r="2.4" fill="#e3413b" />
          <path d="M32 47l-7 4v-8zM32 47l7 4v-8z" fill="#d6283a" />
          <circle cx="32" cy="47" r="2.6" fill="#f7c65e" />
        </>
      );
    case "ornament":
      return (
        <>
          <path
            d="M32 7c1.5-3.5 5.5-3.5 7 0"
            fill="none"
            stroke="#d9a441"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <rect x="27" y="6" width="10" height="8" rx="3" fill="#f7c65e" stroke="#d9a441" strokeWidth="1.2" />
          <circle cx="32" cy="38" r="19" fill="#d6283a" />
          <path d="M14 34c7-7 29-7 36 0" fill="none" stroke="#f7c65e" strokeWidth="4" />
          <path
            d="M32 39l2.1 4.3 4.7.7-3.4 3.3.8 4.7-4.2-2.2-4.2 2.2.8-4.7-3.4-3.3 4.7-.7z"
            fill="#ffe6a3"
          />
          <path
            d="M21 33c1-4.5 4.5-8 8.5-9"
            fill="none"
            stroke="#fff"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.5"
          />
        </>
      );
    case "holly":
      return (
        <>
          <path d="M32 34C25 26 24 15 31 7c0 5 3 8 7 8-1 5 1 9 4 12-3 3-7 5-10 7z" fill="#155c37" />
          <path d="M29 35C21 27 10 26 5 33c5 0 7 3 6 7 5-2 9-1 13 2 2-2 4-5 5-7z" fill="#1f7447" />
          <path d="M35 35c8-8 19-9 24-2-5 0-7 3-6 7-5-2-9-1-13 2-2-2-4-5-5-7z" fill="#2f8b57" />
          <path
            d="M31 31c1-6 2-11 3-16M22 34c-4-1-8-1-11 0M42 34c4-1 8-1 11 0"
            fill="none"
            stroke="#ffe6a3"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.75"
          />
          <circle cx="36" cy="39" r="4" fill="#d6283a" />
          <circle cx="27" cy="41" r="4" fill="#e3413b" />
          <circle cx="35" cy="47" r="3.6" fill="#c92233" />
          <circle cx="34.7" cy="37.6" r="1.1" fill="#fff" opacity="0.7" />
          <circle cx="25.7" cy="39.6" r="1.1" fill="#fff" opacity="0.7" />
        </>
      );
    case "candle":
      return (
        <>
          <circle cx="32" cy="18" r="16" fill="#f7c65e" opacity="0.16" />
          <ellipse cx="32" cy="54" rx="17" ry="5" fill="#d9a441" />
          <rect x="22" y="27" width="20" height="26" rx="5" fill="#fff3cf" stroke="#e2c98f" strokeWidth="1.5" />
          <path d="M22 33c3 3 5 0 7 1v6c-2 2-5 2-7 0z" fill="#ffe6a3" />
          <path d="M42 35c-3 3-5 0-6 1v5c2 2 4 2 6 0z" fill="#ffe6a3" />
          <rect x="31" y="21" width="2" height="7" rx="1" fill="#5a3b1c" />
          <path
            d="M32 8c6 6 7 11 3 15-2.5 2.5-6.5 2-8.5-1-2.5-4 0-9 5.5-14z"
            fill="#f7c65e"
            stroke="#e7a93a"
            strokeWidth="1.2"
          />
          <path d="M32 14c2 3 2.5 5 1 7-1 1-3 1-4 0-1.5-2-1-4 3-7z" fill="#ffb238" />
        </>
      );
    case "mittens":
      return (
        <>
          <g transform="rotate(14 42 36)">
            <path d="M36 37c-5 0-7 4-6 7 1 2 4 3 6 2z" fill="#1f7447" />
            <path d="M36 26h18v18c0 7-4 11-9 11s-9-4-9-11z" fill="#1f7447" />
            <rect x="35" y="20" width="20" height="8" rx="3" fill="#fff7e9" stroke="#e2d2b8" strokeWidth="1.2" />
          </g>
          <path d="M12 38c-5 0-7 4-6 7 1 2 4 3 6 2z" fill="#d6283a" />
          <path d="M12 26h20v18c0 7-4 11-10 11s-10-4-10-11z" fill="#d6283a" />
          <rect x="9" y="20" width="26" height="9" rx="3" fill="#fff7e9" stroke="#e2d2b8" strokeWidth="1.2" />
          <path
            d="M22 35v9M18.5 37.3l7 4.4M25.5 37.3l-7 4.4"
            stroke="#ffe6a3"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </>
      );
    case "drum":
      return (
        <>
          <path d="M15 13l13-4M36 9l13 4" stroke="#b97a45" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="15" cy="13" r="3.2" fill="#ffe6a3" />
          <circle cx="49" cy="13" r="3.2" fill="#ffe6a3" />
          <rect x="14" y="21" width="36" height="26" rx="4" fill="#d6283a" />
          <path
            d="M16 36l8-8 8 8 8-8 8 8"
            fill="none"
            stroke="#fff7e9"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <rect x="12" y="17" width="40" height="8" rx="4" fill="#f7c65e" stroke="#d9a441" strokeWidth="1.5" />
          <rect x="12" y="43" width="40" height="8" rx="4" fill="#f7c65e" stroke="#d9a441" strokeWidth="1.5" />
          <path d="M18 33v8M46 33v8" stroke="#b0182a" strokeWidth="1.6" opacity="0.7" />
          <path d="M30 33v8M34 33v8" stroke="#b0182a" strokeWidth="1.6" opacity="0.7" />
        </>
      );
    case "snow-globe":
      return (
        <>
          <circle cx="32" cy="28" r="20" fill="#e8f6ff" stroke="#9fc9e2" strokeWidth="2" />
          <path d="M18 41c1-11 6-18 14-22 8 4 13 11 14 22-8 5-20 5-28 0z" fill="#2f8b57" />
          <rect x="30" y="36" width="4" height="7" rx="1" fill="#8a5a2b" />
          <path d="M32 21l4.5 8.5h-9z" fill="#1f7447" />
          <path d="M32 27l6.5 10.5h-13z" fill="#155c37" />
          <circle cx="20" cy="22" r="1.8" fill="#fff" />
          <circle cx="43" cy="20" r="1.8" fill="#fff" />
          <circle cx="37" cy="32" r="1.5" fill="#fff" />
          <circle cx="42" cy="37" r="2" fill="#fff" />
          <circle cx="23" cy="34" r="1.5" fill="#fff" />
          <path d="M18 43c8 4 20 4 28 0l6 8c1 2 0 4-2 4H14c-2 0-3-2-2-4z" fill="#8a5a2b" />
          <rect x="15" y="51" width="34" height="7" rx="3" fill="#a86a3d" />
          <path d="M53 14l1.1 2.4 2.6.3-1.9 1.8.5 2.6-2.3-1.2-2.3 1.2.5-2.6-1.9-1.8 2.6-.3z" fill="#f7c65e" />
        </>
      );
    default:
      return null;
  }
}
