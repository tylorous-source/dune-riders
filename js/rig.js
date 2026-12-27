// Jointed characters and their hand-keyed poses.
import * as THREE from 'three';
import { bake, box, cyl, cone, sph, ico, tor, lathe, dome, lerp, clamp } from './geo.js';
const CH = ['hy', 'hx', 'hr', 'hz', 'tx', 'ty', 'tz', 'nx', 'ny', 'lx', 'ly', 'lz', 'le', 'rx', 'ry', 'rz', 're', 'rw', 'ax', 'az', 'ak', 'bx', 'bz', 'bk'];
export const REST = { hy: 0, lz: .16, le: -.25, rz: -.16, re: -.45, rx: .05, rw: .35, ak: .06, bk: .06 };
const J = { hips: [0, .95, 0], torso: [0, .1, 0], head: [0, .53, 0], armL: [.27, .43, 0], foreL: [0, -.3, 0], armR: [-.27, .43, 0], foreR: [0, -.3, 0], handR: [0, -.28, 0], legL: [.12, 0, 0], shinL: [0, -.46, 0], legR: [-.12, 0, 0], shinR: [0, -.46, 0] };
const PARENT = { torso: 'hips', head: 'torso', armL: 'torso', foreL: 'armL', armR: 'torso', foreR: 'armR', handR: 'foreR', legL: 'hips', shinL: 'legL', legR: 'hips', shinR: 'legR' };

