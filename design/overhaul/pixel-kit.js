// The tools every pixel art world is painted with: short colour ramps, a
// one-pixel pen, dithered fields, light on sprites and soft glows.
export const W = 427, H = 240, S = 3;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
export const rgb = (h) => h.length === 4 ? [1, 2, 3].map((i) => parseInt(h[i] + h[i], 16)) : [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const R = { // colour ramps, dark to light
  skin: ['#8a4a34', '#c97b52', '#f0b284', '#ffdcae'], red: ['#6e1230', '#a81e38', '#df3a3c', '#ff7a5a'], blue: ['#1c2460', '#2a469c', '#3f78d8', '#7fb8f4'],
  night: ['#14143c', '#232660', '#38408c', '#5a68bc'], hair: ['#3a1e1c', '#5e3426', '#8a5230', '#b87a44'], gold: ['#8a4410', '#d07a1a', '#f8b830', '#fff09a'],
  boot: ['#3a1a20', '#6a3024', '#9c5030', '#c87a48'], cream: ['#8a6a58', '#c8a884', '#f0dcb0', '#fffbe0'], green: ['#0c3430', '#17604a', '#2f9a54', '#7ad468'],
  lime: ['#2a5a28', '#4c9634', '#86cc48', '#d0f47c'], purple: ['#32185a', '#5a2c8c', '#9050c4', '#d08cf0'], bone: ['#6a5a78', '#a89cac', '#e4dcd4', '#ffffff'],
  fire: ['#a81e20', '#ec5a1c', '#ffae2c', '#fff4a0'], dirt: ['#3c1c30', '#6a3238', '#9a5440', '#c8804e'], sand: ['#8a5440', '#c08a54', '#e8c47c', '#fff0b4'],
  cloud: ['#7a9ac0', '#b4d0e0', '#e8f4f4', '#ffffff'], leaf: ['#0e3038', '#164c44', '#287848', '#5cae50'],
};

export const hex = (v) => '#' + v.map((q) => Math.round(q).toString(16).padStart(2, '0')).join('');
export const blend = (a, b, k) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * k)); };
export const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** A tiny pixel pen: shaded balls and boxes from ramps, single pixels, outline. */
export class Pen {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; return this; }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.d[y * this.w + x]; }
  ball(cx, cy, rx, ry, ramp, clip) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, q = u * u + v * v;
      if (q > 1 || (clip && !clip(x, y))) continue;
      const l = (-0.5 * u - 0.62 * v + 0.6 * Math.sqrt(1 - q)) * 0.62 + 0.42 + (bay(x, y) - 0.5) * 0.16;
      this.set(x, y, ramp[Math.max(0, Math.min(3, Math.floor(l * 4)))]);
    }
    return this;
  }
  box(x, y, w, h, ramp) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, ramp[j === 0 ? 3 : j === h - 1 || i === w - 1 ? 1 : 2]); return this; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  line(x0, y0, x1, y1, c, t = 1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) * 2 || 1; for (let i = 0; i <= n; i++) this.rect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), t, t, c); return this; }
  spike(cx, by, w, h, ramp) { for (let j = 0; j < h; j++) { const half = (w / 2) * (1 - j / h); for (let i = -half; i < half; i++) this.set(cx + i, by - j, ramp[i < -half * 0.2 ? 3 : i < half * 0.4 ? 2 : 1]); } return this; }
  /** Catch the low sun on every edge that faces it. */
  rim(c = '#ffe6a0', k = 0.5, dx = 1) { const add = []; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const v = this.get(x, y); if (v && (!this.get(x, y - 1) || !this.get(x + dx, y)) && this.get(x, y + 1)) add.push([x, y, blend(v, c, this.get(x, y - 1) ? k * 0.75 : k)]); } for (const [x, y, v] of add) this.set(x, y, v); return this; }
  /** An outline that takes a dark version of the colour beside it. */
  outline(c) { const add = []; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.get(x, y)) { const n = this.get(x, y + 1) || this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1); if (n) add.push([x, y, blend(n, c, this.get(x, y + 1) ? 0.72 : 0.9)]); } for (const [x, y, v] of add) this.set(x, y, v); return this; }
  bake(white) {
    const c = sheet(this.w, this.h), g = c.getContext('2d'), im = g.createImageData(this.w, this.h);
    this.d.forEach((v, i) => { if (v) { const [r, gg, b] = white ? [255, 255, 255] : rgb(v); im.data.set([r, gg, b, 255], i * 4); } });
    g.putImageData(im, 0, 0); return c;
  }
}

