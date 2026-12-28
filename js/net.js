// Playing online. One player hosts: their page starts each battle and names the winner.
// If the host leaves, the next player in line takes over.
// Everyone runs their own worm, so steering never waits for the network.
// Each player keeps one small shared object up to date. Events ride along in it with a
// running number, so a lost update is repaired by the next one.
import * as THREE from 'three';
import { scene, terrain } from './world.js';
import { Worm } from './worm.js';
import { heroRig, POSE } from './rig.js';
import { real } from './real.js';
import { suitUp, gearUp } from './man.js';
import { Scarf } from './fx.js';
import { clamp, lerp } from './geo.js';
import { SKINS, CAPES, bag, tidy } from './shop.js';
import { girth } from './builds.js';
import { lang, NAMES } from './lang.js';
import { myRank } from './rank.js';
import { webLink, WEB_MAX } from './weblink.js';
import { SIZE, standing, TILT, EU, STAND, LEAN, sway, stance, newBody, newSaddle, sling, newReins, pullReins, swing, place } from './stance.js';
export const MAX = 4; const SEATS = ['tansy', 'azure', 'jade', 'plum', 'rose', 'teal', 'ochre', 'slate'], CLOAKS = [0xd9482f, 0xf2c14e, 0xe8743b, 0x7fe0d8, 0x2f6fb0, 0xf7efe0, 0x3f9c6a, 0xd9482f];
// A bought look wins over the seat's own color
export const wormLook = (seat, skin) => skin > 0 && SKINS[skin] ? SKINS[skin][2] : SEATS[seat] || SEATS[0], capeColor = (seat, cape) => cape > 0 && CAPES[cape] ? CAPES[cape][2] : CLOAKS[seat] ?? CLOAKS[0];
const COLS = ['#e0a060', '#6fc0ee', '#7fdc9c', '#dd93f0', '#ff93b0', '#5fd6d0', '#f0c050', '#b8c2d8'], MODES = ['ground', 'under', 'air'], GAME = 'pearl2', GHOST = 'watch1', EVERY = .075;
const num = (v, d = 0) => typeof v === 'number' && isFinite(v) ? v : d, r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
export const net = { on: false, host: false, code: '', me: '', hostId: '', mates: new Map(), seats: [], t: null, ev: [], seq: 0, snap: null, live: false, lost: 0, tick: 0, term: 0, rivals: [], pit: false, max: MAX, beat: 0, heard: new Map(), ghost: false };
// On the public website there are no Claude rooms, so browsers are linked another way
const TABS = location.hostname === 'localhost' && /^#(dev|tabs)$/.test(location.hash);
export const onWeb = () => !window.claude && !/claude/.test(location.hostname) && !TABS;
// A player's typed name if they have one, otherwise one the game makes up from their number
const N1 = ['Amber', 'Brisk', 'Copper', 'Dusty', 'Early', 'Fern', 'Golden', 'Humble', 'Indigo', 'Jolly', 'Kind', 'Lucky', 'Misty', 'Noble', 'Opal', 'Plucky', 'Quiet', 'Rusty', 'Silver', 'Tidy', 'Velvet', 'Windy', 'Zesty', 'Sunny'], N2 = ['Heron', 'Otter', 'Lantern', 'Pebble', 'Falcon', 'Compass', 'Badger', 'Kettle', 'Sparrow', 'Anchor', 'Thimble', 'Comet', 'Gecko', 'Drifter', 'Button', 'Marlin', 'Acorn', 'Whistle', 'Beetle', 'Harbor', 'Pepper', 'Raven', 'Puffin', 'Clover'];
const typed = new Map(); // id: [as it arrived, cleaned]
const hear = p => { if (typed.get(p.id)?.[0] !== p.d.n) typed.set(p.id, [p.d.n, tidy(p.d.n)]); };
export const nameOf = id => { const own = typed.get(id)?.[1]; if (own) return own; let h = 7; for (const c of String(id).slice(0, 80)) h = (h * 31 + c.charCodeAt(0)) >>> 0; const a = h % 24, b = (h >>> 8) % 24; return lang === 'zh' ? NAMES[0][a] + NAMES[1][b] : `${N1[a]} ${N2[b]}`; };

