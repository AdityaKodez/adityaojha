/* Redraws each plate painting as SVG brush strokes, so the site ships no
   painting images. It starts from the painting's average colour, then adds
   translucent rotated ellipses one at a time, keeping whichever stroke
   brings the picture closest to the original (random search, then hill
   climbing). The sources in assets/paintings/ never ship; the output is
   public/images/paintings/<id>.svg. Run: node scripts/paint-plates.mjs */

import { writeFileSync } from "node:fs";
import path from "node:path";

import sharp from "sharp";

const ROOT = process.cwd();
const W = 187;
const H = 100;
const STROKES = 700;
const CANDIDATES = 60;
const MUTATIONS = 90;
const ALPHA = 0.55;

const ids = ["winkfold", "trazo", "talvess", "rixel", "aura", "gridly", "zeno", "root"];

function rng(seed) {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Pixels covered by a rotated ellipse, as indexes into the W by H grid. */
function cover(shape) {
  const [cx, cy, rx, ry, angle] = shape;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const reach = Math.max(rx, ry);
  const x0 = Math.max(0, Math.floor(cx - reach));
  const x1 = Math.min(W - 1, Math.ceil(cx + reach));
  const y0 = Math.max(0, Math.floor(cy - reach));
  const y1 = Math.min(H - 1, Math.ceil(cy + reach));
  const pixels = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const u = (dx * cos + dy * sin) / rx;
      const v = (-dx * sin + dy * cos) / ry;
      if (u * u + v * v <= 1) pixels.push(y * W + x);
    }
  }
  return pixels;
}

/* The best colour for a stroke over these pixels, and how much it lowers
   the squared error. */
function score(pixels, target, current) {
  if (pixels.length === 0) return null;
  const color = [0, 0, 0];
  for (const p of pixels) {
    for (let c = 0; c < 3; c++) {
      color[c] += (target[p * 3 + c] - current[p * 3 + c] * (1 - ALPHA)) / ALPHA;
    }
  }
  for (let c = 0; c < 3; c++) {
    color[c] = Math.max(0, Math.min(255, Math.round(color[c] / pixels.length)));
  }
  let gain = 0;
  for (const p of pixels) {
    for (let c = 0; c < 3; c++) {
      const i = p * 3 + c;
      const before = target[i] - current[i];
      const after = target[i] - (current[i] * (1 - ALPHA) + color[c] * ALPHA);
      gain += before * before - after * after;
    }
  }
  return { color, gain };
}

function randomShape(random, size) {
  return [
    random() * W,
    random() * H,
    1 + random() * size,
    1 + random() * size * 0.45,
    random() * Math.PI,
  ];
}

function mutate(shape, random) {
  const next = [...shape];
  const k = Math.floor(random() * 5);
  const jitter = (random() - 0.5) * 2;
  if (k === 0) next[0] = Math.min(W, Math.max(0, next[0] + jitter * 6));
  if (k === 1) next[1] = Math.min(H, Math.max(0, next[1] + jitter * 6));
  if (k === 2) next[2] = Math.max(1, next[2] + jitter * 4);
  if (k === 3) next[3] = Math.max(0.8, next[3] + jitter * 3);
  if (k === 4) next[4] += jitter * 0.4;
  return next;
}

async function paint(id, index) {
  const file = path.join(ROOT, "assets/paintings", `${id}.webp`);
  const { data } = await sharp(file)
    .resize(W, H, { fit: "cover" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const target = Float64Array.from(data);
  const base = [0, 0, 0];
  for (let p = 0; p < W * H; p++) {
    for (let c = 0; c < 3; c++) base[c] += target[p * 3 + c];
  }
  const background = base.map((sum) => Math.round(sum / (W * H)));
  const current = new Float64Array(W * H * 3);
  for (let p = 0; p < W * H; p++) {
    for (let c = 0; c < 3; c++) current[p * 3 + c] = background[c];
  }

  const random = rng(index * 7919 + 17);
  const strokes = [];
  for (let s = 0; s < STROKES; s++) {
    // Broad strokes first, finer ones as the picture fills in.
    const size = 60 * Math.pow(1 - s / STROKES, 1.6) + 5;
    let best = null;
    for (let n = 0; n < CANDIDATES; n++) {
      const shape = randomShape(random, size);
      const result = score(cover(shape), target, current);
      if (result && (!best || result.gain > best.gain)) best = { shape, ...result };
    }
    for (let n = 0; n < MUTATIONS; n++) {
      const shape = mutate(best.shape, random);
      const result = score(cover(shape), target, current);
      if (result && result.gain > best.gain) best = { shape, ...result };
    }
    if (best.gain <= 0) continue;
    for (const p of cover(best.shape)) {
      for (let c = 0; c < 3; c++) {
        const i = p * 3 + c;
        current[i] = current[i] * (1 - ALPHA) + best.color[c] * ALPHA;
      }
    }
    const [cx, cy, rx, ry, angle] = best.shape.map((v, k) =>
      k === 4 ? Math.round(((v * 180) / Math.PI) % 180) : Math.round(v * 10) / 10,
    );
    const hex = best.color.map((v) => v.toString(16).padStart(2, "0")).join("");
    strokes.push(
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${angle} ${cx} ${cy})" fill="#${hex}"/>`,
    );
  }
  const hex = background.map((v) => v.toString(16).padStart(2, "0")).join("");
  // A slight blur softens the stroke edges into paint.
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<filter id="p" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="0.5"/></filter>` +
    `<rect width="${W}" height="${H}" fill="#${hex}"/>` +
    `<g filter="url(#p)" fill-opacity="${ALPHA}">${strokes.join("")}</g></svg>\n`
  );
}

for (const [index, id] of ids.entries()) {
  const svg = await paint(id, index);
  writeFileSync(path.join(ROOT, "public/images/paintings", `${id}.svg`), svg);
  console.log(id, Math.round(svg.length / 1024), "kB");
}
