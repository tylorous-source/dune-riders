// Surprise events: a pearl rain, a giant worm passing through, and a golden rush.
// Online the host's page picks one and tells the others the seed, so everybody sees the same thing.
import { terrain, R } from './world.js';
import { Worm } from './worm.js';
import { sfx } from './audio.js';
import * as FX from './fx.js';
export const KIND = ['rain', 'giant', 'rush'], RUSH = 14, TELL = {
  rain: ['Pearl rain!', 'Pearls are falling! Follow the big gold dot on your map.'],
  giant: ['A giant is coming!', 'Keep away from her head! Grab the pearls she drops, or throw spears to shake more loose.'],
  rush: ['Golden rush!', 'Every pearl counts three times. Eat fast!'] };
export const ev = { rain: null, giant: null, rush: 0 };
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function stopEvents() { ev.giant?.w.free(); ev.giant = ev.rain = null; ev.rush = 0; }
export function startEvent(kind, seed) {
  const r = seeded(seed);
  if (kind === 'rain') { const a = r() * 6.28, d = 15 + r() * 45; ev.rain = { r, x: Math.sin(a) * d, z: Math.cos(a) * d, t: 0, next: .8 }; }
  if (kind === 'giant') { ev.giant?.w.free(); const a = r() * 6.28, x = Math.sin(a) * 60, z = Math.cos(a) * 60, yaw = a + Math.PI + (r() - .5) * .5, w = new Worm('wanderer', x, z, yaw, 20, 6.5); w.p.y = -26; for (const q of w.path) q[1] = -26; w.mode = 'under'; w.lay(); ev.giant = { w, t: 0, shed: 0, bend: (r() - .5) * .24, down: false }; FX.mark(x, terrain(x, z), z, 15, 2.6); }
  if (kind === 'rush') ev.rush = RUSH;
  sfx('lantern'); if (kind === 'giant') { sfx('danger'); sfx('quake'); }
}
// pearl: drops one. hit(w, part of the giant): something of hers is close to the rider. shake: the ground trembles
export function stepEvents(dt, { pearl, touch, shake }) {
  if (ev.rush > 0) ev.rush = Math.max(0, ev.rush - dt);
  const o = ev.rain; if (o) { o.t += dt; if (Math.random() < dt * 45) { const a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * 20, x = o.x + Math.sin(a) * q, z = o.z + Math.cos(a) * q; FX.puff(x, terrain(x, z) + 26 * Math.random(), z, 0, -14, 0, .32, 1.2, 0xffd45e, 0); }
    while (o.t > o.next && o.t < 7) { o.next += .13; const a = o.r() * 6.28, q = Math.sqrt(o.r()) * 20, x = o.x + Math.sin(a) * q, z = o.z + Math.cos(a) * q, k = o.r() < .6 ? 4 : o.r() < .08 ? 1 + Math.floor(o.r() * 3) : 0; pearl(x, z, k, terrain(x, z) + 34, -2); } if (o.t > 9) ev.rain = null; }
  const g = ev.giant; if (!g) return; const w = g.w, p = w.p; g.t += dt; const wait = g.t < 2.6, ahead = p.x * Math.sin(w.yaw) + p.z * Math.cos(w.yaw);
  if (!wait && !g.down && w.mode === 'ground' && (ahead > 62 || g.t > 14)) { g.down = true; sfx('dive'); }
  w.move(dt, g.down ? 1 : w.mode === 'ground' ? g.bend : 0, g.down && w.mode === 'under' ? .5 : 1, wait ? 0 : g.down ? 24 : 17, wait || g.down, 27);
  w.jaw += ((w.mode === 'air' ? .9 : .15) - w.jaw) * Math.min(1, dt * 4);
  if (w.event === 'leap') { sfx('burst'); sfx('roar'); shake(p, .9); } if (w.event === 'land') { sfx('boom'); shake(p, 1); FX.dust(p.x, terrain(p.x, p.z), p.z, 70); } if (w.mode === 'ground' && !g.down) shake(p, .12);
  if (!wait && w.mode !== 'under') touch(w);
  g.shed += dt; if (!wait && g.shed > .45) { g.shed = 0; const s = w.seg[Math.floor(Math.random() * w.seg.length)]; if (s && s.y > terrain(s.x, s.z) - 1) pearl(s.x, s.z, 4, s.y + w.r, 8); }
  if (g.down && w.mode === 'under' && (w.seg.every(s => s.y < terrain(s.x, s.z) - w.r * 1.1) || g.t > 50)) { w.free(); ev.giant = null; }
}
