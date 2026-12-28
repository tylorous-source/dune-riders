// Worms: a head that steers, and a body that follows the exact path the head took,
// up over dunes, down under the sand and through the air.
import * as THREE from 'three';
import { bake, box, cyl, cone, sph, ico, tor, lathe, clamp, lerp, angDiff, solidMat, glowMat } from './geo.js';
import { scene, terrain, duneAt, rocks, R, LANDS, land, edgeSlope } from './world.js';
import { dust, burst, haze } from './fx.js';
import { look } from './trails.js';
import { sfx } from './audio.js';
import { real, shape, picture } from './real.js';
import { gfx, erupt, plough, pour, boil } from './sand.js';
const MAX = 460, STEP = .3, W = 0xffffff, G1 = 0xb8b0b4;
// One body ring: a heavy barrel under a flared collar of armour, rough with spikes and caked in sand.
// The plates overlap like roof tiles: each has a raised spine and a point that lifts off the skin at the back.
function scale(w, l, up) { const g = new THREE.BufferGeometry(), a = [-w, -.05, l * .5], b = [w, -.05, l * .5], c = [-w * 1.12, .03, -l * .18], d = [w * 1.12, .03, -l * .18], e = [0, .03, l * .5], f = [0, up, -l * .15], t = [0, up * .75, -l * .52], u = [0, -.12, -l * .25];
  g.setAttribute('position', new THREE.Float32BufferAttribute([a, e, c, e, f, c, e, b, f, b, d, f, c, f, t, f, d, t, c, t, u, t, d, u].flat(), 3)); return g; }
function ringShape(full) { const plate = [], R = full ? gfx.pocket ? 22 : 30 : 16;
  for (let i = 0; i < 9; i++) { const a = (i - 4) * .47, x = Math.sin(a), y = Math.cos(a), big = i % 2 ? 1 : .76; plate.push([scale(.3, 1.16, .11 * big), [G1, W], [x * 1.1, y * 1.05, .02], [.16 * y, 0, -a]]); plate.push([cone(.13 * big, .6 * big, full ? 7 : 5), [0x9a8f88, W], [x * 1.24, y * 1.18, -.44], [-1.05 * y, 0, -a - .15 * x]]); }
  if (full) for (let i = 0; i < 10; i++) { const a = (i - 4.5) * .47, x = Math.sin(a), y = Math.cos(a), b = (i % 3 + 2) / 4; plate.push([scale(.19, .62, .1), [0xa89c98, 0xf4ece6], [x * 1.13, y * 1.08, .3], [.1 * y, 0, -a]], [cone(.055, .34 * b, 5), [0x8f8580, W], [x * 1.24, y * 1.18, .02], [-.9 * y, 0, -a - .15 * x]], [cone(.045, .28 * b, 5), [0x8f8580, W], [Math.sin(a + .16) * 1.25, Math.cos(a + .16) * 1.19, -.5], [-1.1 * y, 0, -a - .15 * x]]); } // young scales and thorns between the big ones
  const barrel = [[cyl(1.02, .94, 1.2, R), [0x8f8580, 0xd8ccc4], [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1, .94]], [cyl(1.0, 1.2, .5, R), W, [0, 0, -.3], [Math.PI / 2, 0, 0], [1, 1, .95]], [cyl(1.2, 1.04, .16, R), 0x9a8f88, [0, 0, -.62], [Math.PI / 2, 0, 0], [1, 1, .95]], [sph(.99, full ? 20 : 12, full ? 10 : 7), 0x6f625e, [0, 0, -.62], [Math.PI / 2, 0, 0], [1, .8, .95]]], G = bake([...barrel, ...plate], full ? .035 : .06);
  // Round the barrel off: its sides are shaded smooth, the plates and spikes stay crisp
  const p = G.attributes.position, n = G.attributes.normal, end = barrel.reduce((s, b) => s + b[0].index.count, 0); for (let i = 0; i < end; i++) { const x = p.getX(i), y = p.getY(i), q = Math.hypot(x, y), z = n.getZ(i); if (q < .1 || Math.abs(z) > .8) continue; const k = Math.sqrt(1 - z * z) / q; n.setXYZ(i, x * k, y * k, z); } return G; }
