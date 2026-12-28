// Small pooled effects: one mesh draws every spark, puff and droplet.
import * as THREE from 'three';
import { lerp } from './geo.js';
import { clothReal } from './real.js';
import { scene, groundAt, LANDS, land } from './world.js';
import { sfx } from './audio.js';
import { kick } from './sand.js';
const N = 640, bits = [], im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial(), N), M = new THREE.Matrix4(), C = new THREE.Color(), R = (a = 1) => (Math.random() - .5) * 2 * a;
im.frustumCulled = false; scene.add(im); for (let i = 0; i < N; i++) { bits.push({ l: 0 }); M.makeScale(0, 0, 0); im.setMatrixAt(i, M); im.setColorAt(i, C.set(0xffffff)); }
let cur = 0;
export function burst(x, y, z, n, col, { sp = 4, up = 2, s = .08, l = .6, g = 9, spread = .2 } = {}) { for (let i = 0; i < n; i++) { const b = bits[cur]; im.setColorAt(cur, C.set(Array.isArray(col) ? col[i % col.length] : col)); cur = (cur + 1) % N; Object.assign(b, { x: x + R(spread), y: y + R(spread), z: z + R(spread), vx: R(sp), vy: Math.random() * up + R(.6), vz: R(sp), s: s * (.6 + Math.random() * .8), l: l * (.6 + Math.random() * .7), m: l, g }); } im.instanceColor.needsUpdate = true; }
// One bit with a chosen direction, for flames and streaks
export function puff(x, y, z, vx, vy, vz, s, l, col, g = 0) { const b = bits[cur]; im.setColorAt(cur, C.set(col)); im.instanceColor.needsUpdate = true; cur = (cur + 1) % N; Object.assign(b, { x, y, z, vx, vy, vz, s, l, m: l, g }); }
export const dust = (x, y, z, n = 5) => kick(x, y, z, n);
export const splash = (x, y, z, n = 18) => burst(x, y, z, n, [0x7ff5ea, 0x1fb3bd, 0xf6ffff], { sp: 4, up: 6, s: .12, l: .8 });
export const sparks = (x, y, z, n = 9) => burst(x, y, z, n, [0xfff0b8, 0xf7b32b], { sp: 6, up: 3, s: .05, l: .3 });

// Warnings on the floor, rolling shock rings, and burning blade waves
export const marks = [], rings = [];
const mat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });
const mPool = [...Array(16)].map(() => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 28).rotateX(-Math.PI / 2), mat(0xe4405a, .95)), b = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), mat(0xe4405a, .35)); g.add(a, b); g.b = b; g.visible = false; scene.add(g); return g; });
const rPool = [...Array(3)].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .035, 5, 36).rotateX(Math.PI / 2), mat(0xffd98a, .95)); m.visible = false; scene.add(m); return m; });
export function mark(x, y, z, r, t, done) { const m = mPool.find(p => !p.visible); if (!m) return; m.visible = true; m.position.set(x, y + .12, z); m.scale.setScalar(r); marks.push({ m, x, y, z, r, t, T: t, done }); }
export function ring(x, y, z, max, sp, dmg, src) { const m = rPool.find(p => !p.visible); if (!m) return; m.visible = true; rings.push({ m, x, y, z, r: .6, max, sp, dmg, src, hit: new Set() }); }
export function stepFx(dt, onRing) {
  for (let i = marks.length; i--;) { const k = marks[i]; k.t -= dt; k.m.b.scale.setScalar(Math.max(.01, 1 - k.t / k.T)); if (k.t <= 0) { k.m.visible = false; marks.splice(i, 1); k.done?.(k); } }
  for (let i = rings.length; i--;) { const k = rings[i]; k.r += k.sp * dt; k.m.position.set(k.x, k.y + .35, k.z); k.m.scale.set(k.r, 6, k.r); k.m.material.opacity = Math.min(.95, (k.max - k.r) * .4); onRing(k); if (k.r >= k.max) { k.m.visible = false; rings.splice(i, 1); } }
  for (const b of bits) if (b.l > 0) { b.l -= dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; }
}
export function clearFx() { for (const a of [marks, rings]) { for (const k of a) k.m.visible = false; a.length = 0; } }
export function drawFx() { for (let i = 0; i < N; i++) { const b = bits[i], s = b.l > 0 ? b.s * Math.min(1, b.l / (b.m * .4)) : 0; M.makeScale(s, s, s); if (s) M.setPosition(b.x, b.y, b.z); im.setMatrixAt(i, M); } im.instanceMatrix.needsUpdate = true; }

