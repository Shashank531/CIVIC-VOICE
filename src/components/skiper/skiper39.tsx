"use client";

import { gsap } from "gsap";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface CrowdCanvasProps {
  src: string;
  rows?: number;
  cols?: number;
  className?: string;
}

interface StageSize {
  width: number;
  height: number;
}

interface Peep {
  image: HTMLImageElement;
  rect: [number, number, number, number];
  width: number;
  height: number;
  centerX: number;
  baseBottomY: number;
  direction: 1 | -1;
  speed: number;
  depthScale: number;
  layerAlpha: number;
  phase: number;
  strideFreq: number;
  stepAmp: number;
  swayAmp: number;
  zOrder: number;
}

const randomRange = (min: number, max: number) =>
  min + Math.random() * (max - min);

export const CrowdCanvas = ({
  src,
  rows = 15,
  cols = 7,
  className,
}: CrowdCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!__HAS_ALL_PEEPS__) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const stage: StageSize = { width: 0, height: 0 };
    const allCells: Array<[number, number, number, number]> = [];
    let crowd: Peep[] = [];
    let isVisible = false;
    let isDocumentVisible = !document.hidden;
    let tickerAttached = false;
    let lastStageW = 0;

    const configurePeep = (
      peep: Peep,
      s: StageSize,
      scatterAcrossWidth: boolean,
    ): Peep => {
      const cellAspect = peep.rect[2] / Math.max(1, peep.rect[3]);

      // Assign one of 3 restrained depth planes (back, mid, front)
      const tier = Math.random();
      const depthScale =
        tier < 0.34
          ? randomRange(0.79, 0.85)
          : tier < 0.72
            ? randomRange(0.87, 0.94)
            : randomRange(0.95, 1.03);

      const baseDrawH = Math.max(
        136,
        Math.min(peep.rect[3] * 0.74, s.height * 0.84),
      );
      peep.height = baseDrawH * depthScale;
      peep.width = peep.height * cellAspect;
      peep.depthScale = depthScale;

      // Subtle parallax tone separation + natural depth staggering along bottom rule
      peep.layerAlpha = depthScale < 0.86 ? 0.86 : depthScale < 0.95 ? 0.94 : 1.0;
      const tierDrop = depthScale < 0.86 ? -6 : depthScale < 0.95 ? 2 : 9;
      peep.baseBottomY = s.height + peep.height * 0.06 + tierDrop;
      peep.zOrder = depthScale * 1000 + Math.random() * 4;

      peep.direction = Math.random() > 0.5 ? 1 : -1;
      // Speed tracks depth naturally: farther citizens stroll slower than foreground walkers
      const depthSpeedMul = depthScale < 0.86 ? 0.74 : depthScale < 0.95 ? 0.92 : 1.08;
      peep.speed = randomRange(19, 36) * depthSpeedMul;

      // Restrained natural stride mechanics locked cleanly to walk speed
      peep.phase = randomRange(0, Math.PI * 2);
      peep.strideFreq = randomRange(0.082, 0.106);
      peep.stepAmp = randomRange(2.2, 4.4) * depthScale;
      peep.swayAmp = randomRange(0.01, 0.022);

      const edgeMargin = peep.width * 0.65 + 14;
      if (scatterAcrossWidth) {
        peep.centerX = randomRange(-edgeMargin, s.width + edgeMargin);
      } else {
        peep.centerX =
          peep.direction === 1 ? -edgeMargin : s.width + edgeMargin;
      }

      return peep;
    };

    const spawnCrowd = (img: HTMLImageElement, s: StageSize) => {
      // Scale active crowd count nicely by viewport width without overcrowding narrow screens
      const targetCount =
        s.width < 520 ? Math.min(allCells.length, 62) : allCells.length;

      // Shuffle indices once cleanly so varied characters populate every depth plane
      const shuffled = [...allCells];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }

      crowd = shuffled.slice(0, targetCount).map((rect) => {
        const peep: Peep = {
          image: img,
          rect,
          width: rect[2],
          height: rect[3],
          centerX: 0,
          baseBottomY: s.height,
          direction: 1,
          speed: 26,
          depthScale: 1,
          layerAlpha: 1,
          phase: 0,
          strideFreq: 0.09,
          stepAmp: 3.2,
          swayAmp: 0.016,
          zOrder: 0,
        };
        return configurePeep(peep, s, true);
      });

      // Deterministic back-to-front painter's order prevents layer pops
      crowd.sort((a, b) => a.zOrder - b.zOrder);
    };

    const drawCrowd = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      for (let i = 0; i < crowd.length; i++) {
        const p = crowd[i];
        // Smooth heel-toe vertical stride curve (no abrupt linear/triangle hop)
        const liftY = reducedMotion
          ? 0
          : (0.5 - 0.5 * Math.cos(p.phase * 2)) * p.stepAmp;
        const sway = reducedMotion ? 0 : Math.sin(p.phase) * p.swayAmp;

        ctx.save();
        ctx.globalAlpha = p.layerAlpha;
        ctx.translate(p.centerX, p.baseBottomY - liftY);
        ctx.rotate(sway * p.direction);
        ctx.scale(p.direction, 1);
        ctx.drawImage(
          p.image,
          p.rect[0],
          p.rect[1],
          p.rect[2],
          p.rect[3],
          -p.width * 0.5,
          -p.height,
          p.width,
          p.height,
        );
        ctx.restore();
      }

      ctx.restore();
    };

    const tick = (_time: number, deltaMs: number) => {
      // Cap dt cleanly so tab resume or background throttle never teleports walkers
      const dt = Math.min(Math.max(deltaMs, 1), 42) / 1000;
      const w = stage.width;

      for (let i = 0; i < crowd.length; i++) {
        const p = crowd[i];
        const dx = p.speed * p.direction * dt;
        p.centerX += dx;
        p.phase += Math.abs(dx) * p.strideFreq;

        const margin = p.width * 0.65 + 16;
        if (p.direction === 1 && p.centerX > w + margin) {
          p.centerX = -margin;
          p.phase = randomRange(0, Math.PI * 2);
        } else if (p.direction === -1 && p.centerX < -margin) {
          p.centerX = w + margin;
          p.phase = randomRange(0, Math.PI * 2);
        }
      }

      drawCrowd();
    };

    const syncPlayback = () => {
      const shouldRun = isVisible && isDocumentVisible && !reducedMotion;
      if (shouldRun && !tickerAttached) {
        gsap.ticker.add(tick);
        tickerAttached = true;
      } else if (!shouldRun && tickerAttached) {
        gsap.ticker.remove(tick);
        tickerAttached = false;
      }
      drawCrowd();
    };

    const resize = (img: HTMLImageElement) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.max(1, canvas.clientWidth);
      const nextH = Math.max(1, canvas.clientHeight);
      stage.width = nextW;
      stage.height = nextH;
      canvas.width = Math.round(nextW * dpr);
      canvas.height = Math.round(nextH * dpr);

      if (allCells.length === 0) return;

      if (crowd.length === 0 || lastStageW === 0) {
        spawnCrowd(img, stage);
      } else {
        // Scale existing walkers proportionally across viewport changes without jarring teleports
        const ratioX = nextW / lastStageW;
        for (let i = 0; i < crowd.length; i++) {
          const p = crowd[i];
          const cellAspect = p.rect[2] / Math.max(1, p.rect[3]);
          const baseDrawH = Math.max(
            136,
            Math.min(p.rect[3] * 0.74, nextH * 0.84),
          );
          p.height = baseDrawH * p.depthScale;
          p.width = p.height * cellAspect;
          const tierDrop =
            p.depthScale < 0.86 ? -6 : p.depthScale < 0.95 ? 2 : 9;
          p.baseBottomY = nextH + p.height * 0.06 + tierDrop;
          p.centerX *= ratioX;
        }
      }

      lastStageW = nextW;
      syncPlayback();
    };

    const img = document.createElement("img");

    const buildCellGrid = () => {
      const { naturalWidth: width, naturalHeight: height } = img;
      const total = rows * cols;
      const rectWidth = width / rows;
      const rectHeight = height / cols;
      allCells.length = 0;

      for (let i = 0; i < total; i++) {
        allCells.push([
          (i % rows) * rectWidth,
          Math.floor(i / rows) * rectHeight,
          rectWidth,
          rectHeight,
        ]);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((entry) => entry.isIntersecting);
        syncPlayback();
      },
      { threshold: 0.01 },
    );

    const onVisibilityChange = () => {
      isDocumentVisible = !document.hidden;
      syncPlayback();
    };

    const handleResize = () => resize(img);

    img.onload = () => {
      buildCellGrid();
      resize(img);
      observer.observe(canvas);
      setLoaded(true);
    };
    img.src = src;

    window.addEventListener("resize", handleResize);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (tickerAttached) {
        gsap.ticker.remove(tick);
      }
    };
  }, [src, rows, cols]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Illustrated citizens walking along the footer baseline"
      className={cn(
        "block h-full w-full transition-opacity duration-500 ease-out",
        loaded ? "opacity-100" : "opacity-0",
        className,
      )}
    />
  );
};

/**
 * Skiper 39 Canvas_Landing_004 — React + Canvas
 * Inspired by and adapted from https://codepen.io/zadvorsky/pen/xxwbBQV
 * illustration by https://www.openpeeps.com/
 * We respect the original creators. This is an inspired rebuild with our own taste and does not claim any ownership.
 * These animations aren’t associated with the codepen.io . They’re independent recreations meant to study interaction design
 *
 * License & Usage:
 * - Free to use and modify in both personal and commercial projects.
 * - Attribution to Skiper UI is required when using the free version.
 * - No attribution required with Skiper UI Pro.
 *
 * Feedback and contributions are welcome.
 *
 * Author: @gurvinder-singh02
 * Website: https://gxuri.me
 * Twitter: https://x.com/gxuri__
 */
