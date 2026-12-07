import * as THREE from "three";
import { DEPARTMENT_COUNT } from "@/data/departments";

export interface SheetTextureResult {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  letterBounds: {
    textCanvas: HTMLCanvasElement;
    groups: Array<{
      role: 0 | 1 | 2 | 3; // 0: filler, 1: Place, 2: Time, 3: Problem
      x: number;
      y: number;
      w: number;
      h: number;
    }>;
  };
}

interface TextToken {
  text: string;
  role: 0 | 1 | 2 | 3;
}

const TOKENS: TextToken[] = [
  { text: "“My ", role: 0 },
  { text: "crop insurance claim", role: 3 },
  { text: " has been pending for ", role: 0 },
  { text: "45 days", role: 2 },
  { text: " after crop damage in ", role: 0 },
  { text: "Nashik district", role: 1 },
  { text: ".”", role: 0 },
];

/**
 * Generates a procedural cellulose fibre normal map for matte paper (roughness ~0.9).
 */
export function createPaperNormalMap(size = 256): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const heights = new Float32Array(size * size);

  // Deterministic pseudo-random fibre heights
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < size * size; i++) {
    heights[i] = (rand() - 0.5) * 0.6;
  }

  // Add fine directional paper fibres
  for (let f = 0; f < 420; f++) {
    let x = rand() * size;
    let y = rand() * size;
    const angle = rand() * Math.PI * 2;
    const len = 8 + rand() * 22;
    const strength = (rand() - 0.5) * 0.55;
    for (let s = 0; s < len; s++) {
      const ix = ((Math.floor(x) % size) + size) % size;
      const iy = ((Math.floor(y) % size) + size) % size;
      heights[iy * size + ix] += strength;
      x += Math.cos(angle);
      y += Math.sin(angle);
    }
  }

  const strength = 0.85;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;

      const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 4);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Draws a crisp 2048x2894 (3 : 4.24 ratio) canvas texture in Fraunces Variable
 * plus a companion alpha mask canvas of only the complaint body text for exact letter-shape point sampling.
 */
