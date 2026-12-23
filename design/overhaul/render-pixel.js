// Direction 1: 16-Bit Sunset. Everything is drawn into a 427x240 buffer, one
// pixel at a time, from short colour ramps, then scaled up with hard edges.
import { PLATFORMS, PITS, WORLD_W, SHORE_X, FLOOR } from './sim.js';

const W = 427, H = 240, S = 3;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const rgb = (h) => h.length === 4 ? [1, 2, 3].map((i) => parseInt(h[i] + h[i], 16)) : [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const R = { // colour ramps, dark to light
  skin: ['#8a4a34', '#c97b52', '#f0b284', '#ffdcae'], red: ['#6e1230', '#a81e38', '#df3a3c', '#ff7a5a'], blue: ['#1c2460', '#2a469c', '#3f78d8', '#7fb8f4'],
  night: ['#14143c', '#232660', '#38408c', '#5a68bc'], hair: ['#3a1e1c', '#5e3426', '#8a5230', '#b87a44'], gold: ['#8a4410', '#d07a1a', '#f8b830', '#fff09a'],
  boot: ['#3a1a20', '#6a3024', '#9c5030', '#c87a48'], cream: ['#8a6a58', '#c8a884', '#f0dcb0', '#fffbe0'], green: ['#0c3430', '#17604a', '#2f9a54', '#7ad468'],
  lime: ['#2a5a28', '#4c9634', '#86cc48', '#d0f47c'], purple: ['#32185a', '#5a2c8c', '#9050c4', '#d08cf0'], bone: ['#6a5a78', '#a89cac', '#e4dcd4', '#ffffff'],
  fire: ['#a81e20', '#ec5a1c', '#ffae2c', '#fff4a0'], dirt: ['#3c1c30', '#6a3238', '#9a5440', '#c8804e'], sand: ['#8a5440', '#c08a54', '#e8c47c', '#fff0b4'],
  cloud: ['#7a9ac0', '#b4d0e0', '#e8f4f4', '#ffffff'], leaf: ['#0e3038', '#164c44', '#287848', '#5cae50'],
};

const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** A tiny pixel pen: shaded balls and boxes from ramps, single pixels, outline. */
class Pen {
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
  outline(c) { const add = []; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.get(x, y) && (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))) add.push([x, y]); for (const [x, y] of add) this.set(x, y, c); return this; }
  bake(white) {
    const c = sheet(this.w, this.h), g = c.getContext('2d'), im = g.createImageData(this.w, this.h);
    this.d.forEach((v, i) => { if (v) { const [r, gg, b] = white ? [255, 255, 255] : rgb(v); im.data.set([r, gg, b, 255], i * 4); } });
    g.putImageData(im, 0, 0); return c;
  }
}

const INK = '#1c1030';

