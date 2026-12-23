// Workshop for the 3D version: textures, cloth and stone materials, and the
// sculpting helpers the characters and landscape are made with.
import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const rnd = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const sat = (x) => Math.max(0, Math.min(1, x));
export const smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
/** Smooth noise that repeats every `p` cells, so textures tile. */
export const noise = (x, y, p = 1e6) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = (a) => ((a % p) + p) % p, h = (a, b) => hash(w(a), w(b)); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
export const fbm = (x, y, p = 1e6, o = 4) => { let s = 0, a = 0.5, k = 1; for (let i = 0; i < o; i++) { s += noise(x * k, y * k, p * k) * a; a /= 2; k *= 2; } return s; };

export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
export function tex(w, h, draw, rx = 1, ry = 1, colour = true) { const t = new THREE.CanvasTexture(canvas(w, h, draw)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); if (colour) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const height = (fn, n = 256) => canvas(n, n, (g) => { const im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = sat(fn(x / n, y / n)) * 255; im.data.set([v, v, v, 255], (y * n + x) * 4); } g.putImageData(im, 0, 0); });
const grain = {
  weave: () => height((x, y) => { const a = Math.sin(x * TAU * 32), b = Math.sin(y * TAU * 32), o = (Math.floor(x * 32) + Math.floor(y * 32)) % 2; return 0.35 + (o ? Math.abs(a) : Math.abs(b)) * 0.45 + noise(x * 64, y * 64, 64) * 0.2; }),
  denim: () => height((x, y) => 0.3 + Math.abs(Math.sin((x + y) * TAU * 26)) * 0.5 + noise(x * 80, y * 80, 80) * 0.25),
  knit: () => height((x, y) => { const c = (x * 12) % 1, r = (y * 14 + Math.abs(c - 0.5) * 1.1) % 1; return Math.sin(r * Math.PI) * (0.55 + 0.45 * Math.sin(c * Math.PI * 2 - 0.5) ** 2) + noise(x * 90, y * 90, 90) * 0.12; }),
  felt: () => height((x, y) => fbm(x * 22, y * 22, 22, 4) * 1.05),
  skin: () => height((x, y) => 0.55 + fbm(x * 40, y * 40, 40, 2) * 0.3),
  bark: () => height((x, y) => { const v = fbm(x * 9 + fbm(x * 4, y * 4, 4) * 0, y * 3, 9, 4); return Math.abs(Math.sin((v * 5 + x * 9) * Math.PI)) ** 0.6; }),
  hair: () => height((x, y) => 0.5 + 0.3 * Math.sin((y * 9 + noise(x * 3, y * 12, 3) * 0.6) * TAU) + noise(x * 5, y * 60, 5) * 0.3),
  rock: () => height((x, y) => { const a = fbm(x * 6, y * 6, 6, 5), c = Math.abs(fbm(x * 5 + 9, y * 5, 5, 4) - 0.47); return a * 0.9 + 0.2 - (c < 0.02 ? 0.4 * (1 - c / 0.02) : 0); }),
  scale: () => height((x, y) => { const r = Math.floor(y * 14), u = (x * 14 + (r % 2) / 2) % 1 - 0.5, v = (y * 14) % 1 - 0.5; return 1 - (u * u + v * v) * 2.6 + noise(x * 50, y * 50, 50) * 0.12; }),
  sand: () => height((x, y) => 0.5 + Math.sin((y * 9 + fbm(x * 4, y * 4, 4) * 2.4) * TAU) * 0.22 + noise(x * 120, y * 120, 120) * 0.3),
  gills: () => height((x) => Math.abs(Math.sin(x * TAU * 30))),
};
const bumps = {};
export const bump = (k, rx = 1, ry = rx) => { const id = k + rx + ',' + ry; if (!bumps[id]) { const src = bumps[k] ||= grain[k](), t = new THREE.CanvasTexture(src); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; bumps[id] = t; } return bumps[id]; };

