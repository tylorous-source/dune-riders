// The big attack of each boss. She warns first, then strikes, and then she has to catch her breath:
// her mouth hangs open and her glowing throat is the best place to hit.
import * as THREE from 'three';
import { scene, terrain, R, LANDS, land } from './world.js';
import { cone, clamp } from './geo.js';
import { sfx } from './audio.js';
import * as FX from './fx.js';
export const GASP = 3.8, SAY = { hollow: 'Old Hollow is digging a pit! Surge out of the circle!', widow: 'Ice spears are coming! Get off the red circles!', maw: 'The ground is boiling! Keep moving!' };
const rand = (a, b) => a + Math.random() * (b - a), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Spears of ice that shoot up out of the ground and sink again
const N = 60, spikes = [...Array(N)].map(() => ({ t: 9 })), im = new THREE.InstancedMesh(cone(1, 1, 5).translate(0, .5, 0), new THREE.MeshLambertMaterial({ color: 0xbfe6ff, emissive: 0x3a6aa8 }), N), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(); let next = 0;
im.frustumCulled = false; im.castShadow = true; im.count = 0; scene.add(im);
function grow(x, z, r) { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + rand(0, 1), q = i ? r * rand(.35, .7) : 0; Object.assign(spikes[next++ % N], { t: 0, x: x + Math.sin(a) * q, z: z + Math.cos(a) * q, w: rand(.5, .9), h: rand(4, 6.5) * (i ? .75 : 1.3), a: Math.cos(a) * .3 * (i ? 1 : 0), b: -Math.sin(a) * .3 * (i ? 1 : 0) }); } }
export function drawSpikes(dt) { let n = 0; for (const s of spikes) { if (s.t > 1.5) continue; s.t += dt; const k = Math.min(1, s.t / .12, (1.5 - s.t) / .4); if (k <= 0) continue; M.compose(P.set(s.x, terrain(s.x, s.z) - .3, s.z), Q.setFromEuler(E.set(s.a, 0, s.b)), S.set(s.w, s.h * k, s.w)); im.setMatrixAt(n++, M); } im.count = n; if (n) im.instanceMatrix.needsUpdate = true; }
export const clearSpikes = () => { for (const s of spikes) s.t = 9; };
const clear = (x, z) => { const d = Math.hypot(x, z), k = d > R - 22 ? (R - 22) / d : 1; return [x * k, z * k]; };
// Each returns how she should move this moment, or null once she is spent. hurt(damage, from) hits the rider's worm.
export const BIG = {
  // Old Hollow digs a pit under you, the sand drags you in, and then she comes up through the middle
  hollow(w, me, dt, hurt) {
    if (!w.pit) { const [x, z] = clear(me.p.x + Math.sin(me.yaw) * me.sp * .8, me.p.z + Math.cos(me.yaw) * me.sp * .8); w.pit = { x, z, up: false }; FX.mark(x, terrain(x, z), z, 15, 3.6); }
    const o = w.pit, d = far(w.p, o); if (o.up) { if (w.event === 'land' || w.tm > 7) { w.pit = null; return null; } return { gx: w.p.x + Math.sin(w.yaw) * 9, gz: w.p.z + Math.cos(w.yaw) * 9, sp: 7, rate: .2, under: false, jaw: 1 }; }
    if (w.tm > .7) for (let i = 0; i < 2; i++) { const a = rand(0, 6.28), r = rand(5, 16), x = o.x + Math.sin(a) * r, z = o.z + Math.cos(a) * r; FX.puff(x, terrain(x, z) + .4, z, Math.cos(a) * 9 - Math.sin(a) * 7, rand(1, 4), -Math.sin(a) * 9 - Math.cos(a) * 7, rand(.25, .6), .8, LANDS[land].dust[i], 3); }
    if (w.tm > 1.3) { const q = far(me.p, o); if (q < 21 && q > 1 && me.mode !== 'air') { const k = Math.min(q, (13 - q * .28) * dt) / q; me.p.x += (o.x - me.p.x) * k; me.p.z += (o.z - me.p.z) * k; } if (Math.random() < dt * 5) sfx('dive'); }
    if (w.tm > 3.6 && (d < 9 || w.tm > 5)) { o.up = true; sfx('burst'); sfx('roar'); FX.dust(w.p.x, terrain(w.p.x, w.p.z), w.p.z, 70); if (far(me.p, w.p) < 13) hurt(30, w.p); }
    return { gx: o.x, gz: o.z, sp: clamp(d / Math.max(.25, 3.5 - w.tm), 4, 34), rate: 5, under: true, jaw: .2 };
  },
  // The Glass Widow drives three rows of ice spears through the ground
  widow(w, me, dt, hurt) {
    if (w.tm > .7 && !w.cast) { w.cast = true; sfx('quake'); const aim = Math.atan2(me.p.x + Math.sin(me.yaw) * me.sp * .7 - w.p.x, me.p.z + Math.cos(me.yaw) * me.sp * .7 - w.p.z); for (const side of [0, -.42, .42]) for (let k = 0; k < 4; k++) { const r = 13 + k * 11, x = w.p.x + Math.sin(aim + side) * r, z = w.p.z + Math.cos(aim + side) * r; if (Math.hypot(x, z) > R - 4) continue;
      FX.mark(x, terrain(x, z), z, 4.6, 1.15 + k * .22, m => { grow(m.x, m.z, m.r); sfx('smash'); FX.burst(m.x, m.y + 1, m.z, 12, [0xe8fbff, 0x9fd0f4], { sp: 7, up: 10, s: .25, l: .8 }); if (me.mode !== 'under' && !w.dead && me.near({ x: m.x, y: m.y + 1, z: m.z, distanceTo(q) { return Math.hypot(q.x - m.x, q.y - m.y - 1, q.z - m.z); } }, 3) !== null) hurt(22, m); }); } }
    if (w.tm > 3) { w.cast = false; return null; }
    return { gx: me.p.x, gz: me.p.z, sp: 3, rate: w.cast ? .2 : 2.4, under: false, jaw: w.cast ? .8 : .3 };
  },
  // The Cinder Maw makes the ground boil: three rounds of lava fountains that follow you
  maw(w, me, dt, hurt) {
    if (w.tm > .5 + (w.round ||= 0) * 1 && w.round < 3) { w.round++; sfx('quake'); for (let i = 0; i < 3; i++) { const lead = i ? rand(.2, 1.6) : 1.1, off = i ? 11 : 0, a = rand(0, 6.28), x = me.p.x + Math.sin(me.yaw) * me.sp * lead + Math.sin(a) * off, z = me.p.z + Math.cos(me.yaw) * me.sp * lead + Math.cos(a) * off; if (Math.hypot(x, z) > R - 4) continue;
      FX.mark(x, terrain(x, z), z, 5, 1.15, m => { sfx('flame'); for (let j = 0; j < 22; j++) FX.puff(m.x + rand(-2, 2), m.y, m.z + rand(-2, 2), rand(-4, 4), rand(16, 32), rand(-4, 4), rand(.5, 1.4), rand(.7, 1.2), [0xfff0a0, 0xffc040, 0xff7a1e][j % 3], 26); if (me.mode !== 'under' && !w.dead && far(me.p, m) < 6.5 && me.p.y < m.y + 9) hurt(22, m); }); } }
    if (w.tm > 4) { w.round = 0; return null; }
    return { gx: me.p.x, gz: me.p.z, sp: 4, rate: 1, under: false, jaw: .7 };
  },
};
// Forget a half-finished attack, for when she is stunned out of it
export const calm = w => { w.pit = null; w.cast = false; w.round = 0; };