const ringG = [ringShape(false), null];
// Living skin, worked out by the graphics card: folds round the body, blotches, a paler belly, dust on the back, dark seams and a lit edge
const NOISE = `
#ifdef HIDE
uniform sampler2D hn,hc;
#endif
float sbump=0.,ssand=0.;vec2 hb=vec2(0.);`;
const skins = new Set(); // every worm material, so the graphics mode can change while she lives
const mode = m => { m.defines = { ...m.defines }; delete m.defines.HIDE; delete m.defines.FINE; if (real.on) { m.defines.HIDE = 1; if (gfx.full) m.defines.FINE = 1; } };
function skin(m) { mode(m); skins.add(m); m.onBeforeCompile = s => { s.uniforms.s_dust = look.dustc; s.uniforms.s_t = look.t; s.uniforms.hn = picture('rock-n'); s.uniforms.hc = picture('rock-c');
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 sp,sz,sy;varying float si;').replace('#include <begin_vertex>', `#include <begin_vertex>
sp=position;si=0.;mat3 sm=mat3(modelViewMatrix);
#ifdef USE_INSTANCING
sm=sm*mat3(instanceMatrix);si=float(gl_InstanceID);
#endif
sz=sm*vec3(0.,0.,1.);sy=mat3(viewMatrix)*vec3(0.,1.,0.);`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 sp,sz,sy;varying float si;uniform vec3 s_dust;uniform float s_t;' + NOISE)
    .replace('#include <color_fragment>', `#include <color_fragment>
float sa=atan(sp.x,sp.y);float sn=1.-smoothstep(14.,48.,length(vViewPosition));float sq=sp.y/max(.3,length(sp.xy));
float blot=sin(sa*5.+sin(sp.z*4.)*1.4)*sin(sp.z*5.+sa*3.);diffuseColor.rgb*=1.+.11*blot;
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.25+vec3(.07,.05,.035),smoothstep(.15,-.75,sq));
diffuseColor.rgb*=1.-.42*smoothstep(.22,.62,sp.z)*step(length(sp.xy),1.1);
#ifdef HIDE
{float lum=dot(diffuseColor.rgb,vec3(.3,.5,.2));diffuseColor.rgb=mix(vec3(lum)*vec3(1.06,1.,.9),diffuseColor.rgb,.74);vec2 hu=vec2(sa*.955,sp.z*.42+si*.37);vec3 c=texture2D(hc,hu).rgb;hb=(texture2D(hn,hu).rg*2.-1.)*sn;float g=c.r;
#ifdef FINE
vec2 h2=vec2(sa*2.865+.3,sp.z*1.35+si*.61);vec3 c2=texture2D(hc,h2).rgb;hb+=(texture2D(hn,h2).rg*2.-1.)*.55*sn;g=c.r*.6+c2.r*.4;c.g*=mix(1.,c2.g,.6*sn);
#endif
diffuseColor.rgb*=(.5+.95*g)*mix(1.,c.g,.85);sbump=g*sn;
float run=texture2D(hc,vec2(sa*.8+si*.3,sq*.22+s_t*.13)).b;ssand=smoothstep(.5,.8,run)*smoothstep(-.35,.15,sq)*(1.-smoothstep(.75,1.,sq))*.6;}
#endif`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
float fold=cos(sp.z*19.+1.3*sin(sa*4.)+.7*sin(sa*9.));
#ifndef HIDE
normal=normalize(normal+normalize(sz)*fold*.24*sn);
#endif

float sup=smoothstep(.55,.98,dot(normal,normalize(sy)));
#ifdef HIDE
{vec3 ax=normalize(sz),ta=normalize(cross(ax,normal)+vec3(1e-5));normal=normalize(normal+(ta*hb.x+ax*hb.y)*.5);}
sup=clamp(sup*(.45+.9*sbump)+ssand*1.5,0.,1.8);
#endif
diffuseColor.rgb=mix(diffuseColor.rgb,s_dust*.8,.26*sup*(.6+.4*blot));`)
    .replace('#include <opaque_fragment>', `#if NUM_DIR_LIGHTS>0
{vec3 h=normalize(directionalLights[0].direction+normalize(vViewPosition));outgoingLight+=directionalLights[0].color*(diffuseColor.rgb*.6+.05)*pow(max(dot(normal,h),0.),22.)*.22*(1.-.7*min(1.,sup));} // hard shell catches the sun
#endif
outgoingLight+=diffuseColor.rgb*pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),3.)*.5;
#include <opaque_fragment>`); }; return m; }
const rings = new THREE.InstancedMesh(ringG[0], skin(new THREE.MeshLambertMaterial({ vertexColors: true })), MAX), seams = new THREE.InstancedMesh(new THREE.TorusGeometry(.98, .07, 4, 12), new THREE.MeshBasicMaterial(), MAX); rings.castShadow = rings.receiveShadow = true;
// Lava worms: jagged glowing cracks over every ring
const crackG = bake([...Array(7)].flatMap((_, k) => { let a = k / 7 * 6.283 + .3, z = -.55; return [0, 1, 2, 3].map(i => { const da = (i % 2 ? -1 : 1) * (.16 + .07 * ((k * 3 + i) % 3)), dz = .26 + .05 * ((k + i) % 3), r = 1.2 - Math.max(0, z + .4) * .16, g = box(.09 + .05 * ((k + i) % 2), .1, Math.hypot(da * r, dz) + .04).rotateY(Math.atan2(da * r, dz)).translate(0, r, z + dz / 2).rotateZ(-a - da / 2); a += da; z += dz; return [g, W]; }); }), 0);
const cracks = new THREE.InstancedMesh(crackG, new THREE.MeshBasicMaterial(), 160); let ck = 0;
for (const m of [rings, seams, cracks]) { m.frustumCulled = false; for (let i = 0; i < m.count; i++) m.setColorAt(i, new THREE.Color(1, 1, 1)); scene.add(m); }
const blisterG = new THREE.IcosahedronGeometry(1, 1), blisters = new THREE.InstancedMesh(blisterG, new THREE.MeshBasicMaterial({ color: 0xff6a4a }), 10); blisters.frustumCulled = false; scene.add(blisters);

