"use client";

import { useEffect, useRef } from "react";

type RgbTriplet = [number, number, number];

const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

const BAYER_NORM = new Float32Array(BAYER_4X4.map((v) => (v + 0.5) / 16));
const POW_135_LUT = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  POW_135_LUT[i] = Math.pow(i / 255, 1.35);
}
const POW_140_LUT = new Float32Array(128);
for (let i = 0; i < 128; i++) {
  POW_140_LUT[i] = Math.pow(i / 127, 1.4);
}
const PIXEL_SIZE = 3;
const TIME_SEED = 14.2;
const APPEAR_DURATION = 0.65;

const IS_LITTLE_ENDIAN = (() => {
  const buf = new ArrayBuffer(4);
  new Uint32Array(buf)[0] = 0x11223344;
  return new Uint8Array(buf)[0] === 0x44;
})();

function packRgb([r, g, b]: RgbTriplet): number {
  return IS_LITTLE_ENDIAN
    ? ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0
    : ((r << 24) | (g << 16) | (b << 8) | 255) >>> 0;
}

// Matches --hero-wave-stop-1..5 in app/globals.css for light and dark themes,
// avoiding getComputedStyle() forced style recalculation on mount.
const LIGHT_PALETTE = new Uint32Array([
  packRgb([30, 39, 54]),
  packRgb([19, 54, 103]),
  packRgb([35, 112, 190]),
  packRgb([142, 196, 232]),
  packRgb([216, 118, 82]),
]);

const DARK_PALETTE = new Uint32Array([
  packRgb([28, 42, 66]),
  packRgb([38, 88, 156]),
  packRgb([84, 156, 232]),
  packRgb([184, 224, 250]),
  packRgb([235, 148, 104]),
]);

function readPackedPalette(): Uint32Array {
  return document.documentElement.classList.contains("dark")
    ? DARK_PALETTE
    : LIGHT_PALETTE;
}

