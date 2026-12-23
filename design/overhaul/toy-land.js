// Land for the short 3D worlds: slabs of ground with a soft overhanging edge,
// floating ledges, grass and scatter. A world says what it is made of and how it
// is coloured; the modelling is shared.
import * as THREE from 'three';
import { FLOOR } from './sim.js';
import { TAU, V, rnd, sat, smooth, noise, fbm, mesh, group, sculpt } from './toy-kit.js';

export const U = 1 / 50, X = (x) => x * U, Y = (y) => (FLOOR - y) * U;

/** A grid surface. put(s, t, v, c) places a point and its colour, and returns its place in the picture. */
export function sheet(nx, ny, put, flip = false) {
  const P = [], T = [], C = [], I = [], v = V(), c = new THREE.Color();
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    c.setRGB(1, 1, 1); const [a, b] = put(i / nx, j / ny, v, c) || [i / nx, j / ny]; P.push(v.x, v.y, v.z); T.push(a, b); C.push(c.r, c.g, c.b);
    if (i < nx && j < ny) { const k = j * (nx + 1) + i, q = k + nx + 1; if (flip) I.push(k, k + 1, q, k + 1, q + 1, q); else I.push(k, q, k + 1, k + 1, q, q + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Close the seam of a sheet that wraps round, so light runs over it without a line. */
export function closeSeam(g, nx, ny) { const q = g.attributes.normal, a = V(), b = V(); for (let j = 0; j <= ny; j++) { const s = j * (nx + 1), e = s + nx; a.fromBufferAttribute(q, s).add(b.fromBufferAttribute(q, e)).normalize(); q.setXYZ(s, a.x, a.y, a.z); q.setXYZ(e, a.x, a.y, a.z); } return g; }

/** Rounded scallops of every width, for the edge of turf and moss. s is the distance along the edge. */
export const scallop = (seed, low = 0.12, high = 0.4, width = 0.42) => (s) => { const w = s / width + noise(s * 0.9 + seed, seed) * 0.9, i = Math.floor(w), u = (w - i) * 2 - 1; return [low + (0.25 + 0.75 * rnd(i + seed * 3.7)) * (high - low) * Math.sqrt(Math.max(0, 1 - u * u)), Math.sqrt(Math.max(0, 1 - u * u))]; };
// the edge seen from its end: in from the lip, over it, down, and tucked under. [out, down as a share of the drop, lift]
const LIP = [[-0.55, 0, -0.02], [-0.3, 0, 0.03], [-0.08, 0, 0.035], [0.06, 0.02, 0.0], [0.13, 0.2, -0.03], [0.15, 0.55, -0.02], [0.12, 0.88, 0], [0.05, 1, 0], [-0.06, 0.94, 0.02]];
/** A soft edge that rolls over the side of the land and hangs down in scallops. */
export function lip(path, length, drop, colour, o = {}) {
  const n = Math.max(8, Math.round(length / 0.055)), m = 16, fat = o.fat ?? 1;
  const g = sheet(n, m, (s, t, v, c) => {
    const [x, y, z, ox, oz] = path(s), [d, puff] = drop(s * length), k = t * (LIP.length - 1), i = Math.min(LIP.length - 2, Math.floor(k)), f = k - i, L = (q) => LIP[i][q] + (LIP[i + 1][q] - LIP[i][q]) * f * f * (3 - 2 * f), out = L(0) * fat + 0.06 * puff * smooth(0.35, 0.7, t) * fat;
    v.set(x + ox * out, y - L(1) * d + L(2) * fat, z + oz * out); colour(c, t, puff, x, z); return [s * length * 0.35, t * 0.5];
  }, o.flip); return o.closed ? closeSeam(g, n, m) : g;
}

/**
 * The ground. o: land(x, z) height, back, front, deep, ragged (how uneven the far edge is),
 * top/face materials, tint(c, x, z, edge) and wall(c, x, y, t) colours, lip { material, drop, colour, fat }.
 * Gives back the slabs with their true edges, for planting things on.
 */
export function slabs(R, o) {
  const s = R.scene, list = R.L.platforms.filter((p) => p.kind === 'ground'), { land, front, deep } = o;
  return list.map((p, q) => {
    const first = !q, last = q === list.length - 1, x0 = X(p.x) - (first ? 24 : 0), x1 = X(p.x + p.w) + (last ? 24 : 0);
    const jag = (z, k) => (fbm(z * 0.55 + k * 13 + 40, k * 7 + 3) - 0.47) * 1.1 * smooth(0.7, 2.4, Math.abs(z)) + (noise(z * 3 + 50, k * 5) - 0.5) * 0.1; // straight where you stand
    const edge = (z) => [x0 + (first ? 0 : jag(z, q * 2)), x1 - (last ? 0 : jag(z, q * 2 + 1))], rear = (x) => o.back - (o.ragged || 0) * (fbm(x * 0.22 + 7, 3.3) - 0.45) * 2;
    const nx = Math.ceil((x1 - x0) / 0.36), nz = o.rows || 56, Z = (x, t) => { const r = rear(x); return r + (front - r) * t ** 0.8; };
    const top = mesh(sheet(nx, nz, (a, b, v, c) => { const X0 = x0 + (x1 - x0) * a, z = Z(X0, b), [l, r] = edge(z), x = l + (r - l) * a, d = Math.min(first ? 99 : x - l, last ? 99 : r - x, o.ragged ? z - rear(X0) : 99); v.set(x, land(x, z) - smooth(0.3, 0, d) * 0.1, z); o.tint(c, x, z, d); return [x * 0.17, z * 0.17]; }), o.top); top.frustumCulled = false; s.add(top);
    const wall = (geo) => { const m = mesh(geo, o.face); m.frustumCulled = false; s.add(m); };
    for (const side of [0, 1]) { if (side ? last : first) continue; const out = side ? 1 : -1, at = (t) => { const r = rear(side ? x1 : x0); return r + (front - r) * t; };
      wall(sheet(nz, 26, (a, b, v, c) => { const z = at(a), e = edge(z)[side], y0 = land(e, z) - 0.1, bulge = (fbm(z * 0.6 + 9 + side * 30 + q * 9, b * 4 + 20) - 0.42) * 1.1 * smooth(0, 0.25, b) + Math.sin(b * 24) * 0.05 * smooth(0, 0.1, b); v.set(e - out * bulge * 0.6 - out * b * (o.taper ?? 0.1), y0 + (deep - y0) * b, z); o.wall(c, z, v.y, b); return [z * 0.17, b * 1.2]; }));
      if (o.lip) { const L = front - at(0); s.add(mesh(lip((t) => { const z = at(t), e = edge(z)[side]; return [e, land(e, z), z, out, 0]; }, L, o.lip.drop(q * 9 + side * 5 + 3), o.lip.colour, { fat: o.lip.fat, flip: !!side }), o.lip.material)); } }
    wall(sheet(nx, 22, (a, b, v, c) => { const [l, r] = edge(front), x = l + (r - l) * a, y0 = land(x, front) - 0.05, out = (fbm(x * 0.55 + 9, b * 4 + 40) - 0.42) * 1.2 * smooth(0, 0.2, b) + Math.sin(b * 24) * 0.05 * smooth(0, 0.1, b); v.set(x, y0 + (deep - y0) * b, front + out); o.wall(c, x, v.y, b); return [x * 0.24, b * 1.8]; }));
    if (o.lip) { const [l, r] = edge(front), N = Math.max(1, Math.round((r - l) / 14)); for (let k = 0; k < N; k++) { const a = l + (r - l) * k / N, w = (r - l) / N; const m = mesh(lip((t) => { const x = a + w * t; return [x, land(x, front), front, 0, 1]; }, w, ((f) => (d) => f(d + k * w))(o.lip.drop(q * 9 + 1)), o.lip.colour, { fat: o.lip.fat }), o.lip.material); s.add(m); } }
    return { x0, x1, edge, rear, first, last, front };
  });
}

/** Floating ledges: a flat top to stand on, a rolled edge, and a rough keel underneath. */
export function ledges(R, o) {
  return R.L.platforms.filter((p) => p.kind !== 'ground').map((p, i) => {
    const w = p.w * U, D = o.depth ?? 1.05, g = group(), rim = (a) => 1 + (noise(Math.cos(a) * 2 + 9 + i * 4, Math.sin(a) * 2 + 9) - 0.5) * 0.14, side = (c) => Math.sign(c) * Math.abs(c) ** 0.7;
    g.add(mesh(sculpt((v, n) => { const a = Math.atan2(n.z, n.x), e = rim(a), up = n.y > -0.06, f = fbm(n.x * 2.4 + i * 7 + 20, n.y * 3 + n.z * 2.4 + 20), sx = side(n.x); if (up) v.set(sx * (w / 2) * e, Math.min(0, -0.2 + 0.2 * smooth(0, 0.28, n.y)) - 0.005, n.z * D * e); else o.keel(v, n, sx * (w / 2) * e, n.z * D * e, f, i); return [up, f]; }, 96, 60, (c, n, [up, f]) => o.colour(c, n, up, f, i)), o.material));
    const L = TAU * (w / 2 + D) / 2 * 1.08, at = (t) => { const a = -t * TAU, c = Math.cos(a), k = Math.sin(a), e = rim(a), m = Math.hypot(c * D, k * w / 2); return [side(c) * (w / 2 - 0.02) * e, 0, k * (D - 0.02) * e, c * D / m, k * w / 2 / m]; };
    if (o.lip) g.add(mesh(lip(at, L, o.lip.drop(i * 7 + 2), o.lip.colour, { fat: o.lip.fat, closed: true }), o.lip.material));
    g.position.set(X(p.x + p.w / 2), Y(p.y), 0); R.scene.add(g); return { g, w, D, x: g.position.x, y: g.position.y, at, i };
  });
}

/** One curved blade, copied thousands of times and moved by the wind. */
export function blade(R, o = {}) {
  const g = new THREE.PlaneGeometry(o.wide ?? 0.055, 1, 1, 4); g.translate(0, 0.5, 0); const p = g.attributes.position, c = [], n = g.attributes.normal, lo = o.low ?? 0.4, hi = o.high ?? 0.8;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y * 0.92)); p.setZ(i, y * y * 0.35); const k = lo + y * hi; c.push(k, k, k * (o.blue ?? 0.9)); n.setXYZ(i, 0, 0.85, 0.5); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  const m = new THREE.MeshStandardMaterial({ side: 2, roughness: 0.8, vertexColors: true, envMapIntensity: 0.4, defines: { STANDARD: '', NO_RIM: '' } }); R.wind ||= { value: 0 };
  m.onBeforeCompile = (q) => { q.uniforms.wind = R.wind; q.vertexShader = 'uniform float wind;\n' + q.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    ${o.sway || 'transformed.x += position.y * position.y * 0.16 * sin(wind * 2.0 + instanceMatrix[3].x * 0.7 + instanceMatrix[3].z);'}`); q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); /* the same light on both sides, or half the grass goes black */ if (o.glow) q.fragmentShader = q.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * vColor.rgb * ${o.glow.toFixed(2)};`); };
  m.customProgramCacheKey = () => 'blade' + (o.sway || '') + (o.glow || 0); return { g, m };
}