export const INK = '#1c1030';

/** Paint an image from a per-pixel function: value in 0..1 through the palette in flat steps, dithered only where two steps meet (join = how much of a step is join). */
export function field(w, h, pal, fn, join = 1) {
  const c = sheet(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), cs = pal.map(rgb);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = fn(x, y); if (v === null) continue;
    const q = Math.max(0, Math.min(1, v)) * (cs.length - 1), n = Math.floor(q), i = Math.min(cs.length - 1, n + ((q - n - 0.5) / join + 0.5 > 1 - bay(x, y) ? 1 : 0));
    im.data.set([...cs[i], 255], (y * w + x) * 4);
  }
  g.putImageData(im, 0, 0); return c;
}
/** Twice the steps between the same colours. */
export const fine = (pal) => pal.flatMap((c, i) => i ? [blend(pal[i - 1], c, 0.5), c] : [c]);
export const TAU = Math.PI * 2;
export const loop = (x, w, list) => list.reduce((s, [f, a, o]) => s + Math.sin(x / w * TAU * f + o) * a, 0);
export const rnd = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

/** The same sprite under another light: `shade` creeps into the dark parts, `sun` catches the top edge and, if `side` is set, one flank. */
export function relight(c, { sun = [255, 176, 92], shade = [58, 24, 92], mul = [1.06, 0.92, 0.88], deep = 0.27, lit = 0.78, side = 0 } = {}) {
  const o = sheet(c.width, c.height), g = o.getContext('2d'), w = c.width; g.drawImage(c, 0, 0);
  const im = g.getImageData(0, 0, w, c.height), d = im.data, src = d.slice();
  for (let i = 0; i < d.length; i += 4) {
    if (!src[i + 3]) continue;
    const l = (src[i] * 0.3 + src[i + 1] * 0.59 + src[i + 2] * 0.11) / 255, k = (1 - l) * deep, up = i - w * 8, x = i / 4 % w, n = i + side * 8;
    const edge = up < 0 || !src[up + 3] ? 1 : side && (x + side * 2 < 0 || x + side * 2 >= w || !src[n + 3]) ? 0.62 : 0, a = edge * (l > 0.2 ? lit : lit * 0.26);
    for (let q = 0; q < 3; q++) { let v = src[i + q] * mul[q]; v += (shade[q] - v) * k; d[i + q] = v + (sun[q] - v) * a; }
  }
  g.putImageData(im, 0, 0); return o;
}

/** A round pool of light in flat, dithered steps, to be drawn with 'lighter'. */
export function glow(r, col, a = 0.5, squash = 1, steps = 5) {
  const h = Math.round(r * 2 * squash), c = sheet(r * 2, h), g = c.getContext('2d'), im = g.createImageData(r * 2, h), [R0, G0, B0] = rgb(col);
  for (let y = 0; y < h; y++) for (let x = 0; x < r * 2; x++) {
    const v = Math.max(0, 1 - Math.hypot((x + 0.5 - r) / r, (y + 0.5 - h / 2) / (h / 2))) ** 1.7 * steps, n = Math.floor(v) + (v % 1 > bay(x, y) ? 1 : 0);
    if (n) im.data.set([R0, G0, B0, Math.min(255, n / steps * a * 255)], (y * r * 2 + x) * 4);
  }
  g.putImageData(im, 0, 0); return c;
}

/** Copy a pen drawing into a bigger one. */
export function onto(p, w, h, dx, dy) { const o = new Pen(w, h); p.d.forEach((v, i) => { if (v) o.set(i % p.w + dx, Math.floor(i / p.w) + dy, v); }); return o; }
