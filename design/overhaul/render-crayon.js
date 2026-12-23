// Direction 3: Crayon Quest. The world is a sheet of notebook paper. Ahead of
// the player everything is a pencil sketch; running past it colours it in.
import { PLATFORMS, PITS, SHORE_X, FLOOR, WORLD_W } from './sim.js';

const W = 1280, H = 720, TAU = Math.PI * 2;
const rnd = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
const C = { ink: '#2c2a3e', red: '#e2342c', blue: '#2468d8', navy: '#2c3290', yellow: '#ffc414', orange: '#f58220', green: '#35a03c', lime: '#7cc42c', brown: '#8c5228', skin: '#f6b888', purple: '#8a40c0', pink: '#f468a0', sky: '#6cb8f0', grey: '#8a8a9c', white: '#fffdf4', sand: '#f0c060', teal: '#1c9c9c' };

/** A box of crayons. Wobble depends on the seed, so three seeds make a "boil". */
class Crayon {
  constructor(g, seed, pencil) { this.g = g; this.s = seed * 1000; this.pencil = pencil; g.lineCap = g.lineJoin = 'round'; }
  r() { return rnd(this.s += 1.37) - 0.5; }
  trace(pts, j, close) {
    const g = this.g, q = pts.map(([x, y]) => [x + this.r() * j, y + this.r() * j]); g.beginPath();
    if (close) { const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = q.length; g.moveTo(...m(q[n - 1], q[0])); for (let i = 0; i < n; i++) g.quadraticCurveTo(...q[i], ...m(q[i], q[(i + 1) % n])); g.closePath(); }
    else { g.moveTo(...q[0]); for (let i = 1; i < q.length - 1; i++) g.quadraticCurveTo(...q[i], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); g.lineTo(...q[q.length - 1]); }
  }
  line(pts, col = C.ink, w = 3.4, close = false, j = 2) {
    const g = this.g; if (this.pencil) { g.strokeStyle = '#6c6c80'; g.lineWidth = 1.5; g.globalAlpha = 0.6; this.trace(pts, j, close); g.stroke(); g.globalAlpha = 1; return; }
    g.strokeStyle = col; for (let i = 0; i < 2; i++) { g.lineWidth = w * (i ? 0.62 : 1); g.globalAlpha = i ? 0.6 : 0.88; this.trace(pts, j * (i ? 1.5 : 1), close); g.stroke(); } g.globalAlpha = 1;
  }
  fill(pts, col, o = {}) { // flat tint under a zigzag scribble that wanders past the lines a little
    if (this.pencil) return; const g = this.g, a = o.a ?? -0.9, gap = o.gap ?? 6.5, lw = o.w ?? 6.5; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    g.save(); this.trace(pts, 0, o.round !== false); g.fillStyle = o.under ?? col; g.globalAlpha = o.base ?? 0.62; g.fill(); g.lineWidth = o.spill ?? 3; g.strokeStyle = col; g.globalAlpha = 0.35; g.stroke(); this.trace(pts, 0, o.round !== false); g.clip();
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 6; g.translate(cx, cy); g.rotate(a); g.strokeStyle = col; g.lineWidth = lw; g.globalAlpha = 0.72; g.beginPath(); let k = 0; for (let y = -R; y < R; y += gap) { g.lineTo((k++ % 2 ? R : -R) + this.r() * 8, y + this.r() * 3.5); } g.stroke();
    // press harder on the shaded side, leave a waxy shine on the lit side
    if (o.shade !== false && R > 13) { g.rotate(-a); const dk = shade(col, -0.36), lt = shade(col, 0.42), stroke = (c0, al, w0, x, y, r2, n) => { g.strokeStyle = c0; g.globalAlpha = al; g.lineWidth = w0; g.beginPath(); for (let i = 0; i < n; i++) { const t = i / n * 2 - 1; g.moveTo(x + t * r2 - r2 * 0.32 + this.r() * 5, y + Math.abs(t) * -r2 * 0.18 + r2 * 0.4 + this.r() * 5); g.lineTo(x + t * r2 + r2 * 0.32 + this.r() * 5, y - r2 * 0.4 + this.r() * 5); } g.stroke(); }; const hw = (x1 - x0) / 2, hh = (y1 - y0) / 2, n = Math.max(4, Math.min(60, Math.round(hw / 2.6))); g.save(); g.beginPath(); g.moveTo(-hw - 9, hh + 9); g.lineTo(-hw - 9, hh * 0.62); g.quadraticCurveTo(hw * 0.45, hh * 0.5, hw * 0.62, -hh - 9); g.lineTo(hw + 9, -hh - 9); g.lineTo(hw + 9, hh + 9); g.clip(); stroke(dk, 0.42, Math.min(5, lw), 0, hh * 0.35, Math.max(hw, 8), n); g.restore(); if (R < 260) stroke(lt, 0.5, Math.min(4, lw * 0.7), -hw * 0.42, -hh * 0.45, hw * 0.3, Math.max(2, Math.round(n / 4))); }
    g.restore();
  }
  shape(pts, col, o = {}) { this.fill(pts, col, o); if (o.line !== null) this.line(pts, o.line ?? C.ink, o.lw ?? 3.2, true, o.j ?? 1.8); return this; }
  oval(x, y, rx, ry, col, o = {}) { const n = 14, p = []; for (let i = 0; i < n; i++) p.push([x + Math.cos(i / n * TAU + (o.rot || 0)) * rx * 1.05, y + Math.sin(i / n * TAU + (o.rot || 0)) * ry * 1.05]); return this.shape(p, col, o); }
  dot(x, y, r, col = C.ink) { const g = this.g; g.fillStyle = this.pencil ? '#6c6c80' : col; g.globalAlpha = this.pencil ? 0.5 : 0.95; g.beginPath(); g.ellipse(x + this.r(), y + this.r(), r, r * 1.08, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
  text(s, x, y, px, col = C.ink, rot = 0) { const g = this.g; g.save(); g.translate(x, y); g.rotate(rot); g.font = `${px}px "Gochi Hand"`; g.textAlign = 'center'; g.fillStyle = this.pencil ? '#8a8a9c' : col; g.globalAlpha = this.pencil ? 0.65 : 0.95; g.fillText(s, 0, 0); g.restore(); }
}
const shade = (h, k) => { if (h.length === 4) h = '#' + [...h.slice(1)].map((q) => q + q).join(''); return '#' + [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16); return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0'); }).join(''); };
const washPad = sheet(8, 8);
/** Wet paint: many thin see-through layers, with the darker rim that dries at the edge. */
function wash(g, x, y, rx, ry, col, seed, a = 0.5) {
  const n = 26, blob = (q, k, g2 = g) => { g2.beginPath(); for (let i = 0; i <= n; i++) { const t = i / n * TAU, w = 1 + (rnd(seed + (i % n) * 1.7) - 0.5) * 0.34 + (rnd(seed + q * 31 + (i % n)) - 0.5) * 0.2; g2.lineTo(x + Math.cos(t) * rx * w * k, y + Math.sin(t) * ry * w * k); } g2.closePath(); };
  g.save(); g.globalCompositeOperation = 'multiply'; { const K = 4, bw = Math.ceil(rx * 2.7 / K), bh = Math.ceil(ry * 2.7 / K), soft = washPad.getContext('2d'); if (washPad.width < bw || washPad.height < bh) { washPad.width = Math.max(washPad.width, bw); washPad.height = Math.max(washPad.height, bh); } soft.setTransform(1, 0, 0, 1, 0, 0); soft.clearRect(0, 0, washPad.width, washPad.height); soft.setTransform(1 / K, 0, 0, 1 / K, bw / 2 - x / K, bh / 2 - y / K); soft.fillStyle = col; for (let q = 0; q < 6; q++) { soft.globalAlpha = a / 5; blob(q, 1 - q * 0.05, soft); soft.fill(); } g.drawImage(washPad, 0, 0, bw, bh, x - bw * K / 2, y - bh * K / 2, bw * K, bh * K); } g.strokeStyle = shade(col, -0.12); g.lineWidth = 3; g.globalAlpha = a * 0.3; blob(0, 1); g.stroke(); g.lineWidth = 1.4; blob(1, 0.95); g.stroke();
  for (let i = 0; i < 12; i++) { g.globalAlpha = a * 0.35; g.fillStyle = col; const t = rnd(seed + i * 3) * TAU, d = 1 + rnd(seed + i) * 0.3; g.beginPath(); g.arc(x + Math.cos(t) * rx * d, y + Math.sin(t) * ry * d, 1.5 + rnd(seed + i * 7) * 6, 0, TAU); g.fill(); } g.restore();
}
const box = (x, y, w, h) => [[x, y], [x + w / 2, y - 1], [x + w, y], [x + w + 1, y + h / 2], [x + w, y + h], [x + w / 2, y + h + 1], [x, y + h], [x - 1, y + h / 2]];

/** Paper tooth: knock specks out of anything drawn in wax. */
let toothTile;
function tooth(g, w, h, amount = 1) {
  if (!toothTile) { toothTile = sheet(256, 256); const t = toothTile.getContext('2d'), im = t.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = Math.random(); im.data[i * 4 + 3] = v > 0.84 ? 150 : v > 0.7 ? 60 : 0; } t.putImageData(im, 0, 0); }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = amount; g.fillStyle = g.createPattern(toothTile, 'repeat'); g.fillRect(0, 0, w, h); g.restore();
}
/** Three boiling copies of a sprite at double size, with a paper-white backing so colours stay clean. */
function sprite(w, h, draw, frames = 1) {
  const S = 2; return Array.from({ length: frames }, (_, f) => [0, 1, 2].map((b) => {
    const a = sheet(w * S, h * S), g = a.getContext('2d'); g.scale(S, S); g.translate(w / 2, h - 8); draw(new Crayon(g, b + 1 + f * 7), f); tooth(g, a.width, a.height, 0.75);
    const c = sheet(w * S, h * S), k = c.getContext('2d'), m = sheet(w * S, h * S), n = m.getContext('2d'); n.drawImage(a, 0, 0); n.globalCompositeOperation = 'source-in'; n.fillStyle = '#fffaf0'; n.fillRect(0, 0, m.width, m.height);
    { const sh = sheet(w * S, h * S), z = sh.getContext('2d'); for (let i = 0; i < 12; i++) z.drawImage(m, Math.cos(i / 12 * TAU) * 7, Math.sin(i / 12 * TAU) * 7); z.globalCompositeOperation = 'source-in'; z.fillStyle = '#3a2c50'; z.fillRect(0, 0, w * S, h * S); c.shadow = sh; }
    for (let i = 0; i < 12; i++) k.drawImage(m, Math.cos(i / 12 * TAU) * 6, Math.sin(i / 12 * TAU) * 6); k.drawImage(a, 0, 0); c.w = w; c.h = h; return c;
  }));
}

/** Tom the wrestler in crayon. Poses as for henry(), plus 4-5: showing off his muscles. */
function buffTom(c, f) {
  const show = f > 3, q = f === 5 ? 2 : 0, leg = [[[-9, 0], [10, 0]], [[-19, -5], [18, 0]], [[4, 0], [-5, -9]], [[-17, -10], [16, -4]], [[-11, 0], [12, 0]], [[-11, 0], [12, 0]]][f];
  // each arm: elbow, then fist
  const arm = [[[-35, -32, -34, -17], [35, -32, 35, -17]], [[-36, -36, -40, -22], [35, -34, 44, -47]], [[-34, -32, -29, -17], [37, -36, 42, -50]], [[-40, -52, -36, -70], [40, -52, 37, -70]], [[-43, -50, -37, -71], [43, -50, 37, -71]], [[-43, -52, -35, -73], [43, -52, 35, -73]]][f];
  c.line([[-8, -46], [-24, -49 + f % 3], [-38, -42 - f % 3 * 2]], C.orange, 7, false, 3);
  for (const [i, [x, y]] of leg.entries()) { c.line([[i ? 6 : -6, -17], [x, y - 6]], C.navy, 10, false, 1); c.oval(x + 4, y - 3, 9, 5.4, C.brown); }
  const limb = ([ex, ey, hx, hy], s) => { const sx = s * 23; c.oval((ex + hx) / 2, (ey + hy) / 2, 7.4, 9.4, C.skin, { lw: 2.6, j: 1, rot: Math.atan2(hy - ey, hx - ex) + 1.57 }); c.oval((sx + ex) / 2 + s, (ey - 43) / 2 - (show ? 3 + q : 0), show ? 11.5 + q : 9.6, show ? 10 + q : 10, C.skin, { lw: 2.6, j: 1 }); c.oval(sx, -44, 9.6, 9, C.skin, { lw: 2.6, j: 1 }); c.oval(hx, hy, 7.6, 7, C.skin, { lw: 2.6, j: 0.8 }); c.line([[hx - 3, hy - 1], [hx - 2, hy + 3]], C.ink, 1.6, false, 0.5); c.line([[hx + 1, hy - 1], [hx + 2, hy + 3]], C.ink, 1.6, false, 0.5); };
  limb(arm[0], -1);
  c.shape([[-22, -48], [0, -52], [22, -48], [23, -36], [14, -22], [12, -13], [0, -11], [-12, -13], [-14, -22], [-23, -36]], C.blue, { a: 0.7 });
  c.line([[-15, -32], [-7, -29], [0, -32], [7, -29], [15, -32]], C.ink, 2.4, false, 0.8); c.line([[0, -45], [0, -20]], C.ink, 1.9, false, 0.7); for (const y of [-25, -20]) c.line([[-7, y], [7, y]], C.ink, 1.5, false, 0.7);
  c.line([[-12, -14], [0, -12], [12, -14]], C.brown, 6, false, 0.8); c.dot(1, -13, 3.2, C.yellow);
  limb(arm[1], 1);
  c.line([[-13, -49], [0, -46], [13, -49]], C.orange, 8, false, 1);
  c.oval(0, -66, 20, 18, C.skin, { a: -0.6 });
  c.shape([[-21, -70], [-18, -84], [-4, -91], [13, -88], [20, -75], [19, -70], [0, -72]], C.red, { a: 0.5 }); c.shape([[4, -74], [20, -76], [35, -70], [32, -65], [17, -68], [4, -68]], C.red); c.line([[-18, -68], [-19, -61]], C.brown, 6);
  for (const x of [1, 12]) { c.oval(x, -63.5, 4.3, 5.8, C.white, { lw: 1.8, base: 1, j: 0.8 }); c.dot(x + 1.3, -62.6, 2.5, C.ink); }
  c.dot(-8, -56, 3.8, '#ff9a9a'); c.line(show || f === 3 ? [[1, -55], [6, -49], [11, -51], [13, -56]] : [[0, -55], [6, -51.5], [13, -55]], C.ink, 2.6, show || f === 3, 1);
}
function henry(c, f) { // f: 0 stand, 1-2 run, 3 jump
  const leg = [[[-7, 0], [8, 0]], [[-17, -5], [16, 0]], [[3, 0], [-4, -9]], [[-15, -10], [14, -4]]][f], arm = [[[-19, -20], [19, -20]], [[-18, -34], [21, -26]], [[-21, -22], [19, -34]], [[-23, -48], [24, -50]]][f];
  c.line([[-8, -36], [-22, -38 + f], [-34, -32 - f * 2]], C.sky, 7, false, 3);
  for (const [i, [x, y]] of leg.entries()) { c.line([[i ? 5 : -5, -16], [x, y - 6]], C.grey, 8, false, 1); c.oval(x + 4, y - 3, 8, 5, C.brown); }
  c.shape([[-12, -38], [0, -40], [12, -38], [14, -24], [11, -12], [0, -10], [-11, -12], [-14, -24]], C.navy, { a: 0.7 });
  for (const [x, y] of [[-6, -29], [5, -32], [6, -19], [-5, -17]]) c.text('*', x, y + 8, 18, C.yellow);
  for (const [i, [x, y]] of arm.entries()) { c.line([[i ? 11 : -11, -34], [(x + (i ? 13 : -13)) / 2, (y - 32) / 2], [x, y]], C.ink, 3.4, false, 1); c.oval(x, y, 5, 5, C.skin, { lw: 2.4 }); }
  c.line([[-11, -39], [0, -36], [11, -39]], C.sky, 7, false, 1);
  c.oval(0, -58, 22, 20, C.skin, { a: -0.6 });
  c.shape([[-24, -54], [-25, -72], [-12, -85], [6, -87], [21, -78], [24, -65], [15, -69], [11, -62], [3, -70], [-5, -62], [-11, -69], [-17, -60]], C.brown, { a: 0.3 }); for (const [x, y, u, v] of [[-10, -84, -15, -95], [2, -87, 2, -98], [12, -83, 20, -93]]) c.line([[x, y], [u, v]], C.brown, 5);
  for (const x of [1, 13]) { c.oval(x, -56, 4.6, 6.4, C.white, { lw: 1.8, base: 1, j: 0.8 }); c.dot(x + 1.4, -55, 2.7, C.blue); }
  c.dot(-9, -48, 4, '#ff9a9a'); c.line(f === 3 ? [[2, -47], [6, -40], [12, -43], [14, -48]] : [[0, -47], [7, -43], [14, -47]], C.ink, 2.6, f === 3, 1);
}
const eyes = (c, x, y, s, look = 1) => { for (const k of [-1, 1]) { c.oval(x + k * 7 * s, y, 5 * s, 6 * s, C.white, { lw: 2, base: 1, j: 0.8 }); c.dot(x + k * 7 * s + look * s, y + 1, 2.4 * s); c.line([[x + k * 13 * s, y - 11 * s], [x + k * 3 * s, y - 6 * s]], C.ink, 3); } };
const FOES = {
  mushroom: [80, 76, (c, f) => { for (const k of [-1, 1]) c.oval(k * 9 + (f ? k * 3 : 0), -3 - (f && k > 0 ? 3 : 0), 8, 5, C.brown); c.shape([[-13, -26], [13, -26], [16, -12], [12, -4], [-12, -4], [-16, -12]], '#f8dcb0', { base: 0.9 }); c.shape([[-32, -26], [-26, -46], [-8, -58], [10, -57], [27, -45], [32, -26], [12, -22], [-12, -22]], C.red, { a: 0.5 }); for (const [x, y, r] of [[-14, -40, 6], [6, -47, 7], [20, -33, 5]]) c.oval(x, y, r, r, C.white, { base: 1, lw: 2 }); eyes(c, 0, -14, 0.72, 0); }],
  turtle: [100, 74, (c, f) => { for (const x of [-20, 14]) c.oval(x + (f ? 4 : 0), -4, 9, 6, C.lime); c.oval(36, -24, 13, 13, C.lime); c.shape([[-36, -12], [-30, -36], [-12, -50], [8, -49], [24, -35], [30, -12], [0, -8]], C.green, { a: 0.4 }); c.line([[-36, -12], [0, -7], [30, -12]], C.yellow, 7); for (const [x, y] of [[-16, -28], [2, -36], [14, -22], [-2, -20]]) c.line([[x - 6, y], [x - 3, y - 6], [x + 4, y - 6], [x + 7, y], [x + 3, y + 5], [x - 3, y + 5]], C.ink, 2, true); eyes(c, 39, -28, 0.6); c.line([[34, -17], [40, -19], [46, -16]], C.ink, 2.6); }],
  skeleton: [90, 92, (c, f) => { const s = f ? 7 : -7; c.line([[-3, -22], [-7 - s, -3], [-1 - s, -2]], C.ink, 4); c.line([[4, -22], [8 + s, -3], [14 + s, -2]], C.ink, 4); c.line([[0, -46], [0, -22]], C.ink, 4); for (const y of [-42, -35, -28]) c.line([[-11, y], [0, y - 2], [11, y]], C.ink, 3.4); c.line([[-10, -43], [-22, -30], [-17 - s / 2, -21]], C.ink, 3.6); c.line([[10, -43], [23, -36], [27, -46]], C.ink, 3.6); c.line([[20, -58], [31, -48], [23, -36]], C.orange, 6); c.shape([[-17, -58], [-15, -74], [0, -81], [15, -74], [17, -58], [9, -53], [8, -47], [-8, -47], [-9, -53]], C.white, { base: 1 }); for (const x of [-7, 8]) { c.dot(x, -63, 5); c.dot(x, -63, 1.7, C.red); } c.line([[-5, -52], [5, -52]], C.ink, 2.6); for (const x of [-3, 1, 5]) c.line([[x, -54], [x, -49]], C.ink, 1.6); }],
  fireFoe: [84, 98, (c, f) => { const k = f ? 5 : -5; c.shape([[0, -2], [-22, -8], [-27, -28], [-22, -44], [-17 - k, -62], [-9, -48], [0 + k, -82], [10, -52], [19 - k, -64], [24, -42], [27, -26], [20, -8]], C.orange, { a: 1.2, round: true, line: C.red }); c.shape([[0, -5], [-14, -11], [-15, -26], [-6, -40], [0, -50], [8, -38], [15, -25], [13, -10]], C.yellow, { a: 1.4, line: null }); eyes(c, 1, -25, 0.85, 0); c.line([[-6, -11], [1, -15], [8, -11]], C.ink, 3); }],
  spider: [104, 72, (c, f) => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) c.line([[s * 14, -22], [s * (28 + i * 3), -42 + i * 9 + (f ? 3 : 0)], [s * (36 + i * 2), -16 + i * 5]], C.ink, 3); c.oval(0, -24, 22, 20, C.purple, { a: 0.6 }); eyes(c, 0, -28, 0.85, 0); for (const x of [-6, 6]) c.line([[x - 2, -13], [x, -7], [x + 2, -13]], C.ink, 2); }],
  butterfly: [120, 90, (c, f) => { const k = f ? 0.55 : 1; for (const s of [-1, 1]) { c.shape([[s * 3, -40], [s * 22 * k, -68], [s * 44 * k, -64], [s * 46 * k, -46], [s * 28 * k, -34]], C.purple, { a: s * 0.7 }); c.shape([[s * 3, -34], [s * 26 * k, -33], [s * 36 * k, -18], [s * 22 * k, -6], [s * 8, -16]], C.pink, { a: s * -0.6 }); c.oval(s * 30 * k, -53, 7 * k, 7, C.yellow, { lw: 2 }); c.oval(s * 21 * k, -21, 5 * k, 5, C.sky, { lw: 2 }); c.line([[s * 2, -56], [s * 8, -70], [s * 14, -72]], C.ink, 2.4); } c.oval(0, -35, 5, 22, C.brown); eyes(c, 0, -52, 0.5, 0); }],
};
function shellcracker(c, f) { // f: 0-1 walk, 2 mouth open, 3-4 straining
  for (const [x, s] of [[-44, 1], [30, -1]]) { const k = f === 1 ? s * 5 : 0; c.shape([[x - 22 + k, -28], [x + 22 + k, -28], [x + 28 + k, -6], [x + 10 + k, 0], [x - 22 + k, -1], [x - 27 + k, -10]], C.lime); for (const q of [-10, 4, 18]) c.shape([[x + q + k, -8], [x + q + 10 + k, -8], [x + q + 6 + k, 4]], C.white, { base: 1, round: false, lw: 2.4 }); }
  c.shape([[-92, -26], [-116, -14], [-84, -14]], C.lime);
  c.shape([[-98, -24], [-94, -68], [-70, -106], [-32, -124], [8, -120], [42, -96], [58, -58], [60, -24], [-20, -16]], C.green, { a: 0.45, w: 9, gap: 9, lw: 5 }); c.line([[-98, -26], [-20, -17], [60, -26]], C.yellow, 13);
  for (const [x, y, r] of [[-62, -58, 18], [-22, -78, 21], [22, -62, 19], [-22, -40, 15]]) c.line(Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * TAU / 6) * r, y + Math.sin(i * TAU / 6) * r * 0.86]), C.ink, 3.4, true, 3);
  for (const [x, y, r] of [[-84, -88, -0.7], [-44, -118, -0.25], [2, -121, 0.12], [40, -96, 0.6]]) { const p = (a, b) => [x + a * Math.cos(r) - b * Math.sin(r), y + a * Math.sin(r) + b * Math.cos(r)]; c.shape([p(-13, 6), p(0, -34), p(13, 6)], C.white, { base: 1, round: false }); }
  if (f > 2) { // fists up, eyes screwed shut, teeth gritted, going red
    const j = f === 3 ? -1.5 : 1.5; c.oval(75 + j, -75, 38, 34, C.lime, { a: 0.7, lw: 4.4 }); c.fill(Array.from({ length: 12 }, (_, q) => [75 + j + Math.cos(q / 12 * TAU) * 33, -78 + Math.sin(q / 12 * TAU) * 28]), '#ff8a6a', { a: 0.3, base: 0.6, gap: 8, w: 4, shade: false });
    c.oval(54 + j, -62, 13, 12, C.pink, { lw: 3.4 }); c.shape([[70 + j, -66], [124 + j, -66], [126 + j, -46], [72 + j, -44]], C.white, { base: 1, lw: 4 }); c.line([[70 + j, -56], [125 + j, -56]], C.ink, 2.8); for (const x of [81, 92, 103, 114]) c.line([[x + j, -66], [x + j, -45]], C.ink, 2.6); c.shape([[70 + j, -74], [102 + j, -84], [130 + j, -70], [124 + j, -64], [72 + j, -64]], C.yellow, { a: 0.3 });
    for (const [x, s] of [[62, 1], [92, -1]]) { c.oval(x + j - s * 2, -94, 13, 13, '#ffd0b8', { line: null, base: 0.95, shade: false }); c.line([[x + j - s * 11, -104], [x + j + s * 9, -94], [x + j - s * 11, -84]], C.ink, 6, false); } c.line([[46 + j, -118], [72 + j, -105]], C.ink, 7); c.line([[110 + j, -116], [84 + j, -105]], C.ink, 7); c.line([[60 + j, -126], [66 + j, -132], [72 + j, -124], [79 + j, -131]], C.red, 3.6);
    for (const [x, y] of [[28, -112], [112, -126], [128, -100]]) c.shape([[x, y - 10], [x + 6, y + 2], [x, y + 8], [x - 6, y + 2]], C.sky, { base: 0.9, lw: 2.6 });
    for (const [x, y] of [[88 - j, -22], [54 + j, -14]]) { c.shape([[x - 36, y - 12], [x - 12, y - 6], [x + 2, y - 14], [x + 12, y], [x - 8, y + 12], [x - 38, y + 8]], C.lime, { lw: 4 }); c.oval(x + 10, y - 15, 17, 16, C.lime, { lw: 4.4 }); for (const q of [2, 9, 16]) c.line([[x + q, y - 29], [x + q + 1, y - 17]], C.ink, 3); c.line([[x - 1, y - 13], [x + 10, y - 17], [x + 22, y - 12]], C.ink, 3); }
    return;
  }
  const open = f === 2; c.oval(74, -74, 36, 33, C.lime, { a: 0.7, lw: 4.4 }); if (open) { c.shape([[76, -64], [122, -66], [118, -40], [96, -30], [74, -44]], '#a01c30', { base: 0.9 }); c.shape([[72, -44], [100, -34], [116, -40], [108, -24], [80, -28]], C.yellow); c.shape([[70, -80], [104, -90], [130, -72], [120, -63], [74, -64]], C.yellow); for (const x of [84, 98, 110]) c.shape([[x, -65], [x + 9, -65], [x + 5, -52]], C.white, { base: 1, round: false, lw: 2.4 }); }
  else { c.shape([[70, -72], [100, -82], [130, -64], [118, -50], [84, -46], [68, -54]], C.yellow, { a: 0.3 }); c.line([[74, -58], [96, -62], [124, -60]], C.ink, 3.4); for (const x of [82, 100]) c.shape([[x, -61], [x + 10, -62], [x + 5, -48]], C.white, { base: 1, round: false, lw: 2.4 }); }
  for (const x of [66, 91]) { c.oval(x, -92, 10, 12, C.white, { base: 1 }); c.dot(x + 3, -90, 5.5, C.red); c.dot(x + 3, -90, 2.4); } c.line([[52, -112], [74, -101]], C.ink, 6); c.line([[104, -110], [85, -101]], C.ink, 6);
}

