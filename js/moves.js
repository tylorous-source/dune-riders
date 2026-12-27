// Skarn's two body moves. Barrel roll: she spins sideways and bites miss her.
// Coil trap: she winds herself round another worm, holds it still and squeezes.
import { terrain, R } from './world.js';
import { angDiff, lerp, smooth } from './geo.js';
import { sfx } from './audio.js';
import * as FX from './fx.js';
import { SPIN } from './worm.js';
export const ROLL = { cost: 14, wait: 1.7 }, COIL = { cost: 25, wait: 7, reach: 15, t: 2.6, tick: 8, end: 26, shakes: 6 };
export const mv = { coil: null, held: null, rollCd: 0, coilCd: 0, grip: 0 };
export const resetMoves = () => Object.assign(mv, { coil: null, held: null, rollCd: 0, coilCd: 0, grip: 0 });
export const rolling = w => w.spinT > 0;
// dir 1 rolls to the left, -1 to the right
export function startRoll(w, dir) { w.spin = dir; w.spinT = SPIN; w.dodged = false; mv.rollCd = ROLL.wait; sfx('dive'); }
// The whole body slides sideways while it turns over, so the tail gets out of the way too
export function slide(w, dt) {
  const v = w.spin * 27 * Math.sin(Math.PI * w.spinT / SPIN) * dt, sx = Math.cos(w.yaw) * v, sz = -Math.sin(w.yaw) * v, n = Math.min(w.path.length, Math.ceil(w.n * w.gap / .3) + 8);
  if (Math.hypot(w.p.x + sx, w.p.z + sz) > R - 4) return;
  const y0 = terrain(w.p.x, w.p.z); w.p.x += sx; w.p.z += sz; if (w.mode === 'ground') w.p.y += terrain(w.p.x, w.p.z) - y0;
  for (let i = 0; i < n; i++) { const q = w.path[i], g = terrain(q[0], q[2]), low = Math.abs(q[1] - g) < w.r * 2; q[0] += sx; q[2] += sz; if (low) q[1] += terrain(q[0], q[2]) - g; }
  if (w.mode === 'ground') for (let k = 0; k < 2; k++) { const s = w.seg[Math.floor(Math.random() * w.seg.length)]; if (s) FX.dust(s.x, terrain(s.x, s.z), s.z, 4); }
}
// The nearest worm she could wrap: { w, k } with k the part of its body, or null
export function reach(me, foes) { let best = null, bd = COIL.reach; for (const w of foes) { if (w.dead || w.mode !== 'ground' || w.p.y < terrain(w.p.x, w.p.z) - 1) continue; for (let k = 0; k < w.seg.length - 1; k++) { const s = w.seg[k], d = Math.hypot(s.x - me.p.x, s.z - me.p.z) - w.r - me.r; if (d < bd) { bd = d; best = { w, k: w.weak ? 0 : k }; } } } return best; }
export function startCoil(me, { w, k }) { const c = w.seg[k], a = Math.atan2(me.p.x - c.x, me.p.z - c.z); mv.coil = { w, k, t: 0, tick: .5, a, rad: Math.hypot(me.p.x - c.x, me.p.z - c.z), dir: angDiff(a, me.yaw) >= 0 ? 1 : -1, x: c.x, z: c.z }; mv.coilCd = COIL.wait; sfx('burst'); sfx('dive'); }
// One moment of winding round. squeeze(damage) hurts the worm inside. Returns true once it is over
export function stepCoil(me, dt, squeeze) {
  const o = mv.coil, w = o.w, c = w.seg[Math.min(o.k, w.seg.length - 1)] || w.p, want = w.size(Math.min(o.k, w.seg.length - 1)) + me.r * 1.05 + .3, p = me.p, was = p.y - terrain(p.x, p.z); o.t += dt;
  o.x = lerp(o.x, c.x, Math.min(1, dt * 14)); o.z = lerp(o.z, c.z, Math.min(1, dt * 14)); o.rad += (want - o.rad) * (1 - Math.exp(-5 * dt)); o.a += o.dir * 21 / Math.max(want, o.rad) * dt;
  p.x = o.x + Math.sin(o.a) * o.rad; p.z = o.z + Math.cos(o.a) * o.rad; p.y += (terrain(p.x, p.z) + me.r * .55 + smooth(.5, COIL.t, o.t) * w.r * 2.3 - p.y) * Math.min(1, dt * 12);
  me.yaw += angDiff(me.yaw, o.a + o.dir * Math.PI / 2) * (1 - Math.exp(-13 * dt)); me.way = me.yaw; me.roll += (o.dir * .6 - me.roll) * Math.min(1, dt * 6); me.sp = 21; me.vy = 0; me.mode = 'ground'; me.event = null; me.pierce = false; me.trail(dt, was);
  if (Math.random() < dt * 30) FX.dust(p.x, terrain(p.x, p.z), p.z, 3);
  if (o.t >= COIL.t) { squeeze(COIL.end, o.k, c); sfx('smash'); FX.dust(o.x, terrain(o.x, o.z), o.z, 50); me.mode = 'air'; me.vy = 13; return true; }
  if ((o.tick -= dt) <= 0) { o.tick = .4; squeeze(COIL.tick, o.k, c); sfx('bite'); } return false; }
