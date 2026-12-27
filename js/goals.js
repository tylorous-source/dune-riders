// Reasons to come back: three goals a day, a best score for each land, and rare skins that can only be earned.
// Nothing is lost by missing a day.
import { T, put } from './lang.js';
import { bag, earn, keep, SKINS } from './shop.js';
const $ = id => document.getElementById(id);
// [what counts, how much, the words, coins]. One easy, one middling and one big goal each day, the same for everybody
const POOL = [
  [['pearls', 60, 'Eat 60 pearls', 25], ['special', 3, 'Eat 3 ember, shell or gale pearls', 25], ['ride', 300, 'Ride for 5 minutes', 25], ['gold', 15, 'Eat 15 golden pearls', 25]],
  [['worms', 10, 'Beat 10 worms', 40], ['bite', 12, 'Bite rivals 12 times', 40], ['crash', 5, 'Leap and crash down on 5 worms', 40], ['spear', 40, 'Hit with 40 spears', 40], ['dodge', 5, 'Dodge 5 hits with a barrel roll', 40], ['coil', 3, 'Catch 3 worms in a coil trap', 40]],
  [['boss', 1, 'Beat a boss', 60], ['arena', 150, 'Earn 150 points in the arena', 60], ['throat', 3, 'Hit a boss in her open throat 3 times', 60], ['score', 1200, 'Score 1200 in one ride', 60]]];
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function goalsFor(day) { let h = 17; for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0; return POOL.map((p, i) => { let v = Math.imul(h ^ (i + 1) * 0x9E3779B1, 0x85EBCA6B); v = Math.imul(v ^ v >>> 13, 0xC2B2AE35); return p[((v ^ v >>> 16) >>> 0) % p.length]; }); }
const FULL = 3; let list = [], say = () => { }, dirty = false;
export const onDone = f => { say = f; };
export function newDay() { const d = today(); if (bag.day.d !== d) { bag.day = { d, p: [0, 0, 0] }; dirty = true; } list = goalsFor(d); }
const all = () => list.every((g, i) => bag.day.p[i] >= g[1]);
// Something that counts has happened. top: keep the highest value instead of adding up
export function did(id, n = 1, top = false) { list.forEach((g, i) => { const p = bag.day.p; if (g[0] !== id || p[i] >= g[1]) return; const v = Math.min(g[1], top ? Math.max(p[i], Math.floor(n)) : p[i] + n); if (v === p[i]) return; p[i] = v; dirty = true; if (v < g[1]) return; earn(g[3]); say(`Daily goal done: ${g[2]}! ${g[3]} coins.`); if (all()) { bag.full++; keep(); if (bag.full >= FULL) grant('moonbone'); } }); }
export function flush() { if (dirty) { dirty = false; keep(); } }
setInterval(flush, 15000);
export function grant(look) { const i = SKINS.findIndex(s => s[2] === look); if (i < 0 || bag.skins.includes(i)) return; bag.skins.push(i); keep(); setTimeout(() => say(`You earned a rare skin: ${SKINS[i][0]}! Put it on in the shop.`, true), 1800); }
// Returns whether this is a new best
export function scored(land, n) { if (!(n > (bag.best[land] || 0))) return false; bag.best[land] = n; keep(); return true; }
export function drawGoals() { newDay(); const L = $('tgoals'); L.textContent = ''; list.forEach(([, need, words, coins], i) => { const p = bag.day.p[i], li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'), bar = document.createElement('i'); a.textContent = T(words); b.textContent = p >= need ? '✓' : T(`${coins} coins`); li.className = p >= need ? 'done' : ''; bar.style.setProperty('--p', p / need); if (p < need && need > 1) { const s = document.createElement('small'); s.textContent = `${p}/${need}`; a.append(' ', s); } li.append(a, b, bar); L.append(li); });
  const left = FULL - bag.full; put($('tnote'), left > 0 ? `Finish all three on ${left} more ${left === 1 ? 'day' : 'days'} to earn the Moonbone skin.` : all() ? 'All done. New goals tomorrow!' : 'New goals every day.'); }
