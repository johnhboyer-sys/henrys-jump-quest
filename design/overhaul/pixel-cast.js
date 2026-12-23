// The rest of the pixel art cast: enemies and bosses from Henry's other worlds.
// Everyone faces right. Bosses other than Shellcracker attack from the front.
import { R, INK, TAU, Pen, bay, blend, onto, rnd } from './pixel-kit.js';

const FUR = ['#7c3210', '#c4611a', '#f39638', '#ffcf88'], WOLF = ['#262c46', '#465272', '#71809e', '#b6c4d8'], BLACK = ['#171026', '#2c2146', '#4a3a70', '#8472b4'];
const STEEL = ['#1e2438', '#434c66', '#7a88a4', '#c6d4e4'], DRAKE = ['#0f4038', '#1f7450', '#45ae66', '#a6e48c'], GOLD = R.gold;
const done = (p, k = 0.36) => p.rim('#ffe6a0', k).outline(INK);

function kitty(f) {
  const p = new Pen(42, 32), a = f / 4 * TAU, bob = Math.round(Math.abs(Math.sin(a)));
  for (let i = 0; i < 15; i++) { const t = i / 14, x = 9 - t * 6 + Math.sin(t * 3 + a) * 2.4 * t, y = 20 - bob - t * 15; p.ball(x, y, 2.2 - t * 0.5, 2.2, i % 5 > 2 ? [FUR[0], FUR[0], FUR[1], FUR[1]] : FUR); }
  for (const [x, o, back] of [[11, 0, 1], [22, 2, 1], [14, 1, 0], [25, 3, 0]]) { const s = Math.sin(a + o * TAU / 4) * 3.4, l = Math.max(0, Math.cos(a + o * TAU / 4)) * 2; p.line(x, 21 - bob, x + s, 28 - l, FUR[back ? 1 : 2], 3).rect(x + s, 29 - l, 4, 2, back ? FUR[1] : '#fff0d8'); }
  p.ball(18, 18 - bob, 11.5, 6.6, FUR).ball(20, 21 - bob, 7, 3.4, ['#c4611a', '#f3b468', '#ffe0b0', '#fff0d8'], (x, y) => y > 20 - bob);
  for (const x of [9, 13, 17]) p.line(x, 12 - bob + Math.abs(x - 13) * 0.3, x + 1, 16 - bob, FUR[0], 1).line(x + 1, 12 - bob + Math.abs(x - 13) * 0.3, x + 2, 15 - bob, FUR[1], 1);
  const y = 12 - bob; for (const x of [24, 33]) p.spike(x, y - 4, 7, 8, FUR).spike(x, y - 4, 3, 5, ['#d8607a', '#f08a90', '#ffb0a8', '#ffc8b8']);
  p.ball(29, y, 9, 7.6, FUR); p.line(29, y - 7, 29, y - 5, FUR[0]).line(26, y - 7, 26, y - 5, FUR[1]).line(32, y - 7, 32, y - 5, FUR[1]);
  p.ball(31.5, y + 3.4, 5, 3.4, ['#e0b890', '#f8dcb4', '#fff0d8', '#ffffff']);
  for (const x of [25, 32]) p.rect(x, y - 2, 4, 4, '#ecffd8').rect(x + 1, y - 2, 3, 4, '#3ea04c').rect(x + 2, y - 2, 1, 4, INK).set(x + 1, y - 2, '#fff');
  p.rect(31, y + 2, 2, 1, '#e8607c').set(32, y + 3, FUR[0]).set(31, y + 4, FUR[0]).set(33, y + 4, FUR[0]);
  const o = done(p); for (const [x0, y0, x1, y1] of [[35, y + 3, 40, y + 2], [35, y + 5, 40, y + 6], [27, y + 4, 21, y + 3], [27, y + 5, 21, y + 7]]) o.line(x0, y0, x1, y1, '#fff8e8'); return o;
}