/** Only the first shot of a volley gets a word, so they never pile up. */
const sim1 = (r, e) => { const now = performance.now(), ok = now - (r.lastToot || 0) > 900; if (ok) r.lastToot = now; return ok; };

export class CrayonRenderer {
  constructor(canvas) { this.cv = canvas; this.D = Math.min(1.5, Math.max(1, devicePixelRatio || 1)); canvas.width = W * this.D; canvas.height = H * this.D; this.g = canvas.getContext('2d'); this.fx = []; this.ready = document.fonts.load('40px "Gochi Hand"').then(() => this.build()); }

  build() {
    // paper
    this.paper = sheet(W, H); let g = this.paper.getContext('2d'); g.fillStyle = '#fdf6e4'; g.fillRect(0, 0, W, H); for (let i = 0; i < 5200; i++) { g.fillStyle = rnd(i) > 0.5 ? '#efe2c2' : '#ffffff'; g.globalAlpha = 0.4; g.fillRect(rnd(i + 0.3) * W, rnd(i + 0.7) * H, 1 + rnd(i) * 5, 1); } g.globalAlpha = 1;
    for (let i = 0; i < 9; i++) { const l = g.createRadialGradient(rnd(i) * W, rnd(i + 4) * H, 10, rnd(i) * W, rnd(i + 4) * H, 260); l.addColorStop(0, i % 2 ? 'rgba(214,180,120,.13)' : 'rgba(255,255,255,.3)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, W, H); }
    // lamp light, a turned corner, tape and the wire binding all sit above the drawing
    this.over = sheet(W, H); g = this.over.getContext('2d'); let l = g.createRadialGradient(420, 120, 200, 560, 330, 960); l.addColorStop(0, 'rgba(255,236,190,.14)'); l.addColorStop(0.55, 'rgba(120,80,60,0)'); l.addColorStop(1, 'rgba(70,40,60,.42)'); g.fillStyle = l; g.fillRect(0, 0, W, H);
    l = g.createLinearGradient(0, 0, 0, 34); l.addColorStop(0, 'rgba(60,40,60,.5)'); l.addColorStop(1, 'rgba(60,40,60,0)'); g.fillStyle = l; g.fillRect(0, 0, W, 34); for (let x = 22; x < W; x += 34) { g.fillStyle = '#3a2c3c'; g.beginPath(); g.arc(x, 15, 6.5, 0, TAU); g.fill(); for (const d of [-3, 3]) { g.lineWidth = 4; g.strokeStyle = '#5c6070'; g.beginPath(); g.moveTo(x + d, 15); g.quadraticCurveTo(x + d + 3, 4, x + d, -8); g.stroke(); g.lineWidth = 1.5; g.strokeStyle = '#f4f6ff'; g.beginPath(); g.moveTo(x + d - 0.7, 13); g.quadraticCurveTo(x + d + 2, 4, x + d - 0.7, -8); g.stroke(); } }
    g.save(); g.translate(W, H); g.fillStyle = '#7a5a48'; g.beginPath(); g.moveTo(0, -86); g.lineTo(0, 0); g.lineTo(-98, 0); g.fill(); l = g.createLinearGradient(-62, -58, -26, -22); l.addColorStop(0, '#fffaf0'); l.addColorStop(0.5, '#e8d8bc'); l.addColorStop(1, '#b89c80'); g.shadowColor = 'rgba(40,20,40,.5)'; g.shadowBlur = 14; g.shadowOffsetX = -4; g.shadowOffsetY = -4; g.fillStyle = l; g.beginPath(); g.moveTo(0, -86); g.quadraticCurveTo(-44, -70, -64, -64); g.quadraticCurveTo(-78, -34, -98, 0); g.quadraticCurveTo(-52, -36, 0, -86); g.fill(); g.restore();
    this.kids = { tom: sprite(128, 124, buffTom, 6), henry: sprite(100, 116, henry, 4) };
    this.foes = {}; for (const k in FOES) this.foes[k] = sprite(FOES[k][0], FOES[k][1] + 14, FOES[k][2], 2); this.boss = sprite(280, 186, shellcracker, 5);
    const coin = (k) => (c) => { c.oval(0, -14, 13 * k, 15, C.yellow, { line: C.orange, a: 0.6 }); if (k > 0.5) c.line([[0, -20], [0, -8]], C.orange, 3); }; this.coin = [1, 0.62, 0.2, 0.62].map((k) => sprite(46, 46, coin(k))[0]);
    this.blk = [false, true].map((u) => sprite(80, 78, (c) => { c.shape(box(-27, -55, 54, 54), u ? C.brown : C.yellow, { round: false, lw: 4, a: u ? 0.8 : -0.8 }); if (!u) c.text('?', 0, -10, 56, C.red, 0.05); })[0]);
    this.items = { cloud: sprite(80, 64, (c) => { c.shape([[-28, -8], [-30, -22], [-17, -29], [-6, -42], [10, -38], [17, -28], [30, -22], [27, -7], [0, -3]], '#d4ecfc', { line: C.blue }); eyes(c, 0, -20, 0.5, 0); })[0], fireball: sprite(64, 74, (c) => { c.shape([[0, -2], [-18, -10], [-19, -26], [-8, -38], [2, -56], [10, -36], [19, -25], [17, -9]], C.orange, { line: C.red }); c.oval(0, -16, 9, 9, C.yellow, { line: null }); })[0] };
    const tongue = (k, y, s, w) => [[14 * s, y], [6 * s, y - 15 * s], [-14 * s, y - 13 * s], [-44 * s - k * 5, y - 20 * s + w], [-26 * s, y - 4 * s], [-58 * s + k * 7, y + 1 + w], [-26 * s, y + 6 * s], [-40 * s - k * 4, y + 17 * s - w], [-10 * s, y + 13 * s], [8 * s, y + 13 * s]];
    this.flame = [0, 1].map((k) => sprite(150, 80, (c) => { c.shape(tongue(k, -34, 1.12, k * 3), C.orange, { line: C.red, a: 1, lw: 4.6 }); c.shape(tongue(k, -34, 0.66, -k * 2).map(([x, y]) => [x + 3, y]), C.yellow, { line: C.orange, lw: 3 }); c.oval(5, -34, 5, 5, C.white, { line: null, base: 0.9 }); })[0]);
    this.gas = sprite(120, 100, (c) => { for (const [x, y, r] of [[-24, -34, 17], [22, -34, 19], [-6, -52, 19], [4, -28, 17]]) c.oval(x, y, r, r * 0.9, C.lime, { line: C.green, lw: 3, a: 0.4 }); c.line([[-12, -40], [-4, -46], [4, -40], [-1, -34]], C.green, 3); })[0];
    this.ball = sprite(60, 60, (c) => { c.oval(0, -22, 15, 14, C.orange, { line: C.red, a: 1 }); c.oval(1, -22, 7, 7, C.yellow, { line: null }); })[0]; this.star = [0, 1].map((k) => sprite(150, 150, (c) => { const p = Array.from({ length: 20 }, (_, i) => { const r = i % 2 ? 26 : 58 + rnd(i + k) * 10; return [Math.cos(i / 20 * TAU) * r, -66 + Math.sin(i / 20 * TAU) * r]; }); c.shape(p, C.yellow, { round: false, line: C.red, lw: 4 }); })[0]);
    // The whole level twice: pencil sketch, then full crayon.
    this.far = [true, false].map((p) => this.scenery(p)); this.near = [true, false].map((p) => this.terrain(p));
    this.mask = sheet(WORLD_W / 4, H / 4); this.mg = this.mask.getContext('2d'); this.mg.lineCap = this.mg.lineJoin = 'round'; this.inked = -100;
    this.tmp = sheet(W, H); this.tg = this.tmp.getContext('2d');
  }

  scenery(pencil) { // parallax page: 45% of camera speed
    const w = 2800, cv = sheet(w, H), g = cv.getContext('2d'), c = new Crayon(g, 5, pencil);
    if (!pencil) {
      for (let i = 0; i < 15; i++) wash(g, i * 108 + 10, 90 + rnd(i) * 170, 170 + rnd(i + 5) * 70, 90 + rnd(i + 8) * 60, ['#8ccaf4', '#a8dcf8', '#78b8ee', '#b4d4fa'][i % 4], i * 11, 0.62);
      for (let i = 0; i < 9; i++) wash(g, i * 200 + 60, 400 + rnd(i) * 50, 190, 70, ['#fde6a8', '#ffd4b8'][i % 2], i * 7 + 200, 0.5);
      for (let i = 0; i < 24; i++) { const y = 40 + (i % 5) * 100; wash(g, 1880 + (i * 97) % 1060, y, 190, 80, ['#f49cc0', '#f8a8a0', '#ffbc80', '#ffd488', '#ffe8a0'][i % 5], i * 17 + 90, 0.68); }
      for (let y = 20; y < 420; y += 17) { g.globalAlpha = 0.34 - y / 1700; g.strokeStyle = '#58b0f0'; g.lineWidth = 11; g.beginPath(); for (let x = -10; x < 1700; x += 40) g.lineTo(x, y + Math.sin(x * 0.011 + y) * 7 + rnd(x + y) * 6); g.stroke(); } for (let y = 10; y < 470; y += 15) { g.globalAlpha = 0.5; g.strokeStyle = ['#f88cb0', '#ffa468', '#ffc84c', '#ffe07c'][Math.min(3, Math.floor(y / 118))]; g.lineWidth = 11; g.beginPath(); for (let x = 1660 + rnd(y) * 70; x < w + 20; x += 40) g.lineTo(x, y + Math.sin(x * 0.012 + y) * 7 + rnd(x + y) * 6); g.stroke(); } g.globalAlpha = 1; }
    // sun with a face, and its setting twin over the sea
    const sun = (x, y, r) => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, k = i % 2 ? 1.75 : 1.45; c.line([[x + Math.cos(a) * r * 1.18, y + Math.sin(a) * r * 1.18], [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]], i % 2 ? C.orange : C.yellow, 8); } c.oval(x, y, r, r, C.yellow, { line: C.orange, lw: 5, w: 10, gap: 9 }); };
    sun(640, 160, 62); for (const x of [620, 660]) c.oval(x, 150, 6, 9, C.ink, { base: 1 }); c.line([[606, 174], [640, 196], [676, 172]], C.ink, 4.5);
    c.shape([[0, 470], [90, 300], [150, 250], [230, 380], [300, 300], [380, 220], [470, 350], [560, 440], [640, 480], [600, 560], [0, 560]], '#9c94d8', { a: 0.9, w: 11, gap: 12, round: false, lw: 4 }); c.shape([[112, 284], [150, 250], [186, 306], [160, 296], [142, 312]], C.white, { base: 1, round: false }); c.shape([[340, 258], [380, 220], [424, 288], [392, 272], [366, 292]], C.white, { base: 1, round: false });
    c.shape([[780, 500], [900, 330], [985, 250], [1090, 390], [1170, 320], [1290, 440], [1400, 520], [1300, 580], [800, 580]], '#9c94d8', { a: 0.9, w: 11, gap: 12, round: false, lw: 4 }); c.shape([[944, 288], [985, 250], [1030, 312], [996, 296], [968, 316]], C.white, { base: 1, round: false });
    c.shape([[-40, 720], [-40, 540], [140, 450], [330, 470], [520, 540], [760, 440], [980, 450], [1200, 540], [1420, 470], [1600, 560], [1700, 720]], C.lime, { a: -0.35, w: 12, gap: 12, lw: 4.5 });
    const cloud = (x, y, k) => c.shape([[-70, 20], [-86, -4], [-60, -24], [-38, -50], [0, -56], [30, -42], [62, -30], [84, 0], [64, 22], [0, 28]].map(([a, b]) => [x + a * k, y + b * k]), C.white, { base: 1, line: C.blue, lw: 4 }); cloud(210, 120, 0.9); cloud(440, 90, 0.6); cloud(960, 110, 1); cloud(1290, 170, 0.8); cloud(1960, 110, 0.8); cloud(2560, 170, 0.9);
    for (const x of [330, 352, 1120, 1145]) c.line([[x - 11, 190 + x % 7], [x - 5, 182], [x, 190], [x + 6, 182], [x + 12, 190]], C.ink, 3);
    // more hills in front, with fields, fences and flowers
    c.shape([[-40, 740], [-40, 610], [160, 560], [380, 600], [560, 640], [800, 560], [1040, 590], [1260, 640], [1480, 580], [1660, 640], [1700, 740]], '#4cae40', { a: 0.5, w: 11, gap: 11, lw: 4.5 }); for (let i = 0; i < 7; i++) c.line([[180 + i * 26, 470 + i * 3], [150 + i * 34, 520], [130 + i * 44, 566]], '#5c9c24', 4, false, 4);
    for (let i = 0; i < 74; i++) { const x = rnd(i) * 1640, y = 600 + rnd(i + 3) * 60; c.line([[x, y + 9], [x + 1, y]], C.green, 2.6, false, 1); c.dot(x + 1, y - 2, 4.6, [C.red, C.white, C.yellow, C.pink, C.purple][i % 5]); if (!pencil) c.dot(x + 1, y - 2, 1.7, C.orange); }
    for (let i = 0; i < 9; i++) { const x = 392 + i * 25; c.line([[x, 512 + i * 3], [x, 484 + i * 3]], C.brown, 5, false, 1); } for (const d of [492, 504]) c.line([[384, d], [500, d + 14], [600, d + 26]], C.brown, 4);
    // a rocket, a castle, a whale: things kids draw in the corners
    g.save(); g.translate(430, -40);
    c.shape([[1180, 230], [1192, 170], [1210, 140], [1228, 170], [1240, 230]], C.white, { base: 1 }); c.shape([[1190, 172], [1210, 134], [1230, 172]], C.red, { round: false }); c.oval(1210, 190, 9, 9, C.sky, { lw: 2.6 }); for (const k of [-1, 1]) c.shape([[1210 + k * 24, 206], [1210 + k * 44, 240], [1210 + k * 26, 234]], C.red, { round: false }); c.shape([[1194, 236], [1210, 280], [1226, 236]], C.orange, { round: false, line: C.red }); g.restore();
    c.shape(box(1500, 380, 34, 110), '#b49ce0', { round: false }); c.shape(box(1580, 380, 34, 110), '#b49ce0', { round: false }); c.shape(box(1532, 414, 50, 76), '#c8b4ec', { round: false }); for (const x of [1517, 1597]) { c.shape([[x - 25, 382], [x, 326], [x + 25, 382]], C.purple, { round: false }); c.line([[x, 326], [x, 304], [x + 20, 311], [x, 318]], C.red, 4); c.oval(x, 416, 6, 9, C.yellow, { lw: 2.4 }); } c.shape([[1544, 490], [1545, 452], [1557, 440], [1569, 452], [1570, 490]], C.brown, { round: false });
    // a crayon house with smoke, a family, a rainbow and a tree with a swing
    c.shape(box(742, 380, 104, 84), C.red, { round: false, a: 0.1 }); c.shape([[728, 384], [794, 318], [862, 384]], C.brown, { round: false }); c.shape(box(782, 418, 24, 46), C.blue, { round: false }); c.shape(box(814, 398, 22, 22), C.yellow, { round: false }); c.line([[832, 342], [832, 318], [846, 318], [846, 356]], C.ink, 3.6); c.line([[840, 312], [852, 296], [838, 280], [856, 262], [846, 244], [866, 230]], C.grey, 5, false, 5);
    for (const [i, [x, h, k]] of [[900, 50, C.blue], [932, 46, C.pink], [960, 32, C.red], [984, 28, C.navy]].entries()) { c.oval(x, 452 - h, 8, 8, C.skin, { lw: 2.4 }); c.line([[x, 460 - h], [x, 446]], k, 7); c.line([[x - 6, 462], [x, 446], [x + 6, 462]], C.ink, 3); c.line([[x - 12, 456 - h * 0.5], [x + 12, 456 - h * 0.5]], C.ink, 2.6); void i; }
    ['#e2342c', '#f58220', '#ffc414', '#35a03c', '#2468d8', '#8a40c0'].forEach((k, i) => { const r = 250 - i * 15, p = []; for (let a = Math.PI; a < TAU + 0.05; a += 0.2) p.push([1330 + Math.cos(a) * r, 470 + Math.sin(a) * r]); c.line(p, k, 13, false, 4); });
    const tree = (x, y, k) => { c.shape([[x - 9 * k, y], [x - 7 * k, y - 60 * k], [x + 7 * k, y - 60 * k], [x + 10 * k, y]], C.brown, { round: false }); c.shape([[-46, -62], [-54, -94], [-30, -122], [2, -134], [34, -120], [54, -92], [44, -62], [0, -52]].map(([a, b]) => [x + a * k, y + b * k]), C.green, { a: 0.6, w: 9, gap: 9 }); for (const [a, b] of [[-22, -90], [10, -108], [26, -78]]) c.oval(x + a * k, y + b * k, 6 * k, 6 * k, C.red, { lw: 2.4 }); }; tree(90, 486, 1); tree(250, 474, 0.8); tree(620, 512, 1.1); tree(1060, 480, 0.9); tree(1230, 550, 1.2); tree(1480, 500, 1);
    // sea
    c.shape([[1716, 470], [2000, 464], [2400, 470], [2840, 464], [2840, 648], [1640, 648], [1668, 570], [1690, 520]], C.blue, { round: false, a: 0.03, w: 12, gap: 13, line: null, base: 0.5 }); for (let y = 482; y < 640; y += 26) { const p = []; for (let x = 1716 - (y - 470) * 0.4; x < 2840; x += 22) p.push([x, y + (((x / 22) | 0) % 2 ? -7 : 5)]); c.line(p, y % 52 ? C.white : C.navy, 4, false, 4); }
    sun(2230, 420, 70); c.shape([[2370, 566], [2384, 528], [2430, 512], [2478, 526], [2500, 552], [2524, 530], [2530, 566], [2470, 582]], '#4878c8', { lw: 4 }); c.dot(2398, 544, 4); c.line([[2376, 558], [2400, 564], [2424, 556]], C.ink, 3); c.line([[2426, 506], [2418, 478], [2404, 470]], C.sky, 5); c.line([[2426, 506], [2436, 476], [2450, 470]], C.sky, 5);
    c.shape([[1900, 520], [2020, 520], [2000, 552], [1922, 552]], C.red, { round: false }); c.line([[1960, 520], [1960, 420]], C.brown, 6); c.shape([[1966, 426], [2020, 500], [1966, 504]], C.yellow, { round: false }); c.shape([[1954, 440], [1954, 504], [1914, 502]], C.white, { round: false, base: 1 });
    c.shape([[2530, 530], [2546, 484], [2566, 530]], C.grey, { round: false }); c.text('uh oh', 2606, 500, 34, C.ink, -0.1);
    tooth(g, w, H, pencil ? 0.5 : 0.85); return cv;
  }

