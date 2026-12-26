// Alle Klänge werden live erzeugt (WebAudio) – keine Audiodateien, funktioniert offline.
let ctx, sfx, mus, echo, musT = 0, nextNote = 0; let vol = { s: .7, m: 0 };
const SCALE = [0, 2, 4, 7, 9], hz = n => 220 * 2 ** ((12 * Math.floor(n / 5) + SCALE[((n % 5) + 5) % 5]) / 12);
function init() {
  if (ctx) return true; const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
  ctx = new A(); const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination); sfx = ctx.createGain(); mus = ctx.createGain(); sfx.connect(comp); mus.connect(comp);
  echo = ctx.createDelay(1); echo.delayTime.value = .38; const fb = ctx.createGain(), lp = ctx.createBiquadFilter(); fb.gain.value = .38; lp.frequency.value = 1800; echo.connect(lp); lp.connect(fb); fb.connect(echo); lp.connect(mus); apply(); return true;
}
function apply() { if (ctx) { sfx.gain.value = vol.s; mus.gain.value = vol.m * .55; } }
export function setVolumes(s, m) { vol = { s, m }; apply(); if (m > 0 && ctx) startMusic(); else stopMusic(); }
export function unlock() { if (vol.s <= 0 && vol.m <= 0) return; if (!init()) return; if (ctx.state !== 'running') ctx.resume(); if (vol.m > 0) startMusic(); }
function pluck(f, t, g = .3, d = .5, out = sfx, type = 'triangle') { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .006); a.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(a); a.connect(out); o.start(t); o.stop(t + d + .05); return a; }
let nb; function clack(t, f = 2100, g = .5) { if (!nb) { nb = ctx.createBuffer(1, 2400, ctx.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 260); } const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), a = ctx.createGain(); s.buffer = nb; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 2.2; a.gain.value = g; s.connect(b); b.connect(a); a.connect(sfx); s.start(t); pluck(f * .42, t, g * .25, .07, sfx, 'sine'); }
export function play(name, n = 0) {
  if (vol.s <= 0 || !ctx || ctx.state !== 'running') return; const t = ctx.currentTime;
  if (name === 'tap') clack(t, 1900 + Math.random() * 300, .5); else if (name === 'no') { pluck(150, t, .22, .14, sfx, 'sine'); pluck(120, t + .07, .2, .16, sfx, 'sine'); }
  else if (name === 'match') { clack(t + .1, 2400, .7); const k = 5 + Math.min(n, 9); pluck(hz(k), t + .1, .26, .55); pluck(hz(k + 2), t + .17, .22, .7); if (n > 3) pluck(hz(k + 5), t + .24, .12, .8); }
  else if (name === 'shuffle') for (let i = 0; i < 14; i++) clack(t + i * .035 + Math.random() * .02, 1500 + Math.random() * 1200, .28); else if (name === 'deal') for (let i = 0; i < 9; i++) clack(t + i * .06, 1500 + i * 80, .2);
  else if (name === 'hint') { pluck(hz(10), t, .16, .5, sfx, 'sine'); pluck(hz(12), t + .1, .16, .7, sfx, 'sine'); } else if (name === 'special') [7, 9, 11, 14].forEach((k, i) => pluck(hz(k), t + i * .05, .14, .4, sfx, 'sine'));
  else if (name === 'win') { [5, 7, 8, 10, 12, 13, 15].forEach((k, i) => pluck(hz(k), t + i * .11, .24, .9)); [5, 10, 12].forEach(k => pluck(hz(k), t + .85, .2, 2)); } else if (name === 'lose') [8, 7, 5, 3].forEach((k, i) => pluck(hz(k), t + i * .2, .2, .7, sfx, 'sine')); else if (name === 'boom') { clack(t, 300, 1); pluck(70, t, .5, .5, sfx, 'sine'); } else if (name === 'tick') pluck(900, t, .08, .04, sfx, 'square');
}
let walk = 5;
function music() { if (!ctx || ctx.state !== 'running') return; while (nextNote < ctx.currentTime + 1.2) { if (nextNote < ctx.currentTime) nextNote = ctx.currentTime + .1; if (Math.random() < .72) { walk = Math.max(0, Math.min(12, walk + [-2, -1, -1, 1, 1, 2, 3][Math.floor(Math.random() * 7)])); const a = pluck(hz(walk), nextNote, .16, 2.4, mus); a.connect(echo); if (Math.random() < .3) pluck(hz(walk + 2), nextNote + .03, .08, 2.2, mus).connect(echo); } if (Math.random() < .16) { const f = hz(Math.random() < .6 ? -5 : -3), o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, nextNote); g.gain.linearRampToValueAtTime(.12, nextNote + 1.6); g.gain.linearRampToValueAtTime(0, nextNote + 5.5); o.connect(g); g.connect(mus); o.start(nextNote); o.stop(nextNote + 5.6); } nextNote += [.55, .55, 1.1, 1.65][Math.floor(Math.random() * 4)]; } }
function startMusic() { if (!musT) { nextNote = 0; musT = setInterval(music, 400); } } function stopMusic() { clearInterval(musT); musT = 0; }
export function suspend(on) { if (ctx) on ? ctx.suspend() : ctx.resume(); }