/** Short hairs over a surface. Each strand is [point, normal, lean, length, width, colour at the root, colour at the tip]. */
export function fur(strands) {
  const n = strands.length, P = new Float32Array(n * 21), N = new Float32Array(n * 21), C = new Float32Array(n * 21), I = [], a = V(), b = V(), q = V(), r = V(), up = V(0.3, 1, 0.2).normalize();
  strands.forEach(([p, m, lean, len, wide, c0, c1], k) => {
    a.crossVectors(m, up).normalize(); b.crossVectors(m, a); const o = k * 7;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const t = i / 3 * TAU, w = wide * (j ? 0.7 : 1), h = j * 0.5, v = o + j * 3 + i; r.copy(a).multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t)); q.copy(p).addScaledVector(r, w).addScaledVector(m, len * h * 0.75).addScaledVector(lean, len * h * h * 1.1); q.toArray(P, v * 3); r.multiplyScalar(0.55).addScaledVector(m, 0.9).normalize().toArray(N, v * 3); const u = j * 0.5; C[v * 3] = c0.r + (c1.r - c0.r) * u; C[v * 3 + 1] = c0.g + (c1.g - c0.g) * u; C[v * 3 + 2] = c0.b + (c1.b - c0.b) * u; }
    q.copy(p).addScaledVector(m, len * 0.72).addScaledVector(lean, len * 1.05).toArray(P, (o + 6) * 3); r.copy(m).add(lean).normalize().toArray(N, (o + 6) * 3); C[(o + 6) * 3] = c1.r; C[(o + 6) * 3 + 1] = c1.g; C[(o + 6) * 3 + 2] = c1.b;
    for (let i = 0; i < 3; i++) { const i2 = (i + 1) % 3; I.push(o + i, o + i2, o + 3 + i, o + i2, o + 3 + i2, o + 3 + i, o + 3 + i, o + 3 + i2, o + 6); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 14), 2)); g.setIndex(I); return g;
}

