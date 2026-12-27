// All sound is synthesised here: no recordings. The tune is original to this game.
let ac, master, musicBus, sfxBus, noiseBuf, timer, nextT = 0, step = 0;
export const audio = { mode: 'calm', muted: false, land: 0, wind: 0, heat: 0 }; let windG, windF;
export function startAudio() {
  if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try {
    ac = new AC(); master = ac.createGain(); master.gain.value = audio.muted ? 0 : .8;
    const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = .42; musicBus.connect(master);
    const d = ac.createDelay(1), f = ac.createGain(), w = ac.createGain(); d.delayTime.value = .36; f.gain.value = .35; w.gain.value = .3;
    musicBus.connect(d); d.connect(f); f.connect(d); d.connect(w); w.connect(master);
    sfxBus = ac.createGain(); sfxBus.gain.value = .75; sfxBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; windF = ac.createBiquadFilter(); windF.type = 'bandpass'; windF.Q.value = 1.1; windF.frequency.value = 380; windG = ac.createGain(); windG.gain.value = 0; s.connect(windF); windF.connect(windG); windG.connect(master); s.start(); } // desert wind, always there and louder in a sandstorm
    nextT = ac.currentTime + .1; timer = setInterval(schedule, 90);
  } catch { ac = null; }
}
export function pauseAudio(p) { if (ac) (p ? ac.suspend() : ac.resume()).catch(() => {}); }
export function setMuted(m) { audio.muted = m; if (ac) master.gain.setTargetAtTime(m ? 0 : .8, ac.currentTime, .05); }