// Ribbon left behind by a swinging blade
export class Trail {
  constructor(col, n = 9) { this.n = n; this.h = []; this.g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 6); this.g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); const ix = []; for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); this.g.setIndex(ix); this.m = new THREE.Mesh(this.g, mat(col, .5)); this.m.material.blending = THREE.AdditiveBlending; this.m.frustumCulled = false; this.m.visible = false; scene.add(this.m); }
  step(obj, on, a, b) { if (on) { obj.updateWorldMatrix(true, false); const v = new THREE.Vector3(0, 0, a).applyMatrix4(obj.matrixWorld), w = new THREE.Vector3(0, 0, b).applyMatrix4(obj.matrixWorld); this.h.unshift([v, w]); if (this.h.length > this.n) this.h.pop(); } else { this.h.pop(); this.h.pop(); }
    this.m.visible = this.h.length > 2; if (!this.m.visible) return; for (let i = 0; i < this.n; i++) { const [v, w] = this.h[Math.min(i, this.h.length - 1)], k = i / this.n; this.p.set([v.x + (w.x - v.x) * k * .6, v.y + (w.y - v.y) * k * .6, v.z + (w.z - v.z) * k * .6, w.x, w.y, w.z], i * 6); } this.g.attributes.position.needsUpdate = true; }
  free() { scene.remove(this.m); this.g.dispose(); this.m.material.dispose(); }
}
// The heir's scarf: a short chain that follows, sags and flutters
export class Scarf {
  constructor(col, { len = .17, w = .1, grow = .013, side = 0, lift = 0 } = {}) { this.o = { len, w, grow, side, lift }; this.n = 8; this.pt = [...Array(this.n)].map(() => new THREE.Vector3()); this.g = new THREE.BufferGeometry(); this.p = new Float32Array(this.n * 6); this.g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); const ix = []; for (let i = 0; i < this.n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); this.g.setIndex(ix); this.m = new THREE.Mesh(this.g, new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide, emissive: col, emissiveIntensity: .25 })); this.m.frustumCulled = false; this.m.castShadow = true; scene.add(this.m); this.a = new THREE.Vector3(); }
  step(anchor, yaw, t, dt) { const p = this.pt; this.a.set(.06, .5, -.16); anchor.updateWorldMatrix(true, false); this.a.applyMatrix4(anchor.matrixWorld); if (p[0].distanceToSquared(this.a) > 9) p.forEach((q, i) => q.copy(this.a).y -= i * .1); p[0].copy(this.a); const c = Math.cos(yaw), s = Math.sin(yaw);
    for (let i = 1; i < this.n; i++) { const q = p[i]; const o = this.o, e = Math.sin(t * 5 - i * .8) * (o.side ? 1.3 : .5) + o.side; q.y += (o.lift - 1.5 + (o.lift ? Math.sin(t * 6.3 - i) * 1.2 : 0)) * dt; q.x += (e * c - s * .7) * dt; q.z += (-e * s - c * .7) * dt; const d = q.distanceTo(p[i - 1]) || 1; q.lerp(p[i - 1], 1 - this.o.len / d); }
    for (let i = 0; i < this.n; i++) { const w = this.o.w + i * this.o.grow, q = p[i]; const h = this.o.side ? .5 * w : w, u = this.o.side ? .85 * w : .02; this.p.set([q.x - c * h, q.y + (this.o.side ? u * .4 : u), q.z + s * h, q.x + c * h, q.y - (this.o.side ? u * 1.6 : u), q.z - s * h], i * 6); } this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals(); if (this.fineOn) this.drape(t); }
  dye(c) { const m = this.wasM || this.m.material; m.color.set(c); m.emissive.set(c); if (this.fm) this.fm.color.set(c).multiplyScalar(.75); }
  // Full detail: the same cloth, but smooth, wider, with folds and real weave
  real(on) { if (on && !this.fg) { const A = this.A = 9, B = this.B = 28, g = this.fg = new THREE.BufferGeometry(), ix = [], uv = []; for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { uv.push(i / (A - 1), j / (B - 1)); if (i < A - 1 && j < B - 1) { const a = j * A + i; ix.push(a, a + A, a + 1, a + 1, a + A, a + A + 1); } } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(A * B * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); this.fm = clothReal(true); this.wasM = this.m.material; this.curve = new THREE.CatmullRomCurve3(this.pt); } if (this.fg) { this.fineOn = on; this.m.geometry = on ? this.fg : this.g; this.m.material = on ? this.fm : this.wasM; if (on) this.fm.color.copy(this.wasM.color).multiplyScalar(.75); this.m.layers.set(on && this.bare ? 31 : 0); } }
  drape(t) { const { A, B, p, fg } = this, P = fg.attributes.position.array, q = new THREE.Vector3(), n = this.n - 1; for (let j = 0; j < B; j++) { const u = j / (B - 1), k = Math.min(n - 1, Math.floor(u * n)), f = u * n - k, at = o => lerp(p[k * 6 + o], p[k * 6 + 6 + o], f); this.curve.getPoint(u, q); const ax = at(3) - at(0), ay = at(4) - at(1), az = at(5) - at(2), fold = this.o.side ? .11 * Math.min(1, u * 3) : .02; for (let i = 0; i < A; i++) { const v = i / (A - 1) - .5, w = Math.sin(v * 15 + u * 3 - t * 3) * fold + Math.sin(v * 6 + u * 8 - t * 5) * fold, o = (j * A + i) * 3, l = Math.hypot(ax, az) || 1; P[o] = q.x + ax * v * 1.25 + az / l * w * .4; P[o + 1] = q.y + ay * v * 1.25 + w * .8 - v * v * .25 * u; P[o + 2] = q.z + az * v * 1.25 - ax / l * w * .4; } } fg.attributes.position.needsUpdate = true; fg.computeVertexNormals(); }
}

