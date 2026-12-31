"use client";

import { useEffect, useRef } from "react";
import landPolygons from "@/components/landing/footer-earth-land.json";

const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const PIXEL_SIZE = 2;
const ORBIT_DURATION = 32000;

function satelliteOrbit(width: number, height: number, visibleWidth: number): Keyframe[] {
  const radius = width * 0.68;
  const centerY = height + Math.sqrt(radius * radius - width * width / 4);

  return Array.from({ length: 97 }, (_, index) => {
    const angle = index / 96 * Math.PI * 2 - 0.8;
    const depth = Math.cos(angle);
    const x = Math.sin(angle) * Math.min(width, visibleWidth) * 0.34;
    const y = height * (0.27 + Math.sin(angle) * 0.09 - depth * 0.15);
    const horizon = centerY - Math.sqrt(radius * radius - x * x);
    // The far side of the orbit disappears behind the Earth's silhouette.
    const opacity = depth >= 0 ? 1 : Math.max(0, Math.min(1, (horizon - y - 6) / 18));

    return {
      offset: index / 96,
      transform: `translate(-50%, -50%) translate(${x}px, ${y}px) rotate(${-18 + Math.sin(angle) * 14}deg) scale(${0.88 + depth * 0.12})`,
      opacity,
    };
  });
}

function readColor(element: Element, name: string): number[] {
  return getComputedStyle(element).getPropertyValue(name).trim().split(/\s+/).map(Number);
}

