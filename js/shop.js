// The shop: coins from beaten worms buy looks and upgrades. Everything is saved for the player.
import { T, put } from './lang.js';
const $ = id => document.getElementById(id);
export const SKINS = [['Sand', 0, 'tansy'], ['Night tide', 80, 'night'], ['Red coral', 120, 'coral'], ['Mint', 160, 'mint'], ['Ghost', 260, 'ghost'], ['Royal gold', 450, 'gold'], ['Lava', 700, 'lava'],
  // rare: earned, never sold. The fourth part says how
  ['Moonbone', 0, 'moonbone', 'Finish all three daily goals on 3 days'], ['Widow glass', 0, 'glasswing', 'Beat the Glass Widow without falling'], ['Cinder crown', 0, 'crown', 'Beat the Cinder Maw without falling'], ['Ring champion', 0, 'champion', 'Get 600 points with one worm in the arena']];
export const CAPES = [['Red', 0, 0xd9482f], ['Sunflower', 40, 0xf7c23b], ['Sea', 40, 0x35c4c0], ['Moonlight', 70, 0xeef0ff], ['Violet', 70, 0xa060e0], ['Midnight', 110, 0x2a2540]];
export const UPS = [['hide', 'Tougher hide', 'More health', [60, 130, 240]], ['spear', 'Sharper spears', 'Spears hit harder', [60, 130, 240]], ['bite', 'Stronger bite', 'Bites hit harder', [60, 130, 240]], ['wind', 'Longer surge', 'Surge and dive for longer', [50, 110, 200]]];
// Worm powers and an extra flask were sold here once. Anyone who bought them gets the coins back
const REFUND = { fire: 150, quake: 250, cyclone: 400 };
export const PRIZE = { brine: 10, moss: 15, rust: 25, shard: 25, salt: 30, cinder: 30, slag: 40, hollow: 150, widow: 220, maw: 300, player: 30, win: 40, cpu: 12 };
// A typed name: letters of any language, digits, spaces and a few marks, 12 at most. Used on our own name and on every name that arrives
export const NAME_MAX = 12, tidy = s => typeof s !== 'string' ? '' : [...s.slice(0, 80).normalize('NFC').replace(/[^\p{L}\p{M}\p{N} '_.-]/gu, '').replace(/(\p{M})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim();
const fresh = () => ({ rev: 0, name: '', coins: 0, skins: [0], capes: [0], skin: 0, cape: 0, ups: {}, build: 0, land: 0, day: { d: '', p: [0, 0, 0] }, full: 0, best: [0, 0, 0] });
export let bag = fresh();
// Whatever comes back from storage is checked before use
function clean(d) { if (!d || typeof d !== 'object') return null; const b = fresh(), n = (v, hi) => Number.isInteger(v) && v >= 0 && v <= hi ? v : 0; b.rev = n(d.rev, 1e9); b.name = tidy(d.name); b.coins = n(d.coins, 1e7); b.skins = [...new Set([0, ...(Array.isArray(d.skins) ? d.skins : []).map(v => n(v, SKINS.length - 1))])]; b.capes = [...new Set([0, ...(Array.isArray(d.capes) ? d.capes : []).map(v => n(v, CAPES.length - 1))])]; b.skin = b.skins.includes(d.skin) ? d.skin : 0; b.cape = b.capes.includes(d.cape) ? d.cape : 0; b.land = n(d.land, 2); b.build = n(d.build, 2); b.full = n(d.full, 1e5); b.best = [0, 1, 2].map(i => n(d.best?.[i], 1e7)); if (/^\d{4}-\d\d-\d\d$/.test(d.day?.d)) b.day = { d: d.day.d, p: [0, 1, 2].map(i => n(d.day.p?.[i], 1e5)) }; if (Array.isArray(d.pows)) for (const id in REFUND) if (d.pows.includes(id)) b.coins += REFUND[id]; b.coins += [0, 80, 260][n(d.ups?.flask, 2)]; for (const [id, , , cost] of UPS) b.ups[id] = n(d.ups?.[id], cost.length); return b; }
let doc = null, busy = false, dirty = false, onChange = () => { };
function save() { bag.rev++; try { localStorage.setItem('pearl.bag', JSON.stringify(bag)); } catch { } push(); onChange(); }
// The account copy is written one save at a time, and only after it has been read once
async function push() { if (!doc) return; if (busy) { dirty = true; return; } busy = true; try { await doc.set(JSON.parse(JSON.stringify(bag))); } catch { } busy = false; if (dirty) { dirty = false; push(); } }
export async function loadBag(changed) { onChange = changed; try { bag = clean(JSON.parse(localStorage.getItem('pearl.bag'))) || bag; } catch { } onChange(); try { const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; const d = db.doc(`data/users/${id}/pearlrider`), snap = await d.get(); if (snap.metadata?.fromCache) return; const old = snap.exists ? clean(snap.data()) : null; doc = d; if (old && old.rev >= bag.rev) { bag = old; try { localStorage.setItem('pearl.bag', JSON.stringify(bag)); } catch { } onChange(); } else if (bag.rev) push(); } catch { } }
export const keep = () => save();
export const earn = n => { bag.coins += n; save(); };
export const setName = s => { s = tidy(s); if (s !== bag.name) { bag.name = s; save(); } return s; };
export const openLand = i => { if (i <= 2 && i > bag.land) { bag.land = i; save(); return true; } }; // lands open one after another
export const lvl = id => bag.ups[id] || 0;
// Online battles are even: upgrades only count when riding alone
export const fair = { on: false }; const pw = id => fair.on ? 0 : lvl(id);
export const power = { hp: () => 12 * pw('hide'), spear: () => 1 + .2 * pw('spear'), bite: () => 1 + .25 * pw('bite'), wind: () => 1 - .13 * pw('wind') };

/* ---------- the shop screen ---------- */
let trial = null; // [skin, cape] being tried on
export const wearing = () => trial || [bag.skin, bag.cape];
export const endTrial = () => { trial = null; };
export function drawShop(tryOn, sound) {
  const box = $('goods'); const keep = document.activeElement?.dataset?.k, top = $('shop').scrollTop; box.textContent = ''; put($('purse'), `${bag.coins} ${bag.coins === 1 ? 'coin' : 'coins'}`);
  const again = () => { drawShop(tryOn, sound); tryOn(); }, group = t => { const h = document.createElement('h3'); h.textContent = T(t); const g = document.createElement('div'); g.className = 'goods'; box.append(h, g); return g; };
  const card = (g, k, name, sub, color, on, label, can, act, look) => { const c = document.createElement('div'); c.className = 'good' + (on ? ' on' : ''); const s = document.createElement(look ? 'button' : 'span'); s.className = 'swatch'; if (color) s.style.background = color; if (look) { s.setAttribute('aria-label', T(`Try on ${name}`)); s.dataset.k = 't' + k; s.onclick = () => { look(); again(); }; } const t = document.createElement('div'); const b = document.createElement('b'); b.textContent = T(name); const m = document.createElement('small'); m.textContent = T(sub); t.append(b, m); const u = document.createElement('button'); u.textContent = T(label); u.disabled = !can; u.dataset.k = k; u.onclick = () => { act(); again(); }; c.append(s, t, u); g.append(c); };
  const looks = (title, list, own, now, i, hex, rare) => { const g = group(title); list.forEach(([name, cost, , how], n) => { if (!!how !== !!rare) return; const has = bag[own].includes(n), on = bag[now] === n, tried = trial && trial[i] === n; card(g, own + n, name, on ? 'You wear this' : tried ? 'Trying it on' : has ? 'Yours' : how || 'Tap the color to try it on', hex(n), on, on ? 'On' : has ? 'Wear' : how ? 'Not yet' : `${cost} coins`, !on && (has || !how && bag.coins >= cost), () => { if (!has) { if (how) return; if (bag.coins < cost) return; bag.coins -= cost; bag[own].push(n); sound('power'); } else sound('lantern'); bag[now] = n; trial = null; save(); }, () => { trial = [bag.skin, bag.cape]; trial[i] = n; }); }); };
  const skinC = n => ['#c08a58', '#2f4a8c', '#e4605a', '#7fd8b0', '#e8f4ff', '#f2b632', 'radial-gradient(#ffb347, #ff4e14 38%, #1c1518 72%)', 'linear-gradient(90deg, #eadfc6 50%, #8f80a4 50%)', 'linear-gradient(90deg, #55c4e6 50%, #7458ea 50%)', 'radial-gradient(#ffc83a, #a01c20 40%, #2c0b10 75%)', 'linear-gradient(90deg, #1f936c 50%, #dba52c 50%)'][n]; looks('Worm colors', SKINS, 'skins', 'skin', 0, skinC); looks('Rare skins, only earned', SKINS, 'skins', 'skin', 0, skinC, true); looks('Cloaks', CAPES, 'capes', 'cape', 1, n => '#' + CAPES[n][2].toString(16).padStart(6, '0'));
  const g = group('Upgrades'); for (const [id, name, what, cost] of UPS) { const l = lvl(id), next = cost[l]; card(g, id, name, `${what}. Level ${l} of ${cost.length}`, null, next === undefined, next === undefined ? 'Full' : `${next} coins`, next !== undefined && bag.coins >= next, () => { if (bag.coins < next) return; bag.coins -= next; bag.ups[id] = l + 1; sound('power'); save(); }); }
  $('shop').scrollTop = top; if (keep) (box.querySelector(`[data-k="${keep}"]:not(:disabled)`) || $('shopback')).focus({ preventScroll: true });
}
