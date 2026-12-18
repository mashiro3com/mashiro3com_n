// Crops every chibi to a "bust-up" portrait (head to chest) on a square canvas, so all
// characters read at the same large size with the same framing.
//  - finds the figure's solid body (alpha > 200), ignoring faint glows and specks
//  - frames from the head down until the frame is square (head + chest, at most MAX_CROP of the body); anything below simply runs off the canvas edge
//  - scales it so that region fits the canvas (width or height, whichever hits first), centred on the head
// Run: bun run chibi   (originals live in art-src/chibi, output goes to src/assets/chibi)
import sharp from "sharp";
import { readdirSync } from "node:fs";

const SIZE = 800;
// standing figures with arms raised are width-limited and read small; zoom them in (arms may be cropped)
const ZOOM = { "vocaedi-chan-tachie.png": 1.15, "nightcore-chan-tachie.png": 1.2 };
const MIN_CROP = 0.3;    // always frame at least this fraction of the body height (skips stray hair tips)
const MAX_CROP = 0.75;   // never frame deeper than this fraction of the body height
const FILL_W = 0.96;     // how much of the canvas width the upper body should span
const TOP_MARGIN = 0.03; // breathing room above the head

async function measure(file) {
  const { data, info } = await sharp(file).ensureAlpha().extractChannel("alpha").raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const rows = new Uint32Array(h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[y * w + x] > 200) rows[y]++;
  const top = rows.findIndex((v) => v >= 3);
  const bottom = h - 1 - [...rows].reverse().findIndex((v) => v >= 3);
  const bh = bottom - top + 1;
  // grow the frame downward from the head until it is as tall as it is wide (a square bust-up),
  // so thin figures zoom in further than wide ones; stop at MAX_CROP
  let left = w, right = 0, cutoff = top;
  for (let y = top; y <= top + Math.round(bh * MAX_CROP); y++) {
    if (rows[y] < 3) continue;
    for (let x = 0; x < w; x++) if (data[y * w + x] > 200) { if (x < left) left = x; if (x > right) right = x; }
    cutoff = y;
    if (cutoff - top + 1 >= bh * MIN_CROP && cutoff - top + 1 >= right - left + 1) break;
  }
  return { w, h, top, cutoff, left, right, rw: right - left + 1, rh: cutoff - top + 1 };
}

const dir = "art-src/chibi";
for (const f of readdirSync(dir).filter((f) => f.endsWith(".png"))) {
  const m = await measure(`${dir}/${f}`);
  const s = Math.min((SIZE * FILL_W) / m.rw, (SIZE * (1 - TOP_MARGIN)) / m.rh) * (ZOOM[f] ?? 1);

  const sw = Math.round(m.w * s), sh = Math.round(m.h * s);
  const cx = Math.round(((m.left + m.right) / 2) * s);
  const offX = Math.round(SIZE / 2 - cx);
  const offY = Math.round(SIZE * TOP_MARGIN - m.top * s);
  const scaled = await sharp(`${dir}/${f}`).resize(sw, sh).ensureAlpha().toBuffer();

  // sharp can't composite beyond the canvas, so extract only the visible part first
  const x0 = Math.max(0, -offX), y0 = Math.max(0, -offY);
  const x1 = Math.min(sw, SIZE - offX), y1 = Math.min(sh, SIZE - offY);
  const piece = await sharp(scaled).extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 }).toBuffer();
  await sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: piece, left: Math.max(0, offX), top: Math.max(0, offY) }])
    .webp({ quality: 82 })
    .toFile(`src/assets/chibi/${f.replace(".png", ".webp")}`);
  console.log(f.padEnd(28), "scale", s.toFixed(3));
}
