// Thrown sand. Every puff is worked out by the graphics card from where and when it was thrown, so the
// processor only writes it down once. Two amounts: Light for phones and slower computers, Full for fast ones.
import * as THREE from 'three';
import { scene, terrain, LANDS, land, sun } from './world.js';
import { gfx } from './real.js';
export { gfx };
const N = 1700, A = [...Array(4)].map(() => ({ array: new Float32Array(N * 4) })), [a0, a1, a2, a3] = A, g = new THREE.BufferGeometry();
g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); A.forEach((a, i) => g.setAttribute('a' + i, new THREE.BufferAttribute(a.array, 4).setUsage(THREE.DynamicDrawUsage)));
for (let i = 0; i < N; i++) a0.array[i * 4 + 3] = -99;
// A small picture of a clump of sand: lumps in red, fine grain in green
const S = 64, px = new Uint8Array(S * S * 4), rnd = (() => { let s = 7; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
{ const oct = n => { const v = [...Array(n * n)].map(rnd), at = (x, y) => v[(y % n) * n + x % n], e = f => f * f * (3 - 2 * f); return (x, y) => { x = x / S * n; y = y / S * n; const i = Math.floor(x), j = Math.floor(y), a = e(x - i), b = e(y - j); return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; }, o = [4, 8, 16, 32].map(oct);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4; px[i] = 255 * (o[0](x, y) * .5 + o[1](x, y) * .32 + o[2](x, y) * .18); px[i + 1] = 255 * (o[3](x, y) * .5 + rnd() * .5); px[i + 3] = 255; } }
const tex = new THREE.DataTexture(px, S, S); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
const U = { uT: { value: 0 }, px: { value: 500 }, map: { value: tex }, sunV: { value: new THREE.Vector3() }, sunC: { value: new THREE.Color() }, fogC: { value: new THREE.Color() }, fogR: { value: new THREE.Vector2(50, 200) } };
const pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: `attribute vec4 a0,a1,a2,a3;uniform float uT,px;uniform vec2 fogR;varying vec3 col;varying vec4 q;varying float fg;
void main(){float age=uT-a0.w,k=age/a1.w;q=vec4(0.);col=a3.rgb;fg=0.;if(k<0.||k>=1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
float soft=step(1.,a3.a),drag=mix(.55,2.1,soft);float d=(1.-exp(-drag*age))/drag;vec3 p=a0.xyz+a1.xyz*d;p.y-=.5*a2.y*age*age;float size=a2.x*(1.+a2.w*k);p.y=max(p.y,a2.z+size*.12);
vec4 m=modelViewMatrix*vec4(p,1.);float z=max(1.,-m.z);q=vec4(k,a3.a*17.31,soft,smoothstep(2.,9.,-m.z));fg=smoothstep(fogR.x,fogR.y,z);gl_PointSize=min(px*size/z,min(px*.6,500.));gl_Position=projectionMatrix*m;}`,
fragmentShader: `uniform sampler2D map;uniform vec3 sunV,sunC,fogC;varying vec3 col;varying vec4 q;varying float fg;
void main(){vec2 c=gl_PointCoord*2.-1.;c.y=-c.y;float r=dot(c,c);if(r>1.)discard;float s=sin(q.y),o=cos(q.y);vec2 u=mat2(o,-s,s,o)*c;vec4 n=texture2D(map,u*.42+q.y*.37),f=texture2D(map,u*1.6+q.y);
float body=1.-sqrt(r),lump=n.r*.62+f.g*.38,a=mix(smoothstep(.0,.5,body*1.35+lump-.6-q.x*.7),body*body*(.35+lump)*.75*(1.-q.x),q.z);
a*=q.w*min(1.,q.x*14.)*(1.-smoothstep(.7,1.,q.x));if(a<.01)discard;
vec3 nn=normalize(vec3(c+(n.r-.5)*1.1,sqrt(1.-r)+.25));float l=max(0.,dot(nn,sunV)*.65+.35);vec3 e=mix(mix(col*col,col,.35)*.68,col*1.06*sunC,clamp(l*1.05-.02,0.,1.))*(.8+.36*f.g);
gl_FragColor=vec4(mix(e,fogC,fg),a);\n#include <colorspace_fragment>\n}` }));
pts.frustumCulled = false; pts.renderOrder = 4; scene.add(pts);
let cur = 0, from = 0, wrote = 0; const C = new THREE.Color(), R = (a, b) => a + Math.random() * (b - a);
// soft: 0 is gritty sand that crumbles away, 1 is a rolling cloud
function put(x, y, z, vx, vy, vz, size, life, grav, floor, grow, soft, tone, tint) { const c = LANDS[land].dust; C.set(tint ?? c[Math.floor(Math.random() * c.length)]).multiplyScalar(tone); const i = cur * 4; a0.array.set([x, y, z, U.uT.value], i); a1.array.set([vx, vy, vz, life], i); a2.array.set([size, grav, floor, grow], i); a3.array.set([C.r, C.g, C.b, soft + Math.random() * .98], i); cur = (cur + 1) % N; wrote++; }
const much = (n, light = .4) => { n *= gfx.full ? gfx.pocket ? .55 : 1 : light; return Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); };
// Lumps that tumble out of the hole
const LN = 90, lumps = [...Array(LN)].map(() => ({ l: 0 })), lm = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1), new THREE.MeshLambertMaterial({ flatShading: true }), LN), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Z = new THREE.Vector3(); let lc = 0, alive = 0; lm.frustumCulled = false; lm.count = 0; scene.add(lm); lm.setColorAt(0, C);
// A worm breaks the surface. up: 1 bursting out, less when she comes down
export function erupt(x, y, z, r, up = 1, wx = 0, wz = 0) { r *= r < 3 ? 1.25 : 1; const c = LANDS[land].sand;
  for (let i = much(105); i--;) { const a = R(0, 6.283), s = Math.sin(a), k = Math.cos(a), q = r * R(.6, 1.25), o = r * R(.9, 2.7) * (1.6 - .6 * up); const h = R(.1, .8); put(x + s * q, y, z + k * q, s * o + wx * h, r * R(2.6, 7) * up, k * o + wz * h, r * R(.5, 1.2), R(1.1, 2.1), 13, y, 1.5, i % 3 ? 0 : 1, R(.74, 1.02)); } // the crown
  for (let i = much(34); i--;) { const s = r * R(-.6, .6), k = r * R(-.6, .6); const h = R(.3, 1); put(x + s, y, z + k, s * 1.3 + wx * h, r * R(4.5, 9.5) * up, k * 1.3 + wz * h, r * R(.7, 1.4), R(1.2, 2.2), 14, y, 1.5, i % 2, R(.82, 1.08)); } // the column
  for (let i = much(120, .3); i--;) { const a = R(0, 6.283), s = Math.sin(a), k = Math.cos(a), o = r * R(.4, 4.6), h = R(0, 1); put(x + s * r * .8, y, z + k * r * .8, s * o + wx * h, r * R(3, 9.5) * up, k * o + wz * h, r * R(.05, .16), R(1.2, 2.4), 15, y, 0, 0, R(.7, 1.15)); } // flying grit
  for (let i = much(34, .5); i--;) { const a = R(0, 6.283), o = r * R(4, 8.5); put(x + Math.sin(a) * r, y + r * .3, z + Math.cos(a) * r, Math.sin(a) * o, r * R(.2, 1.2), Math.cos(a) * o, r * R(1.1, 1.9), R(1.8, 3), 0, y, 1.7, 1, R(.95, 1.1)); } // the cloud that rolls out over the ground
  for (let i = much(22, .5); i--;) { const b = lumps[lc], a = R(0, 6.283), o = r * R(1, 3.4); lm.setColorAt(lc, C.set(c[0]).multiplyScalar(R(.6, .85))); lc = (lc + 1) % LN; Object.assign(b, { x: x + Math.sin(a) * r, y: y + .3, z: z + Math.cos(a) * r, vx: Math.sin(a) * o, vy: r * R(2.5, 6) * up, vz: Math.cos(a) * o, s: r * R(.06, .2), l: 3.2, f: y, a, w: R(-9, 9) }); lm.instanceColor.needsUpdate = true; } }