function wolf(f) {
  const p = new Pen(54, 34), a = f / 4 * TAU, y = 16 - Math.round(Math.sin(a) * 1.4), s = Math.sin(a), c = Math.cos(a);
  for (let i = 0; i < 12; i++) { const t = i / 11; p.ball(11 - t * 9, y - 1 - t * 6 + Math.sin(a + t * 3) * 1.4, 1.6 + Math.sin(t * 2.6) * 2.4, 1.4 + Math.sin(t * 2.6) * 2.2, i > 8 ? [WOLF[1], WOLF[2], WOLF[3], '#eef4fa'] : WOLF); }
  const leg = (x, sw, back) => { const q = back ? [WOLF[0], WOLF[1]] : [WOLF[1], WOLF[2]]; p.line(x, y + 3, x + sw * 3.4, y + 9, q[1], 4).line(x + sw * 3.4 + 0.5, y + 9, x + sw * 6, 30 - Math.max(0, -sw) * 2.5, q[0], 3).rect(x + sw * 6, 31 - Math.max(0, -sw) * 2.5, 5, 2, q[1]); };
  leg(14, -s, 1); leg(31, c, 1);
  p.ball(22, y, 13.5, 7, WOLF).ball(32, y, 8, 8.2, WOLF); leg(11, s, 0); leg(29, -c, 0);
  for (let i = 0; i < 15; i++) { const x = 13 + i * 1.5; p.spike(x, y - 5 + Math.abs(i - 7) * 0.24, 3.4, 4, [WOLF[0], WOLF[0], WOLF[1], WOLF[2]]); }
  for (let i = 0; i < 26; i++) p.rect(14 + rnd(i) * 20, y - 3 + rnd(i + 8) * 7, 2, 1, WOLF[rnd(i + 3) > 0.5 ? 1 : 3]);
  p.ball(33, y + 3, 5, 5, [WOLF[2], WOLF[3], '#dfe8f2', '#ffffff'], (x, q) => q > y + 1);
  p.spike(35, y - 9, 6, 9, WOLF).spike(40, y - 9, 6, 10, WOLF).spike(40, y - 9, 2, 6, ['#6a3a58', '#a05a70', '#c87a84', '#c87a84']);
  p.ball(39, y - 5, 7.6, 6.4, WOLF).ball(46, y - 2.5, 5.6, 3.4, WOLF).ball(45, y + 0.8, 5.4, 2.4, [WOLF[2], WOLF[3], '#dfe8f2', '#ffffff']).rect(50, y - 5, 3, 3, INK).set(50, y - 5, '#8090b0');
  p.line(42, y + 0.6, 50, y + 0.6, INK).rect(47, y + 1, 1, 3, '#fff').rect(43, y + 1, 1, 2, '#fff').rect(39, y - 8, 4, 3, '#ffd23a').rect(41, y - 8, 1, 3, INK).line(37, y - 10, 43, y - 8, INK);
  return done(p);
}

function knight(f) {
  const p = new Pen(46, 54), s = [0, 1, 0, -1][f], y = 49 - Math.abs(s), RD = R.red;
  for (const [q, back] of [[-1, 1], [1, 0]]) { const x = 17 + q * 4 + s * q * 3; p.line(17 + q * 3, y - 11, x, y - 4, STEEL[back ? 0 : 1], 5).ball(x + 3, y - 1, 5.4, 3.6, back ? [STEEL[0], STEEL[0], STEEL[1], STEEL[2]] : STEEL, (_, b) => b < 51); }
  p.line(28, y - 20, 35, y - 16, STEEL[1], 4).ball(36, y - 15, 3, 3, STEEL); // sword arm
  p.line(37, y - 16, 40, y - 33, '#eef6ff', 2).line(39, y - 16, 42, y - 33, STEEL[2], 1).rect(33, y - 17, 9, 2, GOLD[2]).rect(36, y - 15, 2, 5, R.boot[2]).set(37, y - 10, GOLD[3]);
  p.ball(19, y - 16, 10.5, 9.5, STEEL).rect(10, y - 10, 19, 2, R.boot[1]).rect(18, y - 11, 4, 4, GOLD[2]).set(18, y - 11, GOLD[3]);
  for (let i = 0; i < 6; i++) p.set(12 + i * 3, y - 18 + (i % 2), STEEL[0]); p.line(20, y - 24, 20, y - 12, STEEL[1]);
  p.ball(28, y - 21, 4.6, 4, STEEL);
  // shield with a crown on it
  const sh = new Pen(p.w, p.h); for (let j = 0; j < 18; j++) { const h = j < 9 ? 7 : 7 - (j - 9) * 0.75; for (let i = -h; i < h; i++) sh.set(10 + i, y - 22 + j, Math.abs(i) > h - 1.6 || j === 0 ? GOLD[i < 0 ? 2 : 1] : RD[i < -2 ? 2 : 1]); } sh.rect(7, y - 14, 7, 3, GOLD[2]).set(7, y - 16, GOLD[3]).set(10, y - 17, GOLD[3]).set(13, y - 16, GOLD[3]).set(7, y - 15, GOLD[2]).set(10, y - 15, GOLD[2]).set(13, y - 15, GOLD[2]).set(10, y - 16, GOLD[2]); sh.outline(INK).d.forEach((v, i) => { if (v) p.d[i] = v; });
  const hy = y - 31; p.ball(21, hy, 9.4, 8.6, STEEL).rect(13, hy + 5, 16, 3, STEEL[1]).rect(18, hy - 2, 13, 4, INK).rect(19, hy - 3, 13, 1, STEEL[3]).rect(19, hy + 2, 12, 1, STEEL[2]);
  p.rect(22, hy - 1, 2, 2, '#ffd23a').rect(27, hy - 1, 2, 2, '#ffd23a').set(23, hy - 1, '#fff8c0').set(28, hy - 1, '#fff8c0'); for (const x of [21, 24, 27]) p.rect(x, hy + 4, 1, 3, STEEL[0]);
  for (let i = 0; i < 9; i++) p.ball(20 - i * 1.7, hy - 8 - Math.sin(i / 8 * 3) * 3 + (i > 5 ? (i - 5) * 1.6 : 0) + (i > 4 ? s : 0), 2.6, 2.4, RD);
  return done(p);
}

