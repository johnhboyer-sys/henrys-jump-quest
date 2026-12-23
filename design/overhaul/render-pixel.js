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

const hex = (v) => '#' + v.map((q) => Math.round(q).toString(16).padStart(2, '0')).join('');
const blend = (a, b, k) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * k)); };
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

const INK = '#1c1030';

// pose 0-1 stand and breathe, 2-9 an eight frame run, 10 rising, 11 falling
function kid(who, pose) {
  const p = new Pen(34, 38), tom = who === 'tom', run = pose > 1 && pose < 10, a = (pose - 2) / 8 * Math.PI * 2, air = pose > 9, up = pose === 10;
  const shirt = tom ? R.blue : R.night, sc = tom ? R.gold : R.blue, jean = tom ? ['#141a48', '#1c2460', '#2a3a88', '#4660b0'] : ['#24243c', '#3a3a58', '#565a7c', '#8086a4'];
  const cx = 16, y0 = 36 - (run ? Math.round(Math.abs(Math.sin(a)) * 2) : 0), dip = pose === 1 ? 1 : 0, lean = run ? 1 : 0;
  // scarf streams out behind in three folds
  for (let i = 0; i < 11; i++) { const w = run || air ? Math.sin(i * 0.8 - a * 1.0) * 1.6 : 0, x = cx - 5 - i * (run || air ? 1 : 0.35), y = y0 - 13 + (run ? w : up ? i * 0.6 : air ? -i * 0.6 : i * 0.75); p.rect(x, y, 2, 3 - (i > 7 ? 1 : 0), sc[i % 4 === 3 ? 1 : 2]).set(x, y, sc[3]); }
  const leg = (s) => { let hx = s * 2.5, fx = s * 3, fy = 0; if (run) { fx = Math.cos(a + (s > 0 ? 0 : Math.PI)) * 7; fy = -Math.max(0, Math.sin(a + (s > 0 ? 0 : Math.PI))) * 5; } if (air) { fx = s * (up ? 4 : 5); fy = s > 0 ? -4 : -1; } const kx = (hx + fx) / 2 + (run ? 1.5 : 0.5), ky = 30 + fy * 0.6; p.line(cx + hx - 1, 27, cx + kx - 1, ky, jean[s > 0 ? 2 : 1], 3).line(cx + kx - 1, ky, cx + fx - 1, 33 + fy, jean[s > 0 ? 2 : 1], 3); p.ball(cx + fx + 1.5, 34.4 + fy, 4, 2.6, R.boot, (x, y) => y < 36 + fy).rect(cx + fx - 2, 36 + fy, 7, 1, R.cream[2]); };
  const arm = (s) => { const sw = run ? -Math.cos(a + (s > 0 ? 0 : Math.PI)) * 6 : air ? s * 6 : s * 5.5, hy = run ? y0 - 8 - Math.max(0, sw) * 0.5 : air ? y0 - (up ? 17 : 12) : y0 - 7 + dip; p.line(cx + s * 4, y0 - 12, cx + sw - 1, hy, shirt[s > 0 ? 2 : 1], 3).ball(cx + sw + 0.5, hy + 1, 2.4, 2.4, R.skin); };
  leg(-1); arm(-1); p.ball(cx + lean, y0 - 9, 6, 6, shirt).rect(cx - 4 + lean, y0 - 5, 9, 1, shirt[0]); leg(1);
  if (!tom) for (const [x, y] of [[-3, -10], [1, -8], [4, -11], [-1, -6], [3, -5]]) p.set(cx + x + lean, y0 + y, '#ffe27a');
  arm(1); p.ball(cx + lean, y0 - 14 + dip, 6, 2.2, sc).rect(cx - 3 + lean, y0 - 14 + dip, 2, 1, sc[3]).rect(cx + 2 + lean, y0 - 14 + dip, 2, 1, sc[3]);
  const hx = cx + lean, hy = y0 - 21 + dip; p.ball(hx, hy, 8.6, 7.6, R.skin).ball(hx - 6, hy + 1, 2.2, 2.4, R.skin).set(hx - 6, hy + 1, R.skin[1]);
  if (tom) { p.rect(hx - 9, hy - 1, 3, 5, R.hair[1]).rect(hx - 8, hy, 1, 4, R.hair[2]).rect(hx - 5, hy - 1, 2, 2, R.hair[1]); p.ball(hx - 1, hy - 3, 9.4, 7, R.red, (x, y) => y < hy - 1); for (const x of [-5, 1]) p.line(hx + x, hy - 8, hx + x * 1.3, hy - 3, R.red[1]); p.rect(hx - 9, hy - 2, 17, 1, R.gold[2]).rect(hx - 9, hy - 1, 14, 1, R.gold[1]); p.rect(hx + 3, hy - 2, 10, 1, R.red[3]).rect(hx + 3, hy - 1, 11, 1, R.red[2]).rect(hx + 4, hy, 9, 1, R.red[0]); p.rect(hx - 1, hy - 11, 2, 1, R.gold[2]); }
  else { p.ball(hx - 1, hy - 3, 9.6, 7.4, R.hair, (x, y) => y < hy - 1 || x < hx - 5); for (const [x, y, w, h] of [[-7, -5, 5, 6], [-3, -8, 5, 6], [2, -8, 5, 5], [6, -6, 5, 4]]) p.spike(hx + x, hy + y, w, h, R.hair); for (const [x, l] of [[-3, 3], [0, 2], [3, 3], [6, 2]]) p.line(hx + x, hy - 3, hx + x + 1, hy - 3 + l, R.hair[1], 2); for (const x of [-6, -2, 3]) p.line(hx + x, hy - 8, hx + x + 2, hy - 6, R.hair[3]); }
  for (const ex of [1, 6]) { p.rect(hx + ex, hy, 3, 5, '#fff').rect(hx + ex + 1, hy + 1, 2, 3, tom ? '#5a2c18' : '#2f7fd4').rect(hx + ex + 2, hy + 1, 1, 3, INK).set(hx + ex + 1, hy + 1, '#ffffff'); }
  p.rect(hx + 8, hy + 3, 2, 2, R.skin[2]).set(hx + 9, hy + 4, R.skin[1]).set(hx - 2, hy + 5, '#f08a70').set(hx - 1, hy + 5, '#f08a70'); p.rect(hx + 3, hy + 6, 4, 1, R.skin[0]); if (air || run) p.rect(hx + 4, hy + 6, 3, 2, '#6e1230').rect(hx + 4, hy + 6, 3, 1, '#fff');
  return p.rim().outline(INK);
}
function tomHead(p, hx, hy, open) {
  p.ball(hx, hy, 7.6, 6.8, R.skin).rect(hx - 3, hy + 4, 9, 3, R.skin[2]).rect(hx - 3, hy + 6, 9, 1, R.skin[1]).ball(hx - 5, hy + 1, 2, 2.2, R.skin).set(hx - 5, hy + 1, R.skin[1]);
  p.rect(hx - 8, hy - 1, 3, 4, R.hair[1]).rect(hx - 7, hy, 1, 3, R.hair[2]); p.ball(hx - 1, hy - 2.4, 8.4, 6.6, R.red, (x, y) => y < hy - 1); for (const x of [-4, 1]) p.line(hx + x, hy - 7, hx + x * 1.3, hy - 3, R.red[1]); p.rect(hx - 8, hy - 2, 15, 1, R.gold[2]).rect(hx - 8, hy - 1, 12, 1, R.gold[1]); p.rect(hx + 3, hy - 2, 9, 1, R.red[3]).rect(hx + 3, hy - 1, 10, 1, R.red[2]).rect(hx + 4, hy, 8, 1, R.red[0]).rect(hx - 1, hy - 10, 2, 1, R.gold[2]);
  for (const ex of [1, 5]) p.rect(hx + ex, hy, 3, 4, '#fff').rect(hx + ex + 1, hy + 1, 2, 3, '#5a2c18').rect(hx + ex + 2, hy + 1, 1, 3, INK).set(hx + ex + 1, hy + 1, '#ffffff'); p.rect(hx + 1, hy - 1, 3, 1, R.hair[0]).rect(hx + 5, hy - 1, 3, 1, R.hair[0]);
  p.rect(hx + 7, hy + 3, 2, 2, R.skin[2]).set(hx + 8, hy + 4, R.skin[1]).set(hx - 1, hy + 4, '#f08a70'); if (open) p.rect(hx + 2, hy + 5, 4, 1, '#fff').rect(hx + 2, hy + 6, 4, 1, '#6e1230'); else p.rect(hx + 1, hy + 5, 5, 1, '#5a2418').set(hx + 6, hy + 4, '#5a2418');
}