export const LOOK = { // a, b: armour. face: skull. glow: throat and the seams between rings
  tansy: { a: 0xc08a58, b: 0x9a6843, face: 0xb07a4c, horn: 0xf6e6c6, glow: 0x3fe0d0 }, // the hero's mount
  azure: { a: 0x5b93b5, b: 0x3f6c8e, face: 0x4d80a2, horn: 0xf3f0e2, glow: 0xffd45e }, jade: { a: 0x62a57c, b: 0x427a5b, face: 0x50906a, horn: 0xf6ecd0, glow: 0xfff3b0 }, plum: { a: 0xa870b8, b: 0x7a4c8e, face: 0x8f5ca0, horn: 0xfbe6f0, glow: 0xff9ae0 }, // friends' mounts
  rose: { a: 0xd8708e, b: 0xa24a6a, face: 0xc05c7a, horn: 0xffeedd, glow: 0xffe06a }, teal: { a: 0x3f9c9a, b: 0x2a6e70, face: 0x348684, horn: 0xffe9c8, glow: 0xffa04a }, ochre: { a: 0xd9a03c, b: 0xa26f26, face: 0xc08a32, horn: 0x4a3020, glow: 0x7fe0ff }, slate: { a: 0x7f8796, b: 0x565d6c, face: 0x6b7382, horn: 0xffffff, glow: 0xc58cff }, // more riders in the arena
  night: { a: 0x34509a, b: 0x22346c, face: 0x2b4384, horn: 0xe6f2ff, glow: 0x6fe3ff }, coral: { a: 0xe4685c, b: 0xb8434e, face: 0xd2574f, horn: 0xfff0dc, glow: 0xffd98a }, mint: { a: 0x8fdcba, b: 0x5fb091, face: 0x78c8a6, horn: 0xffffff, glow: 0xff8fc8 }, ghost: { a: 0xeef4fa, b: 0xb9c8d8, face: 0xdbe6f0, horn: 0x5a6a8a, glow: 0x7fd0ff }, gold: { a: 0xf2b632, b: 0xb97a1c, face: 0xdc9c28, horn: 0xfff6d8, glow: 0xff5a4a },
  lava: { a: 0x2b2529, b: 0x1b1619, face: 0x241d21, horn: 0x4a3a38, glow: 0xff5a14, cracks: true }, // from the shop
  wanderer: { a: 0xc9b48c, b: 0x8f7a5c, face: 0xa89272, horn: 0xf6ecd2, glow: 0x9ff0c4 }, // the giant that passes through
  // earned, never sold
  rbronze: { a: 0xb8703a, b: 0x5e3a26, face: 0x8e5530, horn: 0xf2cf9a, glow: 0xffa04a }, rsilver: { a: 0xd4dce6, b: 0x68788e, face: 0xa8b4c4, horn: 0xffffff, glow: 0x9fd0ff }, rgold: { a: 0xffcf4a, b: 0x5a3410, face: 0xd89a2a, horn: 0xfff2c0, glow: 0xffe27a }, rplatinum: { a: 0xdff3ee, b: 0x3f9a98, face: 0xa4d6cf, horn: 0xffffff, glow: 0x5cffe0 }, rdiamond: { a: 0xa8e4ff, b: 0x3c5ce0, face: 0x78b0f8, horn: 0xffffff, glow: 0xffffff }, rlegend: { a: 0x2a1746, b: 0x120a22, face: 0x221238, horn: 0xffd45e, glow: 0xb45cff, cracks: true }, // one for each rank
  moonbone: { a: 0xeadfc6, b: 0x8f80a4, face: 0xcdbfb8, horn: 0x33284a, glow: 0xb79cff }, glasswing: { a: 0x55c4e6, b: 0x7458ea, face: 0x6596f0, horn: 0xffffff, glow: 0xff5ac8 }, crown: { a: 0x7a141c, b: 0x2c0b10, face: 0x541019, horn: 0xffc23a, glow: 0xffc83a, cracks: true }, champion: { a: 0x1f936c, b: 0xdba52c, face: 0x1a7859, horn: 0xffeaa8, glow: 0xffffff },
  brine: { a: 0x4a4350, b: 0x332d3b, face: 0x3d3644, horn: 0xe8d9cf, glow: 0xff5a2c }, rust: { a: 0x8a3a30, b: 0x5f2527, face: 0x742e2a, horn: 0xffdfb0, glow: 0xffb52e }, moss: { a: 0xa79f86, b: 0x7d765f, face: 0x918a70, horn: 0x2e2a26, glow: 0xa6f03c },
  shard: { a: 0x6f86d8, b: 0x4a5cb0, face: 0x5a6cc4, horn: 0xeaf4ff, glow: 0xff8fd8 }, salt: { a: 0xf2f4ff, b: 0xaeb6da, face: 0xd4daf2, horn: 0x5a6cc0, glow: 0x59d8ff },
  cinder: { a: 0x8a2f22, b: 0x4a1c1a, face: 0x6a2620, horn: 0xffc27a, glow: 0xffa030 }, slag: { a: 0x4d4348, b: 0x2f272b, face: 0x3c3338, horn: 0xb9a49a, glow: 0xff3c1c },
  hollow: { a: 0xe4dde0, b: 0xb2a6b4, face: 0xd2c8cf, horn: 0x3a2450, glow: 0xb45cff, boss: [0x6a4a8a, 0xe9d6ff] }, // the bosses
  widow: { a: 0x9fc8ff, b: 0x6f8ce8, face: 0x86a8f4, horn: 0xffffff, glow: 0xff5ac8, boss: [0x7a8cf0, 0xffffff] }, maw: { a: 0x3a2a2c, b: 0x231a1d, face: 0x2e2224, horn: 0xffb04a, glow: 0xff6a14, boss: [0x5a2018, 0xffa030], cracks: true },
};
// No eyes and no face: a plough of bone for splitting dunes, over jaws that tear open sideways.
// The real-looking head: shapes from Blender, coloured for each worm and joined into three pieces that move like the simple ones
const pale = new THREE.Color(0x7d6a50), flesh = 0x70392f; function join(parts) { let n = 0, f = 0; for (const [k] of parts) { const g = shape(k); n += g.attributes.position.count; f += g.index.count; } const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), I = new Uint16Array(f); let o = 0, q = 0; for (const [k, col] of parts) { const { position: p, normal: m, color: c } = shape(k).attributes, x = shape(k).index.array; P.set(p.array, o * 3); for (let i = 0; i < p.count; i++) { const a = c.getX(i); for (let j = 0; j < 3; j++) N[(o + i) * 3 + j] = m.array[i * 3 + j] / 127; C[(o + i) * 3] = col.r * a; C[(o + i) * 3 + 1] = col.g * a; C[(o + i) * 3 + 2] = col.b * a; } for (let i = 0; i < x.length; i++) I[q++] = x[i] + o; o += p.count; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g; }
function headReal(L) { const g = new THREE.Group(), H = h => new THREE.Color(h), horn = H(L.horn).lerp(pale, .5), hide = H(L.a).lerp(H(L.face), .5), mat = skin(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0, side: THREE.DoubleSide })), m = new THREE.Mesh(join([['whead', hide], ['whorn', horn], ...(L.boss ? [['wcrest', H(L.boss[1]).lerp(H(L.boss[0]), .5)]] : [])]), mat); m.castShadow = m.receiveShadow = true; g.add(m);
  g.jaws = [-1, 1].map(s => { const n = s > 0 ? 1 : 0, j = new THREE.Mesh(join([['wjaw' + n, H(L.b).lerp(H(L.face), .5)], ['wlip' + n, H(flesh)], ['wfang' + n, horn]]), mat); j.position.set(s * .92, 0, .1); j.castShadow = j.receiveShadow = true; g.add(j); j.s = s; return j; });
  g.add(new THREE.Mesh(bake([[new THREE.CircleGeometry(.72, 16), 0x1d0a0c, [0, 0, .02]], [sph(.34, 12, 8), L.glow, [0, 0, -.02], [0, 0, 0], [1, 1, .5]]], 0), new THREE.MeshBasicMaterial({ vertexColors: true }))); g.mat = mat; scene.add(g); return g; }
