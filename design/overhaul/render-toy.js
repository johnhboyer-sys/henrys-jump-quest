// Direction 2: Toy Planet. A real 3D scene in three.js: glossy moulded
// characters, soft shadows, and ground that curves away like a small planet.
import * as THREE from 'three';
import { PLATFORMS, PITS, SHORE_X, FLOOR, WORLD_W } from './sim.js';

const U = 1 / 50, X = (x) => x * U, Y = (y) => (FLOOR - y) * U;
const rnd = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2;

// Bend everything the camera sees; shadows are worked out before the bend.
const bend = `#include <project_vertex>
  { float bz = max(0.0, -mvPosition.z - 27.0); mvPosition.y -= 0.0021 * mvPosition.x * mvPosition.x + 0.0026 * bz * bz; gl_Position = projectionMatrix * mvPosition; }`;
for (const k of ['standard', 'physical', 'basic', 'lambert', 'phong']) THREE.ShaderLib[k].vertexShader = THREE.ShaderLib[k].vertexShader.replace('#include <project_vertex>', bend);

const mats = {};
const M = (color, o = {}) => { const k = color + JSON.stringify(o); return mats[k] ||= new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28, envMapIntensity: 0.75, ...o }); };
const SOFT = { roughness: 0.85, clearcoat: 0 };
const G = { ball: new THREE.SphereGeometry(1, 28, 20), low: new THREE.SphereGeometry(1, 14, 10), cone: new THREE.ConeGeometry(1, 1, 20), cyl: new THREE.CylinderGeometry(1, 1, 1, 24) };
const mesh = (geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = m.receiveShadow = true; return m; };
const ball = (mat, ...a) => mesh(G.ball, mat, ...a);
const group = (...kids) => { const g = new THREE.Group(); g.add(...kids); return g; };
const tube = (pts, r, mat, seg = 20) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 10), mat);
const cap = (r, len, mat, x = 0, y = 0, z = 0) => mesh(new THREE.CapsuleGeometry(r, len, 6, 14), mat, x, y, z);

function rbox(w, h, d, r, mat) {
  const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r, q = r * 0.6, ww = w / 2 - q, hh = h / 2 - q, c = Math.min(r, ww, hh);
  s.moveTo(-ww + c, -hh); s.lineTo(ww - c, -hh); s.quadraticCurveTo(ww, -hh, ww, -hh + c); s.lineTo(ww, hh - c); s.quadraticCurveTo(ww, hh, ww - c, hh); s.lineTo(-ww + c, hh); s.quadraticCurveTo(-ww, hh, -ww, hh - c); s.lineTo(-ww, -hh + c); s.quadraticCurveTo(-ww, -hh, -ww + c, -hh);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * q, bevelEnabled: true, bevelSize: q, bevelThickness: q, bevelSegments: 4, curveSegments: 6 }); g.translate(0, 0, -d / 2 + q);
  return mesh(g, mat);
}
function tex(w, h, draw, rx = 1, ry = 1) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

