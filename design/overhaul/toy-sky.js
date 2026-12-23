// Daylight for the 3D version: the edge light, the painted sky, the far country
// behind the level, drifting clouds, and the soft glow on bright things.
import * as THREE from 'three';
import { TAU, rnd, sat, smooth, noise, fbm, mat, mesh, group, sculpt, fuse, strew } from './toy-kit.js';

const PLAIN = Object.fromEntries(['standard', 'physical'].map((k) => [k, THREE.ShaderLib[k].fragmentShader]));
/**
 * Sky light catches the edge of every shape, so characters stand out. Each world has its own edge colour:
 * sky for everything, play for whatever stands on the play line. A material can ask for FILL, a soft light
 * from the front, so a face is never lost in shade. Call before the world's materials are first drawn.
 */
export function edgeLight({ sky = [0.62, 0.72, 0.85, 0.3], play = [1, 0.88, 0.66, 0.5], own = 0.55, warm = [1, 0.95, 0.9] } = {}) {
  const c = ([r, g, b, k]) => `(vec3(${r.toFixed(3)}, ${g.toFixed(3)}, ${b.toFixed(3)}) * ${k.toFixed(3)}`;
  for (const k in PLAIN) THREE.ShaderLib[k].fragmentShader = PLAIN[k].replace('#include <opaque_fragment>', `
#ifndef NO_RIM
{ vec3 ev = normalize(vViewPosition); float f = pow(1.0 - clamp(dot(normal, ev), 0.0, 1.0), 2.6); float side = 0.4 + 0.6 * clamp(normal.y * 0.8 - normal.x * 0.4 + 0.2, 0.0, 1.0);
  outgoingLight += f * side * ${c(sky)} + diffuseColor.rgb * ${own.toFixed(3)}); // things on the play line get a brighter edge than whatever is behind
#if !defined( FLAT_SHADED ) && ( defined( PLAY ) || !defined( USE_COLOR ) )
  vec3 sm = normalize(vNormal); float play = smoothstep(30.9, 30.2, vViewPosition.z), g = pow(1.0 - clamp(dot(sm, ev), 0.0, 1.0), 3.0), up = 0.25 + 0.75 * clamp(sm.y * 0.8 + 0.3, 0.0, 1.0); outgoingLight += play * g * up * ${c(play)} + diffuseColor.rgb * 0.4);
#endif
}
#endif
#ifdef FILL
  outgoingLight += diffuseColor.rgb * vec3(${warm.map((v) => v.toFixed(3)).join()}) * float(FILL) * (0.3 + 0.7 * clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0));
#endif
#include <opaque_fragment>`);
}
const FILLED = new Map();
/** Give everything on a character the soft front light. */
export function faceFill(root, k) { root.traverse((m) => { if (!m.isMesh || !m.material.isMeshStandardMaterial) return; const id = m.material.uuid + k; if (!FILLED.has(id)) { const q = m.material.clone(); q.defines = { ...m.material.defines, FILL: k.toFixed(2), PLAY: '' }; q.onBeforeCompile = m.material.onBeforeCompile; q.customProgramCacheKey = m.material.customProgramCacheKey; FILLED.set(id, q); } m.material = FILLED.get(id); }); return root; }