function headMesh(L) { if (real.on) return headReal(L);
  const g = new THREE.Group(), lip = 0x5a1f2c, dark = 0x2a0f18, sand = 0xe8caa0, up = [[cyl(1.02, 1.26, .9, 10), [L.a, L.face], [0, 0, -.45], [Math.PI / 2, 0, 0], [1, 1, .95]], [cyl(1.27, 1.1, .2, 10), L.b, [0, 0, -.95], [Math.PI / 2, 0, 0], [1, 1, .95]], [cyl(.86, 1, .3, 10), lip, [0, 0, .12], [Math.PI / 2, 0, 0]],
    [cone(.62, 2.5, 4), [L.face, L.horn], [0, 1.02, .8], [1.36, 0, 0], [1.25, 1, .5]], [cone(.42, 1.7, 4), [L.b, L.horn], [0, -.98, .62], [1.78, 0, 0], [1.4, 1, .5]], [box(.9, .16, 1.3), sand, [0, 1.2, -.25], [.12, 0, 0]]];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) up.push([cone(.17, 1.25 - i * .16, 4), [L.b, L.horn], [s * (.5 + i * .24), 1.12 - i * .34, -.35], [-.95, 0, -s * (.35 + i * .34)]]); // swept-back spines
  for (let k = 0; k < 2; k++) for (let i = 0; i < 11; i++) { const a = (i + k * .5) / 11 * 6.283, r = .8 - k * .24; up.push([cone(.075, .5, 4), L.horn, [Math.sin(a) * r, Math.cos(a) * r, .4 - k * .22], [1.57 + Math.cos(a) * .55, 0, -Math.sin(a) * .0 + Math.sin(a) * .55]]); }
  if (L.boss) for (let i = 0; i < 9; i++) { const a = (i - 4) * .36; up.push([cone(.2, 2 - Math.abs(i - 4) * .22, 5), L.boss, [Math.sin(a) * 1.15, .55 + Math.cos(a) * .8, -.9], [-.75, 0, -a]]); }
  const mat = skin(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0, side: THREE.DoubleSide })), m = new THREE.Mesh(bake(up, .09), mat); g.add(m); m.castShadow = true;
  g.jaws = [-1, 1].map(s => { const P = [], off = [-s * .92, 0, -.1], at = (x, y, z) => [x + off[0], y + off[1], z + off[2]]; P.push([new THREE.SphereGeometry(1, 7, 7, s > 0 ? Math.PI : Math.PI / 2 - Math.PI / 2, Math.PI / 2).rotateY(s > 0 ? 0 : 0), [L.b, L.face], at(0, 0, .1), [0, 0, 0], [1.06, .98, 2.15]], [new THREE.SphereGeometry(.93, 7, 7, s > 0 ? Math.PI : 0, Math.PI / 2), lip, at(0, 0, .1), [0, 0, 0], [1.02, .95, 2.1]]);
    for (let i = 0; i < 9; i++) { const a = (i - 4 + (s > 0 ? .25 : -.25)) * .33, y = Math.sin(a) * .95, z = .1 + Math.cos(a) * 2.08, big = 1 - Math.abs(i - 4) * .09; P.push([cone(.1, .72 * big, 4), L.horn, at(s * .02, y, z - .1), [0, .35 * s, s * Math.PI / 2 ]]); } // hooks that lock together
    P.push([cone(.2, 1.35, 5), [L.b, L.horn], at(s * .5, .28, 2.25), [1.57, 0, s * .62]], [cone(.17, 1.05, 5), [L.b, L.horn], at(s * .5, -.32, 2.15), [1.57, 0, s * .62]]); // mandible tips
    for (let i = 0; i < 3; i++) P.push([box(.16, 1.1 - i * .22, .62), i % 2 ? L.a : L.b, at(s * [1.13, 1.05, .88][i], 0, .45 + i * .55), [0, -s * (.12 + i * .24), 0]], [cone(.11, .5, 4), L.horn, at(s * [1.24, 1.16, .98][i], .3, .3 + i * .55), [-1, 0, -s * 1.1]]);
    const j = new THREE.Mesh(bake(P, .09), mat); j.position.set(s * .92, 0, .1); j.castShadow = true; g.add(j); j.s = s; return j; });
  const vein = []; if (L.cracks) for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + .2, d = k % 2 ? .3 : -.3; for (const [q, z, t] of [[0, -.75, d], [d * .55, -.35, -d], [0, .0, d]]) vein.push([box(.09, .1, .5).rotateY(t).translate(0, 1.2 - (z + .75) * .2, z).rotateZ(-a - q), 0xff7a1e]); }
  g.add(new THREE.Mesh(bake([...vein, [new THREE.CircleGeometry(.62, 10), dark, [0, 0, .3]], [sph(.5, 8, 6), L.glow, [0, 0, .05], [0, 0, 0], [1, 1, .7]], [tor(.7, .06, 6.28, 12), L.glow, [0, 0, .3]]]), new THREE.MeshBasicMaterial({ vertexColors: true }))); g.mat = mat; scene.add(g); return g;
}
const V = new THREE.Vector3(), U = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color(), L4 = new THREE.Matrix4();
// A column of sand thrown up where a worm breaks the surface
const eruption = (x, y, z, r, up, vx, vz) => { erupt(x, y, z, r, up, vx, vz); for (let i = 0; i < 4; i++) haze(x + (Math.random() - .5) * r * 3, y + r, z + (Math.random() - .5) * r * 3, Math.random() * 4, 3 + Math.random() * 7, Math.random() * 2, r * 3, 2.4, .3); };
const embers = (w, dt) => { if (Math.random() < dt * 9) { const s = w.seg[Math.floor(Math.random() * w.seg.length)]; if (s) burst(s.x, s.y + w.r, s.z, 1, [0xff7a1e, 0xffc04a], { sp: 1.5, up: 4, s: .13, l: 1.2, g: -1, spread: w.r }); } };
export class Worm {
  constructor(look, x, z, yaw, n, r) { this.look = LOOK[look]; this.name = look; this.head = headMesh(this.look); this.p = new THREE.Vector3(x, 0, z); this.yaw = yaw; this.n = n; this.r = r; this.vy = 0; this.off = 0; this.mode = 'ground'; this.sp = 0; this.jaw = 0; this.fl = 0; this.path = []; this.seg = []; this.ph = Math.random() * 9; this.hitCd = 0; this.roll = 0; this.shown = n; this.p.y = terrain(x, z) + r * .55; for (let i = 0; i < 720; i++) { const px = x - Math.sin(yaw) * i * STEP, pz = z - Math.cos(yaw) * i * STEP; this.path.push([px, terrain(px, pz) + r * .55, pz]); } this.lay(); }
  get gap() { return this.r * 1.32; }
  // turn is -1..1, speed in metres a second, under says whether it wants to be beneath the sand
  move(dt, turn, rate, speed, under, leap = 21) {
    this.roll += (turn - this.roll) * Math.min(1, dt * 6); this.yaw += turn * rate * dt; this.sp += (speed - this.sp) * Math.min(1, dt * 3.2); const p = this.p, was = p.y - terrain(p.x, p.z);
    const f = this.mode === 'air' ? Math.max(.85, Math.cos(this.pitch || 0)) : 1; const way = this.way = LANDS[land].slip && this.mode === 'ground' ? (this.way ?? this.yaw) + angDiff(this.way ?? this.yaw, this.yaw) * (1 - Math.exp(-2.6 * dt)) : this.yaw; // on ice she slides wide in a turn
    p.x += Math.sin(way) * this.sp * f * dt; p.z += Math.cos(way) * this.sp * f * dt;
    // Climbing the edge: the steeper it gets the less she gains, and near the top the sand carries her back down
    let d = Math.hypot(p.x, p.z); const tilt = edgeSlope(d); if (tilt > 0) { const out = (Math.sin(way) * p.x + Math.cos(way) * p.z) / d * this.sp * f * dt, back = (this.mode === 'air' ? 0 : Math.max(0, out) * Math.min(1, tilt / 1.35) + dt * 9 * Math.max(0, tilt - .55)); p.x -= p.x / d * back; p.z -= p.z / d * back; d -= back; if (back > dt * 2 && this.mode === 'ground' && Math.random() < dt * 14) dust(p.x, terrain(p.x, p.z), p.z, 3); }
    const end = land === 3 ? R - 2 : R + 9; if (d > end) { p.x *= end / d; p.z *= end / d; }
    if (this.mode !== 'under') for (const [x, z, r] of rocks) { const dx = p.x - x, dz = p.z - z, q = Math.hypot(dx, dz), m = r + this.r * .8; if (q < m && p.y < terrain(x, z) + r * 2) { p.x = x + dx / q * m; p.z = z + dz / q * m; this.bump = true; } }
    const g = terrain(p.x, p.z), dune = duneAt(p.x, p.z), rest = g - (this.pierce ? dune : 0) + this.r * .55, deep = g - this.r * 2.3; this.event = null;
    if (this.mode === 'air') { this.vy -= 26 * dt; p.y += this.vy * dt; if (p.y <= rest && this.vy < 0) { this.event = 'land'; this.mode = under ? 'under' : 'ground'; } }
    else if (this.mode === 'under') { p.y += (deep - p.y) * Math.min(1, dt * (this.sink || 5)); if (!under) { this.mode = 'air'; this.vy = leap; this.event = 'leap'; p.y = Math.max(p.y, g - this.r * 1.2); } }
    else { if (this.drill && !this.pierce && dune > .4 && dune < 3.5 && dune > (this.dune || 0)) { this.pierce = true; this.deepest = 0; } if (this.pierce) { this.deepest = Math.max(this.deepest, dune); if (dune < .6 && this.deepest > 2 || dune < .05) { this.pierce = false; if (this.deepest > 3 && this.bold) { this.mode = 'air'; this.vy = 13; this.event = 'leap'; } } }
      p.y += (rest - p.y) * Math.min(1, dt * 14); if (under) { this.mode = 'under'; this.event = 'dive'; } }
    this.dune = dune; if (this.mode !== 'ground') this.pierce = false; if (this.look.cracks) embers(this, dt); this.trail(dt, was);
  }
  // Leave the path the body follows, and throw up sand where it breaks the surface
  trail(dt, was) { const p = this.p, g = terrain(p.x, p.z);
    const now = p.y - g; if (now > -3 && this.mode !== 'air' && Math.random() < this.sp * dt * .16) { const s = this.seg[Math.floor(Math.random() * Math.min(8, this.seg.length))] || p; haze(s.x, terrain(s.x, s.z) + 1, s.z, 2.5, 1 + Math.random() * 2, 1, this.r * 2.2, 2.2, .26); } if ((was > 0) !== (now > 0) ) (was > 0) !== (now > 0) ? eruption(p.x, g, p.z, this.r, now > 0 ? 1 : .6, Math.sin(this.yaw) * this.sp, Math.cos(this.yaw) * this.sp) : 0; boil(this, dt); if (this.mode === 'ground' && Math.abs(now) < this.r * 2) plough(this, dt); if ((this.mode === 'under' || now < -1) && Math.random() < dt * 26) dust(p.x, g, p.z, 4); if (this.mode === 'air') pour(this, dt);
    const l = this.path[0], q = Math.hypot(p.x - l[0], p.y - l[1], p.z - l[2]); if (q > STEP) { const k = Math.floor(q / STEP); for (let i = 1; i <= k; i++) { const t = i * STEP / q; this.path.unshift([lerp(l[0], p.x, t), lerp(l[1], p.y, t), lerp(l[2], p.z, t)]); } this.path.length = Math.min(this.path.length, 720); } this.lay(); this.ph += this.sp * dt * .55; this.hitCd -= dt; this.fl = Math.max(0, this.fl - dt * 5);
  }
  // A worm run by another player's page: glide to where that page last said it was, guessing ahead a little
  aimFor(x, y, z, yaw, sp, vy, mode) { this.to ||= new THREE.Vector3(); this.to.set(x, y, z); this.tyaw = yaw; this.tsp = sp; this.tvy = vy; this.tmode = mode; if (this.p.distanceTo(this.to) > 26) { this.p.copy(this.to); this.yaw = yaw; this.path.forEach((q, i) => { q[0] = x - Math.sin(yaw) * i * STEP; q[1] = y; q[2] = z - Math.cos(yaw) * i * STEP; }); } }
  drag(dt) { this.event = null; if (!this.to) return; const p = this.p, was = p.y - terrain(p.x, p.z), y = p.y, k = 1 - Math.exp(-11 * dt), to = this.to; to.x += Math.sin(this.tyaw) * this.tsp * dt; to.z += Math.cos(this.tyaw) * this.tsp * dt; if (this.tmode === 'air') { this.tvy -= 26 * dt; to.y = Math.max(terrain(to.x, to.z), to.y + this.tvy * dt); } const turn = angDiff(this.yaw, this.tyaw); this.roll += (clamp(turn * 9, -1, 1) - this.roll) * Math.min(1, dt * 6); this.yaw += turn * k; p.lerp(to, k); this.sp += (this.tsp - this.sp) * k; this.vy = lerp(this.vy, (p.y - y) / dt, .35);
    const m = this.tmode; if (m !== this.mode) { this.event = m === 'air' ? 'leap' : this.mode === 'air' ? 'land' : m === 'under' ? 'dive' : null; this.mode = m; } if (this.look.cracks) embers(this, dt); this.trail(dt, was); }
  at(d, out) { const o = Math.hypot(this.p.x - this.path[0][0], this.p.y - this.path[0][1], this.p.z - this.path[0][2]), k = Math.max(0, d - o) / STEP, i = Math.min(this.path.length - 2, Math.floor(k)), t = Math.min(1, k - i), a = this.path[i], b = this.path[i + 1]; return out.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)); }
  lay() { const n = Math.ceil(this.n); while (this.seg.length < n) this.seg.push(new THREE.Vector3()); this.seg.length = n; for (let i = 0; i < n; i++) { const s = this.at((i + 1.05) * this.gap, this.seg[i]), w = Math.sin(this.ph - i * .55) * this.r * .22 * Math.min(1, i / 4), a = this.seg[Math.max(0, i - 1)]; const dx = s.x - (i ? a.x : this.p.x), dz = s.z - (i ? a.z : this.p.z), q = Math.hypot(dx, dz) || 1; s.x += dz / q * w; s.z -= dx / q * w; } }
  size(i) { const n = this.seg.length, t = (n - i) / Math.min(n, 9); return this.r * Math.min(1, .28 + t * .8) * (this.weak?.get(i) > 0 ? 1.08 : 1); }
  draw(k, eye) { const h = this.head, a = this.seg[0]; V.subVectors(this.p, a).normalize(); L4.lookAt(V, S.set(0, 0, 0), UP); h.quaternion.setFromRotationMatrix(L4); h.rotateZ(-this.roll * .22); this.pitch = Math.asin(clamp(V.y, -1, 1)); h.position.copy(this.p); h.scale.setScalar(this.r); for (const j of h.jaws) j.rotation.y = j.s * (.05 + .05 * Math.sin(this.ph * .9) + this.jaw * .85); h.mat.emissive.set(this.flc || 0xffffff); h.mat.emissiveIntensity = this.fl * .6; h.visible = !eye || this.p.distanceTo(eye) < 210;
    for (let i = 0; i < this.seg.length && k < MAX; i++) { const s = this.seg[i], b = i ? this.seg[i - 1] : this.p, r = this.size(i) * (1 + .04 * Math.sin(this.ph * 1.5 - i * .85)); L4.lookAt(b, s, UP); Q.setFromRotationMatrix(L4); M.compose(s, Q, S.set(r, r, this.r * 1.02)); rings.setMatrixAt(k, M); C.set((i >> 1) % 2 ? this.look.b : this.look.a); if (this.fl > 0 && Math.abs(i - (this.fi ?? 0)) < 3) C.lerp(U2.set(this.flc || 0xffffff), this.fl * .8); if (this.buff) C.lerp(U2.set(this.buff), .35 + .2 * Math.sin(this.ph * 2 - i * .8)); rings.setColorAt(k, C); const rs = r * (real.on ? .875 : 1); L4.makeRotationFromQuaternion(Q); V2.set(0, 0, -this.r * .7).applyQuaternion(Q).add(s); M.compose(V2, Q, S.set(rs, rs, rs)); seams.setMatrixAt(k, M); C.set(this.buff || this.look.glow).multiplyScalar((real.on ? .5 : 1) * (.75 + .35 * Math.sin(this.ph * 1.6 - i * .7))); seams.setColorAt(k, C); if (this.look.cracks && ck < 160) { M.compose(s, Q, S.set(r, r, this.r * 1.02)); cracks.setMatrixAt(ck, M); const h = .5 + .5 * Math.sin(this.ph * 1.3 - i * .9); C.setRGB(1, .2 + h * .45, .02 + h * .12); cracks.setColorAt(ck++, C); } k++; } return k; }
  // Nearest body part to a point: -1 is the head
  near(p, pad = 0) { let best = null, bd = 1e9; const d0 = this.p.distanceTo(p) - this.r * 1.6 - pad; if (d0 < 0) { best = -1; bd = d0; } for (let i = 0; i < this.seg.length; i++) { const d = this.seg[i].distanceTo(p) - this.size(i) * 1.05 - pad; if (d < 0 && d < bd) { bd = d; best = i; } } return best; }
  wear(look) { if (look === this.name || !LOOK[look]) return; this.free(); this.name = look; this.look = LOOK[look]; this.head = headMesh(this.look); }
  free() { scene.remove(this.head); this.head.children.forEach(c => c.geometry.dispose()); skins.delete(this.head.mat); this.head.mat.dispose(); }
  redo() { this.free(); this.head = headMesh(this.look); }
}
// Light or Full, also in the middle of a ride
// The plates lie close to the body, and the back rim of each ring folds in until it meets the next one, so no sand shows through
function snug(g) { const p = g.attributes.position, V = g.index, at = [], same = new Map(), edge = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 500)).join(); if (!same.has(k)) same.set(k, i); at.push(same.get(k)); }
  const n = V ? V.count : p.count, id = i => at[V ? V.getX(i) : i]; for (let i = 0; i < n; i += 3) for (let j = 0; j < 3; j++) { const a = id(i + j), b = id(i + (j + 1) % 3), k = a < b ? a + ',' + b : b + ',' + a; edge.set(k, (edge.get(k) || 0) + 1); }
  const rim = new Set(); for (const [k, c] of edge) if (c === 1) for (const v of k.split(',')) if (p.getZ(+v) < 0) rim.add(+v);
  const o = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, y) || 1, w = rim.has(at[i]) ? .8 : r > .92 ? .92 + (r - .92) * .62 : r; o.set([x * w / r, y * w / r, rim.has(at[i]) ? z + .1 : z], i * 3); }
  const c = g.clone(); c.setAttribute('position', new THREE.BufferAttribute(o, 3)); return c; }