/** Tom is built like a wrestler. Poses as for kid(), plus 12-13: a double biceps flex when he stands about. */
function buffTom(pose) {
  const p = new Pen(50, 48), flex = pose > 11, run = pose > 1 && pose < 10, a = (pose - 2) / 8 * Math.PI * 2, air = pose === 10 || pose === 11, up = pose === 10, breath = pose === 1 || pose === 13 ? 1 : 0;
  const cx = 23, fl = 45, y0 = fl - (run ? Math.round(Math.abs(Math.sin(a)) * 2) : 0), lean = run ? 2 : 0, sx = cx + lean, sh = y0 - 21 - breath, B = R.blue, S = R.skin, J = ['#141a48', '#1c2460', '#2a3a88', '#4660b0'];
  for (let i = 0; i < 14; i++) { const w = run || air ? Math.sin(i * 0.8 - a) * 1.7 : 0, x = sx - 6 - i * (run || air ? 1 : 0.3), y = sh - 1 + (run ? w : up ? i * 0.7 : air ? -i * 0.7 : i * 0.9); p.rect(x, y, 2, i > 10 ? 2 : 3, R.gold[i % 4 === 3 ? 1 : 2]).set(x, y, R.gold[3]); }
  const leg = (s) => { let fx = s * 4, fy = 0; const ph = a + (s > 0 ? 0 : Math.PI); if (run) { fx = Math.cos(ph) * 8; fy = -Math.max(0, Math.sin(ph)) * 6; } if (air) { fx = s * (up ? 5 : 6); fy = s > 0 ? -5 : -1; } const c = J[s > 0 ? 2 : 1], hx = cx + s * 2.6, kx = (hx + cx + fx) / 2 + (run || air ? 2 : 0.6), ky = fl - 7 + fy * 0.6; p.line(hx - 2, fl - 11, kx - 2, ky, c, 5).line(kx - 1.5, ky, cx + fx - 1.5, fl - 3 + fy, c, 4); if (s > 0) p.line(hx - 2, fl - 11, kx - 2, ky, J[3], 1); p.ball(cx + fx + 1.5, fl - 1.6 + fy, 4.8, 3, R.boot, (x, y) => y < fl + fy).rect(cx + fx - 3, fl + fy, 9, 1, R.cream[2]); };
  // shoulder cap, biceps, forearm and fist, each its own ball so the light picks out the muscle
  const arm = (s) => { const P = p, p2 = new Pen(p.w, p.h), X = sx + s * 9.4, ph = a + (s > 0 ? 0 : Math.PI), q = s > 0 ? S : [S[0], S[1], blend(S[1], S[2], 0.6), S[2]]; let ex = X + s * 2.5, ey = sh + 7, hx = X + s * 2, hy = sh + 12; if (run) { const w = -Math.cos(ph) * 5; ex = X + w * 0.7 - 1; ey = sh + 6; hx = ex + 2 + w * 0.35; hy = ey + 1 - Math.max(0, w) * 1.35; } if (air) { ex = X + s * 4; ey = sh + (up ? -1 : 3); hx = ex + s * 1; hy = ey - (up ? 6 : 5); } if (flex) { ex = X + s * 4.6; ey = sh + 2; hx = ex + s * 0.5; hy = ey - 7 - breath; }
    p2.line(X - 1.5, sh + 2, ex - 1.5, ey, q[1], 4).ball((X + ex) / 2, (sh + 2 + ey) / 2 - (flex ? 1.5 + breath : 0), flex ? 4.4 : 3.7, flex ? 4 + breath * 0.5 : 3.9, q).ball(ex * 0.45 + hx * 0.55, ey * 0.5 + hy * 0.5, 2.8, 3, q).ball(hx, hy, 3, 2.8, q).set(hx + 1, hy, q[1]).set(hx - 1, hy, q[1]); p2.ball(X, sh + 1.6, 3.8, 3.4, q).outline('#7a3a34'); p2.d.forEach((v, i) => { if (v) P.d[i] = v; }); };
  leg(-1); arm(-1); leg(1);
  // a tight vest over a V of chest and back
  for (let j = 0; j < 13; j++) { const h = j < 5 ? 8.6 - j * 0.15 : 8 - (j - 5) * 0.42, y = sh - 1 + j; for (let i = -h; i < h; i++) p.set(sx + i - lean * j / 13, y, i < -h * 0.55 ? B[2] : i > h * 0.62 ? B[0] : B[1]); }
  p.ball(sx - 3, sh + 2.6, 4.6, 3.6, B).ball(sx + 4, sh + 2.6, 4.2, 3.6, B); p.rect(sx, sh + 1, 1, 5, B[0]); for (const [x, w] of [[-7, 6], [2, 5]]) p.rect(sx + x, sh + 6, w, 1, B[0]);
  for (const y of [8, 10]) for (const x of [-3, 1]) p.rect(sx + x - lean * 0.6, sh + y, 3, 1, B[2]).set(sx + x - lean * 0.6, sh + y, B[3]); p.rect(cx - 5, fl - 12, 11, 2, R.boot[1]).rect(cx - 1, fl - 12, 3, 2, R.gold[2]);
  arm(1); p.ball(sx, sh - 1.6, 6.4, 2.4, R.gold).rect(sx - 4, sh - 2, 2, 1, R.gold[3]).rect(sx + 2, sh - 2, 2, 1, R.gold[3]);
  const top = new Pen(p.w, p.h); tomHead(top, sx, sh - 8.6 | 0, air || run || flex); const face = top.d.slice(); top.outline('#6e3428'); top.d.forEach((v, i) => { if (v && (face[i] || p.d[i])) p.d[i] = v; }); return p.rim().outline(INK);
}