const mats = {};
/** One surface: colour plus what it is made of. Nothing is glossy unless it is wet or metal. */
export function mat(color, kind = 'skin', rx = 2, ry = rx, o = {}) {
  const id = [color, kind, rx, ry, JSON.stringify(o)].join(); if (mats[id]) return mats[id];
  const cloth = ['weave', 'denim', 'knit', 'felt'].includes(kind), c = new THREE.Color(color), m = new THREE.MeshPhysicalMaterial({ color, roughness: cloth ? 0.96 : { skin: 0.62, rock: 0.93, hair: 0.6, bark: 0.95, scale: 0.55, sand: 0.95, gills: 0.9 }[kind] ?? 0.6, envMapIntensity: 0.7, ...o });
  if (kind !== 'plain') { m.bumpMap = bump(kind, rx, ry); m.bumpScale = o.bumpScale ?? { weave: 1.2, denim: 1.4, knit: 3, felt: 1.6, skin: 0.35, bark: 4, hair: 1.6, rock: 4.5, scale: 2.2, sand: 1.6, gills: 2.5 }[kind]; }
  if (cloth) { m.sheen = 0.9; m.sheenRoughness = 0.55; m.sheenColor = c.clone().lerp(new THREE.Color('#ffffff'), 0.35); }
  if (kind === 'skin') { m.sheen = 0.35; m.sheenRoughness = 0.4; m.sheenColor = new THREE.Color('#ff9a78'); }
  return mats[id] = m;
}
export const wet = (color, o = {}) => mat(color, 'plain', 1, 1, { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.2, ...o });
export const glowing = (color, i = 1, o = {}) => mat(color, 'plain', 1, 1, { emissive: color, emissiveIntensity: i, roughness: 0.8, ...o });

export const mesh = (geo, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.scale.set(sx, sy, sz); q.castShadow = q.receiveShadow = true; return q; };
export const group = (...k) => { const g = new THREE.Group(); if (k.length) g.add(...k); return g; };
const BALL = new THREE.SphereGeometry(1, 36, 26);
export const ball = (m, ...a) => mesh(BALL, m, ...a);

/** Push every point of a sphere along a rule, then relight it, closing the seam. */
export function sculpt(fn, w = 56, h = 40, paint) {
  const g = new THREE.SphereGeometry(1, w, h), p = g.attributes.position, v = V(), col = paint && new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const n = v.clone(); const k = fn(v, n); if (paint) { paint(c, n, k); col.set([c.r, c.g, c.b], i * 3); } p.setXYZ(i, v.x, v.y, v.z); }
  if (paint) g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); const q = g.attributes.normal, a = V(), b = V();
  for (let j = 0; j <= h; j++) { const s = j * (w + 1), e = s + w; a.fromBufferAttribute(q, s).add(b.fromBufferAttribute(q, e)).normalize(); q.setXYZ(s, a.x, a.y, a.z); q.setXYZ(e, a.x, a.y, a.z); }
  return g;
}
const near = (n, x, y, z, w) => { const l = Math.hypot(x, y, z), d = 1 - (n.x * x + n.y * y + n.z * z) / l; return Math.exp(-d / w); };
export { near };

/** A tube that changes thickness: locks of hair, horns, claws, limbs, branches. */
export function taper(pts, radius, m, seg = 18, rad = 12, ridge = 0) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), g = new THREE.TubeGeometry(curve, seg, 1, rad), p = g.attributes.position, c = V(), v = V(), r = typeof radius === 'function' ? radius : (t) => radius[0] + (radius[1] - radius[0]) * t;
  for (let i = 0; i <= seg; i++) { curve.getPointAt(i / seg, c); const k = r(i / seg) * (1 + (ridge ? Math.sin(i / seg * ridge * TAU) * 0.09 : 0)); for (let j = 0; j <= rad; j++) { const n = i * (rad + 1) + j; v.fromBufferAttribute(p, n).sub(c).multiplyScalar(k).add(c); p.setXYZ(n, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return mesh(g, m);
}
export const horn = (pts, r, m, ridge = 7) => taper(pts, (t) => r * Math.pow(1 - t, 0.75) + 0.004, m, 26, 14, ridge);

/** A thread of stitches along a path. */
export function stitches(pts, m, n = 12, len = 0.03, r = 0.007) { const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), g = group(), geo = new THREE.CapsuleGeometry(r, len, 3, 6), up = V(0, 1, 0); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, s = mesh(geo, m); s.position.copy(c.getPointAt(t)); s.quaternion.setFromUnitVectors(up, c.getTangentAt(t)); s.castShadow = false; g.add(s); } return g; }

