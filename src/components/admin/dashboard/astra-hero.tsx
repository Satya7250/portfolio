"use client";

import React, { useEffect, useRef, useCallback } from "react";

interface AstraHeroProps {
  className?: string;
  speedMultiplier?: number;
  starDensityScale?: number;
  interactive?: boolean;
}

const STAR_COLORS = [
  { c: [255, 255, 255], w: 38 },
  { c: [214, 235, 255], w: 26 },
  { c: [160, 210, 255], w: 18 },
  { c: [255, 214, 165], w: 10 },
  { c: [255, 175, 105], w: 8 },
];

function pickColor(): [number, number, number] {
  let r = Math.random() * 100;
  for (const e of STAR_COLORS) {
    if (r < e.w) return e.c as [number, number, number];
    r -= e.w;
  }
  return [255, 255, 255];
}

function sampleWeightedT(): number {
  for (let i = 0; i < 15; i++) {
    const t = Math.random();
    const localT = t < 0.5 ? t / 0.5 : (t - 0.5) / 0.5;
    const weight = Math.pow(1 - Math.abs(localT - 0.5) * 2, 1.4) * 0.85 + 0.15;
    if (Math.random() < weight) return t;
  }
  return Math.random();
}

export function AstraHero({
  className = "",
  speedMultiplier = 1.0,
  starDensityScale = 1.0,
  interactive = true,
}: AstraHeroProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -9999, y: -9999, active: false });

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    const context = ctx;

    let animId: number;
    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;
    let time = 0;

    let geo = { cx: 0, cy: 0, r: 0, topX: 0, topY: 0, botX: 0, botY: 0 };
    let particles: Array<{
      t: number;
      speed: number;
      radialOffset: number;
      driftAngle: number;
      driftSpeed: number;
      driftR: number;
      size: number;
      isBloom: boolean;
      color: [number, number, number];
      twinkleSpeed: number;
      twinklePhase: number;
      baseAlpha: number;
    }> = [];

    let bgStars: Array<{ x: number; y: number; r: number; alpha: number; speed: number; phase: number }> = [];
    let grainCanvas: HTMLCanvasElement | null = null;

    function computeGeometry() {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const r = Math.min(width, height) * 0.20;
      geo = {
        cx,
        cy,
        r,
        topX: cx,
        topY: cy - r * 1.05,
        botX: cx,
        botY: cy + r * 1.05,
      };
    }

    function sPathPoint(t: number) {
      const sweep = Math.PI * 1.45;
      if (t < 0.5) {
        const angle = Math.PI * 0.5 + (t / 0.5) * sweep;
        return {
          x: geo.topX + geo.r * Math.cos(angle) * 1.15,
          y: geo.topY + geo.r * Math.sin(angle),
          cxRef: geo.topX,
          cyRef: geo.topY,
        };
      }
      const angle = -Math.PI * 0.5 + ((t - 0.5) / 0.5) * sweep + Math.PI;
      return {
        x: geo.botX - geo.r * Math.cos(angle) * 1.15,
        y: geo.botY - geo.r * Math.sin(angle),
        cxRef: geo.botX,
        cyRef: geo.botY,
      };
    }

    function initParticles() {
      const scale = Math.min(width, height);
      const totalStars = Math.floor(((width * height) / 1300) * starDensityScale);
      particles = Array.from({ length: totalStars }, () => {
        const band = Math.floor(Math.random() * 5);
        const bandOffset = (band / 5 - 0.5) * 0.16;
        const gauss = (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
        const sizeRoll = Math.random();

        return {
          t: sampleWeightedT(),
          speed: (0.00008 + Math.random() * 0.00014) * speedMultiplier,
          radialOffset: bandOffset * scale + gauss * (scale * 0.018),
          driftAngle: Math.random() * Math.PI * 2,
          driftSpeed: 0.01 + Math.random() * 0.02,
          driftR: scale * (0.0015 + Math.random() * 0.0035),
          size: sizeRoll > 0.985 ? 2.8 + Math.random() * 1.8 : sizeRoll > 0.89 ? 1.6 + Math.random() * 1.1 : 0.45 + Math.random() * 0.95,
          isBloom: sizeRoll > 0.89,
          color: pickColor(),
          twinkleSpeed: 0.006 + Math.random() * 0.02,
          twinklePhase: Math.random() * Math.PI * 2,
          baseAlpha: 0.55 + Math.random() * 0.45,
        };
      });

      bgStars = Array.from({ length: Math.floor((width * height) / 11000) }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.1 + 0.25,
        alpha: Math.random() * 0.55 + 0.15,
        speed: Math.random() * 0.012 + 0.003,
        phase: Math.random() * Math.PI * 2,
      }));
    }

    function buildGrain() {
      if (!grainCanvas) grainCanvas = document.createElement("canvas");
      grainCanvas.width = width;
      grainCanvas.height = height;
      const gctx = grainCanvas.getContext("2d");
      if (!gctx) return;
      const imgData = gctx.createImageData(width, height);
      for (let i = 0; i < imgData.data.length; i += 4) {
        const v = Math.random() * 255;
        imgData.data[i] = v;
        imgData.data[i + 1] = v;
        imgData.data[i + 2] = v;
        imgData.data[i + 3] = Math.random() * 9;
      }
      gctx.putImageData(imgData, 0, 0);
    }

    function resize() {
      if (!container || !canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = container.clientWidth || window.innerWidth;
      height = container.clientHeight || window.innerHeight;

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      computeGeometry();
      initParticles();
      buildGrain();
    }

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    function draw() {
      context.globalCompositeOperation = "source-over";
      context.fillStyle = "#04060c";
      context.fillRect(0, 0, width, height);

      // Nebula gradient
      const bgGrad = context.createRadialGradient(geo.cx, geo.cy, 0, geo.cx, geo.cy, Math.min(width, height) * 0.68);
      bgGrad.addColorStop(0, "rgba(18, 28, 54, 0.65)");
      bgGrad.addColorStop(0.45, "rgba(10, 16, 32, 0.3)");
      bgGrad.addColorStop(1, "rgba(4, 6, 12, 0)");
      context.fillStyle = bgGrad;
      context.fillRect(0, 0, width, height);

      // Ambient stars
      for (const s of bgStars) {
        const tw = 0.5 + 0.5 * Math.sin(time * s.speed + s.phase);
        context.beginPath();
        context.fillStyle = `rgba(255, 255, 255, ${s.alpha * tw})`;
        context.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        context.fill();
      }

      // Core blooms
      context.globalCompositeOperation = "lighter";
      for (const pt of [
        { x: geo.topX, y: geo.topY, r: geo.r * 0.95 },
        { x: geo.botX, y: geo.botY, r: geo.r * 0.95 },
      ]) {
        const g = context.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, pt.r);
        g.addColorStop(0, "rgba(255, 250, 242, 0.52)");
        g.addColorStop(0.32, "rgba(175, 205, 255, 0.17)");
        g.addColorStop(0.7, "rgba(100, 150, 255, 0.04)");
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        context.fillStyle = g;
        context.beginPath();
        context.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        context.fill();
      }

      // Flowing star river
      const mouse = mouseRef.current;
      for (const p of particles) {
        p.t = (p.t + p.speed) % 1;
        const base = sPathPoint(p.t);
        const dx = base.x - base.cxRef;
        const dy = base.y - base.cyRef;
        const len = Math.hypot(dx, dy) || 1;

        let x = base.x + (dx / len) * p.radialOffset;
        let y = base.y + (dy / len) * p.radialOffset;

        p.driftAngle += p.driftSpeed;
        x += Math.cos(p.driftAngle) * p.driftR;
        y += Math.sin(p.driftAngle) * p.driftR;

        if (mouse.active) {
          const mdx = x - mouse.x;
          const mdy = y - mouse.y;
          const mdist = Math.hypot(mdx, mdy);
          if (mdist < 140 && mdist > 0) {
            const force = (1 - mdist / 140) * 18;
            x += (mdx / mdist) * force;
            y += (mdy / mdist) * force;
          }
        }

        const prevBase = sPathPoint((p.t - 0.0028 + 1) % 1);
        const pdx = prevBase.x - prevBase.cxRef;
        const pdy = prevBase.y - prevBase.cyRef;
        const plen = Math.hypot(pdx, pdy) || 1;
        const px = prevBase.x + (pdx / plen) * p.radialOffset;
        const py = prevBase.y + (pdy / plen) * p.radialOffset;

        const alpha = p.baseAlpha * (0.6 + 0.4 * (0.5 + 0.5 * Math.sin(time * p.twinkleSpeed + p.twinklePhase)));
        const [r, g, b] = p.color;

        // Motion streak
        const streakLen = 7 + p.speed * 28000;
        const dirLen = Math.hypot(x - px, y - py) || 1;
        const tailX = x - ((x - px) / dirLen) * streakLen;
        const tailY = y - ((y - py) / dirLen) * streakLen;

        const streakGrad = context.createLinearGradient(tailX, tailY, x, y);
        streakGrad.addColorStop(0, `rgba(${r},${g},${b},0)`);
        streakGrad.addColorStop(1, `rgba(${r},${g},${b},${alpha * 0.75})`);
        context.strokeStyle = streakGrad;
        context.lineWidth = Math.max(0.4, p.size * 0.55);
        context.beginPath();
        context.moveTo(tailX, tailY);
        context.lineTo(x, y);
        context.stroke();

        // Bloom Halo
        if (p.isBloom) {
          const glowR = p.size * 6.5;
          const glow = context.createRadialGradient(x, y, 0, x, y, glowR);
          glow.addColorStop(0, `rgba(${r},${g},${b},${alpha * 0.58})`);
          glow.addColorStop(0.4, `rgba(${r},${g},${b},${alpha * 0.18})`);
          glow.addColorStop(1, "rgba(0, 0, 0, 0)");
          context.fillStyle = glow;
          context.beginPath();
          context.arc(x, y, glowR, 0, Math.PI * 2);
          context.fill();
        }

        context.beginPath();
        context.fillStyle = `rgba(${r},${g},${b},${alpha})`;
        context.arc(x, y, p.size, 0, Math.PI * 2);
        context.fill();
      }

      // Grain & Vignette
      context.globalCompositeOperation = "source-over";
      if (grainCanvas) context.drawImage(grainCanvas, 0, 0);

      const vg = context.createRadialGradient(geo.cx, geo.cy, Math.min(width, height) * 0.32, geo.cx, geo.cy, Math.max(width, height) * 0.78);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, "rgba(4,6,12,0.42)");
      context.fillStyle = vg;
      context.fillRect(0, 0, width, height);

      time += 16;
      animId = requestAnimationFrame(draw);
    }

    draw();

    return () => {
      observer.disconnect();
      cancelAnimationFrame(animId);
    };
  }, [speedMultiplier, starDensityScale]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    };
  }, [interactive]);

  const handlePointerLeave = useCallback(() => {
    mouseRef.current.active = false;
  }, []);

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative w-full h-full min-h-[calc(100vh-140px)] overflow-hidden select-none bg-[#04060c] rounded-2xl border border-sky-500/20 shadow-[0_0_50px_rgba(0,180,255,0.06)] ${className}`}
    >
      <canvas ref={canvasRef} className="block absolute inset-0 w-full h-full pointer-events-none" />

      {/* Top Single-Line Greeting */}
      <div className="pointer-events-none absolute top-0 inset-x-0 z-10 flex items-center justify-between p-6 sm:p-8">
        <div className="inline-flex items-center gap-2.5 rounded-full border border-sky-400/20 bg-sky-950/30 px-4 py-1.5 backdrop-blur-md shadow-[0_0_20px_rgba(56,189,248,0.12)]">
          <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_#00f0ff]" />
          <span className="text-sm font-light tracking-wide text-slate-200">
            Hey <span className="font-semibold text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-sky-100 to-amber-200">Satya</span>, Welcome back
          </span>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-slate-500">
          <span>REALTIME STREAM</span>
        </div>
      </div>
    </div>
  );
}

export default AstraHero;