function dragon(f) {
  const p = new Pen(66, 54), w = [-1, -0.3, 0.7, 0.2][f], y = 30 - Math.round(w * 1.6);
  // a bat wing: an arm, three fingers, and skin stretched between them
  const wing = (x, col, k) => {
    const S0 = [x, y - 3], arm = w < 0 ? [x - 3 * k, y - 20 * k] : [x - 7 * k, y - 11 * k + w * 9], tips = w < 0 ? [[x - 21 * k, y - 21 * k], [x - 20 * k, y - 9 * k], [x - 11 * k, y - 1]] : [[x - 24 * k, y - 3 + w * 15], [x - 17 * k, y + 5 + w * 7], [x - 8 * k, y + 2 + w * 4]];
    const poly = [S0, arm]; tips.forEach((t, i) => { poly.push(t); const n = tips[i + 1] || S0; for (const u of [0.25, 0.5, 0.75]) { const mx = t[0] + (n[0] - t[0]) * u, my = t[1] + (n[1] - t[1]) * u, pull = Math.sin(u * Math.PI) * 0.26; poly.push([mx + (arm[0] - mx) * pull, my + (arm[1] - my) * pull]); } });
    const inside = (X, Y) => { let c = false; for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) { const [x1, y1] = poly[a], [x2, y2] = poly[b]; if (y1 > Y !== y2 > Y && X < (x2 - x1) * (Y - y1) / (y2 - y1) + x1) c = !c; } return c; };
    const q = new Pen(p.w, p.h); for (let Y = 0; Y < p.h; Y++) for (let X = 0; X < p.w; X++) if (inside(X + 0.5, Y + 0.5)) { const d = Math.hypot(X - arm[0], Y - arm[1]) / (26 * k) + (bay(X, Y) - 0.5) * 0.2; q.set(X, Y, col[d < 0.38 ? 2 : d < 0.85 ? 1 : 0]); }
    for (const t of tips) q.line(arm[0], arm[1], t[0], t[1], col[3]); q.line(S0[0], S0[1], arm[0], arm[1], col[3], 2).set(arm[0], arm[1] - 1, '#fff0c0').set(arm[0], arm[1] - 2, '#fff0c0'); q.outline('#0a2c28').d.forEach((v, n) => { if (v) p.d[n] = v; });
  };
  wing(36, ['#0c3834', '#134a42', '#19584a', '#2a7c58'], 0.92);
  for (let i = 0; i < 20; i++) { const t = i / 19; p.ball(24 - t * 19, y + 3 - Math.sin(t * 3 + w) * 3.4, 5 - t * 3.7, 4.6 - t * 3.3, DRAKE); } p.spike(4, y + 4 - Math.sin(3 + w) * 3.4, 8, 6, DRAKE).spike(4, y + 1, 5, 4, DRAKE);
  for (const x of [26, 37]) p.line(x, y + 6, x - 2 + w, y + 11, DRAKE[1], 3).rect(x - 3 + w, y + 12, 5, 2, DRAKE[2]).set(x + 2 + w, y + 13, '#fff0c0');
  p.ball(32, y + 2, 13, 8.4, DRAKE).ball(35, y + 5.4, 9.5, 4.8, ['#a8a848', '#d4d068', '#f0ec98', '#fffcc8'], (x, q) => q > y + 3); for (let x = 28; x < 44; x += 4) p.line(x, y + 4, x - 1, y + 9, '#a8a848');
  for (let i = 0; i < 7; i++) p.spike(20 + i * 4, y - 4 - Math.sin(i / 6 * 3) * 2.4, 4, 4, [DRAKE[0], DRAKE[0], '#1a5e48', DRAKE[1]]);
  p.ball(44, y - 4, 6, 6.6, DRAKE).ball(50, y - 9, 8, 6.6, DRAKE).ball(57, y - 7, 5.6, 4.2, DRAKE).rect(51, y - 4, 11, 1, DRAKE[0]).rect(58, y - 3, 1, 2, '#fff').rect(54, y - 3, 1, 2, '#fff').rect(60, y - 9, 1, 2, INK);
  p.spike(46, y - 14, 4, 8, ['#c8b070', '#e8d490', '#fff0b8', '#fffce0']).spike(51, y - 14, 4, 8, ['#c8b070', '#e8d490', '#fff0b8', '#fffce0']).ball(43, y - 9, 3, 4, [DRAKE[0], '#1a5e48', DRAKE[1], DRAKE[2]]);
  p.rect(50, y - 12, 5, 5, '#ffd23a').rect(50, y - 12, 5, 1, '#fff2a0').rect(53, y - 12, 1, 5, INK).line(48, y - 14, 55, y - 12, DRAKE[0], 1);
  for (let i = 0; i < 12; i++) p.rect(22 + rnd(i) * 18, y - 3 + rnd(i + 5) * 5, 2, 1, DRAKE[3]);
  wing(31, ['#17604a', '#23805a', '#38a066', '#a6e48c'], 1.05);
  return done(p);
}