/* ---------- the connection ---------- */
async function roomLink(name) { const base = await Promise.race([window.claude?.use?.('room') ?? null, new Promise(r => setTimeout(() => r(null), 12000))]); if (!base) throw new Error('offline'); const r = await base.join(name); return { peers: () => r.peers().filter(p => p.kind === 'viewer').map(p => ({ id: p.peer, me: p.sameTab, d: p.presence })), set: d => r.presence(d).catch(() => { }), leave: () => r.leave().catch(() => { }) }; }
// Two tabs of one browser, for testing
function tabLink(name) { const id = Math.random().toString(36).slice(2, 10), ch = new BroadcastChannel(name), P = new Map(); let mine = {}; ch.onmessage = e => { const m = e.data; if (m.bye) P.delete(m.id); else P.set(m.id, { id: m.id, me: false, d: m.d }); }; return { peers: () => [{ id, me: true, d: mine }, ...P.values()], set: d => { mine = { ...mine, ...d }; const s = JSON.stringify(mine); net.size = Math.max(net.size || 0, s.length); ch.postMessage({ id, d: JSON.parse(s) }); }, leave: () => { ch.postMessage({ id, bye: 1 }); ch.close(); } }; }
const link = (name, guest) => TABS ? tabLink(name) : onWeb() ? webLink(name.replace(/^pearl-/, ''), net.max, guest) : roomLink(name);
const aloneLink = () => { let d = {}; return { peers: () => [{ id: 'you', me: true, d }], set: p => { d = { ...d, ...p }; }, leave() { } }; };
export const openSearch = async () => link('pearl.search');
export const pitMax = () => onWeb() ? WEB_MAX : 8;
export async function connect(code, host, pit = false, alone = false, ghost = false) { net.max = pit ? pitMax() : MAX; const t = alone ? aloneLink() : await link('pearl-' + code.toLowerCase(), ghost); net.heard.clear(); typed.clear(); Object.assign(net, { t, pit, on: true, host, code, ev: [], seq: 0, snap: null, live: false, seats: [], tick: 0, lost: 0, hostId: '', term: 0, ghost, me: ghost ? '?' : net.me }); born.length = 0; t.set({ g: ghost ? GHOST : GAME, host, ev: [], k: ++net.beat }); }
export function disconnect() { for (const m of net.mates.values()) m.free(); net.mates.clear(); net.t?.leave(); Object.assign(net, { on: false, host: false, t: null, live: false, snap: null, seats: [], pit: false, ghost: false }); }
const born = []; let clock = 0;
// Who is really here: a page that is still running keeps counting
export function around() { const all = net.t.peers().filter(p => p.d?.g === GAME && typeof p.id === 'string'); for (const p of all) { hear(p); const o = net.heard.get(p.id); if (!o) net.heard.set(p.id, { k: p.d.k, t: clock, n: 0 }); else if (o.k !== p.d.k) { o.k = p.d.k; o.t = clock; o.n++; } } return all; }
const awake = p => p.me || clock - (net.heard.get(p.id)?.t ?? clock) < 4;
export const steady = p => p.me || net.heard.get(p.id)?.n > 0;
export const send = (...a) => { if (!net.live) return; net.ev.push([++net.seq, ...a]); born.push(clock); if (net.ev.length > 36) { net.ev.shift(); born.shift(); } };

