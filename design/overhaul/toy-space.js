// Deep space for the 3D version: the wrap that turns a flat level into a
// little round planet, the rim light, the nebula, the far planets and the glow.
import * as THREE from 'three';
import { TAU, V, rnd, sat, smooth, noise, fbm, mat, mesh, group, sculpt, tex, canvas } from './toy-kit.js';

export const R = 27; // the planet's radius: small enough to see it curve

// Wrap everything around a ball under the camera. Shadows are worked out flat.
const wrap = `#include <project_vertex>
#ifndef FLAT_SPACE
{ vec4 wp = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  wp = instanceMatrix * wp;
#endif
  wp = modelMatrix * wp; float a = (wp.x - cameraPosition.x) / ${R}.0, b = wp.z / ${R}.0, h = ${R}.0 + wp.y;
  vec3 up = vec3(sin(a) * cos(b), cos(a) * cos(b), sin(b));
  mvPosition = viewMatrix * vec4(up * h + vec3(cameraPosition.x, -${R}.0, 0.0), 1.0); gl_Position = projectionMatrix * mvPosition;
#ifdef LIT_WRAP
  #ifndef FLAT_SHADED
  vec3 wn = normalize((vec4(vNormal, 0.0) * viewMatrix).xyz);
  vNormal = (viewMatrix * vec4(vec3(cos(a), -sin(a), 0.0) * wn.x + up * wn.y + vec3(-sin(a) * sin(b), -cos(a) * sin(b), cos(b)) * wn.z, 0.0)).xyz;
  #endif
#endif
}
#endif`;
for (const k of ['standard', 'physical', 'basic']) { const s = THREE.ShaderLib[k]; s.vertexShader = (k === 'basic' ? '' : '#define LIT_WRAP\n') + s.vertexShader.replace('#include <project_vertex>', wrap); }
// Starlight catches the edge of every shape, strongest from above and behind.
for (const k of ['standard', 'physical']) { const s = THREE.ShaderLib[k]; s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 ev = normalize(vViewPosition); float f = pow(1.0 - clamp(dot(normal, ev), 0.0, 1.0), 2.6); float side = 0.45 + 0.55 * clamp(normal.y * 0.8 - normal.x * 0.55 + 0.2, 0.0, 1.0);
#ifndef NO_RIM
  outgoingLight += f * side * (vec3(0.30, 0.55, 1.15) * 0.42 + diffuseColor.rgb * 0.55);
#endif
}
#include <opaque_fragment>`); }

const NOISE = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<7;i++){s+=n2(p)*a;p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}`;
/** Paint a nebula on the graphics card once, then reuse it as a picture. */
function nebula(r, c, seed, spiral) {
  const t = new THREE.WebGLRenderTarget(2048, 1024, { type: THREE.HalfFloatType, depthBuffer: false }), s = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), col = (k) => new THREE.Color(k);
  const m = new THREE.ShaderMaterial({ depthTest: false, uniforms: { a: { value: col(c[0]) }, b: { value: col(c[1]) }, d: { value: col(c[2]) }, e: { value: col(c[3]) }, s: { value: seed }, g: { value: new THREE.Vector3(...spiral) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform vec3 a,b,d,e,g;uniform float s;${NOISE}
  void main(){vec2 p=vec2(u.x*2.,u.y);vec2 q=vec2(fb(p*2.2+s),fb(p*2.2+s+7.));vec2 w=vec2(fb(p*2.6+q*2.4+s),fb(p*2.6+q*2.1+9.+s));float f=fb(p*2.8+w*2.6),band=exp(-pow((p.y-.52-.16*sin(p.x*2.6+s)),2.)*9.);
  vec3 k=a*(.55+.6*u.y);k+=b*pow(f,2.2)*2.3*(.35+band);k+=d*pow(w.x,4.)*5.*band;k+=e*pow(max(0.,f*w.y*2.4-.35),3.)*7.*band;k*=1.-.75*smoothstep(.5,.72,fb(p*3.4+q*3.+20.))*band;
  for(int i=0;i<4;i++){float z=90.*pow(1.9,float(i));vec2 c=floor(p*z),o=fract(p*z)-.5;float r=h2(c+s);if(r>.955){vec2 j=(vec2(h2(c+3.),h2(c+8.))-.5)*.5;float l=length(o-j);vec3 t=mix(vec3(.65,.8,1.3),vec3(1.3,.9,.65),h2(c+1.));k+=t*smoothstep(.16,.0,l)*(r-.955)*(i==0?75.:42.);}}
  vec2 v=(p-g.xy)*mat2(.92,-.38,.38,.92);v.y*=2.3;float L=length(v)/g.z,A=atan(v.y,v.x);float arm=.5+.5*cos(A*2.-log(L+.03)*5.5);k+=(mix(e,vec3(1.,.95,.9),exp(-L*4.))*(exp(-L*7.)*3.2+pow(arm,2.4)*exp(-L*2.6)*1.5*(.45+fb(v*26./g.z*.35)))) *smoothstep(1.7,.4,L);
  k*=.62;gl_FragColor=vec4(k/(1.+max(k.r,max(k.g,k.b))*.45),1.);}` });
  s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); r.setRenderTarget(t); r.render(s, cam); r.setRenderTarget(null); t.texture.wrapS = THREE.MirroredRepeatWrapping; m.dispose(); return t.texture;
}