// Guards of one kind share their baked shapes, so a new wave costs almost nothing.
const baked = new WeakMap(), once = p => { if (!baked.has(p)) baked.set(p, bake(p)); return baked.get(p); }, kinds = {};
export class Rig {
  constructor(parts, glow = {}, scale = 1) {
    this.root = new THREE.Group(); this.root.scale.setScalar(scale); this.mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0 }); this.gmat = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.j = {}; for (const k in J) { const g = new THREE.Group(); g.position.set(...J[k]); this.j[k] = g; (PARENT[k] ? this.j[PARENT[k]] : this.root).add(g);
      if (parts[k]) { const m = new THREE.Mesh(once(parts[k]), this.mat); m.castShadow = true; m.receiveShadow = false; g.add(m); } if (glow[k]) g.add(new THREE.Mesh(once(glow[k]), this.gmat)); }
    this.p = {}; for (const c of CH) this.p[c] = REST[c] || 0;
  }
  // Ease every joint toward a pose. Higher k is snappier.
  to(pose, k, dt) { const t = 1 - Math.exp(-k * dt), p = this.p; for (const c of CH) p[c] = lerp(p[c], pose[c] ?? REST[c] ?? 0, t); this.apply(); }
  apply() {
    const p = this.p, j = this.j; j.hips.position.y = .95 + p.hy; j.hips.rotation.set(p.hx, p.hr, p.hz); j.torso.rotation.set(p.tx, p.ty, p.tz); j.head.rotation.set(p.nx, p.ny, 0);
    j.armL.rotation.set(p.lx, p.ly, p.lz); j.foreL.rotation.x = p.le; j.armR.rotation.set(p.rx, p.ry, p.rz); j.foreR.rotation.x = p.re; j.handR.rotation.x = p.rw;
    j.legL.rotation.set(p.ax, 0, p.az); j.shinL.rotation.x = p.ak; j.legR.rotation.set(p.bx, 0, p.bz); j.shinR.rotation.x = p.bk;
  }
  flash(v, col = 0xffffff) { this.mat.emissive.set(col); this.mat.emissiveIntensity = v; }
}
export function run(ph, sp, max = 6.4) { const a = clamp(sp / max, 0, 1.25), s = Math.sin(ph), c = Math.cos(ph); return { hy: -.05 * a + Math.abs(c) * .07 * a, tx: .2 * a, ty: s * .16 * a, nx: -.14 * a, lx: s * .85 * a, lz: .16, le: -.35 - .75 * a, rx: -s * .55 * a + .1, rz: -.2, re: -.5 - .4 * a, rw: .3, ax: -s * .95 * a - .1 * a, ak: .1 + 1.25 * a * Math.max(0, c), bx: s * .95 * a - .1 * a, bk: .1 + 1.25 * a * Math.max(0, -c) }; }
export function idle(t) { const s = Math.sin(t * 1.9); return { hy: -.03 + s * .008, tx: .03 + s * .015, nx: -.03, lz: .2 + s * .02, le: -.35, rx: .05, rz: -.22, re: -.5, rw: .3, ax: -.12, ak: .2, bx: .1, bk: .14, bz: -.06, az: .06 }; }
export function guardStance(t) { const s = Math.sin(t * 2.3); return { hy: -.12 + s * .012, hr: -.35, tx: .14, ty: .15, nx: -.06, ny: .15, lx: -.7, lz: .35, le: -1.1, rx: -.55, rz: -.35, re: -1.1, rw: .55, ax: -.55, ak: .6, bx: .4, bk: .4, bz: -.1 }; }
export const POSE = {
  air: { hy: 0, tx: .1, lx: -.5, lz: .8, le: -.5, rx: -.3, rz: -.8, re: -.5, ax: -.8, ak: 1.1, bx: .25, bk: .8 },
  block: { hy: -.14, hr: .3, tx: .1, ty: .1, lx: -1.5, ly: -.5, lz: 0, le: -.7, rx: -1.35, ry: .75, rz: 0, re: -.75, rw: .1, ax: -.5, ak: .6, bx: .4, bk: .45 },
  hurt: { hy: -.08, tx: -.35, ty: .3, nx: -.35, lx: -.5, lz: .7, le: -.8, rx: .3, rz: -.7, re: -.7, ax: -.35, ak: .3, bx: .3, bk: .5 },
  stagger: { hy: -.24, tx: .65, nx: .4, lx: .2, lz: .3, le: -.4, rx: .1, rz: -.3, re: -.2, rw: .8, ax: -.75, ak: 1.05, bx: .25, bk: .9 },
  drink: { hy: -.02, tx: -.12, nx: -.4, lx: -2.1, ly: -.5, lz: .1, le: -1.5, ax: -.1, ak: .15 },
  tuck: { hy: -.5, tx: 1.1, nx: .7, lx: -1.2, le: -1.7, rx: -1.0, re: -1.6, rw: 1.2, ax: -1.9, ak: 2.1, bx: -1.7, bk: 2.1 },
  shield: { hy: -.1, hr: -.5, tx: .08, ty: .3, ny: .3, lx: -1.35, ly: -.35, lz: .55, le: -.75, rx: .1, rz: -.35, re: -1.1, rw: 1.0, ax: -.5, ak: .55, bx: .4, bk: .4 },
  shine: { hy: -.02, hr: -.5, tx: -.08, ty: .45, ny: .2, lx: -1.75, ly: -.4, lz: .5, le: -.45, rx: .1, rz: -.35, re: -1.1, rw: 1.0, ax: -.4, ak: .4, bx: .35, bk: .3 },
  sit: { hy: -.32, tx: -.06, nx: .1, lx: -.6, lz: .3, le: -.9, rx: -.6, rz: -.3, re: -.9, rw: 1.1, ax: -1.5, ak: 1.5, bx: -1.5, bk: 1.5 },
  cower: { hy: -.14, tx: .5, nx: -.35, lx: -1.5, lz: 0, le: -1.3, rx: -1.0, rz: 0, re: -1.2, rw: .2, ax: -.4, ak: .6, bx: .3, bk: .5 },
  ride: { hy: -.02, tx: .22, nx: -.1, lx: -1.0, lz: .12, le: -.55, rx: -.5, rz: -.35, re: -1.0, rw: 1.4, ax: -1.15, az: .62, ak: 1.25, bx: -1.15, bz: -.62, bk: 1.25 },
  rideFast: { hy: .1, tx: .75, nx: -.6, lx: -1.5, lz: .1, le: -.3, rx: -.9, rz: -.4, re: -.9, rw: 1.2, ax: -1.3, az: .6, ak: 1.4, bx: -1.3, bz: -.6, bk: 1.4 },
  wind: { hy: .12, tx: -.2, ty: -.5, ny: .4, lx: -1.0, lz: .3, le: -.5, rx: -2.9, rz: -.1, re: -.9, rw: 1.5, ax: -1.1, az: .62, ak: 1.2, bx: -1.1, bz: -.62, bk: 1.2 },
  hurl: { hy: .1, tx: .5, ty: .5, ny: -.4, lx: -.6, lz: .5, le: -.6, rx: -1.0, rz: .1, re: -.1, rw: 1.5, ax: -1.1, az: .62, ak: 1.2, bx: -1.1, bz: -.62, bk: 1.2 },
  dead: { hy: -.82, hx: -1.5, tx: -.05, lx: .1, lz: 1.1, le: -.2, rx: -.1, rz: -1.2, re: -.2, ax: -.15, ak: .3, az: .15, bx: .05, bk: .1, bz: -.2 },
  kneel: { hy: -.46, tx: .35, nx: .25, lx: -.5, le: -.7, rx: -.4, re: -.6, rw: 1.1, ax: -1.55, ak: 1.6, bx: .1, bk: 1.6 },
  turnValve: { hy: -.12, tx: .4, lx: -1.35, le: -.35, rx: -1.35, re: -.35, rw: 1.5, ax: -.5, ak: .5, bx: .35, bk: .4 },
};
// Attacks are [time, pose] keys. Times are fractions of the whole move.
const sideR = { hy: -.14, hr: -.35, tx: .05, ty: -1.0, ny: .8, lx: -.8, lz: .4, le: -.9, rx: -1.25, ry: -.5, rz: -.4, re: -.7, rw: .6, ax: -.3, ak: .4, bx: .35, bk: .5 };
const sideL = { hy: -.16, hr: .3, tx: .2, ty: .95, ny: -.7, lx: .5, lz: .7, le: -.7, rx: -1.3, ry: .35, rz: .1, re: -.12, rw: 1.35, ax: -.75, ak: .7, bx: .55, bk: .35 };
const up = { hy: .02, tx: -.3, ty: -.2, nx: .1, lx: -2.3, lz: -.1, le: -.9, rx: -2.75, rz: .05, re: -.9, rw: -.2, ax: -.2, ak: .3, bx: .2, bk: .3 };
const down = { hy: -.3, tx: .75, nx: -.4, lx: -.7, lz: 0, le: -.5, rx: -.85, rz: .1, re: -.1, rw: 1.35, ax: -1.05, ak: 1.05, bx: .6, bk: .5 };
const back = { hy: -.18, hr: -.7, ty: -.7, ny: 1.1, lx: -1.2, lz: .1, le: -.5, rx: .25, rz: -.3, re: -1.5, rw: 1.2, ax: -.45, ak: .7, bx: .45, bk: .5 };
const stab = { hy: -.24, hr: .3, tx: .3, ty: .55, ny: -.6, lx: .5, lz: .5, le: -.6, rx: -1.55, rz: .1, re: -.02, rw: 1.45, ax: -1.05, ak: .9, bx: .7, bk: .25 };
const leap = { hy: .1, tx: -.35, lx: -2.6, le: -.5, rx: -2.8, re: -.6, rw: -.2, ax: -1.2, ak: 1.5, bx: .2, bk: 1.4 };
const cast = { hy: 0, tx: -.2, nx: -.3, lx: -2.7, lz: .5, le: -.3, rx: -.3, rz: -.5, re: -.4, rw: .6, ax: -.2, ak: .2, bx: .15, bk: .2 };
export const MOVES = {
  slashA: [[0, sideR], [.3, sideR], [.5, sideL], [.75, sideL]], slashB: [[0, sideL], [.28, sideL], [.5, sideR], [.75, sideR]], over: [[0, up], [.36, up], [.52, down], [.8, down]],
  thrust: [[0, back], [.52, back], [.62, stab], [.85, stab]], slam: [[0, up], [.55, up], [.64, down], [.92, down]], leap: [[0, down], [.18, leap], [.62, leap], [.7, down], [.94, down]], cast: [[0, sideR], [.3, cast], [.8, cast]],
};
export function movePose(name, f) { let r = MOVES[name][0][1]; for (const [t, p] of MOVES[name]) if (f >= t) r = p; return r; }

