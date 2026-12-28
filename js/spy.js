// Watching other players' worms, without a worm of your own. It opens with a code.
// It only uses what the game already shares with everyone in a battle: names, places, health and points.
import { T, put } from './lang.js';
const $ = id => document.getElementById(id), KEY = '6dfd9e22fb061d162479ae38a1a7704c';
export const spy = { on: false, want: '', open: false };
try { spy.open = localStorage.getItem('pearl.watcher') === KEY; } catch { }
// Slow on purpose, so guessing takes a while
async function fits(s) { const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(s), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('worm watcher'), iterations: 900000 }, k, 128); return [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join('') === KEY; }
let wrong = 0, rest = 0, busy = false;
async function tryCode(s) { if (busy || Date.now() < rest) return null; busy = true; let ok = false; try { ok = await fits(s); } catch { } busy = false; if (ok) { wrong = 0; spy.open = true; try { localStorage.setItem('pearl.watcher', KEY); } catch { } } else if (++wrong >= 5) { wrong = 0; rest = Date.now() + 30000; } return ok; }

export function setupSpy(g) {
  const home = () => !$('title').hidden, button = () => { $('spyopen').hidden = !spy.open; }, menu = () => { put($('spmsg'), ''); g.show('spy'); $('spcin').value = ''; }; button();
  // On a computer: type the code on the home page. On a phone: tap the version number, then type it
  let typed = ''; addEventListener('keydown', e => { if (!home() || /INPUT|TEXTAREA/.test(e.target?.tagName) || e.metaKey || e.ctrlKey || e.altKey || !/^\d$/.test(e.key)) { typed = ''; return; } typed = (typed + e.key).slice(-4); if (typed.length < 4) return; const s = typed; typed = ''; tryCode(s).then(ok => { if (ok && home()) { button(); menu(); } }); });
  document.addEventListener('click', e => { if (!home() || !e.target.closest?.('#ver')) return; if (spy.open) return menu(); put($('keymsg'), ''); $('keyin').value = ''; g.show('key'); $('keyin').focus(); });
  const enter = async () => { const s = $('keyin').value.trim(); if (!/^\d{4}$/.test(s)) return; put($('keymsg'), 'Checking…'); const ok = await tryCode(s); if ($('key').hidden) return button(); if (ok) { button(); return menu(); } put($('keymsg'), ok === null ? 'Too many tries. Wait half a minute.' : 'That’s not it.'); $('keyin').value = ''; };
  $('keygo').onclick = enter; $('keyin').onkeydown = e => { if (e.key === 'Enter') enter(); }; $('keyback').onclick = () => g.show('title');
  $('spyopen').onclick = menu; $('spback').onclick = () => g.show('title'); $('splock').onclick = () => { spy.open = false; try { localStorage.removeItem('pearl.watcher'); } catch { } button(); g.show('title'); };
  const go = async code => { const bs = [$('sparena'), $('spgo')]; if (bs[0].disabled) return; for (const b of bs) b.disabled = true; put($('spmsg'), 'Connecting…'); let why = ''; try { await g.join(code, () => !$('spy').hidden); } catch (e) { why = g.why(e); } for (const b of bs) b.disabled = false; put($('spmsg'), why); };
  $('sparena').onclick = () => go(null); $('spgo').onclick = () => { const c = $('spcin').value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length !== g.size) return put($('spmsg'), `A game code has ${g.size} letters.`); go(c); }; $('spcin').onkeydown = e => { if (e.key === 'Enter') $('spgo').click(); }; $('spcin').maxLength = g.size;
  $('spleave').onclick = () => g.home(); $('spprev').onclick = () => hop(-1); $('spnext').onclick = () => hop(1);
  addEventListener('keydown', e => { if (!spy.on || $('spyhud').hidden || !$('pause').hidden) return; if (e.code === 'ArrowLeft') hop(-1); else if (e.code === 'ArrowRight') hop(1); else return; e.preventDefault(); });
}
let ids = []; const hop = d => { if (ids.length) spy.want = ids[(Math.max(0, ids.indexOf(spy.want)) + d + ids.length) % ids.length]; wait = 0; };

let wait = 0; const rows = new Map();
// people: [{ id, n, hp, pts, col, out, x, z, yaw, len, on }], others: worms the computer rides
export function drawSpy(dt, people, others, reach, wall) {
  ids = people.map(p => p.id); map(people, others, reach, wall); if ((wait -= dt) > 0) return; wait = .2; const L = $('splist');
  for (const [id, r] of rows) if (!ids.includes(id)) { r.b.remove(); rows.delete(id); }
  for (const p of people) { let r = rows.get(p.id); if (!r) { const b = document.createElement('button'), n = document.createElement('b'), bar = document.createElement('i'), s = document.createElement('span'); bar.append(document.createElement('u')); b.append(n, bar, s); b.onclick = () => { spy.want = p.id; wait = 0; }; L.append(b); rows.set(p.id, r = { b, n, bar: bar.firstChild, s }); }
    r.b.style.borderColor = p.col; r.b.setAttribute('aria-pressed', p.on); r.b.classList.toggle('out', p.out); if (r.n.textContent !== p.n) r.n.textContent = p.n; r.bar.style.width = `${Math.round(p.hp * 100)}%`; const s = `${p.out ? T('Out') : Math.round(p.hp * 100) + '%'} · ${T(`${p.pts} points`)}`; if (r.s.textContent !== s) r.s.textContent = s; }
}
// The whole land from above: everyone, by name
function map(people, others, reach, wall) { const c = $('spmap'), x = c.getContext('2d'), S = c.width, m = S / 2, k = (m - 6) / reach, at = (a, b) => [m - a * k, m - b * k]; x.clearRect(0, 0, S, S); x.fillStyle = '#1d0f26d0'; x.beginPath(); x.arc(m, m, m - 1, 0, 7); x.fill(); if (wall < reach) { x.strokeStyle = '#ff8a4c'; x.lineWidth = 3; x.beginPath(); x.arc(m, m, wall * k, 0, 7); x.stroke(); }
  x.fillStyle = '#ff8a7899'; for (const o of others) { x.beginPath(); x.arc(...at(o.x, o.z), 5, 0, 7); x.fill(); }
  x.font = '700 21px "Alegreya Sans","PingFang TC",sans-serif'; x.textAlign = 'center'; x.lineJoin = 'round'; for (const p of people) { if (p.out) continue; const [a, b] = at(p.x, p.z); x.fillStyle = p.col; x.beginPath(); x.arc(a, b, p.on ? 11 : 8, 0, 7); x.fill(); if (p.on) { x.strokeStyle = '#fdf3df'; x.lineWidth = 3; x.stroke(); } x.strokeStyle = '#1d0f26'; x.lineWidth = 5; const w = Math.min(x.measureText(p.n).width, 150) / 2, tx = Math.max(w + 4, Math.min(S - w - 4, a)), ty = b < 40 ? b + 30 : b - 16; x.strokeText(p.n, tx, ty, 150); x.fillStyle = '#fdf3df'; x.fillText(p.n, tx, ty, 150); }
}