function blackWidow(f) {
  const p = new Pen(38, 23); f = f ? 1 : 0;
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const kx = 19 + s * (11 + (i % 3) * 1.6), ky = 3 + i * 3 + (i % 2 ? f : -f) * 1.2, ex = 19 + s * (12.6 + i * 1.2), ey = 11 + i * 2.8; p.line(19 + s * 5, 10, kx, ky, BLACK[3], 1).line(kx, ky, ex, ey, BLACK[2], 1).set(kx, ky, BLACK[3]); }
  p.ball(19, 9.6, 8.6, 7.8, BLACK).ball(19, 16, 5.6, 4.2, BLACK);
  for (let j = 0; j < 9; j++) { const h = Math.abs(j - 4) * 0.95 + 1; p.rect(19 - h, 4 + j, h * 2, 1, j < 4 ? '#ff5a60' : j === 4 ? '#ff9a90' : '#f0284a'); }
  for (const x of [15, 21]) p.rect(x, 14, 3, 3, '#ffd23a').rect(x + 1, 15, 1, 2, INK).set(x, 14, '#fff8c0'); p.rect(17, 19, 1, 2, '#fff').rect(21, 19, 1, 2, '#fff');
  return p.rim('#d8c8ff', 0.4).outline('#0a0614');
}

export const FOES = { kitty: [0, 1, 2, 3].map((f) => () => kitty(f)), wolf: [0, 1, 2, 3].map((f) => () => wolf(f)), knight: [0, 1, 2, 3].map((f) => () => knight(f)), dragon: [0, 1, 2, 3].map((f) => () => dragon(f)), blackWidow: [0, 1].map((f) => () => blackWidow(f)) };

/** Boo Boo Bot Head: Shellcracker's family in olive with a head of brown hair. He puts on glasses when he is hurt, then a whole computer. */
export function botHead(turtle, mouth, step, gear, hot) {
  const map = { ...Object.fromEntries(R.green.map((c, i) => [c, ['#2c3414', '#56632a', '#7f9038', '#b3c25a'][i]])), ...Object.fromEntries(R.lime.map((c, i) => [c, ['#4a5a1c', '#75882c', '#a4b844', '#dcea84'][i]])), '#c0f090': '#dcea84', '#8c9c34': '#8a7a34' };
  return turtle(mouth, step, (q) => {
    q.d = q.d.map((v) => map[v] || v); const p = onto(q, 96, 90, 2, 24), hr = R.hair, bot = ['#4c5668', '#8c98a8', '#ccd4d8', '#ffffff'];
    // hair: a big swept mop
    if (gear < 2) { for (const [x, y, rx, ry] of [[70, 34, 14, 7], [58, 38, 7, 7], [78, 33, 9, 5]]) p.ball(x, y, rx, ry, hr); for (const [x, y, w, h] of [[58, 34, 8, 9], [65, 31, 9, 11], [72, 30, 9, 12], [80, 32, 8, 8]]) p.spike(x + (h > 10 ? 2 : 0), y, w, h, hr); for (const x of [60, 65, 70, 75, 80]) p.line(x, 31, x + 3, 37, hr[x % 2 ? 0 : 3]).line(x + 1, 31, x + 4, 37, hr[1]); }
    if (gear === 1) { for (const x of [66, 77]) { p.rect(x, 43, 10, 9, '#1c1030').rect(x + 1, 44, 8, 7, hot ? '#ff6a4a' : '#8ad8e8').rect(x + 1, 44, 8, 2, hot ? '#ffd0a0' : '#d8f8ff'); if (!hot) p.rect(x + 4, 46, 3, 4, '#df1a3c').rect(x + 5, 47, 1, 2, INK); p.line(x + 2, 50, x + 5, 45, '#ffffff'); } p.rect(75, 46, 3, 1, '#1c1030').line(60, 44, 66, 46, '#1c1030', 2); }
    if (gear === 2) { // the computer goes on like a helmet
      p.d = onto(p, p.w, p.h, 0, -11).d; p.rect(54, 22, 38, 33, bot[0]).rect(55, 23, 36, 31, bot[2]).rect(55, 23, 36, 2, bot[3]).rect(55, 23, 2, 31, bot[3]).rect(88, 25, 3, 29, bot[1]).rect(55, 52, 36, 2, bot[1]).rect(60, 28, 27, 20, '#0c2430').rect(61, 29, 25, 18, hot ? '#4a1018' : '#10383c');
      for (let y = 29; y < 47; y += 2) p.rect(61, y, 25, 1, hot ? '#641820' : '#164c4c'); const c = hot ? '#ff7a4a' : '#7cf4b0', k = hot ? '#fff0c0' : '#e0ffe8';
      for (const x of [65, 77]) p.rect(x, 33, 5, 6, c).rect(x + 1, 34, 3, 3, k); p.line(63, 30, 70, 33, c, 2).line(84, 30, 77, 33, c, 2); if (mouth) p.rect(68, 41, 12, 5, c).rect(70, 42, 8, 3, '#0c2430'); else for (let x = 67; x < 81; x++) p.set(x, 43 + (x % 4 < 2 ? 0 : 1), c);
      p.rect(58, 50, 6, 2, '#df3a3c').rect(66, 50, 3, 2, '#7cf4b0').rect(80, 50, 6, 1, bot[0]).rect(80, 52, 6, 1, bot[0]).line(62, 22, 57, 8, bot[0], 2).line(82, 22, 87, 10, bot[0], 2).ball(58, 7, 3, 3, R.red).ball(88, 9, 3, 3, R.gold);
      for (const [x, y] of [[58, 26], [88, 26], [58, 47]]) p.rect(x, y, 2, 2, bot[0]); 
      for (const [x, w] of [[57, 7], [64, 8], [71, 9], [79, 8]]) p.spike(x + 3, 23, w, 7, hr); p.d = onto(p, p.w, p.h, 0, 11).d;
    } else if (hot && !gear) for (const x of [70, 80]) p.rect(x - 1, 44, 6, 6, '#ff4a30').rect(x, 45, 4, 4, '#ffd070').rect(x + 1, 46, 2, 2, '#ffffff');
    return p;
  });
}