export const NOISE = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<7;i++){s+=n2(p)*a;p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}`;
/** Paint a picture on the graphics card once, then use it as a texture. body fills vec4 k from vec2 u. */
export function bake(R, w, h, body, wrap = THREE.MirroredRepeatWrapping) {
  const t = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }), s = new THREE.Scene(), m = new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;${NOISE}\nvoid main(){vec4 k=vec4(0.,0.,0.,1.);${body}\ngl_FragColor=k;}` }), q = new THREE.PlaneGeometry(2, 2);
  s.add(new THREE.Mesh(q, m)); R.r.setRenderTarget(t); R.r.render(s, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); R.r.setRenderTarget(null); m.dispose(); q.dispose(); t.texture.wrapS = wrap; (R.baked ||= []).push(t); return t.texture;
}
/** The painted backdrop: always behind everything, never in the way. */
export function backdrop(R, uniforms, body) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false, uniforms, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: `varying vec2 u;\n${body}` })); m.frustumCulled = false; m.renderOrder = -10; R.scene.add(m); return m;
}
/** Light the scene: a picture of the surroundings for reflections, a sky glow, a sun and two helpers. */
export function lights(R, o) {
  const s = R.scene, e = new THREE.Scene(), junk = []; e.background = new THREE.Color(o.around);
  for (const [c, i, x, y, z, w, h] of o.panels) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); junk.push(m.geometry, m.material); }
  const p = new THREE.PMREMGenerator(R.r), t = p.fromScene(e, 0.03); s.environment = t.texture; s.environmentIntensity = o.env; (R.baked ||= []).push(t); p.dispose(); junk.forEach((j) => j.dispose());
  R.hemi = new THREE.HemisphereLight(...o.hemi); const sun = R.sun = new THREE.DirectionalLight(...o.sun); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 15, bottom: -13, near: 1, far: 70 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.035; sun.shadow.radius = 4;
  R.fill = new THREE.DirectionalLight(...o.fill); R.back = new THREE.DirectionalLight(...o.back); s.add(R.hemi, sun, sun.target, R.fill, R.fill.target, R.back, R.back.target);
}