function tone(f, t, dur, { type = 'triangle', g = .2, to, bus = sfxBus, a = .005, cut } = {}) {
  const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(.0008, t + dur);
  let n = o; if (cut) { const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(cut, t); fl.frequency.exponentialRampToValueAtTime(cut * .3, t + dur); o.connect(fl); n = fl; }
  n.connect(v); v.connect(bus); o.start(t); o.stop(t + dur + .05);
}
function noise(t, dur, { f = 1200, to, q = 1, g = .3, type = 'bandpass', bus = sfxBus } = {}) {
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noiseBuf; s.loop = true;
  fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + dur);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + dur * .25); v.gain.exponentialRampToValueAtTime(.0008, t + dur);
  s.connect(fl); fl.connect(v); v.connect(bus); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
}
const lib = {
  swing: t => noise(t, .2, { f: 700, to: 2600, q: 1.6, g: .28 }), heavy: t => noise(t, .34, { f: 300, to: 1100, q: 1.4, g: .4 }),
  hit: t => { noise(t, .12, { f: 1800, to: 500, g: .5 }); tone(190, t, .16, { to: 60, g: .4, type: 'sine' }); },
  clang: t => { [1180, 1730, 2540].forEach((f, i) => tone(f, t, .4 - i * .08, { g: .1, type: 'square', cut: 5000 })); noise(t, .06, { f: 4000, g: .3 }); },
  parry: t => { [1480, 2220, 2960, 3720].forEach((f, i) => tone(f, t, .8 - i * .12, { g: .11, type: 'triangle' })); noise(t, .08, { f: 5000, g: .35 }); },
  hurt: t => { tone(240, t, .22, { to: 90, g: .35, type: 'sawtooth', cut: 900 }); noise(t, .12, { f: 700, g: .35 }); },
  roll: t => noise(t, .3, { f: 420, to: 200, g: .3, q: .7 }), step: t => noise(t, .07, { f: 520, g: .09, q: .6 }), jump: t => noise(t, .16, { f: 500, to: 900, g: .16 }),
  land: t => { noise(t, .14, { f: 300, g: .28, q: .6 }); }, drink: t => [0, .12, .24].forEach((d, i) => tone(420 + i * 110, t + d, .12, { to: 700 + i * 120, g: .16, type: 'sine' })),
  warn: t => tone(980, t, .13, { to: 1500, g: .13, type: 'square', cut: 3000 }), danger: t => { tone(330, t, .35, { to: 660, g: .16, type: 'sawtooth', cut: 2500 }); },
  boom: t => { tone(90, t, .7, { to: 30, g: .8, type: 'sine' }); noise(t, .5, { f: 260, to: 80, g: .6, q: .5 }); }, thud: t => { tone(62, t, .5, { to: 28, g: .5, type: 'sine' }); noise(t, .3, { f: 160, g: .22, q: .5 }); },
  splash: t => { noise(t, .7, { f: 1500, to: 400, g: .4, q: .4 }); }, smash: t => { for (let i = 0; i < 6; i++) tone(1800 + Math.random() * 2600, t + i * .025, .25, { g: .06 }); noise(t, .4, { f: 3200, to: 900, g: .4, q: .5 }); },
  bell: t => [220, 441, 663, 926, 1190].forEach((f, i) => tone(f, t, 3.4 / (1 + i * .5), { g: .26 / (1 + i * .6), type: 'sine' })),
  valve: t => { for (let i = 0; i < 7; i++) noise(t + i * .16, .1, { f: 900 + i * 90, g: .22, q: 3 }); noise(t + 1.1, 1.4, { f: 1300, to: 300, g: .35, q: .4 }); },
  gate: t => { noise(t, 1.8, { f: 140, g: .6, q: .8 }); tone(48, t, 1.8, { g: .4, type: 'sawtooth', cut: 200 }); }, lantern: t => [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .08, .9, { g: .1, type: 'sine' })),
  flame: t => { noise(t, 1.4, { f: 420, to: 900, q: .4, g: .75 }); tone(70, t, 1.3, { to: 120, g: .3, type: 'sawtooth', cut: 420 }); }, quake: t => { tone(55, t, 1.3, { to: 24, g: .9, type: 'sine' }); noise(t, 1.2, { f: 180, to: 60, g: .8, q: .4 }); }, cyclone: t => { noise(t, 3.6, { f: 300, to: 1300, q: 1.8, g: .5 }); }, ready: t => tone(784, t, .3, { to: 1175, g: .08, type: 'sine' }),
  coin: t => { tone(988, t, .09, { g: .09, type: 'square', cut: 4000 }); tone(1319, t + .07, .22, { g: .09, type: 'square', cut: 4000 }); },
  roar: t => { tone(150, t, .9, { to: 58, g: .4, type: 'sawtooth', cut: 900 }); tone(97, t + .05, 1, { to: 45, g: .35, type: 'square', cut: 500 }); noise(t, .8, { f: 500, to: 150, g: .3, q: .6 }); }, bite: t => { noise(t, .09, { f: 900, to: 300, g: .6, q: .7 }); tone(130, t, .2, { to: 50, g: .5, type: 'sine' }); noise(t + .07, .08, { f: 2400, g: .3 }); }, throw: t => noise(t, .22, { f: 900, to: 3400, q: 2, g: .3 }), dive: t => noise(t, .7, { f: 900, to: 160, q: .5, g: .5 }), burst: t => { noise(t, .8, { f: 240, to: 1100, q: .5, g: .55 }); tone(60, t, .6, { to: 110, g: .4, type: 'sine' }); }, power: t => [440, 554, 659, 880, 1109].forEach((f, i) => tone(f, t + i * .06, .5, { g: .12 })),
  ui: t => tone(660, t, .09, { g: .09, type: 'sine' }), die: t => { tone(220, t, 1.4, { to: 55, g: .3, type: 'sawtooth', cut: 700 }); },
};
let streak = 0, lastEat = 0;
export const sfx = n => { if (ac && ac.state === 'running' && !audio.muted) lib[n]?.(ac.currentTime); };
// Pearls eaten in quick succession climb a scale.
export function eatSound() { if (!ac || ac.state !== 'running' || audio.muted) return; const t = ac.currentTime; streak = t - lastEat < 1.2 ? Math.min(streak + 1, 14) : 0; lastEat = t; tone(440 * 2 ** ([0, 2, 4, 7, 9][streak % 5] / 12 + Math.floor(streak / 5)), t, .22, { g: .13, type: 'sine' }); }