/* ---------- a friend and their worm ---------- */
const Q = new THREE.Quaternion(), M = new THREE.Matrix4(), F = new THREE.Vector3(), O = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3();
class Mate {
  constructor(id, seat) { this.id = id; this.seat = seat; this.col = COLS[seat]; this.w = new Worm(SEATS[seat], 0, 0, 0, 11, 2); this.w.p.y = -40; this.rider = heroRig(seat); this.rider.apply(); this.slung = sling(this.rider); this.rider.spear.visible = false; this.saddle = newSaddle(); this.cloak = new Scarf(CLOAKS[seat], { len: .34, w: .3, grow: .075, side: 5, lift: 3.4 }); this.reins = newReins(scene); this.body = newBody(); this.lean = -.26; this.hp = 1; this.dead = false; this.busy = false; this.fresh = true; this.eaten = 0; this.ep = 0; this.last = -1; this.t = 0; this.root(false); scene.add(this.rider.root, this.saddle); suitUp(this.rider, seat, this.slung); gearUp(this.saddle, this.reins, this.cloak); }
  root(on) { this.rider.root.visible = this.saddle.visible = this.cloak.m.visible = on; }
  read(h) { if (!Array.isArray(h)) return; const w = this.w; w.aimFor(clamp(num(h[0]), -200, 200), clamp(num(h[1]), -60, 60), clamp(num(h[2]), -200, 200), num(h[3]), clamp(num(h[4]), 0, 40), clamp(num(h[5]), -60, 40), MODES[h[6]] || 'ground'); w.n = clamp(num(h[7], 11), 6, 40); w.r = girth(w.n, clamp(num(h[16]) | 0, 0, 2)); this.hp = clamp(num(h[8], 1), 0, 1); const f = h[9] | 0; this.dead = !!(f & 1); this.fast = !!(f & 2); this.fire = !!(f & 4); this.busy = !!(f & 8); w.buff = [null, 0xff6a2c, 0x59b8ff, 0x7dff9a][f >> 4 & 3]; this.eaten = clamp(num(h[10]), 0, 9999); this.ep = num(h[11]); this.pts = clamp(num(h[15]) | 0, 0, 99999); this.rank = clamp(num(h[17]) | 0, 0, 6); this.jaw = clamp(num(h[12]), 0, 1); const sk = h[13] | 0, ca = h[14] | 0; if (sk !== this.sk || ca !== this.ca) { this.sk = sk; this.ca = ca; w.wear(wormLook(this.seat, sk)); const c = capeColor(this.seat, ca); this.cloak.dye(c); this.cloak.real(real.on); } if (this.hp < (this.was ?? 1) - .02) { w.fl = 1; w.fi ??= 2; w.flc = 0xff4030; } this.was = this.hp; this.fresh = false; }
  step(dt) { this.t += dt; const w = this.w; if (this.fresh) return; w.drag(dt); w.jaw += ((this.jaw || 0) - w.jaw) * Math.min(1, dt * 12); const a = w.seg[0], b = w.seg[1]; if (!a || !b) return; F.subVectors(w.p, b).normalize(); M.lookAt(F, O, UP); Q.setFromRotationMatrix(M); P.set(0, w.r * 1.18, 0).applyQuaternion(Q).add(a); this.saddle.position.copy(P); this.saddle.quaternion.copy(Q); this.saddle.scale.setScalar(1.45);
    const act = stance(w, this.fast, dt, this.body), q = act === 'brace' ? w.roll * .3 : w.roll, R = this.rider; this.lean = lerp(this.lean, LEAN[act], Math.min(1, dt * 9)); R.root.scale.setScalar(SIZE);  this.root(!this.dead && !this.out && (!net.eye || net.eye.distanceTo(P) < 95) && P.y > terrain(P.x, P.z) - 2); let p = swing(sway(standing(act), dt, !this.fire, q, this.body), w.roll, act, dt, this.body, this.fire); place(R, P, Q, w, this.lean, q, this.body); if (this.fire) p = { ...p, ...STAND.hurl }; if (this.dead) p = POSE.hurt; R.to(p, act === 'brace' ? 24 : 15, dt); this.slung.visible = !this.fire; this.cloak.step(R.j.torso, w.yaw, this.t, dt); }
  free() { this.w.free(); this.rider.man?.skeleton.dispose(); this.cloak.fg?.dispose(); scene.remove(this.rider.root, this.saddle, this.cloak.m, ...this.reins); this.cloak.g.dispose(); for (const m of this.reins) m.geometry.dispose(); }
}
export const drawMates = () => { for (const m of net.mates.values()) pullReins(m.reins, m.rider, m.w, m.rider.root.visible && !m.dead && !m.out, m.fire, m.body, m.saddle); };
const pack = s => { const w = s.w; return [r2(w.p.x), r2(w.p.y), r2(w.p.z), r2(w.yaw), r1(w.sp), r1(w.vy || 0), Math.max(0, MODES.indexOf(w.mode)), r1(w.n), r2(s.hp / s.maxHp), (s.dead ? 1 : 0) + (s.fast ? 2 : 0) + (s.fire ? 4 : 0) + (s.busy ? 8 : 0) + ((s.buff || 0) << 4), s.eaten, s.ep, r2(w.jaw), ...s.look, s.pts, bag.build, myRank()]; };