let standing = ''; export function wormDetail(list) { const now = real.on ? gfx.tier : ''; if (now === standing) return; standing = now; if (real.on && rings.geometry !== ringG[0]) rings.geometry.dispose(); rings.geometry = now ? snug(shape('wring')) : ringG[0]; for (const m of skins) { mode(m); m.needsUpdate = true; } for (const w of list) w?.redo(); }
const U2 = new THREE.Color(), V2 = new THREE.Vector3();
export function drawWorms(list, eye, t) { let k = 0; ck = 0; for (const w of list) k = w.draw(k, eye); cracks.count = ck; if (ck) cracks.instanceMatrix.needsUpdate = cracks.instanceColor.needsUpdate = true; rings.count = seams.count = k; seams.instanceMatrix.needsUpdate = seams.instanceColor.needsUpdate = true; rings.instanceMatrix.needsUpdate = true; rings.instanceColor.needsUpdate = true; let b = 0; for (const w of list) if (w.weak) for (const [i, hp] of w.weak) if (hp > 0 && w.seg[i] && b < 8) { const s = w.seg[i], r = w.r; M.compose(V.copy(s).setY(s.y + r * 1.05), Q.identity(), S.setScalar(r * (.55 + .07 * Math.sin(t * 6 + i)))); blisters.setMatrixAt(b++, M); } for (const w of list) if (w.open && b < 10) { M.compose(V.set(0, 0, 1.5 * w.r).applyQuaternion(w.head.quaternion).add(w.head.position), Q.identity(), S.setScalar(w.r * (.62 + .12 * Math.sin(t * 11)))); blisters.setMatrixAt(b++, M); } // an open throat
  blisters.count = b; blisters.instanceMatrix.needsUpdate = true; }