/* ---------- costumes ---------- */
const limbs = (upA, loA, hand, th, sh, foot, w = 1) => {
  const arm = [[cyl(.082 * w, .064 * w, .32, 7), upA, [0, -.14, 0]]], fore = [[cyl(.066 * w, .05 * w, .28, 7), loA, [0, -.13, 0]], [sph(.058 * w, 6, 5), hand, [0, -.29, 0]]];
  const leg = [[cyl(.112 * w, .08 * w, .48, 7), th, [0, -.22, 0]]], shin = [[cyl(.09 * w, .062 * w, .42, 7), sh, [0, -.2, 0]], [box(.12 * w, .1, .27), foot, [0, -.44, .05]]];
  return { armL: arm, armR: arm, foreL: fore, foreR: fore, legL: leg, legR: leg, shinL: shin, shinR: shin };
};
// Each co-op player can wear a different coat and scarf.
export const LOOKS = [[0x23407a, 0x172c58, 0xf7b32b], [0x1f7a72, 0x12504e, 0xf2745f], [0xb4532f, 0x7c3323, 0x9fe0e0], [0x5b6b2f, 0x3c4720, 0xf3e6cd]];
export function heroRig(look = 0) {
  const [coat, coat2, saf] = LOOKS[look % LOOKS.length], skin = 0x9a5f3c, cream = 0xf1e3c8, hair = 0x20151a, boot = 0x6a4130, brass = 0xd9a441;
  const L = limbs(coat, cream, skin, cream, boot, 0x4c2d22);
  L.armL = [...L.armL, [sph(.115, 7, 5), coat2, [.01, 0, 0], [0, 0, 0], [1, .8, 1]]]; L.armR = [...L.armR, [lathe([[0, .1], [.09, .07], [.14, 0], [.15, -.07]], 7), brass, [-.01, .02, 0], [0, 0, -.25]]];
  L.shinL = L.shinR = [...L.shinL, [cyl(.105, .1, .07, 7), cream, [0, 0, 0]]];
  const parts = { ...L,
    hips: [[cyl(.19, .2, .16, 8), coat, [0, .06, 0], [0, 0, 0], [1, 1, .8]], [cyl(.2, .33, .4, 9), [coat2, coat], [0, -.16, -.02], [0, 0, 0], [1, 1, .85]], [cyl(.215, .215, .09, 8), saf, [0, .06, 0], [0, 0, 0], [1, 1, .82]], [box(.1, .4, .02), saf, [.11, -.15, .24], [-.18, 0, .05]], [cyl(.05, .05, .14, 6), brass, [.27, -.08, .06]]],
    torso: [[cyl(.27, .19, .48, 8), [coat2, coat], [0, .24, 0], [0, 0, 0], [1, 1, .68]], [box(.07, .62, .02), cream, [0, .24, .178], [-.06, 0, .72]], [tor(.15, .07, 6.28, 9), saf, [0, .5, .01], [1.35, 0, 0], [1.1, 1, 1.15]], [sph(.12, 7, 5), saf, [.06, .47, .13], [0, 0, 0], [1.1, .8, .7]], [box(.2, .24, .1), boot, [0, .22, -.19]], [cyl(.05, .05, .26, 6), cream, [0, .37, -.21], [0, 0, 1.57]]],
    head: [[cyl(.06, .07, .12, 6), skin, [0, .04, 0]], [sph(.155, 9, 7), skin, [0, .2, 0], [0, 0, 0], [.92, 1.08, .98]], [box(.13, .08, .1), skin, [0, .1, .06]], [cone(.026, .075, 4), 0x8a5233, [0, .19, .155], [-.25, 0, 0]], [box(.036, .03, .015), 0x120c10, [.055, .215, .143]], [box(.036, .03, .015), 0x120c10, [-.055, .215, .143]], [box(.06, .014, .02), hair, [.057, .25, .143], [0, 0, -.1]], [box(.06, .014, .02), hair, [-.057, .25, .143], [0, 0, .1]],
      [sph(.168, 8, 6), hair, [0, .245, -.03], [-.35, 0, 0], [1, .92, 1]], ...[[.09, .36, .06], [-.05, .38, .08], [.0, .4, -.02], [.12, .33, -.06], [-.12, .34, -.03], [-.02, .33, -.14], [.08, .24, -.14], [-.09, .23, -.14]].map((p, i) => [ico(.07 + (i % 3) * .01), hair, p, [i, i * 2, 0]]), [box(.02, .07, .03), saf, [-.15, .2, .02]]],
  };
  const rig = new Rig(parts, { hips: [[cyl(.036, .036, .09, 6), 0xffe08a, [.27, -.08, .06], [0, 0, 0], 1.25]] }, 1);
  rig.spear = new THREE.Mesh(bake([[cyl(.025, .025, 1.9, 5), boot, [0, 0, .1], [1.57, 0, 0]], [cone(.09, .5, 4), [0x7ff5ea, 0xf6ffff], [0, 0, 1.25], [1.57, 0, 0], [1, 1, .5]]]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a8f9c, emissiveIntensity: .5 })); rig.j.handR.add(rig.spear); return rig;
}
