// Ranks and seasons. Points come only from riding online with real people. A season is one month, the same for everybody.
// Points never fall below the start of the rank you hold, and rank skins are kept for good.
import { T, put } from './lang.js';
import { bag, earn, keep } from './shop.js';
import { grant } from './goals.js';
const $ = id => document.getElementById(id);
export const RANKS = [['Bronze', 0, 'rbronze'], ['Silver', 100, 'rsilver'], ['Gold', 250, 'rgold'], ['Platinum', 450, 'rplatinum'], ['Diamond', 700, 'rdiamond'], ['Legend', 1000, 'rlegend']];
const PURSE = [20, 50, 100, 200, 350, 500], FIRST = 2027 * 12, DAILY = 50, LOSS = 10, SHORT = 12; // season 1 runs to the end of January 2027
const season = () => { const d = new Date(); return Math.max(1, d.getUTCFullYear() * 12 + d.getUTCMonth() - FIRST + 1); };
const daysLeft = () => { const m = FIRST + season(); return Math.max(1, Math.ceil((Date.UTC(Math.floor(m / 12), m % 12) - Date.now()) / 864e5)); };
export const rankOf = p => RANKS.findLastIndex(r => p >= r[1]);
let news = '';
// A new month: everyone starts one rank lower, with coins for the rank they reached
export function turnSeason() { const r = bag.rank, now = season(); if (r.s >= now) return; const old = rankOf(r.p), played = r.s > 0 && r.top > 0; r.s = now; if (!played) return; const to = Math.max(0, old - 1); r.p = RANKS[to][1]; news = `Season ${now} has begun! You finished ${RANKS[old][0]} and got ${PURSE[old]} coins. You start this one in ${RANKS[to][0]}.`; earn(PURSE[old]); }
// The number other players see: 0 for someone without a rank yet
export const myRank = () => bag.rank.top ? rankOf(bag.rank.p) + 1 : 0;
function move(n) { turnSeason(); const r = bag.rank, was = rankOf(r.p), first = !r.top; if (n > 0) r.p = Math.min(99999, r.p + n); else if (r.top) r.p = Math.max(RANKS[was][1], r.p + n); const is = rankOf(r.p); if (n > 0) r.top = Math.max(r.top, is + 1); keep(); if (n > 0 && (is > was || first)) { for (let i = 0; i <= is; i++) grant(RANKS[i][2], true); return `You reached ${RANKS[is][0]}! Its skin is in the shop.`; } return ''; }
// Someone who earned a rank on another device or an older version still gets its skins
export function oweSkins() { for (let i = 0; i < bag.rank.top; i++) grant(RANKS[i][2], true); }
let done = -1; export const newRanked = () => { done = -1; };
/* The end of an online battle. Returns the words for the end screen */
export function battle(ep, won, players, secs, draw) { if (done === ep || players < 2) return ''; done = ep; if (secs < SHORT) return 'Too short to count for your rank.'; if (draw) return 'No rank points for a draw.'; const had = bag.rank.p, up = move(won ? 10 + 10 * players : -LOSS), d = bag.rank.p - had; return up || (won ? `+${d} rank points` : d ? `${d} rank points` : ''); }
/* The arena: a few points for each worm beaten, so many a day */
export function arena(n) { const r = bag.rank, d = new Date().toISOString().slice(0, 10); if (r.d !== d) { r.d = d; r.n = 0; } n = Math.min(n, DAILY - r.n); if (n <= 0) return ''; r.n += n; return move(n); }

export function drawRank() {
  turnSeason(); const p = bag.rank.p, i = rankOf(p), on = bag.rank.top > 0, next = RANKS[i + 1], days = daysLeft();
  $('rbadge').className = 'rk r' + (on ? i + 1 : 0); put($('rname'), on ? RANKS[i][0] : 'No rank yet'); put($('rpts'), !on ? '' : next ? `${p} of ${next[1]} points` : `${p} points`);
  $('rbar').style.setProperty('--p', !on ? 0 : next ? (p - RANKS[i][1]) / (next[1] - RANKS[i][1]) : 1);
  put($('rnote'), news || (on ? `Season ${season()} ends in ${days} ${days === 1 ? 'day' : 'days'}.` : 'Win an online battle to get your first rank and its skin.'));
}
