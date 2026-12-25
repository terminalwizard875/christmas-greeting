"use client";

import { useEffect, useRef } from "react";

interface SnowfallProps {
  enabled?: boolean;
  density?: number;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
  sway: number;
  phase: number;
  alpha: number;
}

export function Snowfall({ enabled = true, density = 1 }: SnowfallProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let flakes: Flake[] = [];
    let raf = 0;

    const makeFlake = (initial: boolean): Flake => {
      const depth = Math.random();
      return {
        x: Math.random() * width,
        y: initial ? Math.random() * height : -12,
        r: 0.7 + depth * 2.5,
        speed: (16 + depth * 46) * (reduced ? 0.35 : 1),
        drift: (Math.random() - 0.5) * 18,
        sway: 0.4 + Math.random() * 1.2,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.32 + depth * 0.55,
      };
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round(Math.min(170, Math.max(46, (width * height) / 15500)) * density * (reduced ? 0.45 : 1));
      flakes = Array.from({ length: target }, () => makeFlake(true));
    };

    const clear = () => {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    };

    if (!enabled) {
      clear();
      return;
    }

    resize();
    window.addEventListener("resize", resize);

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const elapsed = now / 1000;
      ctx.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        flake.y += flake.speed * dt;
        flake.x += (flake.drift + Math.sin(elapsed * flake.sway + flake.phase) * 16) * dt;
        if (flake.y > height + 14) {
          Object.assign(flake, makeFlake(false));
          flake.y = -12;
        }
        if (flake.x < -16) flake.x = width + 14;
        else if (flake.x > width + 16) flake.x = -14;
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 248, 235, ${flake.alpha})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [enabled, density]);

  return <canvas ref={canvasRef} aria-hidden="true" className="cw-snow pointer-events-none fixed inset-0" />;
}
