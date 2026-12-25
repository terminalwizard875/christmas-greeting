import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Great_Vibes, Mountains_of_Christmas, Nunito } from "next/font/google";
import "./globals.css";
import "./christmas.css";

const displayFont = Mountains_of_Christmas({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-cw-display",
  display: "swap",
});

const bodyFont = Nunito({
  subsets: ["latin"],
  variable: "--font-cw-body",
  display: "swap",
});

const scriptFont = Great_Vibes({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-cw-script",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Christmas Greeting",
  description:
    "A heartfelt, personalized Christmas greeting with falling snow, holiday music, a countdown to Christmas, and a greeting card you can send to someone you love.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#04130f",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${displayFont.variable} ${bodyFont.variable} ${scriptFont.variable}`}
      suppressHydrationWarning
    >
      <body>
        <div className="cw-root">
          <div className="cw-atmosphere" aria-hidden="true" />
          <div className="cw-stars" aria-hidden="true" />
          <div className="cw-stars cw-stars--twinkle" aria-hidden="true" />
          {children}
        </div>
      </body>
    </html>
  );
}