function face(g, o) { // eyes, brows, smile on the front of a head
  const eyes = new THREE.Group();
  for (const s of [-1, 1]) {
    const e = group(ball(M('#ffffff', { roughness: 0.15 }), 0, 0, 0, 0.088, 0.125, 0.05), ball(M(o.iris, { roughness: 0.1 }), -s * 0.018, -0.008, 0.032, 0.056, 0.078, 0.03), ball(M('#0c0a14', { roughness: 0.05 }), -s * 0.018, -0.008, 0.05, 0.03, 0.045, 0.018), ball(M('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.6 }), 0.012, 0.035, 0.064, 0.017, 0.02, 0.01));
    e.position.set(s * 0.125, 0.03, 0.335); e.rotation.y = s * 0.28; eyes.add(e);
    const b = cap(0.024, 0.09, M(o.brow, SOFT), s * 0.135, 0.2, 0.34); b.rotation.set(0, 0, Math.PI / 2 - s * 0.2); g.add(b);
    g.add(ball(M('#ff8d78', { transparent: true, opacity: 0.55, ...SOFT }), s * 0.235, -0.1, 0.275, 0.066, 0.045, 0.03));
  }
  g.add(eyes, ball(M(o.skin2), 0, -0.05, 0.36, 0.045, 0.04, 0.045));
  const smile = mesh(new THREE.TorusGeometry(0.085, 0.013, 8, 18, Math.PI * 0.7), M('#b8484a', SOFT), 0, -0.125, 0.325); smile.rotation.set(0.3, 0, Math.PI * 1.15); g.add(smile);
  return eyes;
}

function kid(who) {
  const tom = who === 'tom', skin = M('#ffc59a', { roughness: 0.55, clearcoat: 0.2 });
  const shirtMat = tom ? M('#2f6fe4', { roughness: 0.6, clearcoat: 0.15 }) : new THREE.MeshPhysicalMaterial({ roughness: 0.6, map: tex(256, 128, (c, w, h) => { c.fillStyle = '#252b78'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd84a'; for (let i = 0; i < 16; i++) { const x = (i % 8) * 32 + (i > 7 ? 24 : 8), y = i > 7 ? 80 : 40; c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 4.5 : 10.5, a = k * Math.PI / 5 - Math.PI / 2; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); } }) });
  const scarf = M(tom ? '#ffb81f' : '#5aa2f4', { roughness: 0.7, clearcoat: 0.1 }), pants = M(tom ? '#23408c' : '#59627c', { roughness: 0.7, clearcoat: 0.1 }), boot = M('#9a4420'), root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  body.add(ball(shirtMat, 0, 0.44, 0, 0.215, 0.235, 0.19));
  if (tom) { body.add(ball(M('#ffffff', { roughness: 0.6 }), 0, 0.45, 0.165, 0.075, 0.075, 0.035)); const st = tube([[0, 0.485, 0.2], [0, 0.42, 0.202]], 0.013, M('#e0243a')); body.add(st, tube([[-0.035, 0.487, 0.197], [0.035, 0.487, 0.197]], 0.013, M('#e0243a'))); }
  const ring = mesh(new THREE.TorusGeometry(0.15, 0.062, 12, 26), scarf, 0, 0.63, 0); ring.rotation.x = Math.PI / 2; body.add(ring);
  const tails = [0, 1].map((i) => { const t = group(rbox(0.13, 0.4, 0.045, 0.02, scarf)); t.children[0].position.y = -0.2; t.position.set(i ? 0.07 : -0.05, 0.62, -0.15); body.add(t); return t; });
  const head = new THREE.Group(); head.position.y = 0.94; body.add(head);
  head.add(ball(skin, 0, 0, 0, 0.375, 0.345, 0.345)); for (const s of [-1, 1]) head.add(ball(skin, s * 0.36, -0.03, 0, 0.07, 0.09, 0.05));
  const eyes = face(head, { iris: tom ? '#5a3018' : '#1f86f0', brow: '#5a3220', skin2: skin.color.getStyle() });
  if (tom) {
    const red = M('#ec2438', { roughness: 0.5, clearcoat: 0.3 }), dome = mesh(new THREE.SphereGeometry(1, 32, 16, 0, TAU, 0, Math.PI / 2), red, 0, 0.1, -0.02, 0.4, 0.34, 0.385); dome.rotation.x = -0.12;
    const brim = mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.045, 32), M('#c41630'), 0, 0.15, 0.25, 1, 1, 0.92); brim.rotation.x = 0.12;
    const band = mesh(new THREE.TorusGeometry(0.392, 0.034, 10, 40), M('#ffc21c', { roughness: 0.6 }), 0, 0.135, -0.02, 1, 0.96, 1); band.rotation.x = Math.PI / 2 - 0.12;
    head.add(dome, brim, band, ball(M('#ffc21c'), 0, 0.44, -0.05, 0.055));
    for (const [x, y, z] of [[-0.3, 0.03, -0.14], [0.3, 0.03, -0.14], [0, -0.02, -0.29], [-0.18, 0, -0.26], [0.18, 0, -0.26]]) head.add(ball(M('#6b3c20', SOFT), x, y, z, 0.11, 0.12, 0.1));
  } else {
    const hair = M('#7a4a26', { roughness: 0.7, clearcoat: 0.25 }); head.add(ball(hair, 0, 0.1, -0.06, 0.4, 0.33, 0.365));
    for (const [x, y, z, r, tilt] of [[-0.22, 0.3, 0.2, 0.15, 0.5], [0, 0.35, 0.23, 0.17, 0.1], [0.22, 0.31, 0.19, 0.15, -0.6], [0.05, 0.45, 0, 0.14, -0.4], [-0.15, 0.42, 0, 0.15, 0.5], [-0.35, 0.12, 0.05, 0.11, 0.4], [0.35, 0.12, 0.05, 0.11, -0.4], [0, 0.05, -0.34, 0.18, 0]]) { const t = ball(hair, x, y, z, r * 0.95, r * 0.7, r * 0.8); t.rotation.z = tilt; head.add(t); }
  }
  const arms = [-1, 1].map((s) => { const a = group(cap(0.065, 0.17, shirtMat, 0, -0.1, 0), ball(skin, 0, -0.27, 0, 0.09)); a.position.set(s * 0.215, 0.56, 0); body.add(a); return a; });
  const legs = [-1, 1].map((s) => { const l = group(cap(0.082, 0.1, pants, 0, -0.08, 0), ball(boot, 0, -0.2, 0.045, 0.115, 0.085, 0.165)); l.position.set(s * 0.11, 0.285, 0); body.add(l); return l; });
  Object.assign(root.userData, { body, head, tails, arms, legs, eyes }); return root;
}

const angry = (g, y, z, s, w = 0.1) => { for (const k of [-1, 1]) { g.add(ball(M('#ffffff', { roughness: 0.15 }), k * w, y, z, 0.07 * s, 0.1 * s, 0.05 * s), ball(M('#14101c', { roughness: 0.05 }), k * w * 0.85, y - 0.01, z + 0.036 * s, 0.036 * s, 0.056 * s, 0.026 * s)); const b = cap(0.024 * s, 0.11 * s, M('#2a1410', SOFT), k * w * 1.05, y + 0.1 * s, z + 0.035 * s); b.rotation.z = Math.PI / 2 + k * 0.48; g.add(b); } };

const foes = {
  mushroom() {
    const g = new THREE.Group(), h = new THREE.Group(); g.add(h);
    h.add(ball(M('#ffeccb', SOFT), 0, 0.31, 0, 0.33, 0.31, 0.31), mesh(new THREE.SphereGeometry(1, 36, 18, 0, TAU, 0, Math.PI * 0.56), M('#e8283a'), 0, 0.46, 0, 0.56, 0.46, 0.54), mesh(G.cyl, M('#ffd9b0', SOFT), 0, 0.4, 0, 0.5, 0.05, 0.48));
    for (const [a, e, r] of [[0.5, 0.75, 0.13], [-0.65, 0.7, 0.12], [0, 1.45, 0.15], [1.9, 0.7, 0.13], [-2, 0.75, 0.13], [3.1, 0.6, 0.13]]) { const s = ball(M('#fff8ea'), Math.sin(a) * Math.cos(e) * 0.54, 0.46 + Math.sin(e) * 0.44, Math.cos(a) * Math.cos(e) * 0.52, r, r, 0.05); s.lookAt(s.position.x * 3, 0.46 + (s.position.y - 0.46) * 3, s.position.z * 3); h.add(s); }
    angry(h, 0.28, 0.28, 1.0, 0.115); for (const c of h.children) if (c.position.y > 0.385) c.position.y += 0.13; const f = [-1, 1].map((s) => ball(M('#8a4420'), s * 0.14, 0.075, 0.04, 0.12, 0.08, 0.16)); g.add(...f);
    g.userData.anim = (t) => { h.rotation.z = Math.sin(t * 7) * 0.09; h.position.y = Math.abs(Math.sin(t * 7)) * 0.04; f.forEach((m, i) => { m.position.y = 0.075 + Math.max(0, Math.sin(t * 7 + i * Math.PI)) * 0.07; }); }; return g;
  },
  turtle() {
    const g = new THREE.Group(), sk = M('#9adb4a'), shell = mesh(new THREE.SphereGeometry(1, 32, 16, 0, TAU, 0, Math.PI * 0.55), M('#17914c'), 0, 0.25, 0, 0.45, 0.46, 0.53);
    g.add(shell); const rim = mesh(new THREE.TorusGeometry(0.44, 0.065, 12, 36), M('#ffe2a0'), 0, 0.23, 0, 1, 1.18, 1); rim.rotation.x = Math.PI / 2; g.add(rim);
    for (const [a, e, r] of [[0, 1.55, 0.17], [0.9, 0.75, 0.14], [-0.9, 0.75, 0.14], [2.3, 0.75, 0.14], [-2.3, 0.75, 0.14]]) { const s = mesh(new THREE.CylinderGeometry(1, 1.12, 1, 6), M('#4cc96a'), Math.sin(a) * Math.cos(e) * 0.44, 0.25 + Math.sin(e) * 0.45, Math.cos(a) * Math.cos(e) * 0.52, r, 0.05, r); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).normalize()); g.add(s); }
    const h = new THREE.Group(); h.position.set(0, 0.42, 0.62); h.add(ball(sk, 0, 0, 0, 0.22, 0.215, 0.23), ball(M('#c8f07a'), 0, -0.065, 0.13, 0.15, 0.1, 0.12)); angry(h, 0.06, 0.18, 0.85, 0.09); g.add(h);
    const f = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, z]) => ball(sk, s * 0.3, 0.09, z * 0.3, 0.12, 0.11, 0.14)); g.add(...f);
    g.userData.anim = (t) => { h.position.y = 0.42 + Math.sin(t * 5) * 0.03; f.forEach((m, i) => { m.position.z = (i < 2 ? 0.3 : -0.3) + Math.sin(t * 8 + i * 2) * 0.07; }); }; return g;
  },
  skeleton() {
    const g = new THREE.Group(), b = M('#fff6e2', { roughness: 0.5 }), h = new THREE.Group(); h.position.y = 0.88;
    h.add(ball(b, 0, 0, 0, 0.31, 0.28, 0.28), rbox(0.3, 0.16, 0.26, 0.06, b)); h.children[1].position.set(0, -0.24, 0.05);
    for (const s of [-1, 1]) h.add(ball(M('#1c1424', SOFT), s * 0.115, 0, 0.235, 0.085, 0.1, 0.05), ball(M('#ff5030', { emissive: '#ff3010', emissiveIntensity: 2 }), s * 0.11, 0, 0.275, 0.028)); h.add(ball(M('#1c1424', SOFT), 0, -0.105, 0.27, 0.03, 0.04, 0.03)); for (const x of [-0.08, 0, 0.08]) h.add(mesh(G.cyl, M('#1c1424', SOFT), x, -0.24, 0.185, 0.009, 0.1, 0.009));
    g.add(h, cap(0.04, 0.32, b, 0, 0.45, 0)); for (const [y, r] of [[0.58, 0.17], [0.49, 0.155], [0.4, 0.13]]) { const t = mesh(new THREE.TorusGeometry(r, 0.028, 8, 22), b, 0, y, 0, 1, 0.75, 1); t.rotation.x = Math.PI / 2; g.add(t); } g.add(ball(b, 0, 0.29, 0, 0.13, 0.07, 0.09));
    const limb = (x, y, len) => { const l = group(cap(0.034, len, b, 0, -len / 2, 0), ball(b, 0, 0, 0, 0.05), ball(b, 0, -len - 0.02, 0.03, 0.065, 0.05, 0.085)); l.position.set(x, y, 0); g.add(l); return l; };
    const a = [limb(-0.21, 0.6, 0.24), limb(0.21, 0.6, 0.24)], l = [limb(-0.09, 0.27, 0.2), limb(0.09, 0.27, 0.2)]; const boom = tube([[-0.16, 0.1, 0], [0, 0, 0], [0.16, 0.1, 0]], 0.035, M('#ffc83c')); boom.position.set(0, -0.3, 0.06); a[1].add(boom);
    g.userData.anim = (t) => { const s = Math.sin(t * 6); l[0].rotation.x = s * 0.6; l[1].rotation.x = -s * 0.6; a[0].rotation.x = -s * 0.6; a[1].rotation.x = -1 + s * 0.3; h.rotation.z = Math.sin(t * 3) * 0.12; }; return g;
  },
  fireFoe() {
    const g = new THREE.Group(), glow = (c, i) => M(c, { emissive: c, emissiveIntensity: i, roughness: 0.6, clearcoat: 0 }), pts = [[0, 0], [0.3, 0.04], [0.44, 0.24], [0.4, 0.46], [0.24, 0.7], [0.1, 0.94], [0, 1.12]].map(([x, y]) => new THREE.Vector2(x, y)), geo = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(24), 32);
    const o = mesh(geo, glow('#ff5a0c', 0.75)), i = mesh(geo, glow('#ffd23a', 0.9), 0, 0.03, 0.14, 0.7, 0.62, 0.78); g.add(o, i); const lick = [-1, 1].map((s) => mesh(geo, glow('#ff8a14', 0.8), s * 0.34, 0.14, -0.02, 0.36, 0.5, 0.36)); g.add(...lick); angry(g, 0.34, 0.45, 1.05, 0.12);
    const l = new THREE.PointLight('#ff8a2a', 5, 5); l.position.y = 0.6; g.add(l);
    g.userData.anim = (t) => { o.scale.set(1 + Math.sin(t * 11) * 0.04, 1 + Math.sin(t * 13) * 0.08, 1); lick.forEach((m, k) => { m.scale.y = 0.5 + Math.sin(t * 15 + k * 2) * 0.12; m.rotation.z = (k ? -1 : 1) * 0.25; }); l.intensity = 5 + Math.sin(t * 20) * 1.5; }; return g;
  },
  spider() {
    const g = new THREE.Group(), p = M('#7a3cc0', { roughness: 0.65 }); g.add(ball(p, 0, 0.3, 0, 0.33, 0.3, 0.32)); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = 0.2 - i * 0.13; g.add(tube([[s * 0.25, 0.32, z * 0.6], [s * 0.5, 0.52 - i * 0.03, z * 1.4], [s * 0.66, 0.1, z * 2]], 0.034, M('#4a1c84'))); }
    for (const [x, y, r] of [[-0.11, 0.34, 0.095], [0.11, 0.34, 0.095], [-0.22, 0.44, 0.05], [0.22, 0.44, 0.05]]) g.add(ball(M('#fff27a', { roughness: 0.1 }), x, y, 0.27, r, r * 1.1, 0.06), ball(M('#1c1024', { roughness: 0.1 }), x * 0.9, y - 0.01, 0.325, r * 0.45, r * 0.6, 0.02)); for (const s of [-1, 1]) { const f = mesh(G.cone, M('#ffffff'), s * 0.07, 0.15, 0.29, 0.03, 0.09, 0.03); f.rotation.x = Math.PI; g.add(f); }
    g.userData.anim = (t) => { g.children[0].scale.y = 0.3 + Math.sin(t * 4) * 0.015; }; return g;
  },
  butterfly() {
    const g = new THREE.Group(); g.add(cap(0.075, 0.42, M('#4a2a5c'), 0, 0.45, 0), ball(M('#6a3c84'), 0, 0.78, 0.02, 0.14)); angry(g, 0.79, 0.12, 0.6, 0.055); for (const s of [-1, 1]) g.add(tube([[s * 0.04, 0.88, 0], [s * 0.12, 1.06, 0.04], [s * 0.2, 1.1, 0.06]], 0.015, M('#2a1430')));
    const wings = [-1, 1].map((s) => { const w = group(ball(M('#b04cf4', { roughness: 0.25 }), s * 0.36, 0.22, 0, 0.36, 0.31, 0.045), ball(M('#2fb4f4', { roughness: 0.25 }), s * 0.29, -0.2, 0, 0.27, 0.23, 0.045), ball(M('#ffd83c'), s * 0.42, 0.24, 0.018, 0.17, 0.15, 0.04), ball(M('#ffffff'), s * 0.32, -0.2, 0.018, 0.1, 0.09, 0.04)); w.position.y = 0.52; g.add(w); return w; });
    g.userData.anim = (t) => wings.forEach((w, i) => { w.rotation.y = (i ? -1 : 1) * (0.25 + (Math.sin(t * 16) + 1) * 0.5); }); return g;
  },
};