// Drifting haze: big soft puffs of dust, drawn as one set of points
const HN = 90, hz = [...Array(HN)].map(() => ({ l: 0 })), hg = new THREE.BufferGeometry(), hp = new Float32Array(HN * 3), hs = new Float32Array(HN * 2), hazeU = { col: { value: new THREE.Color() }, px: { value: 500 } }; let hc = 0;
hg.setAttribute('position', new THREE.BufferAttribute(hp, 3).setUsage(THREE.DynamicDrawUsage)); hg.setAttribute('s', new THREE.BufferAttribute(hs, 2).setUsage(THREE.DynamicDrawUsage));
const hm = new THREE.Points(hg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: hazeU, vertexShader: 'attribute vec2 s;varying float a;uniform float px;void main(){vec4 m=modelViewMatrix*vec4(position,1.);a=s.y*smoothstep(3.,14.,-m.z);gl_PointSize=min(px*s.x/max(1.,-m.z),px*.8);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float a;uniform vec3 col;void main(){float d=length(gl_PointCoord-.5)*2.;float k=1.-smoothstep(0.,1.,d);if(k*a<.004)discard;gl_FragColor=vec4(col,k*a);\n#include <colorspace_fragment>\n}' })); hm.frustumCulled = false; hm.renderOrder = 5; scene.add(hm);
export function haze(x, y, z, vx, vy, vz, s, l, a = .3) { Object.assign(hz[hc], { x, y, z, vx, vy, vz, s, l, m: l, a }); hc = (hc + 1) % HN; }
export function drawHaze(dt, height, light) { hazeU.px.value = height; hazeU.col.value.set(LANDS[land].dust[0]).lerp(light, .45); let n = 0; for (const b of hz) if (b.l > 0) { b.l -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.s += dt * 1.6; b.vy *= 1 - dt; const k = b.l / b.m; hp.set([b.x, b.y, b.z], n * 3); hs.set([b.s, b.a * Math.min(1, k * 1.6, (1 - k) * 6)], n * 2); n++; } hg.setDrawRange(0, n); hg.attributes.position.needsUpdate = hg.attributes.s.needsUpdate = true; }