const NOISE = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<7;i++){s+=n2(p)*a;p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}`;
/** Paint a cloudy sky on the graphics card once, then reuse it as a picture. */
function paint(r, c, seed, sun) {
  const t = new THREE.WebGLRenderTarget(2048, 1024, { type: THREE.HalfFloatType, depthBuffer: false }), s = new THREE.Scene(), col = (k) => ({ value: new THREE.Color(k) });
  const m = new THREE.ShaderMaterial({ depthTest: false, uniforms: { a: col(c[0]), b: col(c[1]), d: col(c[2]), e: col(c[3]), q: col(c[4]), s: { value: seed }, g: { value: new THREE.Vector2(...sun) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform vec3 a,b,d,e,q;uniform vec2 g;uniform float s;${NOISE}
  float cl(vec2 p){return fb(p*vec2(2.6,5.2)+s+vec2(fb(p*3.+s),fb(p*3.+s+5.))*.9);}
  void main(){vec2 p=vec2(u.x*2.,u.y);float y=clamp((u.y-.3)/.7,0.,1.);vec3 k=mix(d,mix(b,a,smoothstep(.3,1.,y)),smoothstep(0.,.42,y));float D=distance(p,g);k+=q*(exp(-D*3.2)*.55+exp(-D*14.)*.9);
  float n=cl(p),l=cl(p+normalize(g-p)*.03),m=smoothstep(.5,.72,n)*smoothstep(.3,.5,u.y)*.9;vec3 w=mix(e,vec3(1.05,1.02,.97)*mix(vec3(1.),q,.35),clamp(.55+(n-l)*7.,0.,1.));k=mix(k,w,m);gl_FragColor=vec4(k,1.);}` });
  s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); r.setRenderTarget(t); r.render(s, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); r.setRenderTarget(null); t.texture.wrapS = THREE.MirroredRepeatWrapping; m.dispose(); return t.texture;
}

/** Far-off things get soft grain and no bright edge, so they sit back in the haze. */
const soft = (color, o = {}) => { const m = mat(color, 'felt', 1, 1, { bumpScale: 0.8, roughness: 1, sheen: 0, envMapIntensity: 0.3, ...o }).clone(); m.defines = { ...m.defines, NO_RIM: '' }; return m; };