/** Gigalith: a stone-heavy knight with a gold belt and a lantern hammer. act 0 walk, 1 hammer up and visor blazing, 2 the throw. hurt 0-2 adds glowing cracks. */
export function gigalith(step, act, hurt) {
  const p = new Pen(116, 122), y = 118, S = STEEL, D = ['#141828', '#262e44', '#414c66', '#6c7a98'], hotv = act ? '#fff6c0' : '#ffb84a', cx = 52, lift = act === 1 ? 1 : 0, by = y - 26 - lift;
  // cape
  for (let j = 0; j < 58; j++) { const w = 17 + j * 0.42, sw = Math.sin(j * 0.12 + step) * 3 * j / 58; for (let i = -w; i < w * 0.2; i++) p.set(cx - 6 + i + sw, by - 40 + j, R.red[(i + Math.round(Math.sin(j * 0.1 + i * 0.5) * 2)) % 7 === 0 ? 0 : i < -w * 0.5 ? 1 : 2 - (j > 48 ? 1 : 0)]); }
  const plate = (x, q, rx, ry, r = S) => { const s = new Pen(p.w, p.h); s.ball(x, q, rx, ry, r); s.outline('#10131f'); s.d.forEach((v, i) => { if (v) p.d[i] = v; }); };
  // legs like two pillars
  for (const [s, r] of [[-1, D], [1, S]]) { const f = step * s * 4, up = Math.max(0, step * s) * 3; plate(cx + s * 11 + f * 0.5, y - 22, 9, 10, D); plate(cx + s * 11 + f, y - 11 - up, 8, 7, r); plate(cx + s * 12 + f + 2, y - 3 - up, 12, 6, r); p.rect(cx + s * 12 + f - 9, y - up, 22, 2, D[0]); for (let i = 0; i < 3; i++) p.rect(cx + s * 12 + f + 4 + i * 3, y - 5 - up, 1, 4, r[1]); }
  // an arm: dark mail above the elbow, bright plate below it, a gold cuff and a gauntlet
  const MAIL = ['#0e1220', '#1c2338', '#2e3850', '#46526e'], arm = (sx, sy, ex, ey, hx, hy, plateR, fist) => {
    const cap = (x0, y0, x1, y1, w0, w1, r, mail) => { const s = new Pen(p.w, p.h), L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L, uy = (y1 - y0) / L; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const t = Math.max(0, Math.min(1, ((x - x0) * ux + (y - y0) * uy) / L)), dx = x - x0 - ux * t * L, dy = y - y0 - uy * t * L, w = w0 + (w1 - w0) * t, d = Math.hypot(dx, dy) / w; if (d > 1) continue; const l = 0.52 - (dx * 0.6 + dy * 0.62) / w * 0.42 + (bay(x, y) - 0.5) * 0.12; s.set(x, y, mail && (x + (y >> 1)) % 3 === 0 ? r[0] : r[Math.max(0, Math.min(3, Math.floor(l * 4)))]); } s.outline('#10131f').d.forEach((v, n) => { if (v) p.d[n] = v; }); };
    cap(sx, sy, ex, ey, 7, 6, MAIL, true); cap(ex, ey, hx, hy, 7, 6.4, plateR); const ux = hx - ex, uy = hy - ey, L = Math.hypot(ux, uy) || 1; cap(hx - ux / L * 4 - uy / L * 6, hy - uy / L * 4 + ux / L * 6, hx - ux / L * 4 + uy / L * 6, hy - uy / L * 4 - ux / L * 6, 1.8, 1.8, GOLD);
    const f = new Pen(p.w, p.h); f.ball(hx + ux / L * 3, hy + uy / L * 3, 7, 6.6, fist).outline('#10131f').d.forEach((v, n) => { if (v) p.d[n] = v; }); for (const i of [-3, 0, 3]) p.rect(hx + ux / L * 3 + i, hy + uy / L * 3 - 1, 1, 4, fist[0]);
  };
  const FAR = ['#181d30', '#2b344c', '#465370', '#68789a'], far = act === 1 ? [cx + 40, by - 34] : act === 2 ? [cx + 33, by - 12] : [cx + 30, by - 4 + step];
  arm(cx + 24, by - 28, act === 1 ? cx + 36 : cx + 32, by - 18, far[0], far[1], FAR, FAR);
  // chest, belt
  plate(cx, by - 20, 24, 21, ['#232a40', '#4c5774', '#76849f', '#aebccf']); p.ball(cx + 4, by - 27, 17, 9, ['#4c5774', '#76849f', '#a2b0c6', '#d4e0ec']); p.line(cx + 4, by - 38, cx + 4, by - 6, S[1]).line(cx + 5, by - 38, cx + 5, by - 6, S[3]); for (const [x, q] of [[-15, -8], [-19, -18], [21, -8], [22, -16], [-12, -30], [18, -31]]) p.rect(cx + x, by + q, 2, 2, S[3]).set(cx + x + 1, by + q + 1, S[0]);
  for (let i = -9; i < 18; i += 3) p.line(cx + i, by - 10, cx + i + 1, by - 5, S[1]); p.rect(cx - 21, by - 3, 43, 6, R.boot[0]).rect(cx - 21, by - 3, 43, 1, R.boot[2]); plate(cx + 3, by, 7, 6, GOLD); p.rect(cx, by - 3, 6, 6, GOLD[1]).rect(cx + 1, by - 2, 4, 4, GOLD[3]);
  for (const s of [-1, 0, 1]) { p.box(cx + 1 + s * 11 - 5, by + 3, 10, 9, D); p.rect(cx + 1 + s * 11 - 5, by + 11, 10, 1, GOLD[1]); }
  if (hurt) for (const [x, q, n] of [[-10, -34, 9], [13, -20, 8], [-16, -14, 7], [8, -36, 6]].slice(0, hurt * 2)) { let X = cx + x, Q = by + q; for (let i = 0; i < n; i++) { const nx = X + (rnd(i + x) - 0.4) * 5, nq = Q + 2.4; p.line(X, Q, nx, nq, '#ff7a2a', 2).line(X, Q, nx, nq, '#ffe08a'); X = nx; Q = nq; } }
  // helmet with a visor that burns
  const hx = cx + 6, hy = by - 50; plate(hx - 1, by - 38, 15, 6, D); { const s = new Pen(p.w, p.h); for (let j = 0; j < 28; j++) { const w = j < 5 ? 11 + j * 0.9 : 15.4 - (j > 20 ? (j - 20) * 0.7 : 0); for (let i = -w; i < w; i++) s.set(hx + i, hy - 12 + j, S[j < 2 ? 3 : i < -w * 0.62 ? 1 : i < -w * 0.1 ? 2 + (bay(i & 3, j) > 0.62 ? 1 : 0) : i < w * 0.55 ? (j < 9 ? 3 : 2) : 1]); } s.outline('#10131f'); s.d.forEach((v, i) => { if (v) p.d[i] = v; }); }
  p.rect(hx + 2, hy - 12, 2, 27, S[3]).rect(hx + 4, hy - 12, 1, 27, S[1]).rect(hx - 9, hy - 3, 26, 6, '#0a0c16').rect(hx - 9, hy - 4, 26, 1, S[3]).rect(hx - 8, hy + 3, 25, 1, S[1]); p.rect(hx + 1, hy - 2, act ? 15 : 13, act ? 4 : 3, '#ff8a1e').rect(hx + 3, hy - 1, act ? 12 : 9, act ? 2 : 1, hotv);
  for (let i = 0; i < 5; i++) p.rect(hx - 3 + i * 4, hy + 7, 2, 6, D[0]); for (const [x, q] of [[-12, -8], [-12, 10], [11, 10]]) p.set(hx + x, hy + q, S[3]);
  p.rect(hx - 14, hy + 13, 28, 1, GOLD[1]);
  // near arm and the hammer with a light inside
  const hand = act === 1 ? [cx - 26, by - 52] : act === 2 ? [cx + 26, by - 18] : [cx - 30, by - 4 - step];
  const el = act === 1 ? [cx - 34, by - 36] : act === 2 ? [cx + 2, by - 14] : [cx - 32, by - 18];
  const ham = () => { const [x, q] = hand, up = act === 1 ? -1 : 1, dx = act === 2 ? 1 : 0, X = x + dx * 20, Q = q + (dx ? 2 : up * 17); p.line(x, q, X, Q, R.boot[2], 3).line(x, q, X, Q, R.boot[3], 1); const s = new Pen(p.w, p.h); s.rect(X - 10, Q - 7, 21, 15, S[1]).rect(X - 10, Q - 7, 21, 2, S[3]).rect(X - 10, Q + 6, 21, 2, S[0]).rect(X - 10, Q - 7, 3, 15, GOLD[2]).rect(X + 8, Q - 7, 3, 15, GOLD[1]).rect(X - 5, Q - 4, 11, 9, '#7a2c10').rect(X - 4, Q - 3, 9, 7, act ? '#ffe88a' : '#ffb44a').rect(X - 2, Q - 1, 5, 4, act ? '#ffffff' : '#ffe9a0').rect(X, Q - 4, 1, 9, '#7a2c10'); s.outline('#10131f'); s.d.forEach((v, i) => { if (v) p.d[i] = v; }); };
  ham(); arm(cx - 21, by - 28, el[0], el[1], hand[0], hand[1], S, ['#2c3650', '#5a6886', '#9aa8c0', '#e4eef8']);
  // shoulder plates: a layered pair, gold-edged, the near one bright and the far one in shade
  plate(cx + 26, by - 34, 9, 7, FAR); for (const [dy, rx] of [[4, 12], [0, 13]]) { const s = new Pen(p.w, p.h); s.ball(cx - 21, by - 31 + dy, rx, 8, S, (x, y) => y < by - 28 + dy); for (let i = -rx; i <= rx; i++) if (s.get(Math.round(cx - 21 + i), Math.round(by - 29 + dy))) s.rect(cx - 21 + i, by - 29 + dy, 1, 2, GOLD[i < 0 ? 3 : 2]); s.outline('#10131f').d.forEach((v, i) => { if (v) p.d[i] = v; }); }
  return p.rim('#ffd89a', 0.3).outline('#0a0814');
}

