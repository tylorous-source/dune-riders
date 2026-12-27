// How the riders stand and move on a worm's back.
import * as THREE from 'three';
import { mesh, cyl, tor, box } from './geo.js';
// Sarin stands the whole time: feet wide, knees bent, leaning back against a taut line in each hand
const STEP_T = .44; export const SIZE = 2.15, TILT = new THREE.Quaternion(), EU = new THREE.Euler(), WIDE = { az: .52, bz: -.52 }, STAND = {
  high: { ...WIDE, hy: -.14, hr: .3, ty: -.3, tx: -.1, nx: .16, ax: -.5, ak: .7, bx: -.12, bk: .42, lx: -1.35, lz: .62, le: -.1, rx: -1.35, rz: -.62, re: -.12, rw: 1.2 },
  low: { ...WIDE, hy: -.26, hr: .3, ty: -.3, tx: .04, nx: .2, ax: -.85, ak: 1.15, bx: -.4, bk: .95, lx: -1.45, lz: .42, le: -.05, rx: -1.45, rz: -.42, re: -.05, rw: 1.2 },
  wind: { ty: -.5, ny: .4, rx: -2.9, rz: -.1, re: -.9, rw: 1.5 }, hurl: { tx: .25, ty: .5, ny: -.4, rx: -1, rz: .1, re: -.1, rw: 1.5 },
  brace: { az: .5, bz: -.5, hy: -.52, tx: .95, nx: -.55, ax: -1.5, ak: 2.1, bx: -1.1, bk: 2, lx: -1.75, lz: .3, le: -.45, rx: -1.75, rz: -.3, re: -.45, rw: 1.2 }, // flat to her back, holding on
  soar: { ...WIDE, hy: -.09, hr: .2, tx: -.3, nx: .1, ax: -.35, ak: .45, bx: .05, bk: .3, lx: -2.35, lz: .75, le: -.05, rx: -2.35, rz: -.75, re: -.05, rw: 1.2 } }; // full height at the top of a leap
// He works for every turn: a side step, weight thrown to the inside, and a hard pull on that line
export const newBody = () => ({ x: 0, side: 0, step: 0, lead: 1, land: 0 });
export function sway(p, dt, free, q, body) { const want = Math.abs(q) > .3 ? Math.sign(q) : 0; if (want !== body.side) { body.lead = Math.sign(want - body.side); body.side = want; body.step = STEP_T; } body.step = Math.max(0, body.step - dt); body.x += (q * .62 - body.x) * Math.min(1, dt * 9);
  const l = Math.max(0, q), r = Math.max(0, -q), n = Math.abs(q), o = { ...p, hy: p.hy - .13 * n, hr: (p.hr || 0) * (1 - n) + q * .35, ty: (p.ty || 0) * (1 - n) + q * .55, ny: (p.ny || 0) + q * .35, tz: -q * .22, ax: p.ax - .5 * l + .3 * r, ak: p.ak + .75 * l - .35 * r, bx: p.bx - .5 * r + .3 * l, bk: p.bk + .75 * r - .35 * l, az: p.az + .16 * r, bz: p.bz - .16 * l, lx: p.lx + .75 * l - .25 * r, le: p.le - 1.55 * l, lz: p.lz + .3 * l };
  if (free) { o.rx += .75 * r - .25 * l; o.re -= 1.55 * r; o.rz -= .3 * r; } if (body.step > 0) { const u = 1 - body.step / STEP_T, first = Math.max(0, Math.sin(u * 2 * Math.PI)), then = Math.max(0, -Math.sin(u * 2 * Math.PI)), a = body.lead > 0 ? first : then, b = body.lead > 0 ? then : first; o.ax -= a * .8; o.ak += a * 1.1; o.bx -= b * .8; o.bk += b * 1.1; } return o; }
// Which stance fits what the worm is doing
export function stance(w, fast, dt, body) { if (w.event === 'land') body.land = .55; body.land -= dt; const air = w.mode === 'air'; return w.mode === 'under' || body.land > 0 && !air || air && w.vy > 13 ? 'brace' : air && w.vy > -9 ? 'soar' : fast || air ? 'low' : 'high'; }
export const LEAN = { brace: .1, soar: -.5, low: -.4, high: -.26 };
export const newSaddle = () => mesh([[cyl(.85, 1, .16, 10), 0x6a4130, [0, 0, 0]], [tor(.9, .07, 6.28, 12), 0xe0ac4a, [0, .08, 0], [1.57, 0, 0]], [box(2.5, .1, .4), 0x6a4130, [0, -.14, .1]], [box(2.5, .1, .4), 0x6a4130, [0, -.14, -.5]]]);
export const sling = rider => { const m = new THREE.Mesh(rider.spear.geometry, rider.spear.material); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-.62, .78, 0).normalize()); m.position.set(.08, .2, -.27); rider.j.torso.add(m); return m; }; // the spear rides on the back until it is thrown
export const newReins = scene => [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 5).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xffdf9a, emissive: 0x7a5620 })); m.frustumCulled = false; scene.add(m); return m; });
const A = new THREE.Vector3(), B = new THREE.Vector3();
export function pullReins(reins, rider, w, on, busy) { if (on) { w.head.updateMatrixWorld(true); rider.root.updateMatrixWorld(true); } reins.forEach((m, i) => { m.visible = on; if (!on) return; const L = i === 0 || busy; A.set(0, -.3, 0).applyMatrix4(rider.j[L ? 'foreL' : 'foreR'].matrixWorld); B.set(i ? -1.02 : 1.02, .78, .1).applyMatrix4(w.head.matrixWorld); m.position.lerpVectors(A, B, .5); m.lookAt(B); m.scale.set(.055, .055, A.distanceTo(B)); }); }