// Small kicks of sand
export function kick(x, y, z, n = 5) { for (let i = much(n * .8, .6); i--;) put(x + R(-.8, .8), y + .1, z + R(-.8, .8), R(-3.4, 3.4), R(1, 4.2), R(-3.4, 3.4), i % 2 ? R(.08, .2) : R(.6, 1.3), R(.5, 1.1), i % 2 ? 11 : 4, y, 1.4, i % 2 ? 0 : 1, R(.8, 1.05)); }
// A wave thrown to both sides of a worm's head as she ploughs along
// A puff of spice powder: when a heap is eaten, or while the worm breathes it in
export function spicePuff(x, y, z, tint, n, vx = 0, vy = 0, vz = 0) { for (let i = n; i--;) put(x + R(-.7, .7), y + R(-.2, .4), z + R(-.7, .7), vx + R(-2.4, 2.4), vy + R(.6, 3), vz + R(-2.4, 2.4), i % 3 ? R(.7, 1.5) : R(.05, .12), R(.5, 1.2), i % 3 ? 1.5 : 9, y - .6, 1.6, i % 3 ? 1 : 0, R(.85, 1.15), tint); }
export function plough(w, dt) { const n = w.sp * dt * (gfx.full ? gfx.pocket ? 1.3 : 2.4 : .8) * Math.min(1.6, w.r / 2); for (let i = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); i--;) { const s = Math.random() < .5 ? -1 : 1, fx = Math.sin(w.yaw), fz = Math.cos(w.yaw), q = R(.2, 1.3) * w.r, x = w.p.x + fz * s * w.r + fx * q, z = w.p.z - fx * s * w.r + fz * q, o = R(.2, .5) * w.sp, y = terrain(x, z); put(x, y, z, fz * s * o + fx * w.sp * .3, R(.18, .4) * w.sp, -fx * s * o + fz * w.sp * .3, w.r * (i % 3 ? R(.25, .6) : R(.04, .1)), R(.6, 1.15), 11, y, 1.5, i % 3 === 1 ? 1 : 0, R(.78, 1.04)); } }
// While a body is still coming out of the ground, sand keeps boiling up around it
export function boil(w, dt) { for (let i = 1; i < w.seg.length; i++) { const a = w.seg[i - 1], b = w.seg[i], y = terrain(b.x, b.z); if ((a.y > y) === (b.y > y) || a.y < y && w.mode === 'under') continue; for (let j = much(dt * 75, .35); j--;) { const e = R(0, 6.283), s = Math.sin(e), k = Math.cos(e), o = w.r * R(.6, 2.4); put(b.x + s * w.r, y, b.z + k * w.r, s * o, w.r * R(1.2, 3.6), k * o, w.r * (j % 3 ? R(.45, 1) : R(.05, .13)), R(.8, 1.5), 13, y, 1.5, j % 3 === 1 ? 1 : 0, R(.76, 1.04)); } if (i > 26) return; } }
// Sand running off a body in the air
export function pour(w, dt) { const n = Math.min(w.seg.length, 9); for (let i = much(dt * 95, .35); i--;) { const s = w.seg[Math.floor(R(0, n))], y = terrain(s.x, s.z); if (s.y < y) continue; const a = R(0, 6.283); put(s.x + Math.sin(a) * w.r * .9, s.y + R(-.4, .5) * w.r, s.z + Math.cos(a) * w.r * .9, Math.sin(a) * 1.2, R(-1, 1.5), Math.cos(a) * 1.2, w.r * R(.18, .44), R(.7, 1.3), 15, y, .6, 0, R(.9, 1.12)); } }
export function drawSand(dt, height, cam) { U.uT.value += dt; if (U.uT.value > 4000) { U.uT.value = 0; for (let i = 0; i < N; i++) a0.array[i * 4 + 3] = -99; wrote = N; } U.px.value = height; U.sunV.value.copy(sun.position).sub(sun.target.position).normalize().transformDirection(cam.matrixWorldInverse); U.sunC.value.copy(sun.color).multiplyScalar(Math.min(1.15, sun.intensity * .42)); U.fogC.value.copy(scene.fog.color); U.fogR.value.set(scene.fog.near, scene.fog.far);
  if (wrote) { for (let i = 0; i < 4; i++) { const a = g.attributes['a' + i]; if (wrote < N / 2) { const end = Math.min(N, from + wrote); a.addUpdateRange(from * 4, (end - from) * 4); if (from + wrote > N) a.addUpdateRange(0, (from + wrote - N) * 4); } a.needsUpdate = true; } from = cur; wrote = 0; }
  let any = 0; for (let i = 0; i < LN; i++) { const b = lumps[i]; if (b.l > 0) { any = 1; b.l -= dt; b.vy -= 17 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.w * dt; if (b.y < b.f + b.s * .3 && b.vy < 0) { b.y = b.f + b.s * .3; b.vy *= -.25; b.vx *= .5; b.vz *= .5; b.w *= .4; } const s = b.s * Math.min(1, b.l * 1.5); M.compose(P.set(b.x, b.y, b.z), Q.setFromEuler(E.set(b.a, b.a * .7, 0)), Z.set(s, s * .8, s)); } else M.makeScale(0, 0, 0); if (any || alive) lm.setMatrixAt(i, M); } if (any || alive) lm.instanceMatrix.needsUpdate = true; lm.count = any ? LN : 0; alive = any; }