function mushroom(f) {
  const p = new Pen(26, 24);
  p.ball(8 + f, 21, 4, 2.6, R.boot).ball(18 - f, 21, 4, 2.6, R.boot);
  p.ball(13, 16, 6, 6, R.cream).ball(13, 9, 11.5, 8, R.red, (x, y) => y < 13);
  p.rect(3, 12, 20, 1, R.red[0]);
  p.ball(13, 5, 3.4, 2.6, R.cream).ball(5, 9, 2, 2.4, R.cream).ball(21, 9, 2, 2.4, R.cream);
  p.rect(9, 15, 2, 4, INK).rect(15, 15, 2, 4, INK).line(8, 13, 11, 15, INK).line(17, 13, 14, 15, INK).rect(12, 20, 3, 1, INK);
  return p.rim('#ffe6a0', 0.42).outline(INK);
}
function turtle(f) {
  const p = new Pen(34, 24);
  p.ball(9 + f, 20, 4, 3, R.lime).ball(21 - f, 20, 4, 3, R.lime).ball(28, 12 + f * 0.5, 5, 5, R.lime);
  p.ball(15, 13, 12, 9.5, R.green, (x, y) => y < 18).rect(3, 17, 24, 2, R.sand[2]).rect(4, 19, 22, 1, R.sand[0]);
  for (const [x, y] of [[9, 9], [16, 7], [22, 11], [13, 13], [6, 14], [20, 15]]) p.rect(x, y, 4, 2, R.green[3]).rect(x, y + 2, 4, 1, R.green[0]);
  p.rect(29, 9, 3, 3, '#fff').rect(30, 10, 2, 2, INK).line(28, 7, 32, 9, INK).line(30, 14, 33, 14, INK).set(31, 15, '#fff');
  return p.rim('#ffe6a0', 0.42).outline(INK);
}
function skeleton(f) {
  const p = new Pen(26, 30), b = R.bone;
  p.line(11, 21, 9 - f * 2, 28, b[2], 2).line(14, 21, 16 + f * 2, 28, b[1], 2).rect(8 - f * 2, 28, 4, 1, b[3]).rect(15 + f * 2, 28, 4, 1, b[3]);
  p.rect(12, 13, 2, 8, b[2]); for (const y of [14, 16, 18]) p.rect(8, y, 10, 1, b[y === 18 ? 1 : 3]);
  p.rect(9, 20, 8, 2, b[2]).line(8, 14, 4 - f, 19, b[2], 2).line(17, 14, 21 + f, 17, b[2], 2);
  p.line(21 + f, 11, 24, 15, b[3], 2).line(24, 15, 21 + f, 19, b[2], 2);
  p.ball(13, 7, 7.4, 6.4, b).rect(9, 11, 8, 3, b[2]).rect(10, 12, 1, 2, INK).rect(12, 12, 1, 2, INK).rect(14, 12, 1, 2, INK);
  p.rect(8, 6, 4, 4, INK).rect(14, 6, 4, 4, INK).set(10, 8, '#ff5a4a'); p.set(16, 8, '#ff5a4a');
  return p.rim('#ffe6a0', 0.42).outline(INK);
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
  return p.rim('#ffe6a0', 0.42).outline(INK);
}
function butterfly(f) {
  const p = new Pen(36, 28), k = [1, 0.62, 0.3][f];
  for (const s of [-1, 1]) {
    p.ball(18 + s * 9 * k, 9, 8 * k + 1, 7.5, s < 0 ? R.purple : R.purple).ball(18 + s * 7 * k, 19, 6 * k + 1, 6, R.blue);
    p.ball(18 + s * 10 * k, 9, 3.4 * k + 0.5, 3.4, R.gold).ball(18 + s * 7.5 * k, 19, 2.4 * k + 0.5, 2.4, R.cream);
  }
  p.rect(17, 7, 3, 15, '#3a1e1c').rect(17, 5, 3, 4, '#5e3426').line(17, 5, 14, 1, INK).line(19, 5, 22, 1, INK).set(17, 6, '#fff'); p.set(19, 6, '#fff');
  return p.rim('#ffe6a0', 0.42).outline(INK);
}
function shellcracker(mouth, step) {
  const p = new Pen(86, 66);
  p.spike(6, 52, 10, 8, R.lime);
  for (const [x, s] of [[24, step], [54, -step]]) { p.ball(x + s * 2, 58, 10, 7, R.lime, (a, y) => y < 64); for (let i = -1; i < 2; i++) p.spike(x + s * 2 + 2 + i * 5, 63, 4, 4, R.cream); }
  p.ball(36, 38, 32, 25, R.green, (x, y) => y < 52);
  for (const [x, y, r] of [[36, 24, 9], [18, 32, 8], [54, 30, 8], [28, 42, 9], [47, 44, 8], [11, 44, 6]]) p.ball(x, y, r, r * 0.72, [R.green[0], R.green[2], R.green[3], '#c0f090']);
  for (let x = 6; x < 66; x++) for (let y = 49; y < 54; y++) if (Math.abs(x - 36) < 31 - (y - 49)) p.set(x, y, R.sand[y === 49 ? 3 : y < 52 ? 2 : 1]);
  for (const [x, y, w, h] of [[36, 17, 11, 15], [18, 24, 10, 13], [54, 22, 10, 13], [8, 38, 8, 9]]) p.spike(x, y, w, h, R.cream);
  for (const [x, y, q] of [[36, 24, 9], [18, 32, 8], [54, 30, 8], [28, 42, 9], [47, 44, 8]]) for (let a = 0; a < 40; a++) { const u = a / 40 * TAU, X = x + Math.cos(u) * q * 0.62, Y = y + Math.sin(u) * q * 0.44; if (a % 5) p.set(X, Y, R.green[Math.sin(u) < 0 ? 2 : 1]); }
  for (let i = 0; i < 26; i++) { const x = 10 + rnd(i) * 52, y = 18 + rnd(i + 9) * 28; if (p.get(Math.round(x), Math.round(y)) === R.green[1]) p.rect(x, y, 2, 1, '#8c9c34'); } for (let x = 8; x < 64; x += 6) p.rect(x, 50, 1, 4, R.sand[0]);
  // head
  if (mouth === 2) { // straining: fists up, eyes screwed shut, teeth gritted, face going red
    const hot = R.lime.map((c, i) => blend(c, ['#5a1010', '#b8201c', '#ee4030', '#ff9068'][i], 0.92)), j = step;
    p.ball(64 + j, 32, 8, 9, R.lime).ball(69 + j, 28, 13, 12, hot).ball(63 + j, 34, 5, 5, ['#8a2418', '#d8482c', '#ff7a5a', '#ffb090']).rect(68 + j, 33, 16, 6, '#fff').rect(68 + j, 36, 16, 1, '#8a6a58'); for (let x = 71; x < 84; x += 3) p.rect(x + j, 33, 1, 6, '#8a6a58'); p.ball(77 + j, 30, 8, 3.4, R.gold);
    p.line(64 + j, 20, 69 + j, 23, INK, 2).line(69 + j, 23, 64 + j, 26, INK, 2).line(80 + j, 20, 75 + j, 23, INK, 2).line(75 + j, 23, 80 + j, 26, INK, 2).line(62 + j, 15, 71 + j, 19, R.green[0], 2).line(83 + j, 15, 75 + j, 19, R.green[0], 2);
    for (const [x, y] of [[74 - j, 47], [60 + j, 51]]) { p.line(x - 10, y + 2, x - 2, y, R.lime[1], 5).ball(x + 2, y - 1, 6, 5.5, R.lime); for (const q of [-1, 2, 5]) p.rect(x + q, y - 5, 1, 4, R.lime[0]); p.rect(x - 2, y, 8, 1, R.lime[0]); }
    return p.rim('#ffe6a0', 0.42).outline(INK);
  }
  p.ball(64, 32 , 8, 9, R.lime).ball(69, 28, 13, 12, R.lime);
  if (mouth) { p.ball(76, 38, 9, 6, R.lime).rect(69, 31, 15, 7, '#5a0c24').rect(72, 35, 10, 3, '#ff7a5a').spike(72, 37, 3, 3, R.cream).spike(79, 37, 3, 3, R.cream); p.ball(78, 28, 8, 4, R.gold); for (const x of [73, 80]) p.rect(x, 31, 2, 3, '#fff'); }
  else { p.ball(77, 32, 9, 6, R.gold).line(69, 34, 84, 35, R.gold[0]).rect(73, 35, 2, 3, '#fff').rect(79, 35, 2, 3, '#fff'); }
  for (const [x, y] of [[60, 24], [63, 34], [66, 37], [59, 30], [70, 18], [74, 17]]) p.rect(x, y, 2, 1, R.lime[1]); p.set(82, 29, INK);
  p.rect(66, 20, 6, 7, '#fff').rect(69, 22, 3, 4, '#df1a3c').rect(70, 23, 1, 2, INK).rect(76, 21, 5, 6, '#fff').rect(78, 23, 3, 3, '#df1a3c').rect(79, 24, 1, 1, INK);
  p.line(63, 17, 72, 21, R.green[0], 2).line(82, 18, 76, 21, R.green[0], 2);
  return p.rim('#ffe6a0', 0.42).outline(INK);
}
function palm(h) {
  const p = new Pen(70, h + 26);
  for (let i = 0; i < h; i++) { const x = 34 + Math.sin(i / h * 1.5) * 9 - 4; p.rect(Math.round(x), h + 25 - i, 5, 1, i % 5 === 0 ? R.dirt[1] : R.dirt[2]).set(Math.round(x), h + 25 - i, R.dirt[3]); }
  const tx = 40, ty = 24;
  for (const [dx, dy] of [[-28, 8], [-22, -6], [24, -7], [28, 7], [-14, 18], [16, 17], [2, -14]]) for (let i = 0; i <= 26; i++) { const t = i / 26, x = tx + dx * t, y = ty + dy * t - Math.sin(t * 3) * 7; p.rect(x, y, 1, Math.max(1, 5 * Math.sin(t * 3.1)), i % 3 ? R.leaf[2] : R.leaf[1]).set(x, y, R.leaf[3]); }
  p.ball(38, 26, 3, 3, R.boot).ball(43, 27, 3, 3, R.boot);
  return p.outline('#0e1c30').bake();
}