  terrain(pencil) {
    const cv = sheet(WORLD_W, H), g = cv.getContext('2d'), c = new Crayon(g, 9, pencil);
    for (const p of PLATFORMS) {
      const sh = p.x >= SHORE_X, big = p.kind === 'ground', h = big ? 100 : 26, steps = Math.max(4, Math.round(p.w / 60)), top = Array.from({ length: steps + 1 }, (_, i) => [p.x + p.w * i / steps, p.y + 3]), bot = big ? [[p.x + p.w, p.y + h], [p.x, p.y + h]] : [[p.x + p.w - 14, p.y + h], [p.x + p.w / 2, p.y + h + 8], [p.x + 14, p.y + h]], pts = [...top, ...bot];
      g.fillStyle = '#fdf6e4'; g.beginPath(); pts.forEach((q) => g.lineTo(...q)); g.fill();
      if (!pencil) { g.save(); g.beginPath(); pts.forEach((q) => g.lineTo(...q)); g.clip(); for (let i = 0; i < p.w / 70; i++) wash(g, p.x + i * 74 + 30, p.y + 20 + rnd(i) * 60, 70, 44, sh ? ['#f4c46c', '#e89c5c'][i % 2] : ['#a8683c', '#c4884c', '#7c4838'][i % 3], i * 5 + p.x, 0.7); g.restore(); }
      c.shape(pts, sh ? C.sand : C.brown, { round: false, a: -0.8, w: 7, gap: 10, lw: 4.6, base: 0.3 });
      if (big) for (let i = 0; i < p.w / 90; i++) { const x = p.x + 40 + i * 90 + rnd(i) * 30, y = p.y + 40 + rnd(i + 4) * 24; if (i % 4 === 1 && !sh) { c.line([[x - 14, y], [x - 5, y - 6], [x + 4, y + 4], [x + 14, y - 2]], C.pink, 7); c.dot(x + 14, y - 3, 1.8); } else if (i % 4 === 3 && !sh) { c.line([[x - 13, y], [x + 13, y]], C.white, 6); for (const s of [-1, 1]) for (const t of [-4, 4]) c.dot(x + s * 15, y + t, 4.5, C.white); } else c.oval(x, y, 11, 7, sh ? '#fff0c0' : '#c48a5c', { lw: 2.4 }); }
      const n = Math.round(p.w / 9), z = []; for (let i = 0; i <= n; i++) z.push([p.x - 3 + (p.w + 6) * i / n, p.y + (i % 2 ? 11 : -5) + rnd(i + p.x) * 5]); if (sh) c.line(top.map(([x, y]) => [x, y + 2]), C.yellow, 13, false, 3); else { c.line(z, C.green, 6.5, false, 3); c.line(z.map(([x, y]) => [x + 4, y + 3]), C.lime, 5, false, 3); }
      for (let i = 0; i < p.w / 70; i++) { const x = p.x + 22 + i * 70 + rnd(i + p.x) * 34, k = rnd(i * 3 + p.x); if (x > p.x + p.w - 14) continue; if (sh) { if (k < 0.24) c.shape([[x - 11, p.y], [x - 7, p.y - 11], [x, p.y - 15], [x + 8, p.y - 11], [x + 11, p.y]], C.pink, { round: false, lw: 2.6 }); continue; } if (k < 0.5) { const y = p.y - 25 - k * 24; c.line([[x, p.y], [x + 2, y]], C.green, 3.6); for (let a = 0; a < 5; a++) c.oval(x + 2 + Math.cos(a * TAU / 5) * 6.5, y + Math.sin(a * TAU / 5) * 6.5, 4.8, 4.8, [C.red, C.purple, C.orange, C.pink][i % 4], { line: null, base: 0.9 }); c.dot(x + 2, y, 3.8, C.yellow); } }
    }
    for (const [a, b] of PITS) { for (let i = 0; i < 6; i++) { const x = a + 14 + i * (b - a - 26) / 5; c.shape([[x - 13, 730], [x, 668 - (i % 2) * 14], [x + 13, 730]], C.grey, { round: false }); } c.line([[a + 26, 596], [a + 70, 564], [b - 40, 566], [b - 10, 598]], C.red, 5); c.line([[b - 26, 590], [b - 9, 600], [b - 6, 580]], C.red, 5); }
    const palm = (x, h) => { c.shape([[x - 9, 640], [x - 2, 640 - h], [x + 10, 640 - h], [x + 11, 640]], C.brown, { round: false }); for (const [dx, dy] of [[-78, 14], [-60, -36], [58, -38], [78, 12], [-40, 52], [46, 54]]) c.shape([[x + 4, 640 - h], [x + dx * 0.55, 640 - h + dy * 0.5 - 24], [x + dx, 640 - h + dy], [x + dx * 0.5, 640 - h + dy * 0.6 + 1]], C.green, { lw: 3 }); for (const d of [-7, 9]) c.oval(x + d, 648 - h, 8, 8, C.brown); }; palm(2900, 150); palm(3170, 200); palm(3560, 160); palm(4260, 210);
    // notes in the margin
    c.text('START HERE', 110, 494, 40, C.red, -0.08); c.line([[110, 508], [122, 540], [146, 556]], C.red, 4.5); c.line([[130, 558], [148, 558], [146, 540]], C.red, 4.5); c.text('go go go!', 1010, 520, 36, C.purple, 0.06); c.text('double jump??', 2120, 184, 38, C.blue, -0.05); c.text('BOSS THIS WAY', 2960, 420, 46, C.red, -0.06); c.line([[2880, 446], [3010, 440], [3050, 436]], C.red, 6); c.line([[3030, 420], [3054, 436], [3034, 454]], C.red, 6);
    tooth(g, WORLD_W, H, pencil ? 0.4 : 0.8); return cv;
  }