function shellcracker() {
  const root = new THREE.Group(), g = new THREE.Group(); root.add(g);
  const sk = M('#7cc83a', { roughness: 0.55 }), cream = M('#ffeebc'), gold = M('#ffc21c'), green = M('#0f7c40'), leaf = M('#35b75a');
  const shell = ball(green, 0, 1.45, -0.5, 1.42, 1.3, 1.5); g.add(shell, ball(M('#ffe6a4', { roughness: 0.6 }), 0, 1.25, 0.12, 1.12, 1.05, 1.1)); const rim = mesh(new THREE.TorusGeometry(1.24, 0.17, 14, 44), cream, 0, 1.4, 0.05, 1, 0.96, 1); g.add(rim);
  for (let i = 0; i < 4; i++) { const b = mesh(new THREE.TorusGeometry(1.0 - Math.abs(i - 1.5) * 0.1, 0.022, 6, 24, 2), M('#d8a860', SOFT), 0, 0.75 + i * 0.3, 0.2); b.rotation.x = Math.PI / 2; b.rotation.z = Math.PI / 2 - 1; g.add(b); }
  const up = new THREE.Vector3(0, 1, 0);
  for (const [a, e] of [[0, 1.5], [0.8, 0.95], [-0.8, 0.95], [1.5, 0.45], [-1.5, 0.45], [0, 0.75], [0.7, 0.25], [-0.7, 0.25], [0, 0.05]]) { const n = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)), at = new THREE.Vector3(n.x * 1.4, 1.45 + n.y * 1.28, -0.5 + n.z * 1.47), h = mesh(new THREE.CylinderGeometry(0.3, 0.42, 0.12, 6), leaf, at.x, at.y, at.z), s = mesh(new THREE.ConeGeometry(0.21, 0.62, 18), cream, at.x + n.x * 0.32, at.y + n.y * 0.32, at.z + n.z * 0.32); h.quaternion.setFromUnitVectors(up, n); s.quaternion.copy(h.quaternion); g.add(h, s); }
  const head = new THREE.Group(); head.position.set(0, 2.2, 1.0); g.add(head); head.add(ball(sk, 0, 0, 0, 0.72, 0.64, 0.68)); const snout = ball(gold, 0, -0.08, 0.52, 0.5, 0.27, 0.46); head.add(snout, ball(M('#5a3a00', SOFT), -0.13, 0.06, 0.94, 0.035), ball(M('#5a3a00', SOFT), 0.13, 0.06, 0.94, 0.035));
  const jaw = new THREE.Group(); jaw.position.set(0, -0.2, 0.15); jaw.add(ball(M('#f0a810'), 0, -0.08, 0.34, 0.44, 0.15, 0.42), ball(M('#8a1024', SOFT), 0, 0, 0.34, 0.38, 0.09, 0.36), ball(M('#ff6a70'), 0, 0.05, 0.42, 0.2, 0.06, 0.24)); for (const x of [-0.24, 0.24]) jaw.add(mesh(G.cone, M('#ffffff'), x, 0.12, 0.6, 0.06, 0.2, 0.06)); head.add(jaw);
  for (const s of [-1, 1]) { head.add(ball(M('#ffffff', { roughness: 0.1 }), s * 0.27, 0.3, 0.46, 0.2, 0.24, 0.14), ball(M('#f01c30', { roughness: 0.1, emissive: '#a00010', emissiveIntensity: 0.5 }), s * 0.24, 0.27, 0.575, 0.105, 0.13, 0.05), ball(M('#100810', { roughness: 0.05 }), s * 0.235, 0.265, 0.615, 0.05, 0.075, 0.03), ball(M('#ffffff', { emissive: '#ffffff' }), s * 0.21, 0.33, 0.635, 0.025)); const b = cap(0.075, 0.34, M('#0c5a2c'), s * 0.29, 0.54, 0.54); b.rotation.z = Math.PI / 2 + s * 0.5; head.add(b); }
  const arms = [-1, 1].map((s) => { const a = group(ball(sk, 0, -0.26, 0.12, 0.23, 0.38, 0.23), ball(sk, 0, -0.55, 0.28, 0.25)); for (const k of [-1, 0, 1]) { const c = mesh(G.cone, cream, k * 0.13, -0.6, 0.52, 0.055, 0.18, 0.055); c.rotation.x = 1.6; a.add(c); } a.position.set(s * 1.12, 1.75, 0.35); g.add(a); return a; });
  const legs = [-1, 1].map((s) => { const l = group(ball(sk, 0, 0.32, 0, 0.4, 0.38, 0.44), ball(sk, 0, 0.16, 0.24, 0.4, 0.18, 0.44)); for (const k of [-1, 0, 1]) { const c = mesh(G.cone, cream, k * 0.21, 0.12, 0.7, 0.085, 0.2, 0.085); c.rotation.x = 1.5; l.add(c); } l.position.set(s * 0.68, 0, 0.1); root.add(l); return l; });
  const mouthLight = new THREE.PointLight('#ff6a1c', 0, 8); mouthLight.position.set(0, 2.1, 2.2); g.add(mouthLight);
  Object.assign(root.userData, { g, head, jaw, arms, legs, mouthLight }); return root;
}