/** Paint an image from a per-pixel function: value in 0..1 through the palette in flat steps, dithered only where two steps meet (join = how much of a step is join). */
function field(w, h, pal, fn, join = 1) {
  const c = sheet(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), cs = pal.map(rgb);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = fn(x, y); if (v === null) continue;
    const q = Math.max(0, Math.min(1, v)) * (cs.length - 1), n = Math.floor(q), i = Math.min(cs.length - 1, n + ((q - n - 0.5) / join + 0.5 > 1 - bay(x, y) ? 1 : 0));
    im.data.set([...cs[i], 255], (y * w + x) * 4);
  }
  g.putImageData(im, 0, 0); return c;
}
/** Twice the steps between the same colours. */
const fine = (pal) => pal.flatMap((c, i) => i ? [blend(pal[i - 1], c, 0.5), c] : [c]);
/** The same sprite as the low sun would light it: purple in the shade, an orange edge on top. */
function dusk(c) {
  const o = sheet(c.width, c.height), g = o.getContext('2d'), w = c.width; g.drawImage(c, 0, 0); const im = g.getImageData(0, 0, w, c.height), d = im.data, src = d.slice(), sun = [255, 176, 92], shade = [58, 24, 92];
  for (let i = 0; i < d.length; i += 4) { if (!src[i + 3]) continue; const l = (src[i] * 0.3 + src[i + 1] * 0.59 + src[i + 2] * 0.11) / 255, k = (1 - l) * 0.27, up = i - w * 8, lit = up < 0 || !src[up + 3] ? (l > 0.2 ? 0.78 : 0.2) : 0; for (let q = 0; q < 3; q++) { let v = src[i + q] * [1.06, 0.92, 0.88][q]; v += (shade[q] - v) * k; d[i + q] = v + (sun[q] - v) * lit; } }
  g.putImageData(im, 0, 0); return o;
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
    const both = (pen) => { const n = pen.bake(), w = pen.bake(true), e = dusk(n); n.white = e.white = w; n.dusk = e; return n; };
    this.kids = { tom: Array.from({ length: 14 }, (_, i) => both(buffTom(i))), henry: Array.from({ length: 12 }, (_, i) => i).map((i) => both(kid('henry', i))) };
    this.foes = { mushroom: [0, 2].map((f) => both(mushroom(f))), turtle: [0, 2].map((f) => both(turtle(f))), skeleton: [0, 1].map((f) => both(skeleton(f))), fireFoe: [-1, 1].map((f) => both(fireFoe(f))), spider: [0, 1].map((f) => both(spider(f))), butterfly: [0, 1, 2].map((f) => both(butterfly(f))) };
    this.boss = [0, 1, 2].map((m) => [-1, 0, 1].map((s) => both(shellcracker(m, s))));
    this.coin = [6, 4.2, 1.8, 4.2].map((r) => new Pen(18, 19).ball(9, 9, r, 7, R.gold).rect(9 - (r > 3 ? 1 : 0), 6, r > 3 ? 2 : 1, 7, R.gold[1]).outline('#7a3410').outline('#2a1028').bake());
    const block = (used) => { const p = new Pen(20, 20), r = used ? R.boot : R.gold; p.rect(1, 1, 18, 18, r[2]).rect(1, 1, 18, 2, r[3]).rect(1, 1, 2, 18, r[3]).rect(1, 17, 18, 2, r[1]).rect(17, 1, 2, 18, r[1]); for (const [x, y] of [[4, 4], [15, 4], [4, 15], [15, 15]]) p.set(x, y, r[0]); if (!used) { p.rect(7, 5, 6, 2, r[0]).rect(11, 6, 2, 4, r[0]).rect(9, 9, 2, 3, r[0]).rect(9, 14, 2, 2, r[0]).rect(6, 4, 6, 1, '#fff').rect(6, 5, 1, 2, '#fff'); } return p.outline('#4a1c18').bake(); };
    this.block = [block(false), block(true)];
    const it = (f) => { const p = new Pen(20, 18); f(p); return p.outline(INK).bake(); };
    this.item = { cloud: it((p) => p.ball(6, 11, 5, 4.5, R.cloud).ball(14, 11, 5, 4.5, R.cloud).ball(10, 8, 6, 6, R.cloud).rect(8, 8, 1, 3, INK).rect(12, 8, 1, 3, INK)), fireball: it((p) => p.ball(10, 10, 6.5, 6.5, R.fire).spike(9, 6, 6, 6, R.fire).ball(10, 11, 3, 3, ['#ffae2c', '#ffd050', '#fff4a0', '#fff'])) };
    this.tail = [[6, R.fire], [5, ['#6e1230', '#a81e38', '#df3a3c', '#ff7a48']], [3, ['#3c0f2c', '#6e1230', '#a81e38', '#df3a3c']]].map(([r, c]) => new Pen(16, 16).ball(8, 8, r, r - 1, c).bake());
    this.fire = [0, 1].map((f) => new Pen(16, 16).ball(8, 8, 6 + f, 7 - f, R.fire).ball(9, 8, 3, 3, ['#ffd050', '#fff4a0', '#fff', '#fff']).bake());

    // Two skies: the hills at golden hour, the shore as the light goes.
    const sky = (pal, sx, sy, glow) => field(W, H, fine(pal), (x, y) => { const d = Math.hypot(x - sx, (y - sy) * 1.3); return Math.min(1, Math.pow(Math.max(0, y / 172), 1.25) * 0.86 + Math.max(0, 1 - d / glow) * 0.42); }, 0.5);
    const day = ['#123a5e', '#1c5474', '#2f7c8c', '#5ba69a', '#a8cca0', '#f0dc92', '#ffc468', '#ffa054', '#ffe9a8'];
    const late = ['#1a1440', '#30205e', '#5a2c70', '#94386e', '#d0505c', '#f47c4c', '#ffb050', '#ffdc7c', '#fff2b8'];
    this.sky = [sky(day, 292, 128, 150), sky(late, 220, 142, 170)];
    this.sun = [new Pen(64, 64).ball(32, 32, 27, 27, ['#ffd872', '#ffe690', '#fff4b8', '#fffce0']).bake(), field(80, 80, ['#ff7a48', '#ffa850', '#ffe07c', '#fff6c0'], (x, y) => (Math.hypot(x - 40, y - 40) > 36 || (y > 42 && (y - 42) % 7 < (y - 40) / 9) ? null : 1 - y / 80))];
    const LW = 640;
    const mtn = (pal, base, amp, seed, snow) => {
      const peaks = Array.from({ length: 9 }, (_, i) => [rnd(seed + i) * LW, amp * (0.5 + rnd(seed + i + 40) * 0.7), 0.62 + rnd(seed + i + 9) * 0.3]);
      const cols = Array.from({ length: LW }, (_, x) => { let near = 1e9, side = 0; for (const [c, a, k] of peaks) { let d = x - c; if (d > LW / 2) d -= LW; if (d < -LW / 2) d += LW; const h = base - a + Math.abs(d) * k; if (h < near) { near = h; side = d; } } return [near, side, Math.min(base, near + rnd(Math.floor(x / 3) + seed) * 2)]; });
      return field(LW, H, pal, (x, y) => { const [near, side, top] = cols[x]; if (y < top) return null; const lit = side + Math.sin(y * 0.4 + x * 0.1) * 5 > 0 ? 0.74 : 0.25; return snow && y - near < 13 + Math.sin(x * 0.7) * 4 ? (side > 0 ? 1 : 0.75) : lit - Math.max(0, y - base + amp * 0.4) / 420; }, 0.35);
    };
    const hill = (pal, base, list, tree, seed) => {
      const c = field(LW, H, pal, (x, y) => { const top = base + loop(x, LW, list); return y < top ? null : Math.max(0, 0.95 - (y - top) / 34 + Math.sin((x + y * 2) * 0.16) * 0.09); }, 0.45);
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
    // tall clouds, lit from below by the sun
    const puff = (ramp, seed, w) => { const p = new Pen(w, 46), n = Math.floor(w / 8); for (let i = 0; i < n; i++) { const u = i / (n - 1), h = Math.sin(u * Math.PI), x = 8 + u * (w - 16); p.ball(x, 36 - h * rnd(seed + i) * 18, 6 + h * 7, 5 + h * 7, ramp, (a, b) => b < 38); } for (let x = 0; x < w; x++) if (p.get(x, 37)) p.set(x, 37, ramp[0]); return p.bake(); };
    const lit = [['#5ba69a', '#a8cca0', '#ffe9a8', '#fffbe0'], ['#4c9090', '#8cc0a8', '#ffd890', '#fff2c0']], fire = [['#7a3468', '#c04c64', '#ff9450', '#ffdc7c'], ['#5a2c70', '#94386e', '#e86454', '#ffb050']];
    this.clouds = [lit, fire].map((r, k) => [90, 64, 120, 50, 104].map((w, i) => puff(r[i % 2], i * 13 + k * 50, w)));
    // a castle on the far ridge and trees made of leaf clusters
    const keep = new Pen(70, 70), st = ['#1c4c60', '#2f6c74', '#5a9488', '#a4c89c']; for (const [x, w, h] of [[8, 10, 30], [22, 24, 26], [30, 10, 44], [48, 10, 34]]) { keep.box(x, 68 - h, w, h, st); for (let i = 0; i < w; i += 3) keep.rect(x + i, 66 - h, 2, 2, st[2]); for (let y = 72 - h; y < 64; y += 7) keep.rect(x + w / 2, y, 1, 3, '#ffe690'); keep.rect(x + 1, 68 - h, 2, h, st[1]); } for (const [x, h] of [[13, 30], [35, 44], [53, 34]]) keep.spike(x, 66 - h, 13, 13, ['#5a2c50', '#8a3a5a', '#c85a5a', '#ffa868']).rect(x, 48 - h, 1, 5, st[0]).rect(x + 1, 48 - h, 5, 3, '#ff7a5a'); this.keep = keep.rim('#ffe690', 0.5).bake();
    const oak = (ramp, seed) => { const p = new Pen(110, 118), b = R.dirt; for (let y = 0; y < 62; y++) { const w = 5 + (y / 62) ** 5 * 9 + (1 - y / 62) * 2, x = 55 + Math.sin(y * 0.06 + seed) * 4; for (let i = -w; i < w; i++) p.set(x + i, 55 + y, b[i < -w * 0.4 ? 1 : i > w * 0.5 ? 3 : Math.sin(i * 1.4 + Math.sin(y * 0.3 + i) * 1.2) > 0.4 ? 0 : 2]); } p.line(54, 66, 30, 46, b[1], 4).line(58, 62, 82, 44, b[2], 4); const C = [[55, 24, 24], [32, 36, 19], [80, 34, 19], [44, 46, 17], [68, 48, 17], [18, 48, 12], [94, 48, 12]]; for (const [x, y, q] of C) p.ball(x, y, q, q * 0.82, ramp); for (let i = 0; i < 520; i++) { const [x, y, q] = C[i % 7], a = rnd(i + seed) * TAU, d = Math.sqrt(rnd(i + 0.4)) * q * 1.06, X = Math.round(x + Math.cos(a) * d), Y = Math.round(y + Math.sin(a) * d * 0.84), k = Math.cos(a + 1.0) * d / q; const c = ramp[k > 0.35 ? 3 : k > -0.2 ? 2 : k > -0.6 ? 1 : 0]; p.rect(X, Y, 3, 1, c).rect(X + 1, Y + 1, 2, 1, ramp[Math.max(0, ramp.indexOf(c) - 1)]); } const far = p.rim('#fff0a0', 0.22); far.d = far.d.map((v) => v && blend(v, '#5f9c98', 0.17)); return far.bake(); };
    this.oaks = [oak(['#17504c', '#1c5c4a', '#36904c', '#90cc58'], 1), oak(['#98442f', '#ac4e34', '#e8863a', '#ffcc6c'], 4), oak(['#8a3668', '#a24476', '#e2729a', '#ffbcc0'], 7)];
    // evening colour laid over the mirrored sea, falling water, and what comes out of the boss
    this.deep = field(W, 64, fine(['#ffc098', '#e480b0', '#b060c8', '#8450c8', '#6c44bc']), (x, y) => y / 63, 0.5);
    this.fall = field(64, 64, ['#1c5c7c', '#2f84a0', '#58b0c8', '#a4e0e4', '#f0fffa'], (x, y) => { const n = Math.floor(x / 2), a = ((y + rnd(n + 3) * 64) % 64) / 64, b = ((y + rnd(n + 40) * 64) % 32) / 32; return 0.2 + rnd(n) * 0.22 + (a < 0.3 ? 0.42 * (1 - a / 0.3) + 0.12 : 0) + (b < 0.2 ? 0.14 : 0); }, 0.3);
this.gas = [[3, 0], [5, 0.05], [6.5, 0.2], [8, 0.38], [9.5, 0.58]].map(([q, thin], n) => { const p = new Pen(q * 3 + 6 | 0, q * 3 | 0), G = ['#76861c', '#a4b428', '#d2da3e', '#f2f684'], c = q * 1.5 + 2; p.ball(c - q * 0.55, c, q * 0.8, q * 0.7, G).ball(c + q * 0.7, c + 1, q * 0.7, q * 0.6, G).ball(c, c - q * 0.35, q, q * 0.8, G); p.d = p.d.map((v, i) => { const x = i % p.w, y = i / p.w | 0, e = Math.hypot((x - c) / (q * 1.45), (y - c) / (q * 1.05)); return v && bay(x + n, y) > thin * 0.7 + Math.max(0, e - 0.5) * 1.1 ? v : null; }); return p.bake(); });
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
      if (s.kind === 'ground') for (let i = 0; i < w / 30; i++) { const x = 12 + i * 30 + rnd(i + s.x) * 14, y = 14 + rnd(i + s.x + 4) * 10, k = Math.floor(rnd(i * 5 + s.x) * 4); if (k === 0) p.line(x, y, x + 7, y + 2, R.bone[2], 2).ball(x, y, 2, 2, R.bone).ball(x + 8, y + 3, 2, 2, R.bone); else if (k === 1) { const c = [R.blue, R.purple, R.red][i % 3]; p.spike(x + 3, y + 4, 6, 6, c).rect(x, y + 4, 6, 1, c[1]).rect(x + 1, y + 5, 4, 1, c[0]).set(x + 2, y + 1, '#fff'); } else if (k === 2) p.ball(x, y + 1, 4, 3.4, R.sand).ball(x, y + 1, 2, 1.6, deep).set(x, y + 1, R.sand[3]); else p.line(x, y - 6, x + 2, y, R.boot[2]).line(x + 2, y, x, y + 5, R.boot[2]).line(x + 1, y - 2, x + 5, y + 2, R.boot[2]); }
      g.drawImage(p.rim('#fff6b0', 0.35).outline(INK).bake(), x0 - 2, y0 - 4);
      const n = Math.floor(w / 13);
      for (let i = 0; i < n; i++) {
        const x = x0 + 5 + i * 13 + Math.floor(rnd(i + s.x) * 9), k = rnd(i * 7 + s.x + 3), q = new Pen(26, 20);
        if (x > x0 + w - 8) continue;
        if (shore) { if (k < 0.2) q.ball(8, 16, 4, 3, R.red, (a, y) => y < 18).rect(5, 14, 1, 3, R.cream[3]).rect(8, 13, 1, 4, R.cream[3]); else if (k < 0.3) { q.ball(8, 18, 5, 5, ['#7a2c50', '#c05478', '#f090a0', '#ffd0c8'], (a, y) => y < 19); for (const a of [-2, 0, 2]) q.rect(8 + a, 15 + Math.abs(a) / 2, 1, 4, '#c05478'); } else continue; }
        else if (k < 0.34) { const col = [R.red, R.gold, R.purple, R.cloud][Math.floor(rnd(i + 5 * s.x) * 4)]; q.rect(8, 12, 1, 7, R.leaf[3]).rect(6, 15, 2, 1, R.leaf[3]).ball(8.5, 10, 3, 3, col).set(8, 9, '#fff4a0'); }
        else if (k < 0.44 && s.kind === 'ground') q.ball(8, 16, 7, 6, R.leaf, (a, y) => y < 19).ball(15, 17, 6, 5, R.leaf, (a, y) => y < 19).set(7, 13, '#ff7a5a');
        else if (k < 0.62) q.line(6, 18, 4, 13, R.lime[2]).line(8, 18, 8, 11, R.lime[3]).line(10, 18, 12, 13, R.lime[2]); else continue;
        g.drawImage(q.outline(INK).bake(), x - 8, y0 - 18);
      }
    }
    return c;
  }

  burst(x, y, n, cols, sp = 60, up = 40, life = 0.6) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (0.4 + Math.random()); this.parts.push({ x: x / S, y: y / S, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, t: 0, life: life * (0.6 + Math.random() * 0.7), cols, s: Math.random() > 0.6 ? 3 : 2 }); } }

  /** Sulphur-yellow gas, rolling away behind the boss. */
  puff(x, y, n) { for (let i = 0; i < n; i++) this.parts.push({ x: x / S - this.look * (2 + i * 7), y: y / S + 1 - i * 2 - Math.random() * 3, vx: -this.look * (22 + i * 12 + Math.random() * 14), vy: -4 - Math.random() * 9, t: 0, life: 0.8 + Math.random() * 0.5, gas: 0.6 + Math.random() * 0.8 }); }

  /** Drawn behind the hero, thinning as it spreads. */
  vapour(cam) { for (const q of this.parts) if (q.gas) { const u = q.t / q.life, c = this.gas[Math.max(0, Math.min(4, Math.floor(u * 4 + q.gas * 1.2 - 0.8)))]; this.g.drawImage(c, Math.round(q.x) - cam - (c.width >> 1), Math.round(q.y) - (c.height >> 1)); } }

  event(e) {
    const f = R.fire.slice().reverse(), g = [...R.gold].reverse();
    if (e.type === 'coin') { this.burst(e.x, e.y, 8, ['#fff', ...g], 50, 20, 0.45); const last = this.parts.find((q) => q.coins && q.t < 0.35); if (last) { last.coins += 10; last.text = '+' + last.coins; last.t = 0; last.x = e.x / S; last.y = Math.min(last.y, e.y / S - 18); } else this.parts.push({ x: e.x / S, y: e.y / S - 18, vx: 0, vy: -22, t: 0, life: 0.7, text: '+10', coins: 10 }); }
    if (e.type === 'stomp') { this.burst(e.x, e.y, 16, ['#fff', '#fff4a0', '#ffae2c', '#df3a3c'], 90, 30); this.parts.push({ x: e.x / S, y: e.y / S - 8, vx: 0, vy: -36, t: 0, life: 0.8, text: '+50' }, { x: e.x / S, y: e.y / S, vx: 0, vy: 0, t: 0, life: 0.22, star: true }); }
    if (e.type === 'jump' || e.type === 'land' || e.type === 'slam') this.burst(e.x, e.y - 4, e.type === 'slam' ? 26 : 6, ['#fffbe0', '#f0dcb0', '#c8a884'], e.type === 'slam' ? 110 : 34, 12, 0.4);
    if (e.type === 'step') this.burst(e.x, e.y - 3, 2, ['#fffbe0', '#c8a884'], 14, 10, 0.3);
    if (e.type === 'djump') this.burst(e.x, e.y, 14, ['#fff', '#e8f4f4', '#b4d0e0'], 46, -10, 0.5);
    if (e.type === 'block' || e.type === 'power') this.burst(e.x, e.y, 14, ['#fff', ...g], 80, 30);
    if (e.type === 'toot') this.puff(e.x, e.y, 2); if (e.type === 'bossfire') this.puff(e.x, e.y, 3); if (e.type === 'bossfire') this.burst(e.x, e.y, 14, ['#fff', '#fff4a0', '#ffae2c', '#df3a3c'], 100, 14, 0.45);
    if (e.type === 'hurt') this.burst(e.x, e.y, 18, ['#fff', '#ff7a5a', '#a81e38'], 90, 30);
    if (e.type === 'fizz' || e.type === 'shoot' || e.type === 'bossfire' || e.type === 'bosshit') this.burst(e.x, e.y, e.type === 'bosshit' ? 24 : 8, f, 70, 10, 0.4);
    if (e.type === 'bossdie') for (let i = 0; i < 5; i++) this.burst(e.x + (Math.random() - 0.5) * 160, e.y + (Math.random() - 0.5) * 100, 26, f, 140, 60, 1.2);
  }

  spr(c, x, y, face = 1, sx = 1, sy = 1, white) { const g = this.g; g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(face * sx, sy); g.drawImage(white ? c.white : c.dusk && this.eve(x) ? c.dusk : c, -Math.floor(c.width / 2), -c.height + 1); g.restore(); }

  draw(sim, dt) {
    const g = this.g, t = sim.t;
    this.look = sim.boss.look; for (const e of sim.takeEvents()) this.event(e);
    const shake = sim.shake > 0 ? Math.round((Math.random() - 0.5) * sim.shake * 8) : 0;
    const cam = Math.round(sim.cam / S) + shake, mix = Math.max(0, Math.min(1, (sim.cam - 2250) / 420)); this.eve = (x) => mix * 2.2 - (1 - x / W) * 1.2 > 0.5;
    const scene = (k) => {
      g.drawImage(this.sky[k], 0, 0);
      if (!k) g.drawImage(this.sun[0], 260, 90); else g.drawImage(this.sun[1], 182, 92);
      // drifting cloud banks
      for (let i = 0; i < 8; i++) { const c = this.clouds[k][i % 5], d = 0.03 + (i % 3) * 0.025, x = ((rnd(i + k * 9) * 640 - cam * d + t * (1.5 + (i % 3))) % 640 + 640) % 640 - 130, y = (i % 3) * 22 + 4 + rnd(i + 7) * 14; g.drawImage(c, Math.round(x), Math.round(y)); }
      if (!k) { g.fillStyle = '#1c4c60'; for (let i = 0; i < 6; i++) { const x = Math.round(((i * 17 + (i % 2) * 9 + t * 11 - cam * 0.1) % 520 + 520) % 520 - 40), y = 58 + Math.abs(i - 2) * 4 + Math.round(Math.sin(t + i) * 2), f = Math.floor(t * 6 + i) % 2; g.fillRect(x, y, 1, 1); g.fillRect(x - 2, y - f, 2, 1); g.fillRect(x + 1, y - f, 2, 1); } }
      for (const [c, sp] of this.layers[k]) { const o = -((cam * sp) % c.width + c.width) % c.width; g.drawImage(c, Math.round(o), 0); if (o + c.width < W) g.drawImage(c, Math.round(o) + c.width, 0); if (!k && sp === 0.16) g.drawImage(this.keep, Math.round(176 - cam * 0.2), 84); }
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
      const o = Math.floor(t * 70) % 64, tick = Math.floor(t * 8); for (let i = 0; i < w; i += 64) { const n = Math.min(64, w - i); g.drawImage(this.fall, 0, 64 - o, n, o, x + i, 217, n, o); g.drawImage(this.fall, 0, 0, n, 64 - o, x + i, 217 + o, n, 64 - o); }
      for (let i = 0; i < w; i++) { const e = Math.min(i, w - 1 - i), lip = 216 + Math.round(Math.sin(i * 0.5 + t * 5) * 0.6 - (Math.max(0, 5 - e) ** 2) / 9); const foam = 234 - Math.round(2 * Math.abs(Math.sin(i * 0.21 + tick * 1.3)) + 2 * Math.abs(Math.sin(i * 0.47 - tick * 0.9))), s = Math.sin(i * 0.8 + tick * 2.1); g.fillStyle = '#f0fffa'; g.fillRect(x + i, lip, 1, 2); if (s > -0.5) g.fillRect(x + i, foam, 1, 2); g.fillStyle = '#a4e0e4'; g.fillRect(x + i, lip + 2, 1, 1); g.fillRect(x + i, foam + 2, 1, s > 0.3 ? 3 : 1); g.fillStyle = '#58b0c8'; g.fillRect(x + i, foam + (s > 0.3 ? 5 : 3), 1, 6); if (e < 2) { g.fillStyle = '#164a64'; g.fillRect(x + i, 218, 1, 22); } }
      for (let i = 0; i < 7; i++) { const u = (t * 1.3 + rnd(i)) % 1; g.fillStyle = u < 0.5 ? '#f0fffa' : '#a4e0e4'; g.fillRect(x + 4 + Math.floor(rnd(i + 5) * (w - 8) + Math.sin(i * 9) * u * 6), Math.round(233 - Math.sin(u * Math.PI) * (5 + rnd(i + 9) * 6)), 2, 2); }
    }
    for (const [px, k] of [[70, 0], [470, 1], [1010, 0], [1190, 2], [1640, 2], [1880, 0], [2290, 1], [2530, 0]]) { const x = Math.round(px / S) - cam; if (x > -70 && x < W + 70) { const c = this.oaks[k]; for (let y = 0; y < 118; y += 2) { const o = y < 62 ? Math.round(Math.sin(t * 1.3 + px + y * 0.05) * (1 - y / 62) * 1.6) : 0; g.drawImage(c, 0, y, 110, 2, x - 55 + o, 98 + y, 110, 2); } } }
    for (const [px, k] of [[2900, 0], [3140, 1], [3560, 2], [3850, 1], [4280, 0], [4420, 1]]) { const x = Math.round(px / S) - cam; if (x > -50 && x < W + 50) this.spr(this.palms[k], x, FLOOR / S + 2, k === 1 ? -1 : 1); }
    g.drawImage(this.world, cam, 0, W, H, 0, 0, W, H);
    for (const b of sim.blocks) { const x = Math.round(b.x / S) - cam; if (x > -20 && x < W + 20) { g.drawImage(this.block[b.used ? 1 : 0], x - 10, Math.round(b.y / S - 10 - Math.sin(b.bump * Math.PI) * 5)); if (!b.used && Math.floor(t * 9 - b.i) % 14 === 0) { g.fillStyle = '#fff'; g.fillRect(x + 4, b.y / S - 7 | 0, 3, 1); g.fillRect(x + 5, b.y / S - 8 | 0, 1, 3); } } }
    for (const c of sim.coinList) if (!c.got) { const x = Math.round(c.x / S) - cam; if (x > -10 && x < W + 10) g.drawImage(this.coin[Math.floor(t * 8 + c.i * 0.5) % 4], x - 9, Math.round(c.y / S) - 9); }
    for (const i of sim.items) this.spr(this.item[i.kind], i.x / S - cam, i.y / S);
    for (const e of sim.enemies) this.foe(e, cam, t);
    this.drawBoss(sim.boss, cam, t);
    this.vapour(cam); this.drawKid(sim, cam, t);
    for (const s of sim.shots) { g.save(); g.translate(Math.round(s.x / S) - cam, Math.round(s.y / S)); g.rotate(Math.floor(t * 12) * Math.PI / 2); g.drawImage(this.fire[0], -6, -6, 12, 12); g.restore(); if (Math.random() < 0.5) this.burst(s.x, s.y, 1, ['#fff4a0', '#ffae2c', '#a81e20'], 8, 0, 0.3); }
    for (const f of sim.fires) { const k = Math.floor(t * 14); for (let i = 3; i > 0; i--) { const w = i * 0.045; if (f.t < w) continue; const c = this.tail[i - 1]; g.drawImage(c, Math.round((f.x - f.vx * w) / S) - cam - 8, Math.round((f.y - f.vy * w) / S) - 8 - ((k + i) % 2)); } g.drawImage(this.fire[k % 2], Math.round(f.x / S) - cam - 8, Math.round(f.y / S) - 8); if (Math.random() < 0.6) this.burst(f.x, f.y, 1, ['#fff4a0', '#ff7a48', '#6e1230'], 18, 14, 0.5); }
    this.particles(dt, cam);
    for (let i = 0; i < 15; i++) { const f = Math.sin(t * 2 + i) * 6, x = ((rnd(i + 9) * 600 - cam * 1.1 - t * (12 + i)) % 460 + 460) % 460 - 16 + f, y = (rnd(i + 3) * 240 + t * (9 + rnd(i) * 9)) % 218; g.fillStyle = (mix > 0.5 ? ['#ffb050', '#ff7a5a'] : ['#ffc8c0', '#e87098', '#ffd070'])[i % (mix > 0.5 ? 2 : 3)]; g.fillRect(x | 0, y | 0, 2, Math.sin(t * 5 + i) > 0 ? 2 : 1); }
    // motes of light in the air
    for (let i = 0; i < 16; i++) { const x = ((rnd(i) * W * 1.4 - cam * 1.15 + t * 7) % (W + 20) + W + 20) % (W + 20) - 10, y = 60 + rnd(i + 50) * 140 + Math.sin(t + i) * 8; if (Math.sin(t * 2 + i * 3) > 0) { g.fillStyle = mix > 0.5 ? '#ffb050' : '#fff4a0'; g.fillRect(x | 0, y | 0, 1, 1); } }
  }

  /** The sea is a mirror: every row copies the picture above it and shakes it. */
  sea(t, cam) {
    const g = this.g, top = 150; this.mir ||= sheet(W, H); const m = this.mir.getContext('2d'); m.drawImage(this.cv, 0, 0);
    for (let y = top; y < 214; y++) { const d = (y - top) / 64, sy = Math.max(0, Math.round(top - 2 - (y - top) * 1.9)), o = Math.round(Math.sin(Math.floor(y / 2) * 1.7 + t * 3) * (0.6 + d * 4) + Math.sin(y * 0.31 - t * 2) * d * 3); g.drawImage(this.mir, 0, sy, W, 1, o, y, W, 1); if (o > 0) g.drawImage(this.mir, W - o, sy, o, 1, 0, y, o, 1); if (o < 0) g.drawImage(this.mir, 0, sy, -o, 1, W + o, y, -o, 1); }
    g.globalCompositeOperation = 'multiply'; g.drawImage(this.deep, 0, top); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#ffdc9c'; g.fillRect(0, top, W, 1);
    for (let y = top + 1; y < 208; y++) { const d = (y - top) / 64; for (let k = 0; k < 3; k++) { const w = Math.round((3 + d * 26) * (0.5 + 0.5 * Math.sin(y * 2.1 + t * 4 + k * 2))); g.fillStyle = k ? '#ff9c50' : '#fff2b8'; if ((y + k) % 3 === 0 && w > 0) g.fillRect(Math.round(222 + Math.sin(y * 1.7 + k * 3 + t * 1.3) * (5 + d * 40) - w / 2), y, w, 1); } if (y % 6 === 0) for (let i = 0; i < 6; i++) { const x = ((rnd(y + i) * 560 - cam * (0.1 + d * 0.5) + Math.sin(t * 0.8 + y) * 6) % 480 + 480) % 480 - 30; g.fillStyle = '#ff8c78'; g.fillRect(Math.round(x), y, 2 + d * 13 | 0, 1); g.fillStyle = '#34186c'; g.fillRect(Math.round(x) + 2, y + 1, 2 + d * 11 | 0, 1); } }
    // a breaker rolls in, then the wash: solid foam where the sea meets the sand
    const u = (t * 0.24) % 1, wave = (x, k) => Math.sin((x + cam) * 0.05 + k) * 1.6 + Math.sin((x + cam) * 0.17) * 0.8;
    for (let x = 0; x < W; x++) { const s = Math.sin((x + cam) * 0.09), b = Math.round(197 + u * 6 + wave(x, 2)), f = Math.round(208.5 + wave(x, 0) * 0.8 - Math.sin(t * 1.5) * 1.1); g.fillStyle = '#e8a4b4'; if (s > u - 0.5) g.fillRect(x, b, 1, 1); g.fillStyle = '#8c5470'; g.fillRect(x, f + 2, 1, 8); g.fillStyle = '#ffdccc'; g.fillRect(x, f, 1, s > 0.2 ? 2 : 1); g.fillStyle = '#d88ca8'; g.fillRect(x, f + (s > 0.2 ? 2 : 1), 1, 1); }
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
    const step = b.state === 'walk' ? [0, 1, 2, 1][Math.floor(b.walk) % 4] : 1, c = b.rear > 0.25 ? this.boss[2][Math.floor(t * 22) % 2 ? 0 : 2] : this.boss[b.mouth > 0.4 ? 1 : 0][step]; if (b.rear > 0.6 && Math.random() < 0.16) this.burst(b.x + b.look * (60 + Math.random() * 60), b.y - 138, 1, ['#fff', '#b4e4ff', '#7fb8f4'], 44, 60, 0.6);
    const br = b.state === 'sleep' ? Math.sin(t * 2) * 0.02 : 0, tell = b.state === 'tell' ? 0.06 * Math.sin(b.t * 50) : 0;
    this.spr(c, x + tell * 20, b.y / S + 1 - (b.rear > 0.5 ? 1 + (Math.floor(t * 14) % 2) : 0), b.look, 1, b.dead ? -1 : 1 + br - (b.state === 'tell' && b.next === 'leap' ? 0.12 : 0), b.hurt > 0 && Math.floor(t * 20) % 2);
  }

  drawKid(sim, cam, t) {
    const p = sim.p; if (p.inv > 0 && Math.floor(t * 16) % 2) return;
    if (!p.ground || Math.abs(p.vx) > 30 || !(this.still <= t)) this.still = t;
    const pose = p.dead || !p.ground ? (p.vy < 60 ? 10 : 11) : Math.abs(p.vx) > 30 ? 2 + (Math.floor(p.run * 1.3) % 8 + 8) % 8 : sim.hero === 'tom' && t - this.still > 1.6 && (t - this.still) % 4.2 > 1.6 ? 12 + Math.floor(t * 4) % 2 : Math.floor(t * 2) % 2, c = this.kids[sim.hero][pose];
    const x = p.x / S - cam, y = p.y / S;
    if (p.spin > 0) { this.g.save(); this.g.translate(Math.round(x), Math.round(y - 12)); this.g.rotate(-Math.floor((1 - p.spin) * 8) / 8 * TAU * p.face); this.g.scale(p.face, 1); this.g.drawImage(this.eve(x) ? c.dusk : c, -c.width >> 1, 13 - c.height); this.g.restore(); }
    else this.spr(c, x, y, p.face, 1 + p.squash * 0.6, 1 - p.squash * 0.7);
  }

  particles(dt, cam) {
    const g = this.g; g.font = '8px "Press Start 2P"'; g.textAlign = 'center';
    for (const q of this.parts) {
      q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.gas) { q.vx *= 1 - dt * 1.6; } else if (!q.text) q.vy += 160 * dt;
      const x = Math.round(q.x) - cam, y = Math.round(q.y);
      if (q.text) { g.fillStyle = INK; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [1, 2]]) g.fillText(q.text, x + a, y + b); g.fillStyle = '#fff4a0'; g.fillText(q.text, x, y); }
      else if (q.gas) continue;
      else if (q.star) { g.fillStyle = '#fff'; const r = 6 + q.t * 70 | 0; for (let a = 0; a < 8; a++) g.fillRect(x + Math.cos(a * TAU / 8) * r | 0, y + Math.sin(a * TAU / 8) * r | 0, 3, 3); }
      else { g.fillStyle = q.cols[Math.min(q.cols.length - 1, Math.floor(q.t / q.life * q.cols.length))]; g.fillRect(x, y, q.s, q.s); }
    }
    this.parts = this.parts.filter((q) => q.t < q.life);
  }
}