const flat = (m, rim = true) => { const k = m.clone(); k.defines = { ...m.defines, FLAT_SPACE: '' }; if (!rim) k.defines.NO_RIM = ''; return k; };
const halo = (c, i = 1) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(c).multiplyScalar(i) } }, vertexShader: 'varying vec3 n,v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform vec3 c;varying vec3 n,v;void main(){float f=clamp(-dot(n,v),0.,1.);gl_FragColor=vec4(c*pow(f,2.6)*2.4,1.);}' });

export class Space {
  constructor(r, scene) {
    this.scene = scene; this.mix = 0;
    const A = nebula(r, ['#060a26', '#1c50b8', '#7a2cc0', '#5ae0f0'], 2.3, [1.42, 0.7, 0.2]), B = nebula(r, ['#120628', '#a8286c', '#e0507c', '#6cc8f0'], 11.7, [0.5, 0.74, 0.17]);
    this.sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { A: { value: A }, B: { value: B }, m: { value: 0 }, o: { value: 0 }, y: { value: 0 }, t: { value: 0 }, w: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D A,B;uniform float m,o,y,t,w;${NOISE}
      void main(){vec2 p=vec2(.12+u.x*.62*w+o,.1+u.y*.78+y);vec3 k=mix(texture2D(A,p).rgb,texture2D(B,p).rgb,m);vec2 q=p*vec2(2.,1.)*34.,c=floor(q),f=fract(q)-.5;float s=h2(c);if(s>.93){f-=(vec2(h2(c+4.),h2(c+9.))-.5)*.5;float b=.55+.45*sin(t*(1.+s*3.)+s*90.),d=length(f);k+=vec3(.8,.92,1.25)*b*(.0016/(d*d+.0007)*.35+.012/(abs(f.x)*30.+.3)*smoothstep(.2,.0,abs(f.y)*9.)+.012/(abs(f.y)*30.+.3)*smoothstep(.2,.0,abs(f.x)*9.))*smoothstep(.5,.1,d);}gl_FragColor=vec4(k,1.);}` }));
    this.sky.frustumCulled = false; this.sky.renderOrder = -10; scene.add(this.sky);
    this.far = [];
    // [x, y, z, radius, colours, sea level, ring, halo, drift]
    const P = [
      [-7, 11, -62, 9.5, ['#14407c', '#2a8cc8', '#e8d49c', '#58a048', '#f4fbff'], 0.5, 0, '#4ca8ff', 0.8], [27, 14, -95, 13, ['#7a3420', '#c8683c', '#f0b070', '#e88c50', '#ffe4b8'], 0, 1, '#ff9a5c', 0.88],
      [14, 14.5, -40, 1.7, ['#5c6078', '#8c90a8', '#b8bccc', '#9ca0b4', '#e8ecf8'], 0, 0, '#a8c0ff', 0.68], [31, 3.5, -48, 3.4, ['#3c1c6c', '#7c3cb8', '#c06cdc', '#8c50cc', '#ffc8f8'], 0.3, 0, '#c878ff', 0.7],
      [50, 13, -70, 8.5, ['#0c5850', '#1ca088', '#8ce0a8', '#38b888', '#f0fff0'], 0.4, 1, '#5cffd0', 0.8], [64, 7, -56, 4.6, ['#8c1c3c', '#d84860', '#ffa088', '#f07070', '#fff0dc'], 0.35, 0, '#ff7890', 0.76], [75, 15, -100, 12, ['#1c2470', '#3c5cd0', '#8cb8f8', '#5c80e0', '#ffffff'], 0.45, 0, '#6c9cff', 0.88],
    ];
    P.forEach(([x, y, z, r, c, sea, ring, h, d], i) => {
      const C = c.map((k) => new THREE.Color(k)), band = ring && !sea, g = sculpt((v, n) => { const f = fbm(n.x * 2.6 + 9 + i * 5, n.y * 2.6 + n.z * 2.1 + 9, 1e6, 5) + (fbm(n.z * 4 + 20, n.x * 4 + n.y * 3 + 20) - 0.45) * 0.5; let k = band ? 0.5 : f, e = 0; if (!sea && !band) for (let q = 0; q < 16; q++) { const a = V(rnd(q) - 0.5, rnd(q + 30) - 0.5, rnd(q + 60) * 0.5 + 0.1).normalize(), w = 0.12 + rnd(q + 5) * 0.22, D = a.distanceTo(n) / w; if (D < 1.25) e += D < 1 ? (D * D - 0.8) * w * 0.3 : (1.25 - D) * w * 0.25; } v.multiplyScalar(1 + (band ? 0 : (Math.max(sea, k) - 0.45) * 0.16) + e); return [k, e]; }, 150, 100, (k, n, [f, e]) => {
        if (band) { const b = n.y * 5 + (fbm(n.x * 3 + 8, n.y * 9 + n.z * 3 + 8) - 0.5) * 1.6; k.copy(C[Math.floor(((b % 4) + 4) % 4)]).lerp(C[Math.floor((((b + 1) % 4) + 4) % 4)], smooth(0.3, 0.9, ((b % 1) + 1) % 1)); return; }
        if (sea && f < sea) k.copy(C[0]).lerp(C[1], smooth(sea - 0.16, sea, f)); else k.copy(C[2]).lerp(C[3], smooth(sea + 0.02, sea + 0.07, f)).lerp(C[4], smooth(sea + 0.17, sea + 0.25, f)); k.offsetHSL(0, 0, (noise(n.x * 22 + 50, n.y * 22 + n.z * 19 + 50) - 0.5) * 0.08 + e * 1.6); if (sea) k.lerp(new THREE.Color('#ffffff'), smooth(0.55, 0.72, fbm(n.x * 3 + 30 + n.y * 2, n.y * 7 + n.z * 2 + 30)) * 0.75); });
      const m = flat(mat('#b4b8cc', 'felt', 5, 4, { vertexColors: true, bumpScale: 0.8, roughness: 0.95, sheen: 0, envMapIntensity: 0.3 })), G = group(mesh(g, m, 0, 0, 0, r), mesh(new THREE.SphereGeometry(r * 1.13, 48, 32), halo(h, 0.42)));
      if (ring) { const t = tex(512, 4, (q) => { for (let a = 0; a < 512; a++) { const o = noise(a * 0.05, i) * 0.6 + noise(a * 0.3, 4) * 0.4; q.fillStyle = `rgba(${[255, 214, 170].map((p, z) => Math.round(p * (0.7 + 0.3 * noise(a * 0.08, z + 7)))).join()},${sat(o * 1.7 - 0.3) * Math.sin(a / 512 * Math.PI) ** 0.4})`; q.fillRect(a, 0, 1, 4); } }), q = new THREE.RingGeometry(r * 1.35, r * 2.25, 140, 1), u = q.attributes.uv, p = q.attributes.position; for (let a = 0; a < u.count; a++) u.setXY(a, (Math.hypot(p.getX(a), p.getY(a)) / r - 1.35) / 0.9, 0.5); const o = new THREE.Mesh(q, flat(new THREE.MeshBasicMaterial({ map: t, transparent: true, side: 2, depthWrite: false }))); o.rotation.set(1.32, 0.32, 0); G.add(o); }
      G.children.forEach((q) => { q.castShadow = q.receiveShadow = false; }); G.position.set(x, y, z); G.userData = { x, y, d, s: 0.02 + rnd(i) * 0.03 }; scene.add(G); this.far.push(G);
    });
  }

  draw(t, view, aspect, height) { const u = this.sky.material.uniforms; u.t.value = t; u.o.value = view * 0.0016; u.y.value = (height - 4) * 0.006; u.m.value = this.mix = smooth(46, 60, view); u.w.value = Math.min(1.2, aspect / 1.78); for (const g of this.far) { const q = g.userData; g.position.x = q.x + view * q.d - 3; g.children[0].rotation.y = t * q.s; g.visible = Math.abs(g.position.x - view) < 62; } }
}

/** The glow: bright things bleed light, then the picture is graded and sharpened. */
export class Glow {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q);
    const o = { type: THREE.HalfFloatType, depthBuffer: false }; this.main = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4 }); this.levels = [0, 1, 2, 3].map(() => [new THREE.WebGLRenderTarget(8, 8, o), new THREE.WebGLRenderTarget(8, 8, o)]);
    const M = (f, u) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: f });
    this.pick = M('varying vec2 u;uniform sampler2D a;uniform float k;void main(){vec3 c=min(texture2D(a,u).rgb,vec3(8.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*mix(1.,smoothstep(1.15,2.4,l),k),1.);}', { a: { value: null }, k: { value: 1 } });
    this.blur = M('varying vec2 u;uniform sampler2D a;uniform vec2 d;void main(){vec3 c=texture2D(a,u).rgb*.227;c+=(texture2D(a,u+d*1.385).rgb+texture2D(a,u-d*1.385).rgb)*.316;c+=(texture2D(a,u+d*3.231).rgb+texture2D(a,u-d*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}', { a: { value: null }, d: { value: new THREE.Vector2() } });
    this.out = M('varying vec2 u;uniform sampler2D a,b0,b1,b2,b3;void main(){vec3 c=texture2D(a,u).rgb+(texture2D(b0,u).rgb*.2+texture2D(b1,u).rgb*.16+texture2D(b2,u).rgb*.13+texture2D(b3,u).rgb*.1);vec2 v=u-.5;c*=1.-dot(v,v)*.55;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', { a: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null } });
  }
  size(w, h) { this.main.setSize(w, h); this.levels.forEach((l, i) => l.forEach((t) => t.setSize(Math.max(2, w >> (i + 2)), Math.max(2, h >> (i + 2))))); }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.s, this.cam); }
  render(scene, cam) {
    const r = this.r; r.setRenderTarget(this.main); r.render(scene, cam); let src = this.main;
    this.levels.forEach(([a, b], i) => { this.pick.uniforms.a.value = src.texture; this.pick.uniforms.k.value = i ? 0 : 1; this.pass(this.pick, a); for (const [f, t, x, y] of [[a, b, 1 / a.width, 0], [b, a, 0, 1 / a.height]]) { this.blur.uniforms.a.value = f.texture; this.blur.uniforms.d.value.set(x, y); this.pass(this.blur, t); } src = a; this.out.uniforms['b' + i].value = a.texture; });
    this.out.uniforms.a.value = this.main.texture; this.pass(this.out, null);
  }
}