/** A painted eyeball that can look around, with a lid that blinks. */
export function eye(r, iris, lid, o = {}) {
  const t = tex(512, 256, (g) => { g.fillStyle = o.white ?? '#fffdf6'; g.fillRect(0, 0, 512, 256); const R = o.size ?? 34, x = 128, y = 128; const l = g.createRadialGradient(x, y, R * 0.3, x, y, R); l.addColorStop(0, iris[1]); l.addColorStop(0.75, iris[0]); l.addColorStop(1, '#1a1018'); g.fillStyle = l; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); g.globalAlpha = 0.4; for (let i = 0; i < 40; i++) { g.strokeStyle = i % 2 ? iris[1] : '#1a1018'; g.lineWidth = 1; g.beginPath(); const a = i / 40 * TAU; g.moveTo(x + Math.cos(a) * R * 0.42, y + Math.sin(a) * R * 0.42); g.lineTo(x + Math.cos(a) * R * 0.88, y + Math.sin(a) * R * 0.88); g.stroke(); } g.globalAlpha = 1; g.fillStyle = '#0c0810'; g.beginPath(); if (o.slit) g.ellipse(x, y, R * 0.2, R * 0.75, 0, 0, TAU); else g.arc(x, y, R * 0.52, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + R * 0.32, y - R * 0.36, R * 0.22, 0, TAU); g.fill(); g.globalAlpha = 0.6; g.beginPath(); g.arc(x - R * 0.3, y + R * 0.4, R * 0.1, 0, TAU); g.fill(); });
  const m = new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, emissive: o.glow ?? '#000000', emissiveIntensity: o.glow ? 0.5 : 0 }), b = mesh(new THREE.SphereGeometry(r, 32, 24), m), L = mesh(new THREE.SphereGeometry(r * 1.07, 28, 12, 0, TAU, 0, Math.PI / 2), lid); L.rotation.x = o.open ?? -0.35; b.castShadow = false; const g = group(b, L); g.userData = { b, L, open: o.open ?? -0.35 }; return g;
}
export function hand(skin, s) { const g = group(ball(skin, 0, 0, 0, 0.075, 0.08, 0.05)); for (let i = 0; i < 3; i++) g.add(taper([[(i - 1) * 0.04, -0.05, 0.005], [(i - 1) * 0.045, -0.095, 0.02], [(i - 1) * 0.042, -0.12, 0.045]], [0.026, 0.022], skin, 6, 8), ball(skin, (i - 1) * 0.042, -0.12, 0.045, 0.022)); g.add(taper([[-s * 0.055, 0.01, 0.02], [-s * 0.095, -0.02, 0.05]], [0.028, 0.023], skin, 5, 8), ball(skin, -s * 0.095, -0.02, 0.05, 0.023)); return g; }

/** Depth of a sculpted surface at (x, y), looking from the front. at(n) gives the surface point for a direction. */
export const front = (at) => (x, y) => { const n = V(x * 2.6, y * 2.6, 1).normalize(), v = V(); for (let i = 0; i < 14; i++) { at(v, n); n.x += (x - v.x) * 1.8; n.y += (y - v.y) * 1.8; const q = Math.min(0.98, n.x * n.x + n.y * n.y); n.z = Math.sqrt(1 - q); } at(v, n); return v.z; };

/** The outline of a mouth: w half width, y height, smile lifts the corners, up and down open it. */
export const lips = (o) => { const mid = (u) => o.y + o.smile * u * u, arch = (u) => Math.sqrt(Math.max(0, 1 - u * u)); return { top: (u) => mid(u) + o.up * arch(u), low: (u) => mid(u) - o.down * arch(u) ** 0.8, has: (x, y) => { const u = x / o.w; return Math.abs(u) < 1 && y < mid(u) + o.up * arch(u) && y > mid(u) - o.down * arch(u) ** 0.8; } }; };