// Music: a loping gallop in A mixolydian, written for this game.
// Each land plays the tune in its own key, scale and voice
const degree = d => n => { const o = Math.floor(n / 12), k = n - o * 12; return o * 12 + (d[k] ?? k); }, SONG = [{ key: 0, scale: n => n, voice: 'triangle' }, { key: 3, scale: degree({ 4: 3, 9: 8 }), voice: 'sine' }, { key: -4, scale: degree({ 4: 3, 2: 1, 9: 8 }), voice: 'square' }];
const TUNE = [[12, , , 16, , 14, 12, , 9, , 7, ,], [9, , , 12, , , 10, , 9, , , ,], [7, , 9, 10, , 12, 14, , 16, , 14, ,], [12, , , , , 9, 7, , , , , ,], [19, , , 16, , 17, 16, , 14, , 12, ,], [14, , , 17, , , 16, , 14, , 10, ,], [9, , 10, 12, , 14, 16, , 14, 12, , 10], [12, , , , , , , , 7, , 9, ,]];
const BASS = [0, -2, 5, 0, 0, -2, 5, 0];
function schedule() {
  if (!ac || ac.state !== 'running') return; if (nextT < ac.currentTime - .5) nextT = ac.currentTime + .05;
  { const T = ac.currentTime, w = audio.wind, gust = .5 + .5 * Math.sin(T * .7) * Math.sin(T * .31 + 1); windG.gain.setTargetAtTime(audio.mode === 'home' ? .02 : .035 + gust * .04 + w * (.32 + gust * .2), T, .4); windF.frequency.setTargetAtTime(300 + gust * 260 + w * 420, T, .5); }
  const { key, scale, voice } = SONG[audio.land] || SONG[0], N = n => 110 * 2 ** ((scale(n) + key) / 12);
  while (nextT < ac.currentTime + .25) {
    const m = audio.mode, sp = { calm: .235, tense: .19, battle: .15, boss: .135, home: .22 }[m] || .2, heat = m === 'home' || m === 'tense' ? 0 : audio.heat, bar = Math.floor(step / 12) % 8, b = step % 12, t = nextT, o = { bus: musicBus };
    const n = TUNE[bar][b], hot = m === 'battle' || m === 'boss' || heat > 0;
    if (n !== undefined && !(m === 'tense' && bar % 2)) { tone(N(n + (m === 'boss' ? -12 : 0)), t, hot ? .5 : 1.1, { ...o, g: .2, cut: voice === 'square' ? 900 : hot ? 2400 : 1700, type: m === 'boss' ? 'sawtooth' : voice }); if (m === 'home' || m === 'boss') tone(N(n + 7), t, .8, { ...o, g: .07, cut: 1500 }); }
    if (b === 0) { tone(N(BASS[bar]), t, sp * 11, { ...o, g: .3, a: .2, type: 'sawtooth', cut: 260 }); tone(N(BASS[bar]), t, sp * 11, { ...o, g: .09, a: .6, type: 'sine' }); }
    if (hot) { if (b % 6 === 0) tone(110, t, .22, { ...o, to: 42, g: .7, type: 'sine' }); if (b % 6 === 3 || b === 11) noise(t, .1, { bus: musicBus, f: 1700, g: .28, q: .8 }); if (b % 2 === 0) noise(t, .04, { bus: musicBus, f: 7000, g: .07 }); if (b % 3 === 0) tone(N(BASS[bar]), t, .16, { ...o, g: .2, type: 'square', cut: 500 }); }
    else if (m === 'tense' && b === 0) tone(80, t, .3, { ...o, to: 40, g: .4, type: 'sine' });
    // a streak of beaten worms: quicker, with a new layer for each step up
    if (heat > 0 && b % 2) noise(t, .035, { bus: musicBus, f: 8200, g: .06 + heat * .02 }); if (heat > 1 && b % 3 !== 1) tone(N(BASS[bar] + 12 + [0, 7, 12, 7][b % 4]), t, .12, { ...o, g: .1, type: 'square', cut: 1500 }); if (heat > 2 && n !== undefined) tone(N(n + 12), t, .3, { ...o, g: .11, cut: 3000, type: 'triangle' });
    step++; nextT += sp * (1 - heat * .06);
  }
}