/** The Birthday Cake: one candle goes out for every hit. mood 0 sly, 1 mouth wide open, 2 ouch. */
export function cake(mood, lit, f, lean = 0) {
  const p = new Pen(108, 104), P1 = ['#8a1f56', '#d0417c', '#f47ca4', '#ffc4d4'], P2 = ['#a8306a', '#e2689c', '#ff9cc0', '#ffdcea'], IC = ['#d8a4c8', '#f4d0e4', '#fff0f8', '#ffffff'], SP = ['#6a3418', '#9c5a28', '#d08c48', '#f0c078'], bot = 100;
  const tier = (cx, top, h, w, ramp) => { for (let j = 0; j < h; j++) for (let i = -w; i <= w; i++) { const u = i / w, curve = Math.round(Math.sqrt(1 - u * u) * 4), y = top + j + curve; const l = 0.72 - u * 0.36 + (u < -0.7 ? -(-u - 0.7) * 1.2 : 0) + (bay(cx + i & 3, y & 3) - 0.5) * 0.14; p.set(cx + i, y, ramp[Math.max(0, Math.min(3, Math.floor(l * 4)))]); } };
  const lid = (cx, top, w, ramp) => p.ball(cx, top + 1, w + 0.5, 5, [ramp[1], ramp[2], ramp[3], ramp[3]]);
  const drip = (cx, top, w, seed) => { for (let i = -w; i <= w; i++) { const u = i / w, y = top + Math.round(Math.sqrt(1 - u * u) * 4), d = 5 + Math.round(3.4 * Math.sin(i * 0.42 + seed) + 1.6 * Math.sin(i * 0.9 + seed * 2)); for (let j = -2; j < d; j++) p.set(cx + i, y + j, j >= d - 1 ? IC[0] : u > 0.45 ? IC[1] : j > d - 3 ? IC[1] : IC[2]); } };
  const c0 = 52, c1 = 52 + lean, c2 = 52 + lean * 2;
  // plate, big tier, small tier
  p.ball(c0, bot - 1, 50, 5, ['#5a7ca8', '#94b8dc', '#d0e8f8', '#ffffff']);
  tier(c0, 60, 34, 43, P1); for (let i = -42; i <= 42; i++) { const y = 80 + Math.round(Math.sqrt(1 - (i / 43) ** 2) * 4); p.rect(c0 + i, y, 1, 3, SP[i > 20 ? 1 : 2]).set(c0 + i, y, SP[3]).set(c0 + i, y + 3, P1[0]); }
  for (let i = 0; i < 13; i++) { const x = c0 - 39 + i * 6.5, y = 92 + Math.round(Math.sqrt(1 - ((x - c0) / 43) ** 2) * 4); p.ball(x, y, 3.8, 3.2, IC); } lid(c0, 60, 43, P2); drip(c0, 60, 43, 1);
  for (let i = 0; i < 26; i++) { const x = c0 - 36 + rnd(i) * 70, y = 76 + rnd(i + 40) * 6; if (p.get(Math.round(x), Math.round(y)) !== IC[2]) p.rect(x, y, rnd(i) > 0.5 ? 2 : 1, rnd(i) > 0.5 ? 1 : 2, ['#ffe27a', '#8af0e0', '#ffffff', '#b48cff'][i % 4]); }
  tier(c1, 32, 28, 32, P2); for (let i = 0; i < 9; i++) { const x = c1 - 28 + i * 7, y = 60 + Math.round(Math.sqrt(1 - ((x - c1) / 33) ** 2) * 4); p.ball(x, y, 3.6, 3, IC); } lid(c1, 32, 32, P2); drip(c1, 32, 32, 4);
  // candles
  const cols = [R.red, ['#0c5a7c', '#1c98b8', '#5cdcea', '#c8fbff'], R.purple, ['#a8481a', '#ec7a1c', '#ffae4c', '#ffe0a0'], ['#14703c', '#2eac54', '#7ce87c', '#d8ffc0']];
  [-23, -12, 0, 12, 23].forEach((dx, i) => { const x = Math.round(c2 + dx), b = 33 + Math.round(Math.sqrt(1 - (dx / 32) ** 2) * 3) - 1, top = b - 17; p.rect(x - 2, top, 5, 18, cols[i][2]).rect(x - 2, top, 1, 18, cols[i][3]).rect(x + 2, top, 1, 18, cols[i][1]); for (let q = 0; q < 4; q++) p.line(x - 2, top + 3 + q * 5, x + 2, top + 1 + q * 5, '#ffffff'); p.rect(x, top - 2, 1, 2, '#3a1e1c'); if (i < lit) { const big = mood === 1 ? 3 : 0, w = Math.sin(f * 2 + i * 1.7); p.ball(x + 0.5, top - 5 - big * 0.6, 3 + big * 0.4, 3.6 + big * 0.6, R.fire).spike(x + 0.5 + w, top - 6 - big, 4 + big * 0.6, 6 + big, R.fire).rect(x, top - 5, 2, 3, '#ffffff'); } else p.rect(x + Math.round(Math.sin(f + i)), top - 6 - (f % 2), 1, 2, '#c8b8d8').rect(x - Math.round(Math.sin(f + i)), top - 9 - (f % 2), 1, 2, '#a898c0'); });
  // face
  const fx = c1 + 5, fy = 48; const K = '#3a0c30';
  if (mood === 2) for (const x of [-10, 9]) p.line(fx + x - 3, fy - 4, fx + x + 3, fy + 2, K, 2).line(fx + x + 3, fy - 4, fx + x - 3, fy + 2, K, 2);
  else for (const x of [-10, 9]) { p.ball(fx + x, fy - 1, 4.6, 5.4, ['#e8d8f0', '#fff', '#fff', '#fff']).ball(fx + x + 1.4, fy, 2.8, 3.6, [K, K, K, '#7a2060']).rect(fx + x, fy - 3, 2, 2, '#fff'); p.line(fx + x - 5, fy - (x < 0 ? 9 : 5), fx + x + 5, fy - (x < 0 ? 5 : 9), K, 2); }
  if (mood === 1) p.ball(fx, fy + 10, 9, 6.5, ['#4a0c30', '#4a0c30', '#6a1440', '#6a1440']).rect(fx - 6, fy + 4, 12, 2, '#fff').ball(fx, fy + 14, 5, 3, ['#d0305c', '#ff6a80', '#ff8a98', '#ff8a98'], (_, y) => y < fy + 16); else if (mood === 2) p.ball(fx, fy + 9, 4, 3.4, [K, K, K, '#6a1440']); else { p.line(fx - 7, fy + 7, fx - 2, fy + 10, K, 2).line(fx - 2, fy + 10, fx + 5, fy + 9, K, 2).line(fx + 5, fy + 9, fx + 8, fy + 5, K, 2).rect(fx + 1, fy + 11, 2, 2, '#fff'); }
  for (const x of [-18, 17]) p.ball(fx + x, fy + 6, 3.4, 2, ['#ff6a94', '#ff6a94', '#ff84a4', '#ff84a4']);
  return p.outline('#4a1040');
}