  enter(sim) { if (this.mg) this.colourTo(sim.cam + 200, true); }
  colourTo(x, all) { // scribble the reveal mask forward with one long zigzag
    const g = this.mg; g.strokeStyle = '#000'; if (all && x > this.inked) { g.fillStyle = '#000'; g.fillRect(0, 0, x / 4, H / 4); this.inked = x; return; }
    while (this.inked < x) { const s = this.inked / 4; g.lineWidth = 15; g.beginPath(); g.moveTo(s - 22 + rnd(s) * 10, 190); g.lineTo(s + 24 + rnd(s + 1) * 26, -10); g.lineTo(s - 6 + rnd(s + 2) * 12, 190); g.stroke(); (this.fresh ||= []).push({ x: this.inked, t: 0, n: this.count = (this.count ?? 0) + 1 }); this.inked += 30; }
  }

  say(s, x, y, col, px = 56, life = 0.75) { this.fx.push({ s, x, y, col, px, t: 0, life, rot: (Math.random() - 0.5) * 0.5 }); }
  event(e) {
    const pick = (a) => a[Math.floor(Math.random() * a.length)], scr = (n, cols, v) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU; this.fx.push({ x: e.x, y: e.y, vx: Math.cos(a) * v * (0.4 + Math.random()), vy: Math.sin(a) * v - 90, col: cols[i % cols.length], t: 0, life: 0.6, bit: 7 + Math.random() * 9, a: Math.random() * 3 }); } };
    if (e.type === 'stomp') { this.fx.push({ x: e.x, y: e.y, t: 0, life: 0.3, star: true }); this.say(e.how === 'burn' ? 'FWOOSH' : pick(['SQUISH!', 'BONK!', 'SPLAT!']), e.x + 20, e.y - 50, C.red, 62); scr(8, [C.red, C.yellow, C.ink], 220); }
    if (e.type === 'jump' && Math.random() < 0.6) this.say('boing', e.x - 44, e.y - 10, C.blue, 34, 0.5); if (e.type === 'djump') { this.say('BOING!', e.x, e.y + 16, C.purple, 44, 0.6); scr(6, [C.sky], 140); } if (e.type === 'land') scr(3, [C.brown, C.grey], 110);
    if (e.type === 'coin') { scr(5, [C.yellow, C.orange], 150); this.say('+1', e.x, e.y - 18, C.orange, 38, 0.55); } if (e.type === 'block') { this.say('POP!', e.x, e.y - 66, C.orange, 52); scr(8, [C.yellow, C.red], 200); } if (e.type === 'power') this.say(e.kind === 'cloud' ? 'CLOUD JUMP!' : 'FIREBALLS!', e.x, e.y - 90, C.purple, 60, 1.2);
    if (e.type === 'hurt') this.say('OUCH!', e.x, e.y - 60, C.red, 66, 0.9); if (e.type === 'roar') this.say('ROAAAR!', e.x - 120, e.y - 100, C.red, 110, 1.3); if (e.type === 'bosshit') { this.fx.push({ x: e.x, y: e.y, t: 0, life: 0.3, star: true }); this.say(pick(['OOF!', 'CRACK!', 'HEY!']), e.x + 40, e.y - 60, C.red, 76, 0.9); } if (e.type === 'slam') this.say('THUD', e.x, e.y - 20, C.ink, 84); if (e.type === 'shoot') this.say('pew', e.x + 20, e.y - 24, C.orange, 34, 0.4); if (e.type === 'bossfire') { if (sim1(this, e)) this.say(pick(['PFFFT!', 'BRAAAP!', 'FRRRT!', 'TOOOT!']), e.x + 40, e.y - 150, C.orange, 84, 1.1); scr(9, [C.orange, C.yellow, C.red], 260); } if (e.type === 'relief') this.say('ahhh...', e.x + 30, e.y - 20, C.blue, 54, 1.1); if (e.type === 'toot' && this.boil - (this.lastPush || -99) > 12) { this.lastPush = this.boil; this.say('HNNNGH!', e.x + 130, e.y - 150, C.red, 66, 0.95); } if (e.type === 'toot') this.fx.push({ x: e.x, y: e.y, t: 0, life: 0.75, gas: true, d: Math.random() });
    if (e.type === 'bossdie') { this.say('KABOOM!!', e.x, e.y - 60, C.red, 150, 2.4); for (let i = 0; i < 5; i++) scr(14, [C.red, C.yellow, C.green, C.blue], 420); } if (e.type === 'restart') { this.mg.clearRect(0, 0, 1200, 200); this.inked = -100; }
  }

  put(set, x, y, face = 1, sx = 1, sy = 1, rot = 0, b = this.boil) { const c = set[b % 3], g = this.g; g.save(); if (c.shadow) for (const [d, a] of [[3, 0.2], [6, 0.13], [9, 0.07]]) { g.save(); g.globalAlpha = a; g.translate(x + d, y + d); g.rotate(rot); g.scale(face * sx, sy); g.drawImage(c.shadow, -c.w / 2, -c.h + 8, c.w, c.h); g.restore(); } g.translate(x, y); g.rotate(rot); g.scale(face * sx, sy); g.drawImage(c, -c.w / 2, -c.h + 8, c.w, c.h); g.restore(); }

  draw(sim, dt) {
    if (!this.tg) return; const g = this.g, t = sim.t, p = sim.p, boil = this.boil = Math.floor(t * 7);
    for (const e of sim.takeEvents()) this.event(e);
    if (sim.p.x + 1 < this.inked - 1400 && sim.t < 0.5) { this.mg.clearRect(0, 0, 1200, 200); this.inked = -100; }
    this.colourTo(sim.cam > this.inked ? sim.cam : 0, true); this.colourTo(p.x + 210);
    const q = sim.shake * 10, cam = Math.round(sim.cam), far = Math.round(cam * 0.45), jig = [[0, 0], [0.8, -0.6], [-0.6, 0.7]][boil % 3]; g.setTransform(this.D, 0, 0, this.D, 0, 0); g.drawImage(this.paper, 0, 0);
    g.translate((Math.random() - 0.5) * q, (Math.random() - 0.5) * q);
    // ruled lines slide with the page, plus the red margin
    g.strokeStyle = '#a8cbe8'; g.lineWidth = 1.4; g.globalAlpha = 0.75; g.beginPath(); for (let y = 58; y < H; y += 38) { g.moveTo(-20, y); g.lineTo(W + 20, y); } g.stroke(); g.globalAlpha = 1; if (cam < 90) { g.strokeStyle = '#f09090'; g.lineWidth = 2; g.beginPath(); g.moveTo(64 - cam, -9); g.lineTo(64 - cam, H + 9); g.stroke(); }
    g.drawImage(this.far[0], far, 0, W, H, 0, 0, W, H); g.drawImage(this.near[0], cam, 0, W, H, 0, 0, W, H);
    const m = this.tg; const reveal = (src, o) => { m.globalCompositeOperation = 'copy'; m.drawImage(this.mask, cam / 4, 0, W / 4, H / 4, 0, 0, W, H); m.globalCompositeOperation = 'source-in'; m.drawImage(src, o, 0, W, H, 0, 0, W, H); g.drawImage(this.tmp, jig[0], jig[1]); };
    reveal(this.far[1], far); reveal(this.near[1], cam);
    // the newest strokes go on in rainbow colours, then settle into the real ones
    g.lineCap = 'round'; for (const s of this.fresh ||= []) { s.t += dt; const x = s.x - cam, a = Math.max(0, 1 - s.t / 1.1); if (x < -200) continue; for (let i = 0; i < 6; i++) { g.strokeStyle = `hsl(${(s.n * 24 + i * 4) % 360} 92% 58%)`; g.globalAlpha = a * (0.5 + rnd(s.n + i) * 0.4); g.lineWidth = 3 + rnd(s.n * 3 + i) * 4; const o = i * 6 - 15; g.beginPath(); g.moveTo(x - 60 + o + rnd(s.n + i) * 8, H + 10); g.lineTo(x + 60 + o + rnd(s.n * 2 + i) * 8, -10); g.stroke(); } } g.globalAlpha = 1; this.fresh = this.fresh.filter((s) => s.t < 1.1);
    const on = (x, k = 120) => x - cam > -k && x - cam < W + k;
    for (const b of sim.blocks) if (on(b.x)) this.put(this.blk[b.used ? 1 : 0], b.x - cam, b.y + 28 - Math.sin(b.bump * Math.PI) * 20, 1, 1 + b.bump * 0.12, 1 + b.bump * 0.12, Math.sin(b.bump * 9) * 0.12, boil + b.i);
    for (const c of sim.coinList) if (!c.got && on(c.x)) this.put(this.coin[Math.floor(t * 6 + c.i * 0.5) % 4], c.x - cam, c.y + 14, 1, 1, 1, 0, boil + c.i);
    for (const i of sim.items) this.put(this.items[i.kind], i.x - cam, i.y, 1, 1, 1 + Math.sin(t * 8) * 0.06);
    for (const e of sim.enemies) { if (!on(e.x) || e.dead > 0.9) continue; const s = this.foes[e.kind][Math.floor(e.t * 5) % 2]; if (e.kind === 'spider' && !e.dead) { g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(e.x - cam, 522); g.lineTo(e.x - cam + jig[0] * 2, e.y - 40); g.stroke(); } if (e.dead) this.put(s, e.x - cam, e.y + 6 + (e.dead > 0.35 ? (e.dead - 0.35) * 800 : 0), e.dir, 1.3, 0.35, e.dead > 0.35 ? e.dead : 0); else this.put(s, e.x - cam, e.y + 2, e.dir, 1, 1, Math.sin(e.t * 7) * 0.05); }
    const b = sim.boss; if (on(b.x, 220) && b.y < 1200) { const f = b.rear > 0.4 ? 3 + Math.floor(t * 16) % 2 : b.mouth > 0.4 ? 2 : b.state === 'walk' ? Math.floor(b.walk) % 2 : 0, crouch = b.state === 'tell' && b.next === 'leap' ? 0.16 : 0; this.put(this.boss[f], b.x - cam, b.y + 2, b.look, 1.04 + crouch * 0.5, (b.dead ? -1 : 1.04) - crouch + Math.sin(t * 3) * 0.012, (b.state === 'tell' ? Math.sin(b.t * 55) * 0.02 : 0) + (b.hurt ? Math.sin(t * 40) * 0.06 : 0) - b.face * b.rear * 0.14); if (b.hurt) { g.save(); g.translate(b.x - cam + b.look * 74, b.y - 150); for (let i = 0; i < 3; i++) { const a = t * 5 + i * TAU / 3; g.fillStyle = C.orange; g.font = '46px "Gochi Hand"'; g.fillText('*', Math.cos(a) * 44 - 8, Math.sin(a) * 12 + 20); } g.restore(); } if (b.state === 'sleep') { g.font = '44px "Gochi Hand"'; g.fillStyle = C.blue; for (let i = 0; i < 3; i++) g.fillText('z', b.x - cam - 90 - i * 24, b.y - 140 - i * 30 + Math.sin(t * 2 + i) * 6); } }
    if (!p.ground || Math.abs(p.vx) > 30 || !(this.still <= t)) this.still = t;
    if (!(p.inv > 0 && !p.dead && Math.floor(t * 14) % 2)) { const f = p.dead || !p.ground ? 3 : Math.abs(p.vx) > 30 ? 1 + Math.floor(p.run * 0.65) % 2 : sim.hero === 'tom' && t - this.still > 1.6 && (t - this.still) % 4.2 > 1.6 ? 4 + Math.floor(t * 4) % 2 : 0; const lean = p.dead ? p.dead * 8 : p.ground ? p.vx * 0.0003 : 0; if (p.spin > 0) { g.save(); g.translate(p.x - cam, p.y - 40); g.rotate((1 - p.spin) * TAU * p.face); this.put(this.kids[sim.hero][3], 0, 40, p.face); g.restore(); } else this.put(this.kids[sim.hero][f], p.x - cam, p.y + 2, p.face, 1 + p.squash * 0.6, 1 - p.squash * 0.8, lean); if (Math.abs(p.vx) > 260 && p.ground) { g.strokeStyle = C.grey; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 3; i++) { const x = p.x - cam - p.face * (46 + rnd(boil + i) * 14), y = p.y - 16 - i * 20; g.moveTo(x, y); g.lineTo(x - p.face * (18 + rnd(boil * 2 + i) * 22), y + 1); } g.stroke(); } }
    for (const s of sim.shots) this.put(this.flame[Math.floor(t * 11) % 2], s.x - cam, s.y + 22, Math.sign(s.vx), 0.62, 0.62, 0, boil + 1); for (const f of sim.fires) this.put(this.flame[Math.floor(t * 11) % 2], f.x - cam, f.y + 40, Math.sign(f.vx), 1.15, 1.15, Math.sin(t * 14) * 0.05);
    for (const f of this.fx) { f.t += dt; const k = f.t / f.life; if (f.star) this.put(this.star[boil % 2], f.x - cam, f.y + 66, 1, 0.7 + k * 0.6, 0.7 + k * 0.6); else if (f.gas) { g.globalAlpha = Math.min(1, (1 - k) * 2); this.put(this.gas, f.x - cam + (f.d - 0.5) * 30, f.y + 36 - k * 46, 1, 0.45 + k * 0.7, 0.45 + k * 0.7, (f.d - 0.5) * 0.8 + k * 0.4); g.globalAlpha = 1; } else if (f.bit) { f.vy += 900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; g.strokeStyle = f.col; g.lineWidth = 5; g.globalAlpha = 1 - k; g.lineCap = 'round'; g.beginPath(); g.moveTo(f.x - cam, f.y); g.lineTo(f.x - cam + Math.cos(f.a) * f.bit, f.y + Math.sin(f.a) * f.bit); g.stroke(); g.globalAlpha = 1; } else { const s = Math.min(1, f.t * 9) * (1 + Math.max(0, 0.14 - f.t) * 3); g.save(); g.translate(Math.max(150, Math.min(W - 150, f.x - cam)) + jig[0] * 2, Math.max(120, f.y - k * 26) + jig[1] * 2); g.rotate(f.rot); g.scale(s, s); g.globalAlpha = Math.min(1, (1 - k) * 4); g.font = `${f.px}px "Gochi Hand"`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = f.px * 0.2; g.strokeStyle = '#fffaf0'; g.strokeText(f.s, 0, 0); g.fillStyle = C.ink; g.fillText(f.s, 2.5, 3); g.fillStyle = f.col; g.fillText(f.s, 0, 0); g.restore(); } } this.fx = this.fx.filter((f) => f.t < f.life);
    // the crayon doing the work, lit like a real one lying over the page
    const cx = this.inked - cam; if (cx < W + 40 && this.inked < WORLD_W) {
      const y = 330 + Math.sin(t * 26) * (Math.abs(p.vx) > 60 ? 210 : 14), body = (sh) => { g.beginPath(); g.moveTo(24, -11); g.lineTo(5, -5); g.quadraticCurveTo(0, 0, 5, 5); g.lineTo(24, 11); g.lineTo(28, 15); g.lineTo(176, 15); g.quadraticCurveTo(183, 0, 176, -15); g.lineTo(28, -15); g.closePath(); if (sh) g.fill(); };
      g.save(); g.translate(cx + 40, y + 26); g.rotate(-0.95); g.fillStyle = 'rgba(50,30,60,.16)'; body(1); g.translate(-7, -4); body(1); g.restore();
      g.save(); g.translate(cx + 22, y); g.rotate(-0.95); const hue = this.inked * 0.35, l = g.createLinearGradient(0, 0, 180, 0); for (let i = 0; i <= 12; i++) l.addColorStop(i / 12, `hsl(${((i * 30 - hue) % 360 + 360) % 360} 95% 56%)`); const pl = this.wrap ||= (() => { const q = g.createLinearGradient(0, -15, 0, 15); q.addColorStop(0, 'rgba(255,255,255,.25)'); q.addColorStop(0.25, 'rgba(255,255,255,.7)'); q.addColorStop(0.5, 'rgba(255,255,255,.05)'); q.addColorStop(1, 'rgba(40,10,60,.5)'); return q; })();
      g.fillStyle = l; body(1); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(44, -15, 116, 30); g.fillStyle = pl; body(1); g.fillStyle = '#2c2a3e'; for (const x of [49, 151]) g.fillRect(x, -15, 3, 30); g.beginPath(); g.ellipse(101, 0, 43, 10.5, 0, 0, TAU); g.fill(); g.fillStyle = '#fffdf4'; g.font = '18px "Gochi Hand"'; g.textAlign = 'center'; g.fillText('RAINBOW', 101, 6); g.restore();
    }
    g.setTransform(this.D, 0, 0, this.D, 0, 0); g.drawImage(this.over, 0, 0);
  }
}