function kid(who, pose) {
  const p = new Pen(28, 32), tom = who === 'tom';
  const shirt = tom ? R.blue : R.night, bob = pose === 1 || pose === 3 ? -1 : 0;
  const legs = [[[-4, 0], [2, 0]], [[-7, -1], [5, 0]], [[-2, 0], [0, -2]], [[5, -1], [-7, 0]], [[-6, -3], [4, 0]]][pose];
  const cx = 14, y0 = 31 + bob;
  // scarf tails, back leg, front leg
  const sc = tom ? R.gold : R.blue;
  const fl = [0, 1, 0, -1, 3][pose];
  p.line(9, y0 - 12, 3, y0 - 12 - fl, sc[2], 2).line(9, y0 - 10, 4, y0 - 9 - fl, sc[1], 2);
  for (const [dx, dy] of legs) { p.rect(cx + dx, 26 + dy, 4, 3, tom ? '#1c2460' : '#3a3a58'); p.ball(cx + dx + 2.5, 29.5 + dy, 3.6, 2.4, R.boot, (x, y) => y < 31 + dy); }
  p.ball(cx, y0 - 8, 6, 5.5, shirt);
  if (!tom) for (const [x, y] of [[-3, -9], [1, -7], [3, -11], [-1, -5]]) p.set(cx + x, y0 + y, '#ffe27a');
  else p.rect(cx - 2, y0 - 8, 5, 1, '#e8f1ff').rect(cx - 1, y0 - 7, 3, 2, '#e8f1ff');
  p.rect(cx - 5, y0 - 13, 10, 2, sc[2]).rect(cx - 5, y0 - 12, 10, 1, sc[1]);
  const arm = [[0, 0], [3, -1], [0, 0], [-3, 0], [2, -7]][pose];
  p.ball(cx + 2 + arm[0], y0 - 6 + arm[1], 2.6, 2.6, R.skin);
  if (pose === 4) p.ball(cx - 7, y0 - 11, 2.4, 2.4, R.skin);
  // head
  const hy = y0 - 19;
  p.ball(cx, hy, 8, 7, R.skin).ball(cx - 6, hy + 1, 2, 2, R.skin);
  if (tom) {
    p.ball(cx - 1, hy - 3, 8.6, 6, R.red, (x, y) => y < hy - 1);
    p.rect(cx + 1, hy - 2, 11, 2, R.red[1]).rect(cx + 2, hy - 2, 9, 1, R.red[2]);
    p.rect(cx + 1, hy - 7, 3, 1, '#fff').rect(cx + 2, hy - 6, 1, 3, '#fff').rect(cx - 8, hy, 3, 3, R.hair[1]);
  } else {
    p.ball(cx - 1, hy - 3, 9, 6.4, R.hair, (x, y) => y < hy - 1 || x < cx - 5);
    p.spike(cx + 5, hy - 1, 5, 5, R.hair).spike(cx - 5, hy - 8, 5, 4, R.hair).spike(cx + 1, hy - 8, 5, 4, R.hair);
    p.rect(cx - 2, hy - 1, 3, 1, R.hair[1]).rect(cx + 4, hy - 1, 3, 1, R.hair[1]);
  }
  for (const ex of [1, 5]) { p.rect(cx + ex, hy, 2, 4, '#fff'); p.rect(cx + ex + 1, hy + 1, 1, 3, tom ? '#241838' : '#2f7fd4'); }
  p.set(cx + 7, hy + 3, R.skin[1]); p.rect(cx + 2, hy + 5, 4, 1, pose === 4 ? '#6e1230' : R.skin[0]);
  if (pose === 4) p.rect(cx + 3, hy + 5, 2, 2, '#6e1230');
  return p.outline(INK);
}
function mushroom(f) {
  const p = new Pen(26, 24);
  p.ball(8 + f, 21, 4, 2.6, R.boot).ball(18 - f, 21, 4, 2.6, R.boot);
  p.ball(13, 16, 6, 6, R.cream).ball(13, 9, 11.5, 8, R.red, (x, y) => y < 13);
  p.rect(3, 12, 20, 1, R.red[0]);
  p.ball(13, 5, 3.4, 2.6, R.cream).ball(5, 9, 2, 2.4, R.cream).ball(21, 9, 2, 2.4, R.cream);
  p.rect(9, 15, 2, 4, INK).rect(15, 15, 2, 4, INK).line(8, 13, 11, 15, INK).line(17, 13, 14, 15, INK).rect(12, 20, 3, 1, INK);
  return p.outline(INK);
}
function turtle(f) {
  const p = new Pen(34, 24);
  p.ball(9 + f, 20, 4, 3, R.lime).ball(21 - f, 20, 4, 3, R.lime).ball(28, 12 + f * 0.5, 5, 5, R.lime);
  p.ball(15, 13, 12, 9.5, R.green, (x, y) => y < 18).rect(3, 17, 24, 2, R.sand[2]).rect(4, 19, 22, 1, R.sand[0]);
  for (const [x, y] of [[9, 9], [16, 7], [22, 11], [13, 13], [6, 14], [20, 15]]) p.rect(x, y, 4, 2, R.green[3]).rect(x, y + 2, 4, 1, R.green[0]);
  p.rect(29, 9, 3, 3, '#fff').rect(30, 10, 2, 2, INK).line(28, 7, 32, 9, INK).line(30, 14, 33, 14, INK).set(31, 15, '#fff');
  return p.outline(INK);
}
function skeleton(f) {
  const p = new Pen(26, 30), b = R.bone;
  p.line(11, 21, 9 - f * 2, 28, b[2], 2).line(14, 21, 16 + f * 2, 28, b[1], 2).rect(8 - f * 2, 28, 4, 1, b[3]).rect(15 + f * 2, 28, 4, 1, b[3]);
  p.rect(12, 13, 2, 8, b[2]); for (const y of [14, 16, 18]) p.rect(8, y, 10, 1, b[y === 18 ? 1 : 3]);
  p.rect(9, 20, 8, 2, b[2]).line(8, 14, 4 - f, 19, b[2], 2).line(17, 14, 21 + f, 17, b[2], 2);
  p.line(21 + f, 11, 24, 15, b[3], 2).line(24, 15, 21 + f, 19, b[2], 2);
  p.ball(13, 7, 7.4, 6.4, b).rect(9, 11, 8, 3, b[2]).rect(10, 12, 1, 2, INK).rect(12, 12, 1, 2, INK).rect(14, 12, 1, 2, INK);
  p.rect(8, 6, 4, 4, INK).rect(14, 6, 4, 4, INK).set(10, 8, '#ff5a4a'); p.set(16, 8, '#ff5a4a');
  return p.outline(INK);
}
function fireFoe(f) {
  const p = new Pen(26, 30);
  p.ball(13, 20, 9.5, 9, R.fire).spike(12 + f, 14, 13, 13, R.fire).spike(6 - f, 16, 7, 9, R.fire).spike(20 + f, 16, 7, 8, R.fire);
  p.ball(13, 22, 6, 5.5, ['#ffae2c', '#ffd050', '#fff4a0', '#ffffff']);
  p.rect(9, 18, 2, 4, INK).rect(15, 18, 2, 4, INK).line(7, 15, 11, 17, INK).line(18, 15, 14, 17, INK).rect(11, 24, 5, 2, '#a81e20');
  return p.outline('#5a1024');
}
function spider(f) {
  const p = new Pen(32, 20);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = 16 + s * (9 + i * 1.5), y = 5 + i * 3 + (i % 2 ? f : -f); p.line(16 + s * 5, 10, x, y, R.purple[1]).line(x, y, x + s * 3, y + 6, R.purple[1]); }
  p.ball(16, 10, 8, 7.5, R.purple); p.rect(13, 5, 2, 2, R.purple[3]);
  for (const [x, y] of [[12, 10], [18, 10]]) p.rect(x, y, 3, 3, '#ffe27a').rect(x + 1, y + 1, 1, 2, INK); p.set(14, 8, '#ff5a4a'); p.set(18, 8, '#ff5a4a');
  p.set(15, 15, '#fff'); p.set(17, 15, '#fff');
  return p.outline(INK);
}
function butterfly(f) {
  const p = new Pen(36, 28), k = [1, 0.62, 0.3][f];
  for (const s of [-1, 1]) {
    p.ball(18 + s * 9 * k, 9, 8 * k + 1, 7.5, s < 0 ? R.purple : R.purple).ball(18 + s * 7 * k, 19, 6 * k + 1, 6, R.blue);
    p.ball(18 + s * 10 * k, 9, 3.4 * k + 0.5, 3.4, R.gold).ball(18 + s * 7.5 * k, 19, 2.4 * k + 0.5, 2.4, R.cream);
  }
  p.rect(17, 7, 3, 15, '#3a1e1c').rect(17, 5, 3, 4, '#5e3426').line(17, 5, 14, 1, INK).line(19, 5, 22, 1, INK).set(17, 6, '#fff'); p.set(19, 6, '#fff');
  return p.outline(INK);
}
function shellcracker(mouth, step) {
  const p = new Pen(86, 66);
  p.spike(6, 52, 10, 8, R.lime);
  for (const [x, s] of [[24, step], [54, -step]]) { p.ball(x + s * 2, 58, 10, 7, R.lime, (a, y) => y < 64); for (let i = -1; i < 2; i++) p.spike(x + s * 2 + 2 + i * 5, 63, 4, 4, R.cream); }
  p.ball(36, 38, 32, 25, R.green, (x, y) => y < 52);
  for (const [x, y, r] of [[36, 24, 9], [18, 32, 8], [54, 30, 8], [28, 42, 9], [47, 44, 8], [11, 44, 6]]) p.ball(x, y, r, r * 0.72, [R.green[0], R.green[2], R.green[3], '#c0f090']);
  for (let x = 6; x < 66; x++) for (let y = 49; y < 54; y++) if (Math.abs(x - 36) < 31 - (y - 49)) p.set(x, y, R.sand[y === 49 ? 3 : y < 52 ? 2 : 1]);
  for (const [x, y, w, h] of [[36, 17, 11, 15], [18, 24, 10, 13], [54, 22, 10, 13], [8, 38, 8, 9]]) p.spike(x, y, w, h, R.cream);
  // head
  p.ball(64, 32 , 8, 9, R.lime).ball(69, 28, 13, 12, R.lime);
  if (mouth) { p.ball(76, 38, 9, 6, R.lime).rect(69, 31, 15, 7, '#5a0c24').rect(72, 35, 10, 3, '#ff7a5a').spike(72, 37, 3, 3, R.cream).spike(79, 37, 3, 3, R.cream); p.ball(78, 28, 8, 4, R.gold); for (const x of [73, 80]) p.rect(x, 31, 2, 3, '#fff'); }
  else { p.ball(77, 32, 9, 6, R.gold).line(69, 34, 84, 35, R.gold[0]).rect(73, 35, 2, 3, '#fff').rect(79, 35, 2, 3, '#fff'); }
  p.set(82, 29, INK);
  p.rect(66, 20, 6, 7, '#fff').rect(69, 22, 3, 4, '#df1a3c').rect(70, 23, 1, 2, INK).rect(76, 21, 5, 6, '#fff').rect(78, 23, 3, 3, '#df1a3c').rect(79, 24, 1, 1, INK);
  p.line(63, 17, 72, 21, R.green[0], 2).line(82, 18, 76, 21, R.green[0], 2);
  return p.outline(INK);
}
function palm(h) {
  const p = new Pen(70, h + 26);
  for (let i = 0; i < h; i++) { const x = 34 + Math.sin(i / h * 1.5) * 9 - 4; p.rect(Math.round(x), h + 25 - i, 5, 1, i % 5 === 0 ? R.dirt[1] : R.dirt[2]).set(Math.round(x), h + 25 - i, R.dirt[3]); }
  const tx = 40, ty = 24;
  for (const [dx, dy] of [[-28, 8], [-22, -6], [24, -7], [28, 7], [-14, 18], [16, 17], [2, -14]]) for (let i = 0; i <= 26; i++) { const t = i / 26, x = tx + dx * t, y = ty + dy * t - Math.sin(t * 3) * 7; p.rect(x, y, 1, Math.max(1, 5 * Math.sin(t * 3.1)), i % 3 ? R.leaf[2] : R.leaf[1]).set(x, y, R.leaf[3]); }
  p.ball(38, 26, 3, 3, R.boot).ball(43, 27, 3, 3, R.boot);
  return p.outline('#0e1c30').bake();
}