export class ToyRenderer {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.84;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(26, 16 / 9, 1, 260); this.look = new THREE.Vector3(12, 5, 0);
    this.size(); new ResizeObserver(() => this.size()).observe(canvas);
    this.env(); this.world(); this.actors(); this.confetti();
  }

  size() { const c = this.r.domElement, w = c.clientWidth || 1280, h = c.clientHeight || 720; this.r.setPixelRatio(this.low ? (this.low === 2 ? 0.75 : 1) : Math.min(2, devicePixelRatio || 1)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }

  env() {
    const s = this.scene, e = new THREE.Scene(), panel = (c, i, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    e.background = new THREE.Color('#8cc8f0'); panel('#fff4dc', 9, 6, 12, 8, 9, 6); panel('#ffffff', 3, -12, 6, 6, 6, 12); panel('#78c04c', 0.8, 0, -8, 0, 40, 40); panel('#dff2ff', 1.6, 0, 14, -8, 30, 12);
    const p = new THREE.PMREMGenerator(this.r); s.environment = p.fromScene(e, 0.03).texture; s.environmentIntensity = 0.5;
    this.skyTex = [['#1a78e0', '#4cacf4', '#b4e6fc', '#fdf6dc'], ['#2a62d0', '#6a9cf0', '#ffc8b0', '#ffe8b4']].map((c) => tex(4, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); c.forEach((k, i) => l.addColorStop([0, 0.35, 0.72, 0.95][i], k)); g.fillStyle = l; g.fillRect(0, 0, w, h); }));
    s.background = this.skyTex[0]; s.fog = new THREE.Fog('#a8dcfa', 33, 92);
    s.add(this.hemi = new THREE.HemisphereLight('#cfe8ff', '#5c8c3c', 0.55));
    const sun = this.sun = new THREE.DirectionalLight('#fff0d0', 3.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 15, bottom: -15, near: 1, far: 70 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5; const fill = this.fill = new THREE.DirectionalLight('#fff4e4', 1.1); s.add(sun, sun.target, fill, fill.target);
  }

  inst(geo, mat, list, shadow = true) { // list: [x,y,z,sx,sy,sz,ry,rz,color]
    const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color();
    list.forEach((a, i) => { o.position.set(a[0], a[1], a[2]); o.scale.set(a[3], a[4] ?? a[3], a[5] ?? a[3]); o.rotation.set(0, a[6] || 0, a[7] || 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (a[8]) m.setColorAt(i, c.set(a[8])); });
    m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; this.scene.add(m); return m;
  }

  world() {
    const s = this.scene, check = (a, b) => new THREE.MeshPhysicalMaterial({ roughness: 0.75, clearcoat: 0.1, map: tex(256, 256, (g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); }, 0.42, 0.42) });
    const dirt = (a, b, c) => new THREE.MeshPhysicalMaterial({ roughness: 0.8, map: tex(256, 256, (g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(0, 60 + k * 128); for (let x = 0; x <= 256; x += 8) g.lineTo(x, 60 + k * 128 + Math.sin(x / 256 * TAU * 2) * 10); for (let x = 256; x >= 0; x -= 8) g.lineTo(x, 104 + k * 128 + Math.sin(x / 256 * TAU * 2) * 10); g.fill(); } g.fillStyle = c; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(rnd(i) * 216 + 20, rnd(i + 20) * 216 + 20, 13, 9, 0, 0, TAU); g.fill(); } }, 0.32, 0.32) });
    const grassT = check('#5fd03c', '#4cbc34'), grassS = M('#52c638', { roughness: 0.6, clearcoat: 0.2 }), sandT = check('#ffe49a', '#fbd884'), sandS = M('#ffe08c', { roughness: 0.8, clearcoat: 0 }), dirtG = dirt('#b86a38', '#a45a2c', '#d88c52'), dirtS = dirt('#e0a860', '#d09450', '#f4cc88');
    const drips = [[], []], stones = [];
    for (const p of PLATFORMS) {
      const sh = p.x >= SHORE_X ? 1 : 0, w = p.w * U, big = p.kind === 'ground', d = big ? 9 : 2.2, cx = X(p.x + p.w / 2), top = Y(p.y), z = big ? -2.7 : 0;
      const capm = rbox(w + 0.16, 0.42, d + 0.16, 0.18, [sh ? sandT : grassT, sh ? sandS : grassS]); // the bevel keeps the plain colour
      capm.material = sh ? sandT : grassT; capm.position.set(cx, top - 0.21, z); s.add(capm);
      const lawn = mesh(new THREE.PlaneGeometry(w - 0.1, d - 0.1), sh ? sandT : grassT, cx, top + 0.003, z); lawn.rotation.x = -Math.PI / 2; lawn.castShadow = false; const uv = lawn.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d); s.add(lawn);
      const b = rbox(w - 0.04, big ? 6 : 0.62, d - 0.1, big ? 0.2 : 0.28, sh ? dirtS : dirtG); b.position.set(cx, top - (big ? 3.2 : 0.55), z); s.add(b);
      for (let x = 0.22; x < w - 0.1; x += 0.42) drips[sh].push([X(p.x) + x, top - 0.36, z + d / 2 + 0.02, 0.235, 0.17 + rnd(x + p.x) * 0.16, 0.09]);
      if (big) for (let i = 0; i < w / 2.2; i++) stones.push([X(p.x) + 1 + i * 2.2 + rnd(i) * 0.8, top - 1.1 - rnd(i + 7) * 1.5, z + d / 2 - 0.05, 0.2 + rnd(i + 3) * 0.16, 0.15 + rnd(i + 4) * 0.08, 0.1, 0, 0, sh ? '#fff0c4' : '#e8b484']);
    }
    this.inst(G.low, grassS, drips[0], false); this.inst(G.low, sandS, drips[1], false); this.inst(G.low, M('#ffffff', { roughness: 0.6 }), stones, false);

    // flowers, tufts, trees, giant mushrooms: all instanced
    const stem = [], petal = [], heart = [], tuft = [], trunk = [], crown = [], stalk = [], mcap = [], spot = [];
    const onLand = (x) => !PITS.some(([a, b]) => x > X(a) - 0.5 && x < X(b) + 0.5);
    for (let i = 0; i < 130; i++) {
      const x = rnd(i) * 53, z = -1.5 - rnd(i + 90) * 5; if (!onLand(x)) continue;
      if (i % 3) { const h = 0.28 + rnd(i + 5) * 0.22, c = ['#ff4a6a', '#ffffff', '#ffb01c', '#c05cf4', '#4ab4ff'][i % 5]; stem.push([x, h / 2, z, 0.022, h, 0.022]); for (let k = 0; k < 5; k++) petal.push([x + Math.cos(k * TAU / 5) * 0.085, h + Math.sin(k * TAU / 5) * 0.085, z, 0.062, 0.062, 0.03, 0, 0, c]); heart.push([x, h, z + 0.02, 0.05]); }
      else for (let k = -1; k < 2; k++) tuft.push([x + k * 0.09, 0.14, z, 0.055, 0.32 - Math.abs(k) * 0.08, 0.055, 0, -k * 0.35]);
    }
    const tree = (x, y, z, k) => { trunk.push([x, y + 0.9 * k, z, 0.17 * k, 1.8 * k, 0.17 * k]); const c = ['#2fae48', '#48c43c', '#86d43c', '#ff9c3c'][Math.floor(rnd(x + z) * 3.4)]; crown.push([x, y + 2.3 * k, z, 1.0 * k, 0.95 * k, 1.0 * k, 0, 0, c], [x - 0.62 * k, y + 1.85 * k, z + 0.2, 0.62 * k, 0.56 * k, 0.62 * k, 0, 0, c], [x + 0.66 * k, y + 1.95 * k, z + 0.1, 0.6 * k, 0.55 * k, 0.6 * k, 0, 0, c]); };
    for (let i = 0; i < 17; i++) { const x = i * 3.2 + rnd(i) * 1.6; if (onLand(x)) tree(x, 0, -5.4 - rnd(i + 9) * 1.3, 0.9 + rnd(i + 4) * 0.7); }
    const giant = (x, y, z, k, c) => { stalk.push([x, y + 1.6 * k, z, 0.42 * k, 3.2 * k, 0.42 * k]); mcap.push([x, y + 3 * k, z, 1.9 * k, 1.35 * k, 1.9 * k, 0, 0, c]); for (const [a, e] of [[0.3, 0.6], [-0.7, 0.5], [1.1, 0.4], [0, 1.2], [-0.2, 0.2]]) spot.push([x + Math.sin(a) * Math.cos(e) * 1.86 * k, y + 3 * k + Math.sin(e) * 1.32 * k, z + Math.cos(a) * Math.cos(e) * 1.86 * k, 0.28 * k, 0.24 * k, 0.12 * k]); };
    // rolling hills behind, each a big squashed ball
    const hills = [], hs = ['#58c83c', '#7cd848', '#3cb450', '#a4e05c'];
    for (let i = 0; i < 26; i++) { const row = i % 3, x = -14 + i * 3.4 + rnd(i) * 3, z = -13 - row * 11 - rnd(i + 4) * 4, r = 5 + row * 3.4 + rnd(i + 8) * 3; hills.push([x, -4 + row * 1.6, z, r, r * (0.95 + rnd(i + 2) * 0.35), r * 0.8, 0, 0, hs[i % 4]]); }
    this.inst(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshPhysicalMaterial({ roughness: 0.8, map: tex(512, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#e4f0dc'; for (let i = 0; i < 16; i += 2) g.fillRect(i * 32, 0, 32, h); }) }), hills);
    for (let i = 0; i < 15; i++) tree(-6 + i * 4.4 + rnd(i) * 2, 1 + rnd(i + 3) * 0.8, -11.5 - rnd(i + 7) * 3, 1.3 + rnd(i) * 0.7);
    giant(7, 0, -8.5, 1.45, '#ff3c50'); giant(21, 0, -9.5, 1.9, '#ffb21c'); giant(36.5, 0, -8.6, 1.5, '#a04cf4'); giant(48, 0, -10, 1.9, '#ff3c50');
    this.inst(G.cyl, M('#3c9c34'), stem); this.inst(G.low, M('#ffffff'), petal, false); this.inst(G.low, M('#ffdc3c'), heart, false); this.inst(new THREE.ConeGeometry(1, 1, 8), M('#3caa34', SOFT), tuft); this.inst(G.cyl, M('#9a5a30', SOFT), trunk); this.inst(G.ball, M('#ffffff', { roughness: 0.75, clearcoat: 0.1 }), crown);
    this.inst(G.cyl, M('#fff2d8', SOFT), stalk); this.inst(new THREE.SphereGeometry(1, 36, 16, 0, TAU, 0, Math.PI * 0.55), M('#ffffff'), mcap); this.inst(G.low, M('#ffffff'), spot, false);

    // clouds, rainbow, balloon, windmill
    const puffs = []; for (let i = 0; i < 17; i++) { const x = -10 + i * 7 + rnd(i) * 4, y = 11 + rnd(i + 3) * 9, z = -26 - rnd(i + 5) * 24, k = 1.2 + rnd(i + 8) * 1.3; for (const [dx, dy, r] of [[-1.5, 0, 0.9], [0, 0.45, 1.35], [1.5, 0.05, 1], [0.7, -0.2, 1], [-0.7, -0.2, 0.95]]) puffs.push([x + dx * k, y + dy * k, z, r * k, r * k * 0.82, r * k * 0.8]); }
    this.clouds = this.inst(G.ball, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#cfe6ff', emissiveIntensity: 0.28 }), puffs, false);
    ['#ff4a50', '#ff9c2c', '#ffe03c', '#4cd050', '#3ca4ff', '#9a5cf4'].forEach((c, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(20 - i * 0.85, 0.44, 12, 90, Math.PI), new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, emissive: c, emissiveIntensity: 0.22, fog: false })); m.position.set(30, 2, -52); s.add(m); });
    const bal = this.balloon = new THREE.Group(); const env = ball(new THREE.MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.5, map: tex(256, 8, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#ff3c50'; g.fillRect(i * 32, 0, 32, 8); } }) }), 0, 0, 0, 1.7, 1.9, 1.7), bask = rbox(0.8, 0.55, 0.8, 0.1, M('#b87a3c')); bask.position.y = -2.7; bal.add(env, bask); for (const a of [-1, 1]) bal.add(tube([[a * 1.1, -1.4, 0], [a * 0.36, -2.5, 0]], 0.03, M('#7a4a20'))); s.add(bal);

    // the shore: glossy sea, palms, parasols, sandcastle
    const sea = this.sea = new THREE.Mesh(new THREE.PlaneGeometry(70, 60, 110, 70), new THREE.MeshPhysicalMaterial({ color: '#12a8d8', roughness: 0.1, clearcoat: 1, metalness: 0.05, envMapIntensity: 1.5, flatShading: false })); sea.rotation.x = -Math.PI / 2; sea.position.set(X(SHORE_X) + 38, -0.55, -37); sea.receiveShadow = true; s.add(sea); this.seaY = sea.geometry.attributes.position.array.slice();
    const falls = this.falls = tex(128, 256, (g, w, h) => { g.fillStyle = '#28b4ec'; g.fillRect(0, 0, w, h); for (let i = 0; i < 22; i++) { g.fillStyle = ['#8ce4ff', '#5accf8', '#ffffff', '#18a0dc'][i % 4]; const x = rnd(i) * w, y = rnd(i + 9) * h, l = 40 + rnd(i + 4) * 90; g.beginPath(); g.roundRect(x, y, 5, l, 3); g.roundRect(x, y - h, 5, l, 3); g.fill(); } }, 1.5, 0.8);
    for (const [a, b] of PITS) { const m = new THREE.Mesh(new THREE.PlaneGeometry((b - a) * U + 0.4, 9), new THREE.MeshPhysicalMaterial({ map: falls, roughness: 0.15, clearcoat: 1 })); m.position.set(X((a + b) / 2), -5.0, -2.5); s.add(m); const top = new THREE.Mesh(new THREE.PlaneGeometry((b - a) * U + 0.4, 6), new THREE.MeshPhysicalMaterial({ color: '#3cc4f4', roughness: 0.1, clearcoat: 1 })); top.rotation.x = -Math.PI / 2; top.position.set(X((a + b) / 2), -0.5, -5.4); s.add(top); for (let i = 0; i < 7; i++) s.add(ball(M('#ffffff', { roughness: 0.9 }), X(a) + 0.3 + i * 0.5, -0.55, -2.45, 0.32, 0.22, 0.25)); }
    const palm = (x, z, h, lean) => { const g = new THREE.Group(); g.add(tube([[0, 0, 0], [lean * 0.2, h * 0.4, 0], [lean, h, 0]], 0.17, M('#c08850', SOFT))); for (let i = 1; i < 9; i++) { const t = i / 9, r = mesh(new THREE.TorusGeometry(0.17, 0.035, 6, 16), M('#94602f', SOFT), lean * t * t * 0.95 + 0.03 * lean, h * t, 0); r.rotation.x = Math.PI / 2; g.add(r); } for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, l = tube([[0, 0, 0], [Math.cos(a) * 0.9, 0.42, Math.sin(a) * 0.9], [Math.cos(a) * 1.75, -0.35, Math.sin(a) * 1.75]], 0.17, M(i % 2 ? '#2cae48' : '#46c850'), 12); const L = group(l); L.position.set(lean, h, 0); L.scale.y = 0.8; g.add(L); } for (const a of [0, 2, 4]) g.add(ball(M('#7a4420'), lean + Math.cos(a) * 0.2, h - 0.2, Math.sin(a) * 0.2, 0.17)); g.position.set(x, 0, z); s.add(g); };
    palm(X(2930), -4, 4.4, 0.8); palm(X(3190), -5.4, 5.4, -0.9); palm(X(3560), -5.8, 4.8, 0.7); palm(X(4170), -5.2, 5.6, -1); palm(X(4400), -4, 4.4, 0.6);
    for (const [x, c] of [[3400, '#ff3c50'], [3950, '#2f8cff']]) { const top = mesh(new THREE.ConeGeometry(1.35, 0.7, 12), new THREE.MeshPhysicalMaterial({ roughness: 0.6, map: tex(256, 8, (g) => { for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#ffffff' : c; g.fillRect(i * 256 / 12, 0, 22, 8); } }) }), X(x), 2.3, -4.6); top.rotation.z = 0.14; s.add(top, mesh(G.cyl, M('#ffffff'), X(x) + 0.05, 1.05, -4.6, 0.045, 2.2, 0.045)); }
    const cas = new THREE.Group(), sm = M('#f4c870', SOFT); for (const [x, z, h] of [[-0.8, 0, 1], [0.8, 0, 1], [0, -0.5, 1.6]]) { cas.add(mesh(new THREE.CylinderGeometry(0.34, 0.4, h, 18), sm, x, h / 2, z), mesh(new THREE.ConeGeometry(0.4, 0.5, 18), M('#ff5a6a'), x, h + 0.25, z)); } const wall = rbox(1.6, 0.6, 0.4, 0.08, sm); wall.position.y = 0.3; cas.add(wall); cas.position.set(X(3720), 0, -4.4); cas.scale.setScalar(1.25); s.add(cas);
  }

  actors() {
    const s = this.scene; this.kids = { tom: kid('tom'), henry: kid('henry') }; s.add(this.kids.tom, this.kids.henry);
    this.foeM = new Map(); this.boss = shellcracker(); s.add(this.boss);
    const q = new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.9, map: tex(256, 256, (g) => { const l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, '#ffd83c'); l.addColorStop(1, '#ffb010'); g.fillStyle = l; g.fillRect(0, 0, 256, 256); g.font = '210px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 22; g.strokeStyle = '#b85c00'; g.strokeText('?', 128, 140); g.fillStyle = '#fff'; g.fillText('?', 128, 136); }) });
    const used = M('#a8703c', SOFT);
    this.blocks = Array.from({ length: 7 }, () => { const g = new THREE.Group(), b = rbox(1.1, 1.1, 1.1, 0.15, M('#ffbe1c')); const faces = [[0, 0], [0, Math.PI / 2], [0, -Math.PI / 2]].map(([, ry]) => { const f = mesh(new THREE.PlaneGeometry(0.86, 0.86), q, Math.sin(ry) * 0.553, 0, Math.cos(ry) * 0.553); f.rotation.y = ry; f.castShadow = false; return f; }); g.add(b, ...faces); g.userData = { b, faces, used }; s.add(g); return g; });
    const cg = new THREE.CylinderGeometry(0.26, 0.26, 0.075, 28); cg.rotateX(Math.PI / 2); const gold = M('#ffc21c', { metalness: 0.35, roughness: 0.2, envMapIntensity: 1.6, emissive: '#ffa800', emissiveIntensity: 0.62 }), bar = rbox(0.09, 0.27, 0.12, 0.03, M('#ff9c0c', { metalness: 0.6 })), ring = new THREE.TorusGeometry(0.235, 0.038, 10, 28);
    this.coins = []; this.coinProto = () => { const g = group(new THREE.Mesh(cg, gold), new THREE.Mesh(ring, gold), bar.clone()); g.children.forEach((c) => { c.castShadow = true; }); s.add(g); return g; };
    const white = M('#ffffff', { roughness: 0.8 }); const hot = M('#ff7a14', { emissive: '#ff5a08', emissiveIntensity: 1.3 }), hot2 = M('#ffe04a', { emissive: '#ffc81c', emissiveIntensity: 1.2 });
    this.proto = { cloud: () => { const g = group(ball(white, 0, 0.36, 0, 0.34, 0.3, 0.28), ball(white, -0.3, 0.26, 0, 0.23), ball(white, 0.3, 0.26, 0, 0.23)); for (const k of [-1, 1]) g.add(ball(M('#20304c'), k * 0.1, 0.38, 0.27, 0.035, 0.065, 0.02)); return g; }, fireball: () => group(ball(hot, 0, 0.38, 0, 0.36), ball(hot2, 0, 0.36, 0.1, 0.29), mesh(G.cone, hot, 0, 0.8, 0, 0.22, 0.5, 0.22)), shot: () => group(ball(hot, 0, 0, 0, 0.23), ball(hot2, 0.02, 0, 0.06, 0.19)), fire: () => { const g = group(ball(hot, 0, 0, 0, 0.38), ball(hot2, 0, 0, 0.12, 0.3)), l = new THREE.PointLight('#ff7a1c', 7, 6); g.add(l); return g; } };
    this.pool = { items: new Map(), shots: new Map(), fires: new Map() };
  }

  confetti() { // one instanced pool for dust, sparkles and debris
    this.N = 260; this.bits = []; this.im = new THREE.InstancedMesh(G.low, new THREE.MeshStandardMaterial({ roughness: 0.6 }), this.N); this.im.frustumCulled = false; this.im.castShadow = true; for (let i = 0; i < this.N; i++) this.im.setColorAt(i, new THREE.Color('#fff')); this.scene.add(this.im); this.o = new THREE.Object3D(); this.col = new THREE.Color();
  }
  burst(x, y, n, cols, sp, r, life = 0.7, g = 9) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (0.4 + Math.random() * 0.8); this.bits.push({ x: X(x), y: Y(y), z: 0.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v + sp * 0.4, vz: (Math.random() - 0.3) * v, r: r * (0.6 + Math.random() * 0.8), t: 0, life: life * (0.6 + Math.random() * 0.7), c: cols[i % cols.length], g }); } if (this.bits.length > this.N) this.bits.splice(0, this.bits.length - this.N); }
  event(e) {
    const w = ['#ffffff', '#fff4dc'], party = ['#ff3c50', '#ffd21f', '#2f8cff', '#3cc850', '#ffffff'];
    if (e.type === 'land' || e.type === 'jump' || e.type === 'slam') this.burst(e.x, e.y - 4, e.type === 'slam' ? 34 : 8, w, e.type === 'slam' ? 6 : 2, e.type === 'slam' ? 0.32 : 0.14, 0.5, 1);
    if (e.type === 'step') this.burst(e.x, e.y - 3, 1, w, 0.8, 0.12, 0.4, -1); if (e.type === 'djump') this.burst(e.x, e.y, 14, w, 2.4, 0.22, 0.5, 2);
    if (e.type === 'coin') this.burst(e.x, e.y, 10, ['#ffe04a', '#ffffff', '#ffb01c'], 3.4, 0.075); if (e.type === 'block' || e.type === 'power') this.burst(e.x, e.y, 18, ['#ffd21f', '#ffffff', '#ff9c1c'], 4.6, 0.11);
    if (e.type === 'stomp') this.burst(e.x, e.y, 22, party, 5, 0.13); if (e.type === 'hurt') this.burst(e.x, e.y, 16, ['#ff3c50', '#ffffff'], 5, 0.13);
    if (['shoot', 'fizz', 'bossfire', 'bosshit'].includes(e.type)) this.burst(e.x, e.y, e.type === 'bosshit' ? 30 : 9, ['#ff7a14', '#ffe04a', '#ffffff'], 4.4, 0.13, 0.5, 3); if (e.type === 'bossdie') for (let i = 0; i < 5; i++) this.burst(e.x, e.y, 44, party, 9 + i, 0.17, 1.8);
  }

  sync(map, list, make, put) { const live = new Set(list); for (const [k, m] of map) if (!live.has(k)) { this.scene.remove(m); map.delete(k); } for (const k of list) { let m = map.get(k); if (!m) { m = make(k); this.scene.add(m); map.set(k, m); } put(m, k); } }

  /** Drop resolution, then shadow detail, if this device cannot keep up. */
  tune(dt) { this.slow = (this.slow ?? 0.016) * 0.98 + dt * 0.02; this.wait = (this.wait ?? 4) - dt; if (this.wait > 0 || this.slow < 0.024 || this.low === 2) return; this.low = (this.low || 0) + 1; this.wait = 3; if (this.low === 2) { this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; } this.size(); }

  draw(sim, dt) {
    this.tune(dt); const t = sim.t, p = sim.p, view = X(sim.cam + 640); this.dt = dt;
    for (const e of sim.takeEvents()) this.event(e);
    // hero
    for (const k in this.kids) this.kids[k].visible = k === sim.hero && !(p.inv > 0 && !p.dead && Math.floor(t * 14) % 2);
    const h = this.kids[sim.hero], u = h.userData, run = Math.min(1, Math.abs(p.vx) / 320), ph = p.run, air = !p.ground, S = 1.26;
    this.yaw = (this.yaw ?? 0) + (p.face * (run > 0.1 || air ? 0.86 : 0.45) - (this.yaw ?? 0)) * Math.min(1, dt * 12);
    h.position.set(X(p.x), Y(p.y), 0); h.rotation.y = this.yaw; h.scale.set(S * (1 + p.squash * 0.5), S * (1 - p.squash * 0.8), S * (1 + p.squash * 0.5));
    u.body.position.y = air ? 0 : Math.abs(Math.sin(ph)) * 0.09 * run + Math.sin(t * 3) * 0.008; u.body.rotation.set(run * 0.2 * (air ? 0.4 : 1), 0, 0);
    if (p.spin > 0) { u.body.position.y = 0.55; u.body.rotation.x = (1 - p.spin) * TAU; u.body.children.forEach((c) => c); }
    u.legs.forEach((l, i) => { l.rotation.x = air ? (i ? 0.75 : -0.9) : Math.sin(ph + i * Math.PI) * 1.05 * run; }); u.arms.forEach((a, i) => { a.rotation.x = air ? (i ? -2.7 : 0.7) : -Math.sin(ph + i * Math.PI) * 1.15 * run; a.rotation.z = (i ? 1 : -1) * (air ? 0.35 : 0.3 - run * 0.1); });
    u.head.rotation.set(air ? -p.vy * -0.00022 : 0, Math.sin(t * 0.9) * 0.12 * (1 - run) - 0.12 * p.face * run, Math.sin(ph) * 0.05 * run); u.tails.forEach((a, i) => { a.rotation.x = 0.3 + run * 1.1 + Math.sin(t * 14 + i) * 0.16 * (0.3 + run) + (air ? p.vy * 0.0008 : 0); }); u.eyes.scale.y = Math.sin(t * 1.7) > 0.985 ? 0.1 : 1;
    if (sim.won) { h.rotation.y = 0; u.arms.forEach((a, i) => { a.rotation.set(-0.2, 0, (i ? 1 : -1) * 2.6); }); }

    this.sync(this.foeM, sim.enemies.filter((e) => e.dead < 0.6 && Math.abs(X(e.x) - view) < 17), (e) => foes[e.kind](), (m, e) => {
      m.position.set(X(e.x), Y(e.y) + (e.dead ? Math.sin(Math.min(1, e.dead * 3) * Math.PI) * 0.3 : 0), 0); m.userData.anim(e.t); m.rotation.y = e.kind === 'spider' ? 0 : e.dir * (e.kind === 'butterfly' ? 0.4 : 0.68); const k = e.dead ? Math.max(0.01, 1 - e.dead * 1.7) : 1; const z = 1.18; m.scale.set(e.dead ? 1.5 * k : z, e.dead ? 0.3 * k : z, e.dead ? 1.5 * k : z); });
    if (!this.thread) { this.thread = mesh(G.cyl, M('#ffffff'), 0, 0, 0, 0.015, 1, 0.015); this.scene.add(this.thread); } const sp = sim.enemies.find((e) => e.kind === 'spider'); this.thread.visible = !sp.dead; const y1 = Y(524), y0 = Y(sp.y) + 0.55; this.thread.position.set(X(sp.x), (y1 + y0) / 2, 0); this.thread.scale.y = Math.max(0.01, y1 - y0);

    // boss
    const b = sim.boss, bg = this.boss, bu = bg.userData; bg.visible = b.y < 1300; this.byaw = (this.byaw ?? -0.8) + (b.face * 0.78 - (this.byaw ?? -0.8)) * Math.min(1, dt * 6);
    bg.position.set(X(b.x), Y(b.y), -0.3); bg.rotation.set(0, this.byaw, b.dead ? b.dead * 2.4 : 0); bg.scale.setScalar(0.93); const br = Math.sin(t * (b.state === 'sleep' ? 1.6 : 3.4)), crouch = b.state === 'tell' && b.next === 'leap' ? 0.2 : 0;
    bu.g.scale.set(1 + crouch * 0.4, 1 + br * 0.014 - crouch, 1 + crouch * 0.4); bu.g.rotation.z = b.state === 'walk' ? Math.sin(b.walk) * 0.07 : b.state === 'tell' ? Math.sin(b.t * 60) * 0.02 : 0; bu.g.position.y = b.state === 'walk' ? Math.abs(Math.sin(b.walk)) * 0.07 : 0;
    bu.jaw.rotation.x = 0.06 + b.mouth * 0.62; bu.head.rotation.x = b.state === 'sleep' ? 0.35 + br * 0.04 : -b.mouth * 0.25; bu.mouthLight.intensity = b.mouth * 26; bu.legs.forEach((l, i) => { l.position.y = b.state === 'walk' ? Math.max(0, Math.sin(b.walk + i * Math.PI)) * 0.24 : 0; }); bu.arms.forEach((a, i) => { a.rotation.x = b.state === 'roar' || b.state === 'leap' || b.dead ? -2.1 : Math.sin(b.walk + i * 3) * 0.3; });
    const flash = b.hurt > 0 && Math.floor(t * 18) % 2; if (flash !== this.flash) { this.flash = flash; bg.traverse((o) => { if (!o.isMesh) return; if (flash) { o.userData.m = o.material; o.material = this.white ||= new THREE.MeshBasicMaterial({ color: '#ffffff' }); } else if (o.userData.m) o.material = o.userData.m; }); }

    // things
    sim.blocks.forEach((k, i) => { const m = this.blocks[i], d = m.userData; m.position.set(X(k.x), Y(k.y) + Math.sin(k.bump * Math.PI) * 0.42, 0); m.scale.setScalar(1 + Math.sin(k.bump * Math.PI) * 0.12); m.rotation.y = k.used ? 0 : Math.sin(t * 1.4 + i) * 0.16; d.b.material = k.used ? d.used : M('#ffbe1c'); d.faces.forEach((f) => { f.visible = !k.used; }); });
    sim.coinList.forEach((c, i) => { const m = this.coins[i] ||= this.coinProto(); m.visible = !c.got && Math.abs(X(c.x) - view) < 16; m.position.set(X(c.x), Y(c.y), 0); m.rotation.y = t * 3.4 + i * 0.35; });
    this.sync(this.pool.items, sim.items, (i) => this.proto[i.kind](), (m, i) => { m.position.set(X(i.x), Y(i.y) + Math.abs(Math.sin(t * 5)) * 0.1, 0.1); m.rotation.y = Math.sin(t * 2) * 0.4; });
    this.sync(this.pool.shots, sim.shots, () => this.proto.shot(), (m, i) => { m.position.set(X(i.x), Y(i.y), 0.1); m.scale.setScalar(1 + Math.sin(t * 30) * 0.1); if (Math.random() < 0.4) this.burst(i.x, i.y, 1, ['#ff9c1c', '#ffe04a'], 0.6, 0.1, 0.35, -2); });
    this.sync(this.pool.fires, sim.fires, () => this.proto.fire(), (m, i) => { m.position.set(X(i.x), Y(i.y), 0.2); m.scale.setScalar(1 + Math.sin(t * 24) * 0.12); if (Math.random() < 0.5) this.burst(i.x, i.y, 1, ['#ff5a14', '#ffc81c', '#6a5a5a'], 0.8, 0.15, 0.5, -3); });
    this.bits.forEach((q) => { q.t += dt; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; }); this.bits = this.bits.filter((q) => q.t < q.life);
    for (let i = 0; i < this.N; i++) { const q = this.bits[i]; this.o.position.set(q?.x ?? 0, q?.y ?? -90, q?.z ?? 0); this.o.scale.setScalar(q ? q.r * (1 - (q.t / q.life) ** 2) : 0.001); this.o.updateMatrix(); this.im.setMatrixAt(i, this.o.matrix); if (q) this.im.setColorAt(i, this.col.set(q.c)); } this.im.instanceMatrix.needsUpdate = true; this.im.instanceColor.needsUpdate = true;

    // world motion
    this.falls.offset.y = t * 0.55; this.balloon.position.set(view + 6 - (sim.cam * U) * 0.55 + 6, 10.4 + Math.sin(t * 0.7) * 0.4, -20); this.balloon.rotation.y = t * 0.3; this.clouds.position.x = sim.cam * U * 0.35 + Math.sin(t * 0.05) * 2;
    if (view > 34) { const a = this.sea.geometry.attributes.position, z = this.seaY; for (let i = 0; i < a.count; i++) { const x = z[i * 3], y = z[i * 3 + 1]; a.array[i * 3 + 2] = Math.sin(x * 0.7 + t * 1.5) * 0.14 + Math.sin(y * 0.9 - t * 1.1 + x * 0.3) * 0.13; } a.needsUpdate = true; this.sea.geometry.computeVertexNormals(); }
    const sh = view > 54; if (sh !== this.sh) { this.sh = sh; this.scene.background = this.skyTex[sh ? 1 : 0]; this.scene.fog.color.set(sh ? '#ffc4a8' : '#a8dcfa'); this.sun.color.set(sh ? '#ffd8a4' : '#fff0d0'); }

    // camera: follows with a little height and a slight swing from speed
    const boss = b.state !== 'sleep' && !b.dead, ty = 4.5 + Math.max(0, Y(p.y) - 2.5) * 0.35, k = Math.min(1, dt * 3); this.cy = (this.cy ?? ty) + (ty - (this.cy ?? ty)) * k; this.dist = (this.dist ?? 27.5) + ((boss ? 28.5 : 27) - (this.dist ?? 27.5)) * k; this.sway = (this.sway ?? 0) + (p.vx / 320 - (this.sway ?? 0)) * Math.min(1, dt * 1.6);
    const q = sim.shake * 0.4, jx = (Math.random() - 0.5) * q, jy = (Math.random() - 0.5) * q; this.cam.position.set(view - this.sway * 1.6 + jx, this.cy + 2.7 + jy, this.dist); this.cam.lookAt(view + jx, this.cy - 0.1 + jy, 0);
    this.sun.position.set(view + 9, 21, 15); this.sun.target.position.set(view, 1, -2); this.fill.position.set(view - 3, 5, 26); this.fill.target.position.set(view, 2, 0);
    this.r.render(this.scene, this.cam);
  }
}