/* ---------- once per step ---------- */
export function stepNet(dt, game) {
  if (!net.on) return; clock += dt; const all = net.pit ? around().filter(awake) : around(), me = all.find(p => p.me); if (me) net.me = me.id;
  if (net.host) { const newer = all.find(p => !p.me && p.d.host && ((p.d.term | 0) > net.term || net.pit && (p.d.term | 0) === net.term && me && p.id < me.id)); if (newer) { net.host = false; net.hostId = newer.id; net.seen = null; } } // this page dropped out for a while and someone took over
  if (net.host) { net.seats = net.seats.map(id => all.some(p => p.id === id) ? id : ''); if (me && !net.seats.includes(me.id)) net.seats[0] = me.id; for (const p of all) if (!p.d.host && !net.seats.includes(p.id)) { const i = net.seats.indexOf(''); if (i >= 0) net.seats[i] = p.id; else if (net.seats.length < net.max) net.seats.push(p.id); } while (net.seats.at(-1) === '') net.seats.pop(); }
  else { const h = all.filter(p => p.d.host && !p.me && (!net.hostId || p.id === net.hostId || (p.d.term | 0) > net.term)).sort((a, b) => (b.d.term | 0) - (a.d.term | 0) || (a.id < b.id ? -1 : 1))[0]; if (h) { net.lost = 0; net.hostId = h.id; net.term = h.d.term | 0; if (h.d.w && typeof h.d.w === 'object') net.snap = h.d.w; if (Array.isArray(h.d.seats)) net.seats = h.d.seats.slice(0, net.max).map(s => typeof s === 'string' ? s : ''); } else if ((net.lost += dt) > 2.5 && net.live) { net.lost = 0; const line = net.pit ? all.map(p => p.id).sort() : net.seats.filter(id => id && all.some(p => p.id === id)); if (me && line[0] === me.id) { net.host = true; net.term++; game.promote(net.snap); } else net.hostId = ''; } }
  if (net.live) for (const p of all) { const seat = net.seats.indexOf(p.id); if (p.me || seat < 0) continue; let m = net.mates.get(p.id); if (!m) { m = new Mate(p.id, seat); net.mates.set(p.id, m); game.joined(m); } if (p.d.h !== m.raw) { m.raw = p.d.h; m.read(p.d.h); }
    const ev = Array.isArray(p.d.ev) ? p.d.ev : []; if (m.last < 0) m.last = ev.reduce((a, e) => Math.max(a, num(e?.[0])), 0); for (const e of ev.slice(0, 40)) if (Array.isArray(e) && num(e[0]) > m.last) { m.last = num(e[0]); if (Object.hasOwn(game.events, e[1])) game.events[e[1]](m, ...e.slice(2)); } }
  for (const [id, m] of net.mates) if (!net.seats.includes(id) || !all.some(p => p.id === id)) { m.gone = (m.gone || 0) + dt; if (m.gone > 3) { m.free(); net.mates.delete(id); game.left(m); } } else m.gone = 0;
  for (const m of net.mates.values()) m.step(dt); if (!net.host && net.snap && net.snap !== net.seen) { net.seen = net.snap; game.apply(net.snap); }
  if (net.ghost) { if ((net.tick += dt) > 1) { net.tick = 0; net.ev.length = born.length = 0; net.t.set({ k: ++net.beat % 1e6 }); } return; } // someone who only watches takes no seat and sends nothing about themselves
  if ((net.tick += dt) > (onWeb() ? .1 : EVERY)) { net.tick = 0; while (born.length && clock - born[0] > 2.5) { born.shift(); net.ev.shift(); } const d = { n: bag.name, host: net.host, term: net.term, ev: net.ev, h: net.live ? pack(game.mine()) : null, k: ++net.beat % 1e6 }; if (net.host) { d.seats = net.seats; d.w = game.world(); } net.t.set(d); }
}