/** Paint an image from a per-pixel function: value in 0..1 through a dithered palette. */
function field(w, h, pal, fn) {
  const c = sheet(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), cs = pal.map(rgb);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = fn(x, y); if (v === null) continue;
    const i = Math.max(0, Math.min(cs.length - 1, Math.floor(v * (cs.length - 1) + bay(x, y))));
    im.data.set([...cs[i], 255], (y * w + x) * 4);
  }
  g.putImageData(im, 0, 0); return c;
}
const TAU = Math.PI * 2;
const loop = (x, w, list) => list.reduce((s, [f, a, o]) => s + Math.sin(x / w * TAU * f + o) * a, 0);
const rnd = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export class PixelRenderer {
  constructor(canvas) {
    this.cv = canvas; canvas.width = W; canvas.height = H;
    this.g = canvas.getContext('2d'); this.g.imageSmoothingEnabled = false;
    this.parts = [];
    this.build();
  }

  build() {
    const both = (pen) => { const n = pen.bake(), w = pen.bake(true); n.white = w; return n; };
    this.kids = { tom: [0, 1, 2, 3, 4].map((i) => both(kid('tom', i))), henry: [0, 1, 2, 3, 4].map((i) => both(kid('henry', i))) };
    this.foes = { mushroom: [0, 2].map((f) => both(mushroom(f))), turtle: [0, 2].map((f) => both(turtle(f))), skeleton: [0, 1].map((f) => both(skeleton(f))), fireFoe: [-1, 1].map((f) => both(fireFoe(f))), spider: [0, 1].map((f) => both(spider(f))), butterfly: [0, 1, 2].map((f) => both(butterfly(f))) };
    this.boss = [0, 1].map((m) => [-1, 0, 1].map((s) => both(shellcracker(m, s))));
    this.coin = [5, 3.6, 1.6, 3.6].map((r) => new Pen(14, 16).ball(7, 8, r, 6, R.gold).rect(7 - (r > 3 ? 1 : 0), 5, r > 3 ? 2 : 1, 6, R.gold[1]).outline('#5a2410').bake());
    const block = (used) => { const p = new Pen(20, 20), r = used ? R.boot : R.gold; p.rect(1, 1, 18, 18, r[2]).rect(1, 1, 18, 2, r[3]).rect(1, 1, 2, 18, r[3]).rect(1, 17, 18, 2, r[1]).rect(17, 1, 2, 18, r[1]); for (const [x, y] of [[4, 4], [15, 4], [4, 15], [15, 15]]) p.set(x, y, r[0]); if (!used) { p.rect(7, 5, 6, 2, r[0]).rect(11, 6, 2, 4, r[0]).rect(9, 9, 2, 3, r[0]).rect(9, 14, 2, 2, r[0]).rect(6, 4, 6, 1, '#fff').rect(6, 5, 1, 2, '#fff'); } return p.outline('#4a1c18').bake(); };
    this.block = [block(false), block(true)];
    const it = (f) => { const p = new Pen(20, 18); f(p); return p.outline(INK).bake(); };
    this.item = { cloud: it((p) => p.ball(6, 11, 5, 4.5, R.cloud).ball(14, 11, 5, 4.5, R.cloud).ball(10, 8, 6, 6, R.cloud).rect(8, 8, 1, 3, INK).rect(12, 8, 1, 3, INK)), fireball: it((p) => p.ball(10, 10, 6.5, 6.5, R.fire).spike(9, 6, 6, 6, R.fire).ball(10, 11, 3, 3, ['#ffae2c', '#ffd050', '#fff4a0', '#fff'])) };
    this.fire = [0, 1].map((f) => new Pen(16, 16).ball(8, 8, 6 + f, 7 - f, R.fire).ball(9, 8, 3, 3, ['#ffd050', '#fff4a0', '#fff', '#fff']).bake());

    // Two skies: the hills at golden hour, the shore as the light goes.
    const sky = (pal, sx, sy, glow) => field(W, H, pal, (x, y) => { const d = Math.hypot(x - sx, (y - sy) * 1.3); return Math.min(1, Math.pow(Math.max(0, y / 172), 1.25) * 0.86 + Math.max(0, 1 - d / glow) * 0.42); });
    const day = ['#123a5e', '#1c5474', '#2f7c8c', '#5ba69a', '#a8cca0', '#f0dc92', '#ffc468', '#ffa054', '#ffe9a8'];
    const dusk = ['#1a1440', '#30205e', '#5a2c70', '#94386e', '#d0505c', '#f47c4c', '#ffb050', '#ffdc7c', '#fff2b8'];
    this.sky = [sky(day, 292, 128, 150), sky(dusk, 220, 142, 170)];
    this.sun = [new Pen(64, 64).ball(32, 32, 27, 27, ['#ffd872', '#ffe690', '#fff4b8', '#fffce0']).bake(), field(80, 80, ['#ff7a48', '#ffa850', '#ffe07c', '#fff6c0'], (x, y) => (Math.hypot(x - 40, y - 40) > 36 || (y > 42 && (y - 42) % 7 < (y - 40) / 9) ? null : 1 - y / 80))];
    const LW = 640;
    const mtn = (pal, base, amp, seed, snow) => field(LW, H, pal, (x, y) => {
      let top = base; for (let i = 0; i < 9; i++) { const cx = rnd(seed + i) * LW, a = amp * (0.5 + rnd(seed + i + 40) * 0.7); let d = Math.abs(x - cx); d = Math.min(d, LW - d); top = Math.min(top, base - a + d * (0.62 + rnd(seed + i + 9) * 0.3) + rnd(Math.floor(x / 3) + seed) * 2); }
      if (y < top) return null;
      let near = 1e9, cx = 0; for (let i = 0; i < 9; i++) { const c = rnd(seed + i) * LW; let d = x - c; if (d > LW / 2) d -= LW; if (d < -LW / 2) d += LW; const h = base - amp * (0.5 + rnd(seed + i + 40) * 0.7) + Math.abs(d) * (0.62 + rnd(seed + i + 9) * 0.3); if (h < near) { near = h; cx = d; } }
      const lit = cx + Math.sin(y * 0.4 + x * 0.1) * 5 > 0 ? 0.66 : 0.24;
      return snow && y - near < 13 + Math.sin(x * 0.7) * 4 ? (cx > 0 ? 1 : 0.8) : lit - (y - base + amp) / 700;
    });
    const hill = (pal, base, list, tree, seed) => {
      const c = field(LW, H, pal, (x, y) => { const top = base + loop(x, LW, list); return y < top ? null : Math.max(0, 0.95 - (y - top) / 34 + Math.sin((x + y * 2) * 0.16) * 0.09); });
      const g = c.getContext('2d');
      for (let i = 0; i < tree; i++) {
        const x = Math.floor(rnd(seed + i) * (LW - 40)) + 20, y = Math.round(base + loop(x, LW, list)), s = 0.7 + rnd(seed + i + 70) * 0.7;
        const p = new Pen(36, 46);
        if (i % 3) { p.rect(17, 32, 3, 14, pal[0]).ball(18, 22, 11 * s, 12 * s, pal.slice(-5, -1)).ball(13, 28, 7 * s, 6 * s, pal.slice(-5, -1)); }
        else for (let k = 0; k < 4; k++) p.spike(18, 42 - k * 8 * s, (20 - k * 4) * s, 13 * s, pal.slice(-5, -1));
        g.drawImage(p.bake(), x - 18, y - 42);
      }
      return c;
    };
    this.layers = [[
      [mtn(['#3c7484', '#5a9494', '#86b4a0', '#c8d4a4', '#ffeebc'], 176, 86, 3, true), 0.08],
      [mtn(['#235468', '#32707a', '#4c9088', '#80b490', '#e8dc9c'], 190, 62, 21, false), 0.16],
      [hill(['#123e4e', '#1a5658', '#2a7460', '#4c9664', '#8cbc6c', '#d8dc80'], 160, [[1, 9, 0], [3, 7, 2], [5, 3, 1]], 26, 5), 0.3],
      [hill(['#0e3038', '#144a40', '#1e6a44', '#38904a', '#74ba50', '#ccec74'], 184, [[2, 9, 1], [3, 5, 4]], 13, 90), 0.5],
    ], [
      [mtn(['#6a2c62', '#8a3a66', '#b04c62', '#d8685a', '#f8a45c'], 158, 38, 60, false), 0.08],
    ]];
    this.world = this.buildWorld();
    this.palms = [palm(58), palm(78), palm(44)];
  }

  buildWorld() {
    const c = sheet(Math.ceil(WORLD_W / S), H), g = c.getContext('2d');
    for (const s of PLATFORMS) {
      const shore = s.x >= SHORE_X, x0 = Math.round(s.x / S), y0 = Math.round(s.y / S), w = Math.round(s.w / S), h = s.kind === 'ground' ? H - y0 : 10;
      const p = new Pen(w + 4, h + 10), body = shore ? R.sand : R.dirt, top = shore ? R.cream : R.lime, deep = shore ? ['#6a3c40', '#8a5440', '#c08a54', '#e8c47c'] : R.dirt;
      p.rect(2, 5, w, h, deep[1]);
      if (s.kind === 'ground') { for (let j = 0; j < 5; j++) for (let i = -1; i < w / 11 + 1; i++) p.ball(6 + i * 11 + (j % 2) * 5.5 + rnd(i + j * 31 + s.x) * 2, 14 + j * 7, 5.6, 3.7, deep, (x, y) => x >= 2 && x < w + 2 && y < h + 5); }
      else for (let i = 0; i < w; i++) { const d = 7 + Math.round(3 * Math.sin(i / w * Math.PI) + rnd(i + s.x) * 1.6); for (let y = d + 6; y < h + 10; y++) p.d[y * p.w + i + 2] = null; for (let y = 6; y < d + 6; y++) p.set(i + 2, y, deep[y > d + 3 ? 0 : (i + y) % 7 < 2 ? 2 : 1]); }
      for (let i = 0; i < w; i++) {
        const drip = 3 + Math.round((Math.sin(i * 0.9 + s.x) + Math.sin(i * 0.37) + 2) * (shore ? 0.6 : 1.15));
        for (let y = 0; y < drip + 2; y++) p.set(i + 2, 4 + y, top[y === 0 ? 3 : y < drip * 0.6 ? 2 : y < drip + 1 ? 1 : 0]);
        if (!shore && rnd(i * 3 + s.x) > 0.62) p.set(i + 2, 3, top[3]);
      }
      g.drawImage(p.outline(INK).bake(), x0 - 2, y0 - 4);
      const n = Math.floor(w / 13);
      for (let i = 0; i < n; i++) {
        const x = x0 + 5 + i * 13 + Math.floor(rnd(i + s.x) * 9), k = rnd(i * 7 + s.x + 3), q = new Pen(26, 20);
        if (x > x0 + w - 8) continue;
        if (shore) { if (k < 0.2) q.ball(8, 16, 4, 3, R.red, (a, y) => y < 18).rect(5, 14, 1, 3, R.cream[3]).rect(8, 13, 1, 4, R.cream[3]); else if (k < 0.3) q.spike(8, 18, 6, 6, R.bone); else continue; }
        else if (k < 0.34) { const col = [R.red, R.gold, R.purple, R.cloud][Math.floor(rnd(i + 5 * s.x) * 4)]; q.rect(8, 12, 1, 7, R.leaf[3]).rect(6, 15, 2, 1, R.leaf[3]).ball(8.5, 10, 3, 3, col).set(8, 9, '#fff4a0'); }
        else if (k < 0.44 && s.kind === 'ground') q.ball(8, 16, 7, 6, R.leaf, (a, y) => y < 19).ball(15, 17, 6, 5, R.leaf, (a, y) => y < 19).set(7, 13, '#ff7a5a');
        else if (k < 0.62) q.line(6, 18, 4, 13, R.lime[2]).line(8, 18, 8, 11, R.lime[3]).line(10, 18, 12, 13, R.lime[2]); else continue;
        g.drawImage(q.outline(INK).bake(), x - 8, y0 - 18);
      }
    }
    return c;
  }

  burst(x, y, n, cols, sp = 60, up = 40, life = 0.6) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (0.4 + Math.random()); this.parts.push({ x: x / S, y: y / S, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, t: 0, life: life * (0.6 + Math.random() * 0.7), cols, s: Math.random() > 0.6 ? 3 : 2 }); } }

  event(e) {
    const f = R.fire.slice().reverse(), g = [...R.gold].reverse();
    if (e.type === 'coin') { this.burst(e.x, e.y, 8, ['#fff', ...g], 50, 20, 0.45); this.parts.push({ x: e.x / S, y: e.y / S, vx: 0, vy: -40, t: 0, life: 0.7, text: '+10' }); }
    if (e.type === 'stomp') { this.burst(e.x, e.y, 16, ['#fff', '#fff4a0', '#ffae2c', '#df3a3c'], 90, 30); this.parts.push({ x: e.x / S, y: e.y / S - 8, vx: 0, vy: -36, t: 0, life: 0.8, text: '+50' }, { x: e.x / S, y: e.y / S, vx: 0, vy: 0, t: 0, life: 0.22, star: true }); }
    if (e.type === 'jump' || e.type === 'land' || e.type === 'slam') this.burst(e.x, e.y - 4, e.type === 'slam' ? 26 : 6, ['#fffbe0', '#f0dcb0', '#c8a884'], e.type === 'slam' ? 110 : 34, 12, 0.4);
    if (e.type === 'step') this.burst(e.x, e.y - 3, 2, ['#fffbe0', '#c8a884'], 14, 10, 0.3);
    if (e.type === 'djump') this.burst(e.x, e.y, 14, ['#fff', '#e8f4f4', '#b4d0e0'], 46, -10, 0.5);
    if (e.type === 'block' || e.type === 'power') this.burst(e.x, e.y, 14, ['#fff', ...g], 80, 30);
    if (e.type === 'hurt') this.burst(e.x, e.y, 18, ['#fff', '#ff7a5a', '#a81e38'], 90, 30);
    if (e.type === 'fizz' || e.type === 'shoot' || e.type === 'bossfire' || e.type === 'bosshit') this.burst(e.x, e.y, e.type === 'bosshit' ? 24 : 8, f, 70, 10, 0.4);
    if (e.type === 'bossdie') for (let i = 0; i < 5; i++) this.burst(e.x + (Math.random() - 0.5) * 160, e.y + (Math.random() - 0.5) * 100, 26, f, 140, 60, 1.2);
  }

  spr(c, x, y, face = 1, sx = 1, sy = 1, white) { const g = this.g; g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(face * sx, sy); g.drawImage(white ? c.white : c, -Math.floor(c.width / 2), -c.height + 1); g.restore(); }

  draw(sim, dt) {
    const g = this.g, t = sim.t;
    for (const e of sim.takeEvents()) this.event(e);
    const shake = sim.shake > 0 ? Math.round((Math.random() - 0.5) * sim.shake * 8) : 0;
    const cam = Math.round(sim.cam / S) + shake, mix = Math.max(0, Math.min(1, (sim.cam - 2250) / 420));
    const scene = (k) => {
      g.drawImage(this.sky[k], 0, 0);
      if (!k) g.drawImage(this.sun[0], 260, 90); else g.drawImage(this.sun[1], 182, 92);
      // drifting cloud banks
      g.fillStyle = k ? '#f47c4c' : '#fff2c0';
      for (let i = 0; i < 9; i++) { const y = 18 + i * 11 + (i % 3) * 5, x = ((rnd(i + k * 9) * 700 - cam * (0.03 + i * 0.006) + t * (2 + i * 0.5)) % 560 + 560) % 560 - 90; const w = 40 + rnd(i + 3) * 60; g.fillStyle = k ? ['#d0505c', '#f47c4c', '#ffb050'][i % 3] : ['#8cc0a8', '#fff2c0', '#ffd890'][i % 3]; for (let j = 0; j < 4; j++) g.fillRect(Math.round(x + rnd(i * 5 + j) * w * 0.4), Math.round(y + j * 2), Math.round(w * (0.9 - Math.abs(j - 1.4) * 0.22)), 2); }
      for (const [c, sp] of this.layers[k]) { const o = -((cam * sp) % c.width + c.width) % c.width; g.drawImage(c, Math.round(o), 0); if (o + c.width < W) g.drawImage(c, Math.round(o) + c.width, 0); }
      if (k) this.sea(t, cam);
    };
    if (mix < 1) scene(0);
    if (mix > 0) { // the second world arrives through a dithered wipe
      g.save();
      if (mix < 1) { g.beginPath(); for (let x = 0; x < W; x += 8) { const h = Math.max(0, Math.min(1, mix * 2.2 - (1 - x / W) * 1.2)); if (h > 0) g.rect(x + 4 - 4 * h, 0, 8 * h, H); } g.clip(); }
      scene(1); g.restore();
    }
    // waterfalls behind the pits
    for (const [a, b] of PITS) {
      const x = Math.round(a / S) - cam, w = Math.round((b - a) / S); if (x > W || x + w < 0) continue;
      const cols = ['#1c5474', '#2f7c8c', '#5ba6c0', '#d8f4f0'];
      for (let i = 0; i < w; i++) for (let y = 208; y < H; y += 2) { const v = Math.sin(i * 0.9 + Math.floor(i / 5)) + Math.sin((y - t * 60) * 0.18 + rnd(i) * 9); g.fillStyle = cols[y < 211 ? 3 : v > 1.1 ? 3 : v > 0.1 ? 2 : v > -1 ? 1 : 0]; g.fillRect(x + i, y, 1, 2); }
    }
    for (const [px, k] of [[2900, 0], [3140, 1], [3560, 2], [3850, 1], [4280, 0], [4420, 1]]) { const x = Math.round(px / S) - cam; if (x > -50 && x < W + 50) this.spr(this.palms[k], x, FLOOR / S + 2, k === 1 ? -1 : 1); }
    g.drawImage(this.world, cam, 0, W, H, 0, 0, W, H);
    for (const b of sim.blocks) { const x = Math.round(b.x / S) - cam; if (x > -20 && x < W + 20) { g.drawImage(this.block[b.used ? 1 : 0], x - 10, Math.round(b.y / S - 10 - Math.sin(b.bump * Math.PI) * 5)); if (!b.used && Math.floor(t * 9 - b.i) % 14 === 0) { g.fillStyle = '#fff'; g.fillRect(x + 4, b.y / S - 7 | 0, 3, 1); g.fillRect(x + 5, b.y / S - 8 | 0, 1, 3); } } }
    for (const c of sim.coinList) if (!c.got) { const x = Math.round(c.x / S) - cam; if (x > -10 && x < W + 10) g.drawImage(this.coin[Math.floor(t * 8 + c.i * 0.5) % 4], x - 7, Math.round(c.y / S) - 8); }
    for (const i of sim.items) this.spr(this.item[i.kind], i.x / S - cam, i.y / S);
    for (const e of sim.enemies) this.foe(e, cam, t);
    this.drawBoss(sim.boss, cam, t);
    this.drawKid(sim, cam, t);
    for (const s of sim.shots) { g.save(); g.translate(Math.round(s.x / S) - cam, Math.round(s.y / S)); g.rotate(Math.floor(t * 12) * Math.PI / 2); g.drawImage(this.fire[0], -6, -6, 12, 12); g.restore(); if (Math.random() < 0.5) this.burst(s.x, s.y, 1, ['#fff4a0', '#ffae2c', '#a81e20'], 8, 0, 0.3); }
    for (const f of sim.fires) { g.drawImage(this.fire[Math.floor(t * 12) % 2], Math.round(f.x / S) - cam - 8, Math.round(f.y / S) - 8); if (Math.random() < 0.5) this.burst(f.x, f.y, 1, ['#fff4a0', '#ff7a48', '#6e1230'], 14, 6, 0.4); }
    this.particles(dt, cam);
    // motes of light in the air
    for (let i = 0; i < 16; i++) { const x = ((rnd(i) * W * 1.4 - cam * 1.15 + t * 7) % (W + 20) + W + 20) % (W + 20) - 10, y = 60 + rnd(i + 50) * 140 + Math.sin(t + i) * 8; if (Math.sin(t * 2 + i * 3) > 0) { g.fillStyle = mix > 0.5 ? '#ffb050' : '#fff4a0'; g.fillRect(x | 0, y | 0, 1, 1); } }
  }

  sea(t, cam) {
    const g = this.g, cols = ['#30205e', '#5a2c70', '#94386e', '#f47c4c', '#ffdc7c'];
    for (let y = 150; y < H; y += 1) {
      const d = (y - 150) / 90; g.fillStyle = cols[d < 0.12 ? 2 : d < 0.4 ? 1 : 0]; g.fillRect(0, y, W, 1);
      const w = 12 + d * 60 + Math.sin(y * 1.7 + t * 3) * 10;
      for (let k = 0; k < 3; k++) { const o = Math.sin(y * 2.3 + k * 4 + t * (1.5 + k)) * (10 + d * 60); g.fillStyle = cols[k === 0 ? 4 : 3]; if ((y + k) % 2) g.fillRect(Math.round(222 + o - w / 6), y, Math.round(w / (2 + k)), 1); }
      if (y % 5 === 0) { g.fillStyle = cols[3]; for (let i = 0; i < 5; i++) g.fillRect(Math.round(((rnd(y + i) * 500 - cam * d * 0.5 + Math.sin(t + y) * 6) % W + W) % W), y, 3 + d * 12 | 0, 1); }
    }
  }

  foe(e, cam, t) {
    const x = e.x / S - cam; if (x < -40 || x > W + 40 || e.dead > 0.45) return;
    const f = this.foes[e.kind], fr = f[Math.floor(e.t * (e.kind === 'butterfly' ? 12 : 6)) % f.length];
    if (e.kind === 'spider' && !e.dead) { this.g.fillStyle = '#e4dcd4'; this.g.fillRect(Math.round(x), 174, 1, Math.max(0, e.y / S - 18 - 174)); }
    if (e.dead) this.spr(fr, x, e.y / S + e.dead * 30, e.dir, 1.25, Math.max(0.2, 0.4 - e.dead), e.dead < 0.12);
    else this.spr(fr, x, e.y / S, e.dir);
  }

  drawBoss(b, cam, t) {
    const x = b.x / S - cam; if (x < -70 || x > W + 70 || b.y > 1100) return;
    const step = b.state === 'walk' ? [0, 1, 2, 1][Math.floor(b.walk) % 4] : 1, c = this.boss[b.mouth > 0.4 ? 1 : 0][step];
    const br = b.state === 'sleep' ? Math.sin(t * 2) * 0.02 : 0, tell = b.state === 'tell' ? 0.06 * Math.sin(b.t * 50) : 0;
    this.spr(c, x + tell * 20, b.y / S + 1, b.face, 1, b.dead ? -1 : 1 + br - (b.state === 'tell' && b.next === 'leap' ? 0.12 : 0), b.hurt > 0 && Math.floor(t * 20) % 2);
  }

  drawKid(sim, cam, t) {
    const p = sim.p; if (p.inv > 0 && Math.floor(t * 16) % 2) return;
    const pose = p.dead || !p.ground ? 4 : Math.abs(p.vx) > 30 ? 1 + (Math.floor(p.run * 1.3) % 3 + 3) % 3 : 0, c = this.kids[sim.hero][pose];
    const x = p.x / S - cam, y = p.y / S;
    if (p.spin > 0) { this.g.save(); this.g.translate(Math.round(x), Math.round(y - 12)); this.g.rotate(-Math.floor((1 - p.spin) * 8) / 8 * TAU * p.face); this.g.scale(p.face, 1); this.g.drawImage(c, -14, -18); this.g.restore(); }
    else this.spr(c, x, y, p.face, 1 + p.squash * 0.6, 1 - p.squash * 0.7);
  }

  particles(dt, cam) {
    const g = this.g; g.font = '8px "Press Start 2P"'; g.textAlign = 'center';
    for (const q of this.parts) {
      q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; if (!q.text) q.vy += 160 * dt;
      const x = Math.round(q.x) - cam, y = Math.round(q.y);
      if (q.text) { g.fillStyle = INK; g.fillText(q.text, x + 1, y + 1); g.fillStyle = '#fff4a0'; g.fillText(q.text, x, y); }
      else if (q.star) { g.fillStyle = '#fff'; const r = 6 + q.t * 70 | 0; for (let a = 0; a < 8; a++) g.fillRect(x + Math.cos(a * TAU / 8) * r | 0, y + Math.sin(a * TAU / 8) * r | 0, 3, 3); }
      else { g.fillStyle = q.cols[Math.min(q.cols.length - 1, Math.floor(q.t / q.life * q.cols.length))]; g.fillRect(x, y, q.s, q.s); }
    }
    this.parts = this.parts.filter((q) => q.t < q.life);
  }
}