export class Sky {
  /** land(x, z) is the height of the playable ground; the far country carries on from its back edge. */
  constructor(r, scene, land, back, shore) {
    const A = paint(r, ['#2c84ec', '#62b4f4', '#d4ecf4', '#8fb0d4', '#ffe9b8'], 2.3, [1.25, 0.86]), B = paint(r, ['#4c5cb4', '#e08ca4', '#ffd090', '#b0688c', '#ffb468'], 8.1, [0.95, 0.46]);
    this.sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false, uniforms: { A: { value: A }, B: { value: B }, m: { value: 0 }, o: { value: 0 }, y: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D A,B;uniform float m,o,y;void main(){vec2 p=vec2(.14+u.x*.55+o,.06+u.y*.86+y);vec3 c=mix(texture2D(A,p).rgb,texture2D(B,p).rgb,m);vec2 q=(u-vec2(.7,.67))*vec2(1.78,1.);float d=length(q);c+=m*(vec3(.7,.22,.05)*exp(-d*4.5)+vec3(.7,.34,.12)*exp(-d*d*120.));c=mix(c,vec3(2.6,1.35,.5),m*smoothstep(.062,.056,d));gl_FragColor=vec4(c,1.);}' }));
    this.sky.frustumCulled = false; this.sky.renderOrder = -10; scene.add(this.sky); this.scene = scene; this.fogs = [new THREE.Color('#86b4dc'), new THREE.Color('#e8a890')]; scene.fog = new THREE.Fog('#a9cfe6', 60, 330);

    // the far country: fields, woods and snowy mountains, falling away to islands at the shore
    const far = (x, z) => { const d = back - z, u = smooth(0, 22, d), wet = smooth(shore + 2, shore + 26, x + d * 0.12), hill = (fbm(x * 0.045 + 30, z * 0.05 + 60) - 0.4) * 19 + d * 0.035, ridge = smooth(62, 118, d) * (Math.abs(fbm(x * 0.03 + 9, z * 0.03 + 90, 1e6, 5) - 0.47) * -95 + 27), isle = Math.max(-7, (fbm(x * 0.055 + 70, z * 0.05 + 20) - 0.6) * 80 * smooth(35, 70, d) - 5); return (land(x, back) * (1 - u) + Math.max(-1, hill + Math.max(0, ridge)) * u) * (1 - wet) + isle * wet; };
    const nx = 230, nz = 100, x0 = -75, x1 = 175, P = [], C = [], T = [], I = [], c = new THREE.Color(), K = (h) => new THREE.Color(h), F = ['#7fb848', '#a8c84c', '#5c9c40', '#d4c060', '#6cac54'].map(K), wood = K('#35703c'), stone = K('#5c74a4'), snow = K('#dce8ff'), beach = K('#e8cc94');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, z = back + 0.05 - 135 * (j / nz) ** 1.35, y = far(x, z), sl = Math.abs(far(x + 1, z) - y); P.push(x, y, z); T.push(x * 0.12, z * 0.12); const w = noise(x * 0.12 + 40, z * 0.1 + 40) * 0.7, f = Math.floor(noise(Math.floor(x / 7 + w) * 3.1 + 9, Math.floor(z / 9 + w) * 2.7 + 9) * 4.99); c.copy(F[f]).lerp(wood, smooth(0.5, 0.58, fbm(x * 0.08 + 5, z * 0.09 + 80)) * 0.9).lerp(stone, Math.max(smooth(0.9, 1.7, sl), smooth(10, 15, y))).lerp(snow, smooth(17, 20, y + noise(x * 0.6 + 90, z * 0.6 + 90) * 4)); if (x > shore + 6) c.lerp(beach, smooth(1.6, 0.2, y)); c.multiplyScalar(0.85 + noise(x * 1.1 + 90, z * 1.1 + 90) * 0.3); C.push(c.r, c.g, c.b); if (i < nx && j < nz) { const v = j * (nx + 1) + i; I.push(v, v + 1, v + nx + 1, v + 1, v + nx + 2, v + nx + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const m = mesh(g, soft('#a8a8a0', { vertexColors: true })); m.castShadow = m.receiveShadow = false; m.frustumCulled = false; scene.add(m);
    // woods: soft lumpy trees by the hundred, cheap because they are far off
    const tuft = (n) => { let b = 0; for (let i = 0; i < 42; i++) { const y = 1 - (i + 0.5) / 21, r = Math.sqrt(1 - y * y), a = i * 2.4; b = Math.max(b, n.x * r * Math.cos(a) + n.y * y + n.z * r * Math.sin(a)); } return smooth(0.93, 1, b); };
    const tree = sculpt((v, n) => { const b = tuft(n); v.multiplyScalar(0.62 + fbm(n.x * 1.6 + 9, n.y * 1.6 + n.z * 1.4 + 9) * 0.35 + b * 0.3); v.y = v.y * 1.1 + 0.8; return b; }, 26, 18, (c, n, b) => c.setScalar(0.3 + b * 0.5 + sat(n.y * 0.5 + 0.4) * 0.45)), at = []; for (let i = 0; i < 3600 && at.length < 750; i++) { const x = -45 + rnd(i) * 150, z = back - 5 - rnd(i + 0.4) ** 1.4 * 75, y = far(x, z); if (y < 0.6 || y > 12 || fbm(x * 0.08 + 5, z * 0.09 + 80) < 0.47 || (x > shore && z > back - 30)) continue; at.push([x, y - 0.3, z, 0.75 + rnd(i + 0.7) * 0.85, i]); }
    const im = new THREE.InstancedMesh(tree, soft('#b4b4a8', { vertexColors: true }), at.length), o = new THREE.Object3D(); at.forEach(([x, y, z, k, i], n) => { o.position.set(x, y, z); o.scale.set(k, k * (0.9 + rnd(i) * 0.5), k); o.rotation.y = i; o.updateMatrix(); im.setMatrixAt(n, o.matrix); im.setColorAt(n, c.set(['#4c9440', '#3c7c3c', '#6cac48', '#88b84c', '#d8943c'][Math.floor(rnd(i + 0.2) * 4.3)])); }); scene.add(...strew(im, 20));
    // a village and a windmill among the fields
    const wall = mat('#f0dcb8', 'rock', 1, 1, { bumpScale: 2 }), roof = mat('#b8543c', 'scale', 2); this.mills = []; const house = (x, z, k) => { const h = group(mesh(new THREE.BoxGeometry(2, 1.4, 1.6), wall, 0, 0.6, 0)), t = mesh(new THREE.CylinderGeometry(1.25, 1.25, 2.3, 3), roof, 0, 1.75, 0); t.rotation.set(0, 0, Math.PI / 2); t.rotation.order = 'ZYX'; t.rotation.x = Math.PI / 2 * 0; t.scale.set(1, 1, 0.95); const ch = mesh(new THREE.BoxGeometry(0.25, 0.8, 0.25), wall, 0.6, 2.4, 0); h.add(t, ch); h.position.set(x, far(x, z), z); h.scale.setScalar(k); h.rotation.y = (rnd(x) - 0.5) * 0.9; scene.add(h); };
    [[2, -36, 1.2], [6, -40, 1.3], [9.5, -35, 1.1], [33, -38, 1.3], [37, -42, 1.4]].forEach((a) => house(...a)); for (const [x, z, k] of [[18, -37, 1.7], [47, -40, 1.9]]) { const h = group(mesh(new THREE.CylinderGeometry(0.75, 1.15, 3.6, 16), wall, 0, 1.6, 0), mesh(new THREE.ConeGeometry(0.95, 1.1, 16), roof, 0, 3.9, 0)), s = group(); for (let i = 0; i < 4; i++) { const b = mesh(new THREE.BoxGeometry(0.34, 1.7, 0.05), mat('#fff4dc', 'weave', 1, 4), 0, 1.05, 0), q = group(b); q.rotation.z = i * TAU / 4; s.add(q); } s.position.set(0, 3.3, 1.05); s.userData.self = s; h.add(s); h.position.set(x, far(x, z) - 0.2, z); h.scale.setScalar(k); scene.add(h); this.mills.push(s); }
    // woolly clouds that float in front of the hills
    const lump = sculpt((v, n) => v.multiplyScalar(0.78 + fbm(n.x * 2 + 5, n.y * 2 + n.z * 1.8 + 5, 1e6, 5) * 0.5), 40, 28), wool = soft('#ffffff', { emissive: '#dcebff', emissiveIntensity: 0.42, bumpScale: 0.4 }); this.clouds = Array.from({ length: 9 }, (_, i) => { const g = group(); for (let q = 0; q < 6; q++) { const u = q / 5 - 0.5, r = 1.5 - Math.abs(u) * 1.6 + rnd(q + i) * 0.5, b = mesh(lump, wool, u * 5.4, rnd(q * 3 + i) * 0.5 + r * 0.3, (rnd(q + i * 2) - 0.5) * 1.2, r * 1.2, r * 0.85, r); b.rotation.y = q * 2 + i; b.castShadow = b.receiveShadow = false; g.add(b); } g.scale.setScalar(0.9 + rnd(i + 4) * 0.8); g.userData = { x: i * 13 + rnd(i) * 6, y: 14.5 + rnd(i + 2) * 6, z: -34 - rnd(i + 6) * 26, self: g }; fuse(g); scene.add(g); return g; });
  }

  draw(t, view, height) { const u = this.sky.material.uniforms, m = smooth(44, 60, view); u.m.value = m; u.o.value = view * 0.0012; u.y.value = (height - 4) * 0.005; this.scene.fog.color.lerpColors(this.fogs[0], this.fogs[1], m); this.mills.forEach((s, i) => { s.rotation.z = t * 0.5 + i; }); for (const g of this.clouds) { const q = g.userData; g.position.set(((q.x + t * 0.35 - view * 0.25) % 117 + 117) % 117 - 58 + view, q.y, q.z); } }
}

/** The lens: contact shading in the creases, a soft far distance, glow, then the grade. */
export class Glow {
  /** lens: where the far blur begins and ends, how much the sky blurs, how rich far colours are, and their tint. */
  constructor(r, lens = {}) {
    this.r = r; this.rich = true; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q);
    const o = { type: THREE.HalfFloatType, depthBuffer: false }, T = () => new THREE.WebGLRenderTarget(8, 8, o); this.main = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4 }); this.main.depthTexture = new THREE.DepthTexture(8, 8); this.levels = [0, 1, 2, 3].map(() => [T(), T()]); this.half = [T(), T(), T(), T()];
    const M = (f, u) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D a,z;uniform vec4 P;float L(vec2 p){float d=texture2D(z,p).x;return P.x*P.y/(P.y-d*(P.y-P.x));}\n${f}` });
    const z = { value: this.main.depthTexture }, P = this.P = { value: new THREE.Vector4(1, 400, 1, 1) }, U = (k = {}) => ({ a: { value: null }, z, P, ...k });
    this.pick = M('uniform float k;void main(){vec3 c=min(texture2D(a,u).rgb,vec3(8.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*mix(1.,smoothstep(1.15,2.4,l),k),1.);}', U({ k: { value: 1 } }));
    this.blur = M('uniform vec2 d;void main(){vec3 c=texture2D(a,u).rgb*.227;c+=(texture2D(a,u+d*1.385).rgb+texture2D(a,u-d*1.385).rgb)*.316;c+=(texture2D(a,u+d*3.231).rgb+texture2D(a,u-d*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}', U({ d: { value: new THREE.Vector2() } }));
    this.shade = M(`vec3 V(vec2 p){float d=L(p);return vec3((p*2.-1.)*P.zw*d,-d);}
      void main(){vec3 o=V(u);float d=-o.z;if(d>75.){gl_FragColor=vec4(1.,d,0.,1.);return;}vec3 n=normalize(cross(dFdx(o),dFdy(o)));float r=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,R=.85/(d*P.w*2.),s=0.;
      for(int i=0;i<12;i++){float k=(float(i)+.6)/12.,t=r+float(i)*2.4;vec3 v=V(u+vec2(cos(t)*P.w/P.z,sin(t))*k*R)-o;float l=dot(v,v);s+=max(0.,dot(v,n)-.02-d*.0007)/(l+.02)*smoothstep(1.4,.3,l);}float h=0.; // a soft shade on whatever stands behind the play line, so characters and coins lift off it
      for(int i=0;i<8;i++){float t=r+float(i)*.785,q=1.25*sqrt((float(i%4)+1.)/4.)/(28.*P.w*2.);float e=L(u+vec2(cos(t)*P.w/P.z,sin(t))*q);h+=smoothstep(1.,2.4,d-e)*smoothstep(31.,30.2,e);}
      gl_FragColor=vec4(max(0.,1.-s*.11)*(1.-.95*smoothstep(0.,.75,h*.125)),d,0.,1.);}`, U());
    this.calm = M('uniform vec2 d;void main(){float o=texture2D(a,u).y,s=0.,w=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec2 q=texture2D(a,u+(vec2(float(x),float(y))-1.5)*d).xy;float k=1./(.04+abs(q.y-o));s+=q.x*k;w+=k;}gl_FragColor=vec4(s/w,o,0.,1.);}', U({ d: { value: new THREE.Vector2() } }));
    const { near = 37, far = 88, sky = 1, rich = 1.25, tint = [0.7, 0.76, 0.86] } = lens, F = (v) => v.toFixed(3), COC = `float coc(vec2 p){float d=L(p);return smoothstep(${F(near)},${F(far)},d)*(d>390.?${F(sky)}:1.);}`; // the play line is 28 away and stays sharp
    this.keep = M(`${COC}void main(){float k=coc(u);gl_FragColor=vec4(min(texture2D(a,u).rgb,vec3(6.))*k,k);}`, U());
    this.disc = M('uniform vec2 d;void main(){vec4 s=texture2D(a,u);for(int i=1;i<20;i++){float t=float(i)*2.4,r=sqrt(float(i)/19.);s+=texture2D(a,u+vec2(cos(t),sin(t))*r*d);}gl_FragColor=s/20.;}', U({ d: { value: new THREE.Vector2() } }));
    this.out = M(`${COC}uniform sampler2D b0,b1,b2,b3,ao,far;uniform float rich;void main(){vec3 c=texture2D(a,u).rgb;if(rich>.5){vec4 f=texture2D(far,u);float s=mix(texture2D(ao,u).r,1.,smoothstep(1.2,2.6,max(c.r,c.g)));c*=mix(vec3(.36,.29,.46),vec3(1.),s);float k=coc(u);c=mix(c,f.rgb/max(f.a,.002),k*step(.004,f.a));float y=dot(c,vec3(.3,.59,.11));c=mix(c,mix(vec3(y),c,${F(rich)})*vec3(${tint.map(F).join()}),k);}
      c+=texture2D(b0,u).rgb*.2+texture2D(b1,u).rgb*.16+texture2D(b2,u).rgb*.13+texture2D(b3,u).rgb*.1;vec2 v=u-.5;c*=1.-dot(v,v)*.55;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>
      vec3 g=clamp(gl_FragColor.rgb,0.,1.);g=mix(g,g*g*(3.-2.*g),.38);float l=dot(g,vec3(.3,.59,.11));g=mix(vec3(l),g,1.05)+mix(vec3(-.008,.002,.026),vec3(.022,.01,-.018),l);g+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.011;gl_FragColor=vec4(g,1.);}`, U({ b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, ao: { value: this.half[1].texture }, far: { value: this.half[3].texture }, rich: { value: 1 } }));
  }
  size(w, h) { this.main.setSize(w, h); this.levels.forEach((l, i) => l.forEach((t) => t.setSize(Math.max(2, w >> (i + 2)), Math.max(2, h >> (i + 2))))); this.half.forEach((t) => t.setSize(w >> 1, h >> 1)); }
  dispose() { [this.main, ...this.levels.flat(), ...this.half].forEach((t) => t.dispose()); this.main.depthTexture.dispose(); [this.pick, this.blur, this.shade, this.calm, this.keep, this.disc, this.out].forEach((m) => m.dispose()); this.q.geometry.dispose(); }
  pass(m, to, src, x, y) { if (src) m.uniforms.a.value = src.texture; if (x) m.uniforms.d.value.set(x, y); this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.s, this.cam); }
  render(scene, cam) {
    const r = this.r, [A, B, C, D] = this.half; r.setRenderTarget(this.main); r.render(scene, cam); let src = this.main; const th = Math.tan(cam.fov * Math.PI / 360); this.P.value.set(cam.near, cam.far, th * cam.aspect, th); this.out.uniforms.rich.value = this.rich ? 1 : 0;
    if (this.rich) { const k = A.height / 540; this.pass(this.shade, A); this.pass(this.calm, B, A, 1 / A.width, 1 / A.height); this.pass(this.keep, C, this.main); this.pass(this.disc, D, C, 4.6 * k / A.width, 4.6 * k / A.height); this.pass(this.disc, C, D, 2 * k / A.width, 2 * k / A.height); this.out.uniforms.far.value = C.texture; }
    this.levels.forEach(([a, b], i) => { this.pick.uniforms.k.value = i ? 0 : 1; this.pass(this.pick, a, src); this.pass(this.blur, b, a, 1 / a.width, 0); this.pass(this.blur, a, b, 1e-9, 1 / a.height); src = a; this.out.uniforms['b' + i].value = a.texture; });
    this.pass(this.out, null, this.main);
  }
}