/** A mouth that follows the face: a real hollow, a gum line, separate teeth, a tongue, and lips with some thickness. */
export function mouth(surf, o) {
  const g = group(), L = lips(o), lip = o.lip, line = (f, lift) => Array.from({ length: 13 }, (_, i) => { const u = -1 + i / 6, x = u * o.w, y = f(u); return [x, y, surf(x, y) + lift]; });
  if (o.down + o.up > 0.01) {
    const P = [], C = [], I = [], a = 28, b = 12, c = new THREE.Color(), D = o.sink ?? 0; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const u = -1 + 2 * i / a, v = j / b, x = u * o.w, y = L.top(u) + (L.low(u) - L.top(u)) * v, k = Math.sqrt(Math.max(0, 1 - u * u)) * Math.sqrt(4 * v * (1 - v)); P.push(x, y, surf(x, y) + (D ? -D * k : 0.004)); c.set('#a83844').lerp(new THREE.Color('#3c0a14'), sat(k * 1.1 - v * 0.25)); C.push(c.r, c.g, c.b); if (i < a && j < b) { const q = j * (a + 1) + i; I.push(q, q + a + 1, q + 1, q + 1, q + a + 1, q + a + 2); } }
    const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); m.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); m.setIndex(I); m.computeVertexNormals(); const q = mesh(m, mat('#ffffff', 'plain', 1, 1, { vertexColors: true, roughness: 0.6 })); q.castShadow = false; g.add(q);
    const white = mat('#fffaf0', 'plain', 1, 1, { roughness: 0.22, clearcoat: 0.6 }), N = o.teeth ?? 0, W = o.w * 1.5 / Math.max(1, N); for (let i = 0; i < N; i++) { const x = (i - (N - 1) / 2) * W * 1.01 + (o.gap ? Math.sign(i - (N - 1) / 2) * o.gap : 0), u = x / o.w, H = (o.tooth ?? 0.02) * (1 - 0.35 * u * u), y = L.top(u) - H * 0.72, t = mesh(sculpt((v, n) => { const e = (k) => Math.sign(k) * Math.abs(k) ** 0.42; v.set(e(n.x) * W * 0.49, e(n.y) * H, e(n.z) * 0.009); }, 18, 14), white, x, y, surf(x, y) - (D ? 0.013 : -0.004)); t.rotation.set(0, Math.atan2(surf(x - 0.01, y) - surf(x + 0.01, y), 0.02), o.smile * 1.6 * u); t.castShadow = false; g.add(t); }
    if (o.tongue) { const y = L.low(0) + o.down * 0.2, t = mesh(sculpt((v, n) => v.set(n.x * o.w * 0.52, n.y * o.down * 0.4 - near(n, 0, 1, 0.3, 0.03) * o.down * 0.09, n.z * 0.026), 28, 20), mat('#ee7078', 'skin', 2, 2, { roughness: 0.38 }), 0, y, surf(0, y) - 0.026); t.rotation.x = -0.35; t.castShadow = false; g.add(t); }
    g.add(taper(line(L.top, 0.001), (t) => 0.0035 + (o.r ?? 0.01) * 0.75 * Math.sin(t * Math.PI) ** 0.6, lip, 36, 10));
  }
  g.add(taper(line(L.low, 0.001), (t) => (o.down > 0.01 ? 0.0035 : 0.005) + (o.r ?? 0.01) * Math.sin(t * Math.PI) ** 0.7, o.down > 0.01 ? lip : o.seam, 36, 10));
  if (o.crease) for (const s of [-1, 1]) { const p = (x, y) => [s * x, y, surf(s * x, y) - 0.001], y = o.y + o.smile; g.add(taper([p(o.w + 0.002, y - 0.014), p(o.w + 0.012, y + 0.002), p(o.w + 0.007, y + 0.018)], (t) => 0.002 + 0.0042 * Math.sin(t * Math.PI), o.crease, 10, 7)); }
  g.traverse((q) => { q.castShadow = false; }); return g;
}
