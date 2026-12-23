// Fire, shockwaves, light shafts, drifting leaves and birds for Handmade 3D.
import * as THREE from 'three';
import { TAU, rnd, smooth, mat } from './toy-kit.js';

const NOISE = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.55+n3(p*2.1+7.)*.3+n3(p*4.3+3.)*.15;}
vec3 ramp(float h){return mix(mix(mix(vec3(.22,.015,0.),vec3(1.35,.1,.008),smoothstep(0.,.38,h)),vec3(2.3,.56,.03),smoothstep(.34,.68,h)),vec3(2.9,1.9,.5),smoothstep(.7,1.,h));}`;
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const OVER = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

/** A boiling ball of fire that travels along its own +x. */
export function fireball(time) {
  const m = fireball.mat ||= new THREE.ShaderMaterial({ uniforms: { t: time }, vertexShader: `uniform float t;varying vec3 vN,vP;varying float vD;${NOISE}
    void main(){vec3 n=normalize(position),p=n;float back=smoothstep(.35,-1.,n.x);vD=fb(n*2.1+vec3(t*3.4,0.,t*.6));p*=.78+vD*.5;p.x-=back*back*(.55+1.3*fb(vec3(n.yz*3.,t*5.)));p.yz*=1.-back*.35;vP=p;vec4 m=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*n);gl_Position=projectionMatrix*m;}`,
  fragmentShader: `uniform float t;varying vec3 vN,vP;varying float vD;${NOISE}
    void main(){float f=fb(vP*2.1+vec3(t*5.,0.,0.));float h=.16+vN.z*.5+(f-.5)*1.2+(vD-.5)*.6-smoothstep(-.3,-1.5,vP.x)*.4;gl_FragColor=vec4(ramp(clamp(h,.08,1.)),1.);${OUT}}` });
  m.uniforms.t = time; const b = new THREE.Mesh(fireball.geo ||= new THREE.IcosahedronGeometry(1, 14), m); b.castShadow = false; return b;
}

export class Fx {
  /** o: dust [dark, light], cold [four colours of the boss's own fire, dark to bright], and which of shafts, leaves and birds this world has. */
  constructor(scene, time, shore, o = {}) {
    const { dust = [[0.5, 0.4, 0.3], [0.92, 0.82, 0.68]], cold = [[0.05, 0.02, 0.2], [0.35, 0.1, 1.3], [0.9, 0.5, 2.4], [2.6, 2.2, 3]], air = true } = o, G = (v) => `vec3(${v.map((k) => k.toFixed(3)).join()})`;
    this.scene = scene; this.shore = shore; this.air = air; this.bits = []; this.N = 300;
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(this.N * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(this.N * 4), 4); this.a.setUsage(THREE.DynamicDrawUsage); this.b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('a', this.a); g.setAttribute('b', this.b); g.instanceCount = 0; this.geo = g;
    const flames = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...OVER, uniforms: { t: time }, vertexShader: 'attribute vec4 a,b;varying vec2 u;varying vec3 k;void main(){u=position.xy*2.;k=b.xyz;vec4 m=viewMatrix*vec4(a.xyz,1.);float r=b.y*6.28+b.x*1.4,c=cos(r),s=sin(r);m.xy+=mat2(c,s,-s,c)*position.xy*a.w;gl_Position=projectionMatrix*m;}',
      fragmentShader: `uniform float t;varying vec2 u;varying vec3 k;${NOISE}
      vec3 cold(float h){return mix(mix(mix(${G(cold[0])},${G(cold[1])},smoothstep(0.,.38,h)),${G(cold[2])},smoothstep(.34,.68,h)),${G(cold[3])},smoothstep(.7,1.,h));}
      void main(){float n=fb(vec3(u*1.25,k.y*40.+t*1.3+k.x)),d=smoothstep(1.,.1,length(u)+(n-.5)*.95);if(d<.01&&k.z<4.5)discard;float left=1.-k.x;
        if(k.z>4.5){vec2 q=abs(u);float s=max(0.,1.-length(u)*1.05),a=left*(s*s*.5+max(0.,1.-(q.x*9.+q.y*1.1))+max(0.,1.-(q.y*9.+q.x*1.1)));gl_FragColor=vec4(cold(1.)*min(a,1.)*.9,0.);} // a twinkle
        else if(k.z>3.5){float a=smoothstep(.03,.4,d*left);gl_FragColor=vec4(cold(clamp(d*(.12+left*.95)+(n-.5)*.6,0.,1.))*a,a*.6);}
        else if(k.z<.5){float a=smoothstep(.03,.4,d*left);gl_FragColor=vec4(ramp(clamp(d*(.12+left*.95)+(n-.5)*.6,0.,1.))*a,a*.85);}
        else{vec3 c=k.z<1.5?vec3(.13,.1,.12):k.z<2.5?mix(vec3(.42,.4,.02),vec3(1.,.95,.2),n):mix(${G(dust[0])},${G(dust[1])},n);float a=d*smoothstep(0.,.12,k.x)*left*(k.z<1.5?.5:.8);gl_FragColor=vec4(c*(.6+.8*n)*a,a);}${OUT}}` })); flames.frustumCulled = false; flames.renderOrder = 6; scene.add(flames);

    // two standing lights shared by every fire, so a new fireball never makes the materials rebuild
    this.lamps = [0, 1].map(() => { const l = new THREE.PointLight('#ff7a1c', 0, 6.5); scene.add(l); return l; });

    // rings of dust pushed along the ground
    this.rings = [0, 1, 2, 3].map(() => { const u = { k: { value: 1 }, c: { value: new THREE.Color() }, t: time }, m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...OVER, side: 2, uniforms: u, vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float k,t;uniform vec3 c;varying vec2 u;${NOISE}
      void main(){float r=length(u),e=1.-(1.-k)*(1.-k),n=fb(vec3(u*7.,k*2.)),w=.05+.2*k,a=smoothstep(w,0.,abs(r-e*.86)+(n-.5)*.16)*(1.-k)*.85;gl_FragColor=vec4(c*(.7+n*.6)*a,a*.8);${OUT}}` })); m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 5; scene.add(m); return m; });

    this.birds = []; if (!air) return; // the rest is for open country in fair weather

    // soft shafts of sun between the trees
    this.shafts = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { t: time }, vertexShader: 'varying vec2 u;varying float s;void main(){u=uv;s=modelMatrix[3].x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t;varying vec2 u;varying float s;${NOISE}
      void main(){float x=1.-abs(u.x*2.-1.),a=x*x*smoothstep(0.,.35,u.y)*smoothstep(1.,.6,u.y)*(.35+.9*n3(vec3(u.x*5.+s,t*.25,s)));gl_FragColor=vec4(vec3(1.,.86,.56)*a*.26,1.);${OUT}}` });
    [[4.5, -5, 3], [12, -8, 4], [18.5, -5.5, 2.6], [28.5, -7, 3.6], [38, -5.5, 3], [45.5, -8, 4]].forEach(([x, z, w]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 17), this.shafts); m.position.set(x, 6.4, z); m.rotation.z = -0.42; m.renderOrder = 4; scene.add(m); });

    // leaves on the wind
    const leaf = new THREE.PlaneGeometry(0.2, 0.11, 4, 2), p = leaf.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.1; p.setXYZ(i, p.getX(i), p.getY(i) * Math.sqrt(Math.max(0, 1 - x * x * 0.96)), x * x * 0.035 + Math.abs(p.getY(i)) * 0.3); } leaf.computeVertexNormals();
    const lm = mat('#ffffff', 'plain', 1, 1, { side: 2, roughness: 0.7 }), c = new THREE.Color(); this.leaves = new THREE.InstancedMesh(leaf, lm, 64); for (let i = 0; i < 64; i++) this.leaves.setColorAt(i, c.set(['#f0a03c', '#ffd24a', '#f8a8c8', '#a8d060', '#ffffff'][i % 5])); this.leaves.frustumCulled = false; this.leaves.castShadow = false; scene.add(this.leaves); this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ';

    // a few birds a long way off
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.14, 0, 0, -0.2, 0.5, 0, -0.02, 0.5, 0, -0.02, 0, 0, -0.2, 1.05, 0, -0.24, 0, 0, 0.14, -0.5, 0, -0.02, 0, 0, -0.2, -0.5, 0, -0.02, -1.05, 0, -0.24, 0, 0, -0.2], 3));
    this.birds = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(w, new THREE.ShaderMaterial({ side: 2, uniforms: { t: time, s: { value: i * 1.7 }, c: { value: new THREE.Color('#40485c') } }, vertexShader: 'uniform float t,s;void main(){vec3 p=position;float g=.5+.5*sin(t*.7+s),f=sin(t*9.+s)*g,a=abs(p.x);p.y+=a*(f*.55+.12)-a*a*(.25+f*.2);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: `uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);${OUT}}` })); m.frustumCulled = false; scene.add(m); return m; });
  }

  /** kind 0 is flame, 1 is smoke, 2 is something less polite, 3 is dust, 4 is this world's own cold fire, 5 is a twinkle. */
  puff(x, y, z, o = {}) { if (this.bits.length >= this.N) this.bits.shift(); this.bits.push({ x, y, z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, s: o.s || 0.5, grow: o.grow || 0, up: o.up || 0, drag: o.drag ?? 1.5, t: 0, life: o.life || 0.5, kind: o.kind || 0, seed: Math.random() }); }
  jet(x, y, z, dir, n, o = {}) { for (let i = 0; i < n; i++) { const v = (o.v || 5) * (0.35 + Math.random()), a = (Math.random() - 0.5) * (o.wide || 0.7); this.puff(x + dir * Math.random() * 0.5 * (o.s || 0.6), y + (Math.random() - 0.5) * 0.2, z + (Math.random() - 0.5) * 0.3, { vx: dir * v * Math.cos(a), vy: v * Math.sin(a) + (o.lift || 0), vz: (Math.random() - 0.3) * v * 0.3, s: (o.s || 0.6) * (0.6 + Math.random() * 0.8), grow: o.grow ?? 1, up: o.up ?? 2, drag: o.drag ?? 3, life: (o.life || 0.5) * (0.6 + Math.random() * 0.8), kind: o.kind }); } }
  boom(x, y, size, col, life = 0.6) { const r = this.rings.find((q) => !q.visible) || this.rings[0]; r.visible = true; r.position.set(x, y + 0.14, 0); r.scale.setScalar(size); r.userData = { t: 0, life }; r.material.uniforms.c.value.set(col); }

  draw(dt, t, view, lit) {
    const A = this.a.array, B = this.b.array; let n = 0;
    for (const q of this.bits) { q.t += dt; if (q.t >= q.life) continue; const d = Math.exp(-q.drag * dt); q.vx *= d; q.vy = q.vy * d + q.up * dt; q.vz *= d; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const k = q.t / q.life, i = n++ * 4; A[i] = q.x; A[i + 1] = q.y; A[i + 2] = q.z; A[i + 3] = q.s * (1 + q.grow * k); B[i] = k; B[i + 1] = q.seed; B[i + 2] = q.kind; }
    this.bits = this.bits.filter((q) => q.t < q.life); this.geo.instanceCount = n; this.a.needsUpdate = this.b.needsUpdate = true;
    this.lamps.forEach((l, i) => { const f = lit[i]; l.intensity = f ? f[3] : 0; if (f) { l.color.set(f[5] || '#ff7a1c'); l.position.set(f[0], f[1], f[2]); l.distance = f[4]; } });
    for (const r of this.rings) if (r.visible) { r.userData.t += dt; const k = r.userData.t / r.userData.life; r.material.uniforms.k.value = Math.min(1, k); r.visible = k < 1; }
    if (!this.air) return;
    const o = this.o; for (let i = 0; i < 64; i++) { const v = 0.7 + rnd(i + 0.3) * 1.1, x = view - 19 + ((rnd(i) * 38 + t * v - view) % 38 + 38) % 38, y = 10.5 - ((rnd(i + 0.6) * 11 + t * (0.35 + rnd(i + 0.8) * 0.4)) % 11) + Math.sin(t * 1.3 + i) * 0.35; o.position.set(x, y, -7 + rnd(i + 0.9) * 8.5); o.rotation.set(t * (1 + rnd(i)) + i, t * 0.7 + i * 2, Math.sin(t * 2 + i) * 0.8); o.scale.setScalar(smooth(0, 1, y + 0.4) * smooth(this.shore + 2, this.shore - 3, x) * (0.8 + rnd(i + 0.2) * 0.7)); o.updateMatrix(); this.leaves.setMatrixAt(i, o.matrix); } this.leaves.instanceMatrix.needsUpdate = true;
    const eve = smooth(44, 60, view); this.birds.forEach((b, i) => { const s = 0.9 + rnd(i) * 0.5, a = i % 3; b.position.set(view - 26 + ((i * 2.3 + rnd(i + 0.4) * 9 + t * 1.5 - view * 0.6) % 52 + 52) % 52, 12.4 + a * 0.9 + rnd(i + 0.7) * 1.6 - eve * 2, -24 - a * 2); b.rotation.set(0.35, Math.PI / 2 - 0.35, Math.sin(t * 0.6 + i) * 0.15); b.scale.setScalar(s * 0.62); b.material.uniforms.c.value.setRGB(0.05 + eve * 0.75, 0.07 + eve * 0.66, 0.11 + eve * 0.6); });
  }
}
