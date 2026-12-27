// The three kinds of worm to choose from before a ride. Each is good at something and bad at something else.
import { T, put } from './lang.js';
import { bag, keep } from './shop.js';
export const BUILDS = [
  { name: 'Fast', what: 'Quick and nimble, but easier to beat.', sp: 1.15, turn: 1.12, hp: .9, dmg: .95, len: 0, grow: 1, r: .92 },
  { name: 'Strong', what: 'Hits hard and takes more hits, but slow.', sp: .9, turn: .96, hp: 1.25, dmg: 1.3, len: 0, grow: 1, r: 1.12 },
  { name: 'Long', what: 'Starts long and grows faster, but turns slowly.', sp: 1, turn: .88, hp: 1.15, dmg: 1, len: 6, grow: 1.4, r: 1 }];
export const build = () => BUILDS[bag.build];
export const girth = (n, b) => (2 + (n - 11) * .02) * BUILDS[b].r;
// Fills every place on the page that offers the choice
export function drawBuilds(changed) {
  for (const box of document.querySelectorAll('.builds')) { box.textContent = ''; const l = document.createElement('b'); l.textContent = T('Your worm'); box.append(l);
    BUILDS.forEach((B, i) => { const b = document.createElement('button'); b.textContent = T(B.name); b.setAttribute('aria-pressed', i === bag.build); b.onclick = () => { if (bag.build === i) return; bag.build = i; keep(); drawBuilds(changed); box.children[i + 1].focus({ preventScroll: true }); changed(); }; box.append(b); });
    const s = document.createElement('small'); put(s, build().what); box.append(s); }
}
