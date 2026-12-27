// Fire breath, the Cinder Maw's own weapon.
import { terrain } from './world.js';
import { angDiff, clamp } from './geo.js';
import { sfx } from './audio.js';
import * as FX from './fx.js';
export const casts = []; const FLAME = [0xfff0a0, 0xffc040, 0xff7a1e, 0xe03c10], RANGE = 36, rand = (a, b) => a + Math.random() * (b - a);
export function breathe(w, at) { casts.push({ w, at, dir: w.yaw, t: 0, tick: 0 }); sfx('flame'); }
// burn(part): the fire reaches this part of the worm it is aimed at
export function stepBreath(dt, burn) {
  for (let n = casts.length; n--;) { const c = casts[n], w = c.w, f = c.at; c.t += dt; c.tick -= dt; const y = w.p.y + w.r * .3, aim = w.yaw + clamp(angDiff(w.yaw, c.dir), -.8, .8); for (let i = 0; i < 6; i++) { const a = aim + rand(-.26, .26), v = rand(34, 52); FX.puff(w.p.x + Math.sin(w.yaw) * w.r * 1.6, y, w.p.z + Math.cos(w.yaw) * w.r * 1.6, Math.sin(a) * v, rand(-1, 7), Math.cos(a) * v, rand(.6, 1.7), rand(.35, .7), FLAME[Math.floor(Math.random() * 4)], 2); }
    if (c.tick <= 0) { c.tick = .3; let best = null, bd = RANGE; for (let i = -1; i < f.seg.length; i++) { const s = i < 0 ? f.p : f.seg[i], dx = s.x - w.p.x, dz = s.z - w.p.z, d = Math.hypot(dx, dz); if (s.y > terrain(s.x, s.z) - 1.5 && d < bd && Math.abs(angDiff(aim, Math.atan2(dx, dz))) < .34 + 3 / Math.max(3, d)) { bd = d; best = i; } } if (best !== null) burn(best); } if (c.t > 1.35 || w.dead) casts.splice(n, 1); }
}