function hash1(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function noise1D(x: number): number {
  const i = Math.floor(x);
  const f = smooth(x - i);
  return hash1(i) + (hash1(i + 1) - hash1(i)) * f;
}

function ridge1D(x: number): number {
  const n = 1 - Math.abs(noise1D(x) * 2 - 1);
  return n * n * n;
}

export function HeroFluidDither({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let palette: Uint32Array | null = null;
    let cols = 0;
    let rows = 0;
    let canvasCssWidth = 0;
    let canvasCssLeft = 0;
    let imageData: ImageData | null = null;
    let pixels32: Uint32Array | null = null;

    // Reusable per-column and per-row scratch buffers to avoid per-frame allocations.
    let colEdgeRow = new Float32Array(0);
    let colEdgeRowInv = new Float32Array(0);
    let colSpike = new Float32Array(0);
    let colValley = new Float32Array(0);
    let colScatterInv = new Float32Array(0);
    let colMaxRow = new Int32Array(0);
    let colJitter = new Float32Array(0);
    let colBroadIx = new Int32Array(0);
    let colBroadFx = new Float32Array(0);
    let colFineIx = new Int32Array(0);
    let colFineFx = new Float32Array(0);
    let colXPx = new Float32Array(0);
    let rowBroadIy = new Int32Array(0);
    let rowBroadFy = new Float32Array(0);
    let rowFineIy = new Int32Array(0);
    let rowFineFy = new Float32Array(0);
    let rowNy = new Float32Array(0);
    let rowYPx = new Float32Array(0);

    // Precomputed lattice hash grids (9x6 = 54 entries for broad, 19x10 = 190 for fine)
    // replace >100k inner-loop Math.sin calls with bit-exact identical lookups.
    const broadGrid = new Float32Array(12 * 8);
    const fineGrid = new Float32Array(24 * 14);

    let frameId = 0;
    let pendingPaletteRead = false;
    let visible = true;
    let elapsed = 0;
    let appearElapsed = reducedMotion.matches ? APPEAR_DURATION : 0;
    let lastTimestamp = 0;
    let lastDrawTimestamp = 0;
    let lastDrawDuration = 0;
    let pointerX = -1;
    let pointerStrength = 0;

    const ensureBuffers = (nextCols: number, nextRows: number) => {
      if (colEdgeRow.length !== nextCols) {
        colEdgeRow = new Float32Array(nextCols);
        colEdgeRowInv = new Float32Array(nextCols);
        colSpike = new Float32Array(nextCols);
        colValley = new Float32Array(nextCols);
        colScatterInv = new Float32Array(nextCols);
        colMaxRow = new Int32Array(nextCols);
        colJitter = new Float32Array(nextCols);
        colBroadIx = new Int32Array(nextCols);
        colBroadFx = new Float32Array(nextCols);
        colFineIx = new Int32Array(nextCols);
        colFineFx = new Float32Array(nextCols);
        colXPx = new Float32Array(nextCols);
        const colSpan = Math.max(1, nextCols - 1);
        for (let c = 0; c < nextCols; c++) {
          const nx = c / colSpan;
          colJitter[c] = (noise1D(nx * 14 + 3.7) - 0.5) * 0.22;
          colXPx[c] = (c + 0.5) * PIXEL_SIZE;
        }
      }
      if (rowNy.length !== nextRows) {
        rowBroadIy = new Int32Array(nextRows);
        rowBroadFy = new Float32Array(nextRows);
        rowFineIy = new Int32Array(nextRows);
        rowFineFy = new Float32Array(nextRows);
        rowNy = new Float32Array(nextRows);
        rowYPx = new Float32Array(nextRows);
        const rowSpan = Math.max(1, nextRows - 1);
        for (let r = 0; r < nextRows; r++) {
          rowNy[r] = r / rowSpan;
          rowYPx[r] = (r + 0.5) * PIXEL_SIZE;
        }
      }
    };

    const resizeFromDimensions = (width: number, height: number) => {
      canvasCssWidth = width;
      const nextCols = Math.max(1, Math.ceil(width / PIXEL_SIZE));
      const nextRows = Math.max(1, Math.ceil(height / PIXEL_SIZE));
      if (nextCols === cols && nextRows === rows && imageData) return false;

      cols = nextCols;
      rows = nextRows;
      canvas.width = nextCols;
      canvas.height = nextRows;
      imageData = context.createImageData(nextCols, nextRows);
      pixels32 = new Uint32Array(imageData.data.buffer);
      ensureBuffers(nextCols, nextRows);
      return true;
    };

    const draw = (time: number) => {
      if (cols <= 1 || rows <= 1 || !imageData || !pixels32) return;
      if (!palette || pendingPaletteRead) {
        palette = readPackedPalette();
        pendingPaletteRead = false;
      }

      pixels32.fill(0);

      const t = time + TIME_SEED;
      const colSpan = Math.max(1, cols - 1);
      const rawAppear = Math.max(0, Math.min(1, appearElapsed / APPEAR_DURATION));
      const fullyAppeared = rawAppear >= 1;
      const appearEase = 1 - (1 - rawAppear) * (1 - rawAppear) * (1 - rawAppear);
      const revealFloor = 0.14 + appearEase * 0.86;
      const revealTerm = revealFloor * 1.28;

      const broadXShift = t * 0.048;
      const broadYShift = -t * 0.032;
      const fineXShift = -t * 0.065 + 11.4;
      const fineYShift = t * 0.04;

      const broadXMin = Math.floor(broadXShift);
      const broadYMin = Math.floor(broadYShift);
      const broadW = Math.floor(7.4 + broadXShift) - broadXMin + 2;
      const broadH = Math.floor(3.8 + broadYShift) - broadYMin + 2;
      for (let gy = 0; gy < broadH; gy++) {
        const wy = broadYMin + gy;
        const rowOff = gy * broadW;
        for (let gx = 0; gx < broadW; gx++) {
          broadGrid[rowOff + gx] = hash2(broadXMin + gx, wy);
        }
      }

      const fineXMin = Math.floor(fineXShift);
      const fineYMin = Math.floor(fineYShift);
      const fineW = Math.floor(17.5 + fineXShift) - fineXMin + 2;
      const fineH = Math.floor(8.2 + fineYShift) - fineYMin + 2;
      for (let gy = 0; gy < fineH; gy++) {
        const wy = fineYMin + gy;
        const rowOff = gy * fineW;
        for (let gx = 0; gx < fineW; gx++) {
          fineGrid[rowOff + gx] = hash2(fineXMin + gx, wy);
        }
      }

      let globalMaxRow = 0;
      const hasPointer = pointerStrength > 0.005;
      const tMacro = t * 0.055;
      const tValley = -t * 0.042 + 19.3;
      const tPrimary = t * 0.08 + 4.7;
      const tSharp = -t * 0.1 + 31.2;
      const tGrit = t * 0.13 + 7.1;
      const tLocal = -t * 0.35 + 2.3;

      for (let c = 0; c < cols; c++) {
        const nx = c / colSpan;
        const macro = noise1D(nx * 3.1 + tMacro);
        const valley = Math.pow(noise1D(nx * 5.6 + tValley), 1.75);
        const primarySpike = ridge1D(nx * 8.2 + tPrimary);
        const sharpSpike = ridge1D(nx * 19.4 + tSharp);
        const grit = (noise1D(nx * 44 + tGrit) - 0.5) * 0.095;

        let edgeFrac =
          0.55 +
          (macro - 0.5) * 0.28 -
          valley * 0.29 +
          primarySpike * 0.27 +
          sharpSpike * 0.17 +
          grit;

        let pointerBoost = 0;
        if (hasPointer) {
          const dx = nx - pointerX;
          const influence = Math.exp(-(dx * dx) / 0.018);
          const localSpike = ridge1D(nx * 14 + tLocal);
          edgeFrac += (localSpike - 0.35) * 0.16 * influence * pointerStrength;
          pointerBoost = influence * pointerStrength * 0.25;
        }

        const clamped = edgeFrac < 0.14 ? 0.14 : edgeFrac > 0.94 ? 0.94 : edgeFrac;
        const spike = Math.min(1, primarySpike * 0.85 + sharpSpike * 0.65 + pointerBoost);
        const edgeRow = clamped * rows;
        const scatterRows = 4.5 + spike * 5;
        const maxRow = Math.min(rows - 1, Math.ceil(edgeRow + scatterRows));
        if (maxRow > globalMaxRow) globalMaxRow = maxRow;

        colEdgeRow[c] = edgeRow;
        colEdgeRowInv[c] = 1 / (edgeRow > 1 ? edgeRow : 1);
        colSpike[c] = spike;
        colValley[c] = valley;
        colScatterInv[c] = 1 / scatterRows;
        colMaxRow[c] = maxRow;

        const bx = nx * 7.4 + broadXShift;
        const bix = Math.floor(bx);
        colBroadIx[c] = bix - broadXMin;
        colBroadFx[c] = smooth(bx - bix);

        const fx = nx * 17.5 + fineXShift;
        const fix = Math.floor(fx);
        colFineIx[c] = fix - fineXMin;
        colFineFx[c] = smooth(fx - fix);
      }

      for (let r = 0; r <= globalMaxRow; r++) {
        const ny = rowNy[r];
        const by = ny * 3.8 + broadYShift;
        const biy = Math.floor(by);
        rowBroadIy[r] = (biy - broadYMin) * broadW;
        rowBroadFy[r] = smooth(by - biy);

        const fy = ny * 8.2 + fineYShift;
        const fiy = Math.floor(fy);
        rowFineIy[r] = (fiy - fineYMin) * fineW;
        rowFineFy[r] = smooth(fy - fiy);
      }

      const pal0 = palette[0];
      const pal1 = palette[1];
      const pal2 = palette[2];
      const pal3 = palette[3];
      const pal4 = palette[4];

      for (let r = 0; r <= globalMaxRow; r++) {
        const ny = rowNy[r];
        const yPx = rowYPx[r];
        const inLogoY = yPx < 74;
        const logoDy = inLogoY ? (yPx - 36) / 30 : 0;
        const logoDySq = logoDy * logoDy;
        const topAnchor = ny < 1 / 2.6 ? (1 - ny * 2.6) * 0.24 : 0;
        const bRow0 = rowBroadIy[r];
        const bRow1 = bRow0 + broadW;
        const bFy = rowBroadFy[r];
        const fRow0 = rowFineIy[r];
        const fRow1 = fRow0 + fineW;
        const fFy = rowFineFy[r];
        const bayerRow = (r & 3) * 4;
        const bayerColorRow = ((r + 2) & 3) * 4;
        const pixelRowOffset = r * cols;

        for (let c = 0; c < cols; c++) {
          if (r > colMaxRow[c]) continue;

          let appearMask = 1;
          if (!fullyAppeared) {
            appearMask = (revealTerm - ny * 0.95 + colJitter[c]) * 2.4;
            if (appearMask <= 0) continue;
            if (appearMask > 1) appearMask = 1;
          }

          const bIx = colBroadIx[c];
          const bFx = colBroadFx[c];
          const ba = broadGrid[bRow0 + bIx];
          const bb = broadGrid[bRow0 + bIx + 1];
          const bc = broadGrid[bRow1 + bIx];
          const bd = broadGrid[bRow1 + bIx + 1];
          const voidBroad = ba + (bb - ba) * bFx + (bc - ba) * bFy + (ba - bb - bc + bd) * bFx * bFy;

          const fIx = colFineIx[c];
          const fFx = colFineFx[c];
          const fa = fineGrid[fRow0 + fIx];
          const fb = fineGrid[fRow0 + fIx + 1];
          const fc = fineGrid[fRow1 + fIx];
          const fd = fineGrid[fRow1 + fIx + 1];
          const voidFine = fa + (fb - fa) * fFx + (fc - fa) * fFy + (fa - fb - fc + fd) * fFx * fFy;

          const pocket = voidBroad * 0.66 + voidFine * 0.34;

          let logoCut = 0;
          if (inLogoY) {
            const xPx = colXPx[c];
            if (xPx < 94) {
              const logoDx = (xPx - 46) * (1 / 38);
              const logoDistSq = logoDx * logoDx + logoDySq + (voidFine - 0.5) * 0.28;
              if (logoDistSq < 1.35) {
                const remain = 1 - logoDistSq * (1 / 1.35);
                if (remain > 0) {
                  const idx = remain >= 1 ? 127 : (remain * 127) | 0;
                  logoCut = POW_140_LUT[idx] * 1.15;
                }
              }
            }
          }

          const edgeRow = colEdgeRow[c];
          const spikeStrength = colSpike[c];
          const distBelow = r - edgeRow;
          const bayer = BAYER_NORM[bayerRow + (c & 3)];

          let lit = false;
          let progress = 1;

          if (distBelow <= 0) {
            progress = r * colEdgeRowInv[c];
            if (progress < 0) progress = 0;
            else if (progress > 1) progress = 1;
            const bodyDensity =
              0.26 +
              (1 - progress) * 0.32 +
              spikeStrength * 0.32 * progress -
              colValley[c] * 0.14;
            const spaceCut = pocket < 0.42 ? (0.42 - pocket) * 2.05 : 0;
            const roughGrain = (voidFine - 0.5) * 0.36;
            let rawDensity = bodyDensity + topAnchor + roughGrain - spaceCut - logoCut;
            if (rawDensity < 0) rawDensity = 0;
            else if (rawDensity > 0.95) rawDensity = 0.95;
            lit = rawDensity * appearMask > bayer;
          } else {
            const falloff = 1 - distBelow * colScatterInv[c];
            if (falloff > 0) {
              const rawScatter =
                falloff *
                  falloff *
                  (0.38 + spikeStrength * 0.44) *
                  (0.35 + voidFine * 0.95) -
                logoCut;
              lit = rawScatter > 0 && rawScatter * appearMask > bayer;
            }
          }

          if (!lit) continue;

          const bayerColor = BAYER_NORM[bayerColorRow + ((c + 1) & 3)];
          const accentBase = spikeStrength > 0.36 ? (spikeStrength - 0.36) * 1.45 : 0;
          const accentChance =
            (accentBase > 0 ? accentBase * POW_135_LUT[(progress * 255) | 0] : 0) +
            (distBelow > 0 && spikeStrength > 0.48 ? 0.32 : 0);

          let packedColor: number;
          if (accentChance > bayerColor) {
            packedColor = pal4;
          } else {
            let coolTone =
              progress * 0.68 + (1 - pocket) * 0.22 + (voidBroad - 0.5) * 0.26;
            if (coolTone < 0) coolTone = 0;
            else if (coolTone > 1) coolTone = 1;
            const scaled = coolTone * 3;
            const base = scaled >= 2 ? 2 : scaled | 0;
            const stopIndex = base + (scaled - base > bayerColor ? 1 : 0);
            packedColor =
              stopIndex === 0
                ? pal0
                : stopIndex === 1
                  ? pal1
                  : stopIndex === 2
                    ? pal2
                    : pal3;
          }

          pixels32[pixelRowOffset + c] = packedColor;
        }
      }

      context.putImageData(imageData, 0, 0);
    };

    let ambientTimer = 0;

    const stopLoop = () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
      if (ambientTimer) {
        window.clearTimeout(ambientTimer);
        ambientTimer = 0;
      }
      lastTimestamp = 0;
      lastDrawTimestamp = 0;
    };

    const tick = (timestamp: number) => {
      frameId = 0;
      if (!visible || document.hidden || reducedMotion.matches) {
        lastTimestamp = 0;
        lastDrawTimestamp = 0;
        return;
      }

      const dt = lastTimestamp ? Math.min(0.1, (timestamp - lastTimestamp) / 1000) : 0;
      lastTimestamp = timestamp;
      elapsed += dt;
      if (appearElapsed < APPEAR_DURATION) {
        appearElapsed = Math.min(APPEAR_DURATION, appearElapsed + dt);
      }

      if (pointerX < 0) {
        pointerStrength = Math.max(0, pointerStrength - dt * 1.6);
      } else {
        pointerStrength = Math.min(1, pointerStrength + dt * 2.4);
      }

      const hovering = pointerX >= 0 || pointerStrength > 0.005;
      const appearing = appearElapsed < APPEAR_DURATION;

      // Full 60fps while hovering, ~30fps during the initial 0.65s appear
      // cascade, and timer-paced ~15fps during slow ambient drift so idle
      // pages do not spin a 60fps rAF callback forever.
      const baseInterval = hovering ? 0 : appearing ? 32 : 66;
      const minInterval =
        lastDrawDuration > 10
          ? Math.max(baseInterval, lastDrawDuration * 2.5)
          : baseInterval;
      if (!lastDrawTimestamp || timestamp - lastDrawTimestamp >= minInterval) {
        lastDrawTimestamp = timestamp;
        const t0 = performance.now();
        draw(elapsed);
        lastDrawDuration = performance.now() - t0;
      }

      if (!hovering && !appearing) {
        ambientTimer = window.setTimeout(() => {
          ambientTimer = 0;
          if (visible && !document.hidden && !reducedMotion.matches && !frameId) {
            frameId = window.requestAnimationFrame(tick);
          }
        }, minInterval);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const wakeForHover = () => {
      if (ambientTimer) {
        window.clearTimeout(ambientTimer);
        ambientTimer = 0;
        if (visible && !document.hidden && !reducedMotion.matches && !frameId) {
          frameId = window.requestAnimationFrame(tick);
        }
      }
    };

    const syncPlayback = () => {
      if (reducedMotion.matches) {
        stopLoop();
        pointerStrength = 0;
        appearElapsed = APPEAR_DURATION;
        if (!frameId) {
          frameId = window.requestAnimationFrame(() => {
            frameId = 0;
            draw(elapsed);
          });
        }
        return;
      }
      if (visible && !document.hidden && !frameId && !ambientTimer) {
        lastTimestamp = 0;
        frameId = window.requestAnimationFrame(tick);
      } else if (!visible || document.hidden) {
        stopLoop();
      }
    };

    const handlePointerEnter = () => {
      const rect = canvas.getBoundingClientRect();
      canvasCssLeft = rect.left;
      canvasCssWidth = rect.width;
      wakeForHover();
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (reducedMotion.matches || event.pointerType !== "mouse") return;
      if (canvasCssWidth <= 0) {
        const rect = canvas.getBoundingClientRect();
        canvasCssLeft = rect.left;
        canvasCssWidth = rect.width;
      }
      if (canvasCssWidth <= 0) return;
      pointerX = Math.max(0, Math.min(1, (event.clientX - canvasCssLeft) / canvasCssWidth));
      wakeForHover();
    };

    const resetPointer = () => {
      pointerX = -1;
    };

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width <= 0 || height <= 0) return;
      resizeFromDimensions(width, height);
      if (reducedMotion.matches || !frameId) {
        syncPlayback();
      }
    });
    resizeObserver.observe(canvas);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        syncPlayback();
      },
      { threshold: 0 },
    );
    intersectionObserver.observe(canvas);

    const themeObserver = new MutationObserver(() => {
      pendingPaletteRead = true;
      if (reducedMotion.matches && !frameId) {
        frameId = window.requestAnimationFrame(() => {
          frameId = 0;
          draw(elapsed);
        });
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const handleVisibilityChange = () => {
      syncPlayback();
    };

    const handleMotionChange = () => {
      syncPlayback();
    };

    canvas.addEventListener("pointerenter", handlePointerEnter);
    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerleave", resetPointer);
    canvas.addEventListener("pointercancel", resetPointer);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    reducedMotion.addEventListener("change", handleMotionChange);

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeObserver.disconnect();
      canvas.removeEventListener("pointerenter", handlePointerEnter);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerleave", resetPointer);
      canvas.removeEventListener("pointercancel", resetPointer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      reducedMotion.removeEventListener("change", handleMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
    />
  );
}