export function createSheetTexture(
  isDark: boolean,
  maxAnisotropy: number,
): SheetTextureResult {
  const width = 2048;
  const height = Math.round(2048 * (4.24 / 3)); // 2894

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  // Paper tone: warm white in light mode, #E4E3EA in dark
  const baseHex = isDark ? "#E4E3EA" : "#FFFDF9";
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient directional shading across the paper face
  const sheetGrad = ctx.createLinearGradient(0, 0, width, height);
  sheetGrad.addColorStop(0, isDark ? "rgba(255, 255, 255, 0.045)" : "rgba(255, 255, 255, 0.45)");
  sheetGrad.addColorStop(0.55, "rgba(0, 0, 0, 0)");
  sheetGrad.addColorStop(1, isDark ? "rgba(12, 18, 12, 0.06)" : "rgba(12, 18, 12, 0.035)");
  ctx.fillStyle = sheetGrad;
  ctx.fillRect(0, 0, width, height);

  // Crisp subtle paper hairline frame
  ctx.strokeStyle = isDark ? "rgba(12, 18, 12, 0.1)" : "rgba(12, 18, 12, 0.06)";
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, width - 24, height - 24);

  // Subtle paper border & horizontal editorial rules
  const ink = "#0C120C";
  const muted = "rgba(12, 18, 12, 0.56)";
  const rule = "rgba(12, 18, 12, 0.14)";
  const red = "#C20114";

  const padX = 164;
  const padTop = 180;
  const padBottom = 180;
  const contentW = width - padX * 2;

  // Faint horizontal paper rules behind body
  ctx.strokeStyle = "rgba(12, 18, 12, 0.045)";
  ctx.lineWidth = 2;
  for (let ry = 460; ry < height - 420; ry += 116) {
    ctx.beginPath();
    ctx.moveTo(padX, ry);
    ctx.lineTo(width - padX, ry);
    ctx.stroke();
  }

  // Top metadata row
  ctx.fillStyle = muted;
  ctx.font = '500 40px "Inter Variable", system-ui, sans-serif';
  ctx.textBaseline = "top";
  ctx.fillText("CITIZEN SUBMISSION", padX, padTop);
  const rightLabel = "PLAIN TEXT";
  const rightW = ctx.measureText(rightLabel).width;
  ctx.fillText(rightLabel, width - padX - rightW, padTop);

  ctx.strokeStyle = rule;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(padX, padTop + 82);
  ctx.lineTo(width - padX, padTop + 82);
  ctx.stroke();

  // Companion mask canvas for letter sampling (black text on transparent)
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = width;
  maskCanvas.height = height;
  const mctx = maskCanvas.getContext("2d")!;

  const fontSize = 114;
  const lineHeight = 160;
  const bodyFont = `450 ${fontSize}px "Fraunces Variable", Georgia, serif`;
  ctx.font = bodyFont;
  mctx.font = bodyFont;
  ctx.textBaseline = "alphabetic";
  mctx.textBaseline = "alphabetic";

  // Word-wrap token spans while preserving exact token roles and glyph bounding boxes
  interface WordSpan {
    word: string;
    role: 0 | 1 | 2 | 3;
  }
  const words: WordSpan[] = [];
  for (const tok of TOKENS) {
    const parts = tok.text.split(/(\s+)/);
    for (const part of parts) {
      if (part.length > 0) {
        words.push({ word: part, role: tok.role });
      }
    }
  }

  let cursorX = padX;
  let cursorY = 740;
  const maxX = padX + contentW;
  const groups: SheetTextureResult["letterBounds"]["groups"] = [];

  for (const span of words) {
    const w = ctx.measureText(span.word).width;
    const isSpace = /^\s+$/.test(span.word);
    if (!isSpace && cursorX > padX && cursorX + w > maxX) {
      cursorX = padX;
      cursorY += lineHeight;
    }
    if (isSpace && cursorX === padX) {
      continue;
    }

    ctx.fillStyle = ink;
    ctx.fillText(span.word, cursorX, cursorY);

    if (!isSpace) {
      // Draw onto mask canvas encoded by role in red channel so sampler knows exact glyph pixels
      const roleColor =
        span.role === 1
          ? "rgb(80, 0, 0)"
          : span.role === 2
            ? "rgb(150, 0, 0)"
            : span.role === 3
              ? "rgb(220, 0, 0)"
              : "rgb(20, 0, 0)";
      mctx.fillStyle = roleColor;
      mctx.fillText(span.word, cursorX, cursorY);

      groups.push({
        role: span.role,
        x: cursorX,
        y: cursorY - fontSize * 0.85,
        w,
        h: fontSize * 1.1,
      });

      if (span.role === 1 || span.role === 2) {
        ctx.strokeStyle = "rgba(194, 1, 20, 0.58)";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cursorX, cursorY + 18);
        ctx.lineTo(cursorX + w, cursorY + 18);
        ctx.stroke();
      }
    }

    cursorX += w;
  }

  // Bottom footer on sheet
  const footerY = height - padBottom - 70;
  ctx.strokeStyle = rule;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(padX, footerY - 36);
  ctx.lineTo(width - padX, footerY - 36);
  ctx.stroke();

  ctx.fillStyle = muted;
  ctx.font = '500 42px "Inter Variable", system-ui, sans-serif';
  ctx.textBaseline = "top";
  ctx.fillText("Routing target", padX, footerY);

  const deptLabel = `Dept. 01 / ${DEPARTMENT_COUNT}`;
  ctx.fillStyle = red;
  const deptW = ctx.measureText(deptLabel).width;
  ctx.fillText(deptLabel, width - padX - deptW, footerY);

  // Thin red progress rule under footer
  ctx.fillStyle = "rgba(12, 18, 12, 0.08)";
  ctx.fillRect(padX, footerY + 66, contentW, 8);
  ctx.fillStyle = red;
  ctx.fillRect(padX, footerY + 66, contentW * 0.72, 8);

  // Soft premultiplied-safe alpha feather along outer 4px edge so tilted 3D edges stay anti-aliased
  ctx.save();
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = "#000000";
  ctx.beginPath();
  ctx.roundRect(4, 4, width - 8, height - 8, 14);
  ctx.fill();
  ctx.restore();

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(maxAnisotropy, 16);
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;

  const normalMap = createPaperNormalMap(256);

  return {
    map,
    normalMap,
    letterBounds: {
      textCanvas: maskCanvas,
      groups,
    },
  };
}