export function FooterEarth() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const satelliteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const footer = canvas.closest("footer");
    const context = canvas.getContext("2d");
    const map = document.createElement("canvas");
    map.width = 720;
    map.height = 360;
    const mapContext = map.getContext("2d", { willReadFrequently: true });
    if (!context || !mapContext) {
      console.error("Footer Earth could not create a canvas context.");
      return;
    }

    mapContext.fillStyle = "white";
    for (const polygon of landPolygons) {
      mapContext.beginPath();
      for (const ring of polygon) {
        ring.forEach(([longitude, latitude], index) => {
          const x = ((longitude + 180) / 360) * map.width;
          const y = ((90 - latitude) / 180) * map.height;
          if (index === 0) mapContext.moveTo(x, y);
          else mapContext.lineTo(x, y);
        });
        mapContext.closePath();
      }
      mapContext.fill("evenodd");
    }
    const land = mapContext.getImageData(0, 0, map.width, map.height).data;
    const isLittleEndian = (() => {
      const buf = new ArrayBuffer(4);
      new Uint32Array(buf)[0] = 0x11223344;
      return new Uint8Array(buf)[0] === 0x44;
    })();
    const packColor = ([r, g, b]: number[]) =>
      isLittleEndian
        ? ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0
        : ((r << 24) | (g << 16) | (b << 8) | 255) >>> 0;
    const palette32 = new Uint32Array(
      ["deep", "ocean", "light", "cloud"].map((name) =>
        packColor(readColor(canvas, `--footer-earth-${name}`)),
      ),
    );
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let visible = false;
    let lastFrame = 0;
    let elapsed = 0;
    let orbit: Animation | undefined;
    let imageBuffer: ImageData | null = null;
    let pixels32: Uint32Array | null = null;

    // Precomputed per-visible-sphere-pixel lookup tables, rebuilt only on resize.
    let sphereCount = 0;
    let spPixelIdx = new Int32Array(0);
    let spBaseLon = new Float32Array(0);
    // sin and cos of each wave's fixed phase, so a frame only adds the rotation.
    let spWaves = new Float64Array(0);
    let spSinLat29 = new Float32Array(0);
    let spMapRowOff = new Int32Array(0);
    let spLight = new Float32Array(0);
    let spThreshold = new Float32Array(0);
    let spEdge = new Float32Array(0);

    const buildSphereLut = (width: number, height: number) => {
      const radius = width * 0.68;
      const centerY = height + Math.sqrt(radius * radius - (width * width) / 4);
      const halfWidth = width / 2;
      const maxPixels = width * height;

      const tmpPixelIdx = new Int32Array(maxPixels);
      const tmpBaseLon = new Float32Array(maxPixels);
      const tmpWaves = new Float64Array(maxPixels * 10);
      const tmpSinLat29 = new Float32Array(maxPixels);
      const tmpMapRowOff = new Int32Array(maxPixels);
      const tmpLight = new Float32Array(maxPixels);
      const tmpThreshold = new Float32Array(maxPixels);
      const tmpEdge = new Float32Array(maxPixels);

      let count = 0;
      for (let row = 0; row < height; row++) {
        const y = (centerY - row) / radius;
        const ySq = y * y;
        const ditherRow = (row & 3) * 4;
        const rowPixelOff = row * width;

        for (let column = 0; column < width; column++) {
          const x = (column - halfWidth) / radius;
          const distance = x * x + ySq;
          if (distance >= 1) continue;

          const z = Math.sqrt(1 - distance);
          const latitude = Math.asin(y * 0.66 - z * 0.75);
          const baseLon = Math.atan2(x, y * 0.75 + z * 0.66);
          const mapY = Math.min(
            map.height - 1,
            Math.floor((0.5 - latitude / Math.PI) * map.height),
          );
          const light = Math.max(0, Math.min(1, 0.22 + x * 0.4 + y * 0.06 + z * 0.4));
          const threshold = (DITHER[ditherRow + (column & 3)] + 0.5) / 16;
          const edge = Math.min(1, z * 3.5);

          tmpPixelIdx[count] = rowPixelOff + column;
          tmpBaseLon[count] = baseLon;
          const waves = count * 10;
          const lon = Math.fround(baseLon);
          const cloudA = lon * 14 + Math.fround(Math.sin(latitude * 17) * 1.7);
          const cloudB = lon * 5 + Math.fround(latitude * 36);
          const cloudC = lon * 31 - Math.fround(latitude * 23);
          const cloudD = lon * 71 + Math.fround(latitude * 53);
          const terrain = lon * 24;
          tmpWaves[waves] = Math.sin(cloudA);
          tmpWaves[waves + 1] = Math.cos(cloudA);
          tmpWaves[waves + 2] = Math.sin(cloudB);
          tmpWaves[waves + 3] = Math.cos(cloudB);
          tmpWaves[waves + 4] = Math.sin(cloudC);
          tmpWaves[waves + 5] = Math.cos(cloudC);
          tmpWaves[waves + 6] = Math.sin(cloudD);
          tmpWaves[waves + 7] = Math.cos(cloudD);
          tmpWaves[waves + 8] = Math.sin(terrain);
          tmpWaves[waves + 9] = Math.cos(terrain);
          tmpSinLat29[count] = Math.sin(latitude * 29) * 0.05;
          tmpMapRowOff[count] = mapY * map.width;
          tmpLight[count] = light;
          tmpThreshold[count] = threshold;
          tmpEdge[count] = edge;
          count++;
        }
      }

      sphereCount = count;
      spPixelIdx = tmpPixelIdx.subarray(0, count);
      spBaseLon = tmpBaseLon.subarray(0, count);
      spWaves = tmpWaves.subarray(0, count * 10);
      spSinLat29 = tmpSinLat29.subarray(0, count);
      spMapRowOff = tmpMapRowOff.subarray(0, count);
      spLight = tmpLight.subarray(0, count);
      spThreshold = tmpThreshold.subarray(0, count);
      spEdge = tmpEdge.subarray(0, count);
    };

    const updateOrbit = () => {
      if (!orbit) return;
      if (reducedMotion.matches) {
        orbit.pause();
        orbit.currentTime = 0;
      } else if (visible && !document.hidden) {
        orbit.play();
      } else {
        orbit.pause();
      }
    };

    const INV_TWO_PI = 1 / (Math.PI * 2);
    const mapWidth = map.width;
    const pal0 = palette32[0];
    const pal1 = palette32[1];
    const pal2 = palette32[2];
    const pal3 = palette32[3];

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;
      if (width <= 1 || height <= 1 || !imageBuffer || !pixels32) return;
      pixels32.fill(0);
      const angle = 0.1 + elapsed * 0.000018;
      const sin14 = Math.sin(angle * 14), cos14 = Math.cos(angle * 14);
      const sin5 = Math.sin(angle * 5), cos5 = Math.cos(angle * 5);
      const sin31 = Math.sin(angle * 31), cos31 = Math.cos(angle * 31);
      const sin71 = Math.sin(angle * 71), cos71 = Math.cos(angle * 71);
      const sin24 = Math.sin(angle * 24), cos24 = Math.cos(angle * 24);

      for (let i = 0; i < sphereCount; i++) {
        const longitude = spBaseLon[i] + angle;
        const wrapped = (longitude * INV_TWO_PI + 1.5) % 1;
        const mapX = Math.floor(wrapped * mapWidth);
        const isLand = land[(spMapRowOff[i] + mapX) * 4 + 3] > 0;
        const w = i * 10;
        const clouds =
          spWaves[w] * cos14 + spWaves[w + 1] * sin14 +
          (spWaves[w + 2] * cos5 + spWaves[w + 3] * sin5) * 0.65 +
          (spWaves[w + 4] * cos31 + spWaves[w + 5] * sin31) * 0.3 +
          (spWaves[w + 6] * cos71 + spWaves[w + 7] * sin71) * 0.16;
        const light = spLight[i];
        const terrain = (spWaves[w + 8] * cos24 + spWaves[w + 9] * sin24) * spSinLat29[i];
        const cloudDetail = Math.max(0, Math.min(0.12, (clouds - 0.8) * 0.12));
        const detail = (isLand ? 0.12 + terrain : 0) + cloudDetail;
        const brightness = Math.min(0.99, light * 0.8 + detail);
        const threshold = spThreshold[i];
        if (threshold > spEdge[i] * Math.min(1, 0.48 + brightness * 0.75)) continue;

        const shade = Math.floor(brightness * 3 + threshold);
        const level =
          clouds > 1.5 && light > 0.58
            ? 3
            : isLand
              ? Math.min(2, Math.max(1, shade + 1))
              : Math.min(1, shade);
        pixels32[spPixelIdx[i]] =
          level === 0 ? pal0 : level === 1 ? pal1 : level === 2 ? pal2 : pal3;
      }
      context.putImageData(imageBuffer, 0, 0);
    };

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const nextWidth = Math.max(1, Math.round(bounds.width / PIXEL_SIZE));
      const nextHeight = Math.max(1, Math.round(bounds.height / PIXEL_SIZE));
      if (
        !imageBuffer ||
        canvas.width !== nextWidth ||
        canvas.height !== nextHeight
      ) {
        canvas.width = nextWidth;
        canvas.height = nextHeight;
        imageBuffer = context.createImageData(nextWidth, nextHeight);
        pixels32 = new Uint32Array(imageBuffer.data.buffer);
        buildSphereLut(nextWidth, nextHeight);
      }
      const orbitTime = orbit?.currentTime ?? 0;
      orbit?.cancel();
      orbit = satelliteRef.current?.animate(satelliteOrbit(bounds.width, bounds.height, footer?.clientWidth ?? bounds.width), {
        duration: ORBIT_DURATION,
        iterations: Infinity,
        easing: "linear",
      });
      if (orbit) orbit.currentTime = orbitTime;
      updateOrbit();
      draw();
    };
    const tick = (time: number) => {
      if (!visible || document.hidden || reducedMotion.matches) {
        frame = 0;
        lastFrame = 0;
        return;
      }
      if (time - lastFrame >= 80) {
        if (lastFrame) elapsed += Math.min(time - lastFrame, 100);
        lastFrame = time;
        draw();
      }
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      updateOrbit();
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
      if (visible && !document.hidden && !reducedMotion.matches) frame = requestAnimationFrame(tick);
      else draw();
    };
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    if (footer) resizeObserver.observe(footer);
    intersection.observe(canvas);
    reducedMotion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    resize();

    return () => {
      orbit?.cancel();
      cancelAnimationFrame(frame);
      intersection.disconnect();
      resizeObserver.disconnect();
      reducedMotion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return <>
    <div
      ref={satelliteRef}
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-0 h-9 w-12"
      style={{ transform: "translate(-120px, 12px) rotate(-28deg)" }}
    >
      <svg viewBox="0 0 64 48" className="h-full w-full" fill="none">
        <g stroke="rgb(var(--footer-earth-deep))" strokeWidth="1.4" strokeLinejoin="round">
          <path d="M21 26h23" />
          <path d="m3 19 17-3 3 17-17 3zm38-6 17-3 3 17-17 3z" fill="rgb(var(--footer-earth-ocean))" />
          <path d="m5 21 13-2 2 12-13 2zm38-6 13-2 2 12-13 2z" fill="rgb(var(--footer-earth-light))" />
          <path d="m10 20 2 12m2-13 2 12M6 25l13-2M7 29l13-2m27-13 2 12m2-13 2 12m-9-7 13-2m-12 6 13-2" stroke="rgb(var(--footer-earth-ocean))" strokeWidth="1" />
          <path d="m24 19 10-2 7 7-2 13-11 2-6-7z" fill="var(--muted)" />
          <path d="m24 19 7 7 10-2-7-7z" fill="rgb(var(--footer-earth-cloud))" />
          <path d="m31 26 10-2-2 13-11 2z" fill="rgb(var(--footer-earth-light))" />
          <path d="m31 26-3 13m4-22 1-6" />
          <path d="m26 8 13-2c0 5-3 8-6 8s-6-2-7-6Z" fill="rgb(var(--footer-earth-cloud))" />
          <path d="m33 9 3-6m-1 0h2" strokeLinecap="round" />
        </g>
        <path d="M25 27h2v2h-2zm1 5h2v2h-2zm7-3h2v2h-2zm2 4h2v2h-2z" fill="rgb(var(--footer-earth-ocean))" opacity="0.65" />
      </svg>
    </div>
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="block h-full w-full"
      style={{ imageRendering: "pixelated" }}
    />
    <noscript>
      <svg viewBox="0 0 720 200" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <pattern id="earth-static-dither" width="4" height="4" patternUnits="userSpaceOnUse">
            <rect width="2" height="2" fill="rgb(var(--footer-earth-ocean))" />
            <rect x="2" y="2" width="2" height="2" fill="rgb(var(--footer-earth-light))" />
          </pattern>
        </defs>
        <circle cx="360" cy="532" r="490" fill="url(#earth-static-dither)" />
      </svg>
    </noscript>
  </>;
}
