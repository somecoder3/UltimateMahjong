// Spielablauf & Darstellung aller Spielarten.
import { h, rng, newSeed, clamp, fmtTime, fmtNum, shuffle, pick, hash } from './util.js';
import { LAYOUTS, layoutById, trim, orient, randomLayout, bounds } from './layouts.js';
import { Board, matches, keyOf } from './board.js'; import { Connect, Slide, DIRS } from './grid.js';
import { MODES, DIFF, gridSize, randParams, slot, cfgTitle, freeShift, SHIFT_N } from './modes.js';
import { faceURL, faceName, STYLES, SETS } from './faces.js'; import { icon } from './icons.js'; import { play } from './audio.js'; import { burst, line, confetti } from './fx.js';
import { db, putGame } from './store.js'; import { dialog, toast, dialogOpen } from './ui.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const vib = p => { if (db.set.vib && navigator.userActivation?.hasBeenActive !== false) try { navigator.vibrate?.(p); } catch { /* nicht verfügbar */ } };
export function tileVars(el, w, hh) { const d = Math.max(3, Math.round(w * .11)); el.style.setProperty('--w', w + 'px'); el.style.setProperty('--h', hh + 'px'); el.style.setProperty('--d', d + 'px'); const st = STYLES[db.set.style] || STYLES.elfenbein, sh = []; for (let i = 1; i <= d; i++) { const c = i <= Math.ceil(d * .45) ? st.edge : i === d ? st.side2 : st.side; sh.push(`${i}px ${i}px 0 ${c}`); } sh.push(`${d + 2}px ${d + 3}px ${d}px rgba(0,0,0,.38)`); el.style.setProperty('--sh', sh.join(',')); return d; }
const FREE_SETS = Object.keys(SETS);

class Game {
  constructor(app, cfg, sv) { this.app = app; this.cfg = cfg; this.m = MODES[cfg.mode]; this.t = sv?.t || 0; this.score = sv?.score || 0; this.helps = sv?.helps || 0; this.used = sv?.used || {}; this.combo = 0; this.best = sv?.best || 0; this.lastM = -99; this.hist = []; this.over = false; this.idle = 0; this.cleared = sv?.cleared || 0; if (this.m.rush) this.limit = sv?.limit || [180, 150, 120][cfg.diff]; }
  faceOpt() { let set = db.set.set; if (set === 'mix') set = FREE_SETS[hash('s' + this.cfg.seed) % FREE_SETS.length]; if (this.m.o?.ten && set !== 'klassisch') set = 'gross'; return { set, style: db.set.style, idx: db.set.idx || !!this.m.o?.ten }; }
  get tools() { return ['undo', 'hint', 'shuffle']; }
  mount(root) {
    const T = { undo: ['Zurück', 'undo'], hint: ['Tipp', 'hint'], shuffle: ['Mischen', 'shuffle'], unload: ['Leeren', 'unload'], peek: ['Aufdecken', 'zoom'] };
    this.stage = h('div.stage'); this.layer = h('div.layer'); this.stage.append(this.layer);
    this.hud = {}; const st = (k, l, ic) => h('div.stat', { 'aria-label': l }, h('i', { html: icon(ic, 18) }), this.hud[k] = h('b'));
    this.root = root; root.replaceChildren(h('header.hud', null, h('button.round', { 'aria-label': 'Zur Übersicht', html: icon('back', 28), onclick: () => this.app.leave() }), h('div.info', null, h('div.ttl', null, cfgTitle(this.cfg), h('small', null, this.sub())), h('div.stats', null, st('n', 'Steine übrig', 'tiles'), (db.set.timer && !db.set.calm) || this.limit ? st('t', 'Zeit', 'clock') : null, db.set.score && !db.set.calm ? st('s', 'Punkte', 'star') : null)), h('button.round', { 'aria-label': 'Pause und Menü', html: icon('pause', 26), onclick: () => this.menu() })), this.stage, ...this.extra(), h('footer.tools', null, this.tools.map(k => { const b = h('button.tool', { 'data-k': k, onclick: () => this.tool(k) }, h('i', { html: icon(T[k][1], 28) }), h('span', null, T[k][0]), h('em')); return b; })));
    this.ro = new ResizeObserver(() => this.layout()); this.ro.observe(this.stage); this.iv = setInterval(() => this.tick(), 250); this.bind(); this.refresh();
  }
  sub() { const c = this.cfg; return (c.kind === 'free' ? '' : this.m.n + ' · ') + DIFF[c.diff] + (c.shift && c.shift !== 'none' ? ' · ' + SHIFT_N[c.shift] : ''); }
  extra() { return []; }
  bind() { }
  destroy() { clearInterval(this.iv); this.ro?.disconnect(); this.dead = true; }
  tick() {
    if (this.over || dialogOpen() || document.hidden || this.paused) return; this.t += .25; this.idle += .25;
    if (this.limit) { this.limit -= .25; if (this.limit <= 10 && this.limit % 1 === 0) play('tick'); if (this.limit <= 0) { this.limit = 0; this.timeUp(); } }
    const s = db.set.idle; if (s && this.idle >= s) { this.idle = 0; this.showHint(true); } if (this.t % 1 === 0) this.hudUpd(); if (this.t % 10 === 0) this.persist();
  }
  hudUpd() { const u = this.hud; u.n.textContent = this.left(); if (u.t) { u.t.textContent = fmtTime(this.limit ?? this.t); u.t.parentElement.classList.toggle('low', this.limit != null && this.limit <= 15); } if (u.s) u.s.textContent = fmtNum(this.score); for (const b of this.root.querySelectorAll('.tool')) { const k = b.dataset.k, c = this.count(k); b.lastChild.textContent = c === Infinity ? '' : c; b.classList.toggle('off', c <= 0 || (k === 'undo' && !this.hist.length)); } }
  refresh() { this.hudUpd(); }
  count(k) { const s = db.set.helps; return k === 'undo' && s !== '0' ? Infinity : s === 'frei' ? Infinity : +s - (this.used[k] || 0); }
  use(k, free) { this.idle = 0; if (free) return true; if (this.count(k) <= 0) { toast(db.set.helps === '0' ? 'Hilfen sind in den Optionen ausgeschaltet.' : 'Diese Hilfe ist für diese Runde aufgebraucht.'); play('no'); return false; } this.used[k] = (this.used[k] || 0) + 1; if (k !== 'undo') this.helps++; return true; }
  tool(k) { if (this.over || this.busy) return; ({ undo: () => this.undo(), hint: () => this.showHint(), shuffle: () => this.doShuffle(), unload: () => this.unload(), peek: () => this.peek() })[k](); }
  points(base, x, y) { const n = this.t - this.lastM <= 7 ? ++this.combo : (this.combo = 1); this.lastM = this.t; this.best = Math.max(this.best, n); const p = Math.round(base * (1 + (n - 1) * .15) / 5) * 5; this.score += p; if (x != null && db.set.score && !db.set.calm && db.set.anim) { const e = h('div.pop', { style: { left: x + 'px', top: y + 'px' } }, '+' + p, n > 2 ? h('small', null, n + 'er-Serie!') : null); document.body.append(e); setTimeout(() => e.remove(), 950); } play('match', n - 1); vib(12); }
  center(el) { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  stars() { return this.helps <= 1 ? 3 : this.helps <= 5 ? 2 : 1; }
  persist() { if (this.over || !this.cleared && this.t < 5) return; putGame(slot(this.cfg), { at: Date.now(), cfg: this.cfg, left: this.left(), total: this.total, t: this.t, score: this.score, helps: this.helps, used: this.used, best: this.best, limit: this.limit, cleared: this.cleared, ...this.ser() }); }
  async win() { if (this.over) return; this.over = true; putGame(slot(this.cfg), null); await sleep(500); if (this.dead) return; play('win'); vib([30, 60, 30, 60, 80]); confetti(); this.app.won(this, { stars: this.stars(), time: this.t, score: this.score }); }
  async menu() { this.persist(); const v = await dialog({ title: 'Pause', buttons: [{ t: 'Weiterspielen', v: 'go', k: 'primary', i: 'play' }, { t: 'So geht’s', v: 'help', i: 'help' }, { t: 'Neu starten', v: 're', i: 'restart' }, { t: 'Optionen', v: 'opt', i: 'gear' }, { t: 'Zur Übersicht', v: 'out', i: 'home' }] }); if (v === 'help') this.app.howto(this.cfg.mode); if (v === 're') this.app.start(this.cfg); if (v === 'opt') this.app.go('optionen'); if (v === 'out') this.app.leave(); }
  tileEl(face, i) { const e = h('div.tile', null, h('i.f')); e.dataset.i = i; this.setFace(e, face); return e; }
  setFace(e, f) { e.firstChild.style.backgroundImage = f ? faceURL(f, this.faceOpt()) : ''; e.setAttribute('aria-label', f ? faceName(f) : 'verdeckt'); }
  shake(e) { play('no'); vib(25); if (db.set.anim) e.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], 240); }
  /** Steine fliegen zusammen und verschwinden. */
  fly(els) {
    const cs = els.map(e => this.center(e)), mx = cs.reduce((a, c) => a + c[0], 0) / cs.length, my = cs.reduce((a, c) => a + c[1], 0) / cs.length, z = this.zoom || 1;
    els.forEach((e, i) => { e.classList.add('gone'); e.classList.remove('sel', 'hint'); if (!db.set.anim) { e.style.display = 'none'; return; } const w = e.offsetWidth * .52, dx = (mx - cs[i][0]) / z + (i - (els.length - 1) / 2) * w * 2, dy = (my - cs[i][1]) / z; const a = e.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(1.12)`, opacity: 1, offset: .55, easing: 'ease-in' }, { transform: `translate(${dx * .9}px,${dy}px) scale(.5)`, opacity: 0 }], { duration: 430, easing: 'cubic-bezier(.3,.7,.3,1)' }); a.onfinish = () => { if (e.classList.contains('gone')) e.style.display = 'none'; }; });
    setTimeout(() => burst(mx, my), db.set.anim ? 230 : 0); return [mx, my];
  }
  flash(els) { els.forEach(e => { e.classList.remove('hint'); void e.offsetWidth; e.classList.add('hint'); }); clearTimeout(this.ht); this.ht = setTimeout(() => els.forEach(e => e.classList.remove('hint')), 3200); }
  dealAnim(els) { if (!db.set.anim) return; play('deal'); els.forEach((e, k) => e.animate([{ transform: 'translateY(-46px) scale(1.12)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: Math.min(700, k * 7), easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' })); }
  async timeUp() { this.persist(); play('lose'); const v = await dialog({ title: 'Die Zeit ist um', body: '<p>Schon ganz nah dran! Möchtest du mit etwas Extrazeit weiterspielen?</p>', lock: true, buttons: [{ t: '+60 Sekunden', v: 'more', k: 'primary', i: 'clock' }, { t: 'Neu starten', v: 're', i: 'restart' }, { t: 'Aufhören', v: 'out', i: 'home' }] }); if (v === 'more') { this.limit = 60; this.helps += 2; this.hudUpd(); } else if (v === 're') this.app.start(this.cfg); else this.app.lost(this); }
}

export class BoardGame extends Game {
  constructor(app, cfg, sv) {
    super(app, cfg, sv); const o = this.m.o, mult = o.group; let pos;
    if (sv) pos = sv.pos; else { const portrait = this.app.portrait(); if (cfg.layout === 'zufall') { const p = { ...randParams(cfg.mode, cfg.diff, cfg.seed), ...cfg.rand }; if (!portrait) [p.cols, p.rows] = [Math.round(p.rows * 1.5), Math.max(4, Math.round(p.cols * .75))]; pos = randomLayout(cfg.seed, { ...p, mult }); } else pos = trim(orient(layoutById(cfg.layout).tiles, portrait), mult); }
    this.b = new Board(pos, o); this.sel = []; this.seen = new Set(sv?.seen || []); this.total = pos.length;
    if (sv) this.b.load(sv.snap); else { const G = pos.length / mult, kinds = o.tray === 7 ? [8, 12, 17][cfg.diff] : mult === 3 ? [8, 12, 16][cfg.diff] : o.ten ? [9, 13, 19][cfg.diff] : Math.max(4, Math.min(36, Math.round(G * [.36, .5, .62][cfg.diff]))); let s = cfg.seed; while (!this.b.deal(s, { kinds, maxOpen: o.tray ? [1, 2, 2][cfg.diff] : 1 })) s++; if (this.m.sp) this.b.addSpecials(cfg.seed, this.m.sp, [.8, 1.1, 1.5][cfg.diff]); }
    this.fresh = !sv; this.trayN = o.tray;
  }
  get tools() { return this.m.o.tray ? ['undo', 'hint', 'shuffle', 'unload'] : ['undo', 'hint', 'shuffle']; }
  left() { return this.b.remaining; }
  ser() { return { pos: this.b.pos0, snap: this.b.snap(), seen: [...this.seen] }; }
  extra() { if (!this.trayN) return []; this.shelf = h('div.shelf'); this.trayEl = h('div.tray', null, Array.from({ length: this.trayN }, () => h('div.slot'))); return [h('div.traybox', null, this.shelf, this.trayEl)]; }
  bind() {
    this.els = this.b.pos.map((p, i) => this.tileEl(this.b.f[i], i)); this.zoom = 1; this.px = this.py = 0; const pts = new Map(); let st = null, moved = false;
    const tapEl = e => e.target.closest?.('.tile');
    this.stage.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) { moved = false; st = { x: e.clientX, y: e.clientY, px: this.px, py: this.py, el: tapEl(e) }; } else if (pts.size === 2) { moved = true; const [a, b] = [...pts.values()]; st = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: this.zoom, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2, px: this.px, py: this.py }; } });
    const mv = e => { if (!pts.has(e.pointerId) || !st) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2 && st.d) { const [a, b] = [...pts.values()], r = this.stage.getBoundingClientRect(), z = clamp(st.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / st.d, 1, 3), cx = st.mx - r.left - r.width / 2, cy = st.my - r.top - r.height / 2; this.px = (a[0] + b[0]) / 2 - st.mx + cx - (cx - st.px) * z / st.z; this.py = (a[1] + b[1]) / 2 - st.my + cy - (cy - st.py) * z / st.z; this.zoom = z; this.applyZoom(); } else if (pts.size === 1 && !st.d) { const dx = e.clientX - st.x, dy = e.clientY - st.y; if (Math.hypot(dx, dy) > 12) moved = true; if (moved && this.zoom > 1) { this.px = st.px + dx; this.py = st.py + dy; this.applyZoom(); } } };
    const up = e => { if (!pts.delete(e.pointerId)) return; if (!pts.size) { if (st && !st.d && e.type === 'pointerup' && (!moved || this.zoom === 1 && Math.hypot(e.clientX - st.x, e.clientY - st.y) < 26) && st.el) this.tap(+st.el.dataset.i); st = null; } };
    this.stage.addEventListener('pointermove', mv); addEventListener('pointerup', this._up = up); addEventListener('pointercancel', up); this._cancel = up;
    this.stage.addEventListener('wheel', e => { e.preventDefault(); this.zoom = clamp(this.zoom * (e.deltaY < 0 ? 1.12 : .89), 1, 3); this.applyZoom(); }, { passive: false });
    this.shelf?.addEventListener('click', e => { const t = tapEl(e); if (t) this.tap(+t.dataset.i); });
    this.sync(); this.layout(); if (this.fresh) this.dealAnim(this.els.map((e, i) => [e, this.b.pos[i]]).sort((a, b) => a[1][2] - b[1][2] || a[1][1] - b[1][1]).map(a => a[0])); if (!this.fresh) setTimeout(() => this.check(), 300);
  }
  destroy() { super.destroy(); removeEventListener('pointerup', this._up); removeEventListener('pointercancel', this._cancel); }
  applyZoom() { const r = this.stage, mx = (this.zoom - 1) * r.clientWidth / 2, my = (this.zoom - 1) * r.clientHeight / 2; this.px = clamp(this.px, -mx, mx); this.py = clamp(this.py, -my, my); this.layer.style.transform = this.zoom === 1 ? '' : `translate(${this.px}px,${this.py}px) scale(${this.zoom})`; }
  layout() {
    const W = this.stage.clientWidth - 10, H = this.stage.clientHeight - 10; if (W < 40 || H < 40) return; const act = this.b.pos.filter((_, i) => this.b.s[i] === 0), B = bounds(this.b.pos === this.b.pos0 || !act.length ? this.b.pos : act), c = B.w / 2, r = B.h / 2, D = B.d;
    let w = Math.min(W / (c + .12 * D), 78), hh = Math.min(w * 1.4, H / (r + .1 * D)); if (hh < w * 1.2) { w = Math.min(w, H / (r * 1.2 + .12 * D)); hh = w * 1.2; } w = Math.floor(w); hh = Math.floor(hh); const d = tileVars(this.layer, w, hh);
    const tw = c * w + d + (D - 1) * d, th = r * hh + d + (D - 1) * d, ox = (this.stage.clientWidth - tw) / 2 + (D - 1) * d, oy = (this.stage.clientHeight - th) / 2 + (D - 1) * d;
    this.els.forEach((e, i) => { const [x, y, z] = this.b.pos[i]; e._x = ox + (x - B.x0) * w / 2 - z * d; e._y = oy + (y - B.y0) * hh / 2 - z * d; e._z = z * 1000 + x + y + 1; if (this.b.s[i] === 0) { e.style.left = e._x + 'px'; e.style.top = e._y + 'px'; e.style.zIndex = e._z; } });
    if (this.trayEl) { const tw2 = Math.min(innerHeight < 480 ? 38 : 56, Math.floor((this.root.clientWidth - 34) / Math.max(6.4, this.trayN) - 5)), t = this.trayEl.parentElement; tileVars(t, tw2, Math.round(tw2 * 1.3)); this.placeTray(false); } this.applyZoom();
  }
  placeTray(anim = true) {
    const slots = [...this.trayEl.querySelectorAll('.slot')], go = (e, par) => { if (e.parentElement === par && !e._mv) return; const a = e.getBoundingClientRect(); e.style.left = e.style.top = ''; e.style.zIndex = ''; e.style.display = ''; e.classList.remove('sel', 'hint', 'blk'); par.append(e); e._mv = 0; if (anim && db.set.anim && a.width) { const b = e.getBoundingClientRect(); e.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width})`, zIndex: 50 }, { transform: 'none', zIndex: 50 }], { duration: 230, easing: 'cubic-bezier(.3,.8,.3,1)' }); } };
    this.b.tray.forEach((i, k) => go(this.els[i], slots[k])); this.b.s.forEach((s, i) => { if (s === 3) go(this.els[i], this.shelf); }); this.trayEl.classList.toggle('warn', this.b.tray.length >= this.trayN - (this.trayN > 4 ? 2 : 1));
  }
  /** Gleicht alle Elemente mit dem Modell ab (nach Zurück/Mischen/Laden). */
  sync() {
    const b = this.b; this.els.forEach((e, i) => { e.getAnimations?.().forEach(a => a.cancel()); e.classList.remove('gone', 'sel', 'hint'); const s = b.s[i]; e.style.display = s === 1 ? 'none' : ''; if (s === 0 && e.parentElement !== this.layer) { this.layer.append(e); e.style.left = e._x + 'px'; e.style.top = e._y + 'px'; e.style.zIndex = e._z; } if (s === 1) this.layer.append(e); this.setFace(e, b.f[i]); }); if (this.trayEl) this.placeTray(false); this.sel = []; this.marks(); this.hudUpd();
  }
  marks() {
    const b = this.b; this.els.forEach((e, i) => { if (b.s[i] === 1) return; const g = b.geoFree(i), p = b.sp[i]; e.classList.toggle('blk', db.set.dim && b.s[i] === 0 && !g); if (this.m.fog) { if (g) this.seen.add(i); const hid = !this.seen.has(i); if (e.classList.contains('back') !== hid) { e.classList.toggle('back', hid); if (!hid && db.set.anim) e.animate([{ transform: 'rotateY(90deg)' }, { transform: 'none' }], 220); } } const sg = p ? p.t + (p.c || p.l || '') : ''; if (e._sp !== sg) { e._sp = sg; e.querySelector('.sp')?.remove(); if (p) e.append(h('i.sp.' + p.t, { html: SPX[p.t](p) })); } });
  }
  why(i) { const p = this.b.sp[i], n = db.seen.why || 0; if (p?.t === 'ice') return toast(`Noch gefroren – taut nach ${p.c} ${p.c === 1 ? 'Paar' : 'Paaren'} auf.`); if (p?.t === 'lock') return toast('Verschlossen – entferne zuerst das Paar mit dem Schlüssel.'); if (n < 6) { db.seen.why = n + 1; toast(this.b.covered(i) ? 'Auf diesem Stein liegt noch ein anderer.' : 'Dieser Stein ist links und rechts eingeklemmt.'); } }
  tap(i) {
    if (this.over || this.busy || dialogOpen()) return; const b = this.b, e = this.els[i]; if (b.s[i] === 1 || b.s[i] === 2) return; this.idle = 0;
    if (!b.isFree(i)) { this.shake(e); this.why(i); return; }
    if (this.trayN) return b.tray.length >= this.trayN ? this.full() : this.tapTray(i);
    const k = this.sel.indexOf(i); if (k >= 0) { this.sel.splice(k, 1); e.classList.remove('sel'); this.glow(); play('tap'); return; }
    const g = b.o.group, ok = this.sel.length && matches(b.f[this.sel[0]], b.f[i], b.o.ten); if (!ok) { this.sel.forEach(j => this.els[j].classList.remove('sel')); this.sel = []; } this.sel.push(i); e.classList.add('sel');
    if (this.sel.length === g) { const s = this.sel; this.sel = []; this.glow(); this.take(s); } else { play('tap'); vib(6); this.glow(); }
  }
  glow() { if (!db.set.match) return; const s = this.sel[0]; this.els.forEach((e, i) => e.classList.toggle('mt', s != null && !this.sel.includes(i) && this.b.s[i] === 0 && this.b.isFree(i) && matches(this.b.f[s], this.b.f[i], this.b.o.ten))); }
  push() { this.hist.push({ q: this.b.snap(), score: this.score, cl: this.cleared }); if (this.hist.length > 200) this.hist.shift(); }
  take(g, chain) {
    if (!chain) this.push(); const b = this.b; b.remove(g); this.cleared += g.length; const [x, y] = this.fly(g.map(i => this.els[i])); this.points(b.o.group === 3 ? 180 : 100, x, y); if (this.limit != null) this.limit = Math.min(300, this.limit + [6, 5, 4][this.cfg.diff]);
    const ev = b.tickSpecials(g); let boom = false, bolt = false; for (const v of ev) { const c = this.center(this.els[v.i]); if (v.t === 'gold' && g[0] === v.i || v.t === 'gold' && !g.includes(v.i)) { this.score += 250; this.gold = (this.gold || 0) + 1; toast('Goldpaar! +250', { ms: 1200, ic: 'star' }); } if (v.t === 'bolt') bolt = true; if (v.t === 'thaw' || v.t === 'unlock') { burst(...c, 12, v.t === 'thaw' ? ['#c9efff', '#fff'] : ['#ffd257', '#b98a35']); play('special'); } if (v.t === 'boom') { boom = true; burst(...c, 34, ['#ff7b3a', '#ffd257', '#d6492f']); } }
    this.marks(); this.hudUpd(); this.persist();
    if (boom) { play('boom'); toast('Peng! Der Knallfrosch hat alles durcheinandergewirbelt.'); this.later(420, () => this.mix()); }
    else if (bolt && b.remaining) this.later(480, () => { const m = b.smartMove(40); if (m) { const s = m.move.map(i => this.els[i]); burst(...this.center(s[0]), 16, ['#fff', '#9fd8ff', '#ffe04d']); toast('Blitz! Ein Paar extra.', { ms: 1100 }); this.take(m.move, true); } });
    this.check();
  }
  later(ms, f) { this.busy = true; setTimeout(() => { this.busy = false; if (!this.dead) f(); }, ms); }
  tapTray(i) {
    const b = this.b; this.push(); const before = b.tray.slice(), res = b.toTray(i); this.cleared++; play('tap'); vib(6);
    if (res.matched) { const show = b.tray; let p = before.findLastIndex(j => keyOf(b.f[j]) === keyOf(b.f[i])); const vis = before.slice(); vis.splice(p + 1, 0, i); b.tray = vis; this.placeTray(); b.tray = show; const els = res.matched.map(j => this.els[j]); els.forEach(e => (e._mv = 1)); setTimeout(() => { if (this.dead || res.matched.some(j => b.s[j] !== 1)) return; const [x, y] = this.fly(els); this.points(b.o.group === 3 ? 180 : 100, x, y - 50); this.hudUpd(); setTimeout(() => this.placeTray(), 60); }, db.set.anim ? 210 : 0); } else this.placeTray();
    this.marks(); this.hudUpd(); this.persist(); if (res.full) { this.later(450, () => this.full()); return; } this.check();
  }
  async full() {
    play('lose'); const v = await dialog({ title: 'Die Ablage ist voll', body: '<p>Kein Problem – so geht es weiter:</p>', lock: true, buttons: [{ t: 'Ablage leeren & weiter', v: 'un', k: 'primary', i: 'unload' }, { t: 'Letzten Zug zurück', v: 'undo', i: 'undo' }, { t: 'Neu starten', v: 're', i: 'restart' }] });
    if (this.dead) return; if (v === 'un') this.unload(true); else if (v === 'undo') this.undo(true); else this.app.start(this.cfg);
  }
  unload(force) { if (!this.b.tray.length) return toast('Die Ablage ist schon leer.'); if (!this.use('unload', force)) return; if (force) this.helps++; this.push(); this.b.unload(3); play('shuffle'); this.placeTray(); this.marks(); this.hudUpd(); this.persist(); }
  undo(force) { const q = this.hist.pop(); if (!q) return toast('Es gibt nichts zurückzunehmen.'); if (!this.use('undo', force)) { this.hist.push(q); return; } this.b.load(q.q); this.score = q.score; this.cleared = q.cl; this.combo = 0; play('tap'); this.sync(); this.layout(); this.persist(); }
  showHint(auto) { if (this.over || this.busy) return; const m = this.b.smartMove(80); if (!m) return; if (!this.use('hint', auto)) return; this.sel.forEach(j => this.els[j].classList.remove('sel')); this.sel = []; if (this.zoom > 1) { this.zoom = 1; this.px = this.py = 0; this.applyZoom(); } this.flash(m.move.map(i => this.els[i])); play('hint'); if (!m.sure && !auto && !this.trayN) toast('Tipp: Vielleicht hilft jetzt auch „Mischen“.', { ms: 2200 }); this.hudUpd(); }
  doShuffle(force) { if (!this.use('shuffle', force)) return; if (force) this.helps++; this.push(); this.mix(); }
  mix() { const r = this.b.reshuffle(newSeed()); if (r === 'none') return; play('shuffle'); vib([15, 30, 15]); this.sync(); if (r === 'flat') this.layout(); if (db.set.anim) this.els.forEach((e, i) => { if (this.b.s[i] === 0) e.animate([{ transform: 'none' }, { transform: `translate(${(Math.random() - .5) * 60}px,${(Math.random() - .5) * 60}px) rotate(${(Math.random() - .5) * 30}deg)`, offset: .5 }, { transform: 'none' }], { duration: 480, easing: 'ease-in-out' }); }); this.persist(); this.hudUpd(); this.check(); }
  async check() {
    const b = this.b; if (this.over) return; if (!b.remaining) return this.win(); if (this.trayN && b.tray.length >= this.trayN && !this.busy) return dialogOpen() ? undefined : this.full(); if (b.hasMove() || this.busy) return; if (b.sp.some(Boolean) && b.melt()) { this.marks(); play('special'); toast('Kein Zug mehr frei – Eis und Schlösser haben sich gelöst.'); if (b.hasMove()) return; }
    await sleep(500); if (this.dead || this.over || b.hasMove() || dialogOpen()) return;
    const v = await dialog({ title: 'Kein Zug mehr möglich', body: `<p>Noch ${b.remaining} Steine. Nach dem Mischen ist das Brett garantiert lösbar.</p>`, lock: true, buttons: [{ t: 'Mischen & weiter', v: 'mix', k: 'primary', i: 'shuffle' }, this.hist.length ? { t: 'Letzten Zug zurück', v: 'undo', i: 'undo' } : null, { t: 'Neu starten', v: 're', i: 'restart' }].filter(Boolean) });
    if (this.dead) return; if (v === 'mix') this.doShuffle(true); else if (v === 'undo') this.undo(true); else this.app.start(this.cfg);
  }
}
const SPX = {
  ice: p => `<svg viewBox="0 0 60 80" preserveAspectRatio="none"><rect width="60" height="80" rx="8" fill="#8fd6ff" opacity=".5"/><path d="M4 18 18 4M8 30 30 6M40 74 56 54M52 76 57 69" stroke="#fff" stroke-width="2.5" fill="none"/></svg><b>${p.c}</b>`, lock: p => `<svg viewBox="0 0 60 80"><path d="M4 8 56 72M56 8 4 72" stroke="#4a4f57" stroke-width="6" stroke-dasharray="7 3"/><path d="M20 40V30a10 10 0 0120 0v10" fill="none" stroke="#7d5a14" stroke-width="5"/><rect x="14" y="37" width="32" height="25" rx="5" fill="${KC[(p.l - 1) % 4]}" stroke="#0005"/><circle cx="30" cy="47" r="3.5"/><path d="M30 47V55" stroke="#000" stroke-width="3"/></svg>`,
  key: p => `<svg viewBox="0 0 60 80"><circle cx="45" cy="65" r="14" fill="${KC[(p.l - 1) % 4]}" stroke="#fff" stroke-width="2"/><g stroke="#241a05" stroke-width="3" fill="none"><circle cx="41" cy="65" r="4"/><path d="M45 65H54M51 65V69"/></g></svg>`, gold: () => '', bolt: () => `<svg viewBox="0 0 60 80"><circle cx="45" cy="65" r="14" fill="#2563c9" stroke="#fff" stroke-width="2"/><path d="M47 54 38 67H45L42 76 52 63H45z" fill="#ffe04d"/></svg>`,
  bomb: p => `<svg viewBox="0 0 60 80"><path d="M50 50q3-8 9-7" stroke="#8a5a20" stroke-width="2.5" fill="none"/><circle cx="43" cy="63" r="15" fill="#c8302a" stroke="#fff" stroke-width="2"/></svg><b>${p.c}</b>`,
};
const KC = ['#ffcf4a', '#8fd3ff', '#ff9fb5', '#a8e08a'];

class GridGame extends Game {
  bind() { this.els = {}; this.g.c.forEach((f, i) => { if (f !== null) { const e = this.tileEl(f, i); this.els[this.ids[i]] = e; this.layer.append(e); } }); this.layer.classList.add('glide'); this.events(); this.layout(); if (this.fresh) this.dealAnim(Object.values(this.els)); }
  ini(g, sv) { this.g = g; this.fresh = !sv; this.total = g.w * g.h; if (sv) g.c = sv.c; this.ids = g.c.map((v, i) => (v === null ? null : i)); this.nid = g.c.length; }
  left() { return this.g.remaining; } ser() { return { c: this.g.c, w: this.g.w, h: this.g.h }; }
  cell(i) { const [x, y] = this.g.xy(i); return [this.ox + x * this.cw, this.oy + y * this.ch]; }
  layout() { const W = this.stage.clientWidth, H = this.stage.clientHeight, p = this.pad || 0; if (W < 40 || H < 40) return; let w = Math.min((W - 12) / (this.g.w + p * 2 + .1), 78), hh = Math.min(w * 1.38, (H - 12) / (this.g.h + p * 2 + .1)); if (hh < w * 1.15) w = hh / 1.15; w = Math.floor(w); hh = Math.floor(hh); this.cw = w; this.ch = hh; tileVars(this.layer, w - 1, hh - 1); this.ox = (W - this.g.w * w - 4) / 2; this.oy = (H - this.g.h * hh - 4) / 2; this.place(); }
  place() { this.ids.forEach((id, i) => { if (id === null) return; const e = this.els[id], [x, y] = this.cell(i); e.dataset.i = i; e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.zIndex = i + 1; }); }
  mid(i) { const r = this.stage.getBoundingClientRect(), [x, y] = this.cell(i); return [r.left + x + this.cw / 2, r.top + y + this.ch / 2]; }
  push() { this.hist.push({ c: this.g.c.slice(), ids: this.ids.slice(), s: this.score, cl: this.cleared }); }
  undo() { const q = this.hist.pop(); if (!q) return toast('Es gibt nichts zurückzunehmen.'); if (!this.use('undo')) { this.hist.push(q); return; } this.g.c = q.c; this.ids = q.ids; this.score = q.s; this.cleared = q.cl; this.sel = null; this.ids.forEach((id, i) => { if (id === null) return; const e = this.els[id]; e.getAnimations().forEach(a => a.cancel()); e.classList.remove('gone', 'sel', 'hint'); e.style.display = ''; this.setFace(e, this.g.c[i]); }); this.place(); play('tap'); this.hudUpd(); this.persist(); }
  doShuffle(force) { if (!this.use('shuffle', force)) return; if (force) this.helps++; this.push(); const ids = this.ids.filter(v => v !== null); this.g.reshuffle(newSeed()); let k = 0; this.ids = this.g.c.map(v => (v === null ? null : ids[k++])); this.ids.forEach((id, i) => { if (id !== null) { this.setFace(this.els[id], this.g.c[i]); this.els[id].classList.remove('sel', 'hint'); if (db.set.anim) this.els[id].animate([{ transform: 'none' }, { transform: `translate(${(Math.random() - .5) * 60}px,${(Math.random() - .5) * 60}px) rotate(${(Math.random() - .5) * 30}deg)`, offset: .5 }, { transform: 'none' }], 460); } }); this.sel = null; this.place(); play('shuffle'); this.hudUpd(); this.persist(); this.check(); }
  async check() { if (this.over) return; if (!this.g.remaining) return this.win(); if (this.g.findMove()) return; await sleep(550); if (this.dead || this.g.findMove() || dialogOpen()) return; const v = await dialog({ title: 'Kein Zug mehr möglich', body: '<p>Einmal kräftig mischen, dann geht es weiter.</p>', lock: true, buttons: [{ t: 'Mischen & weiter', v: 'mix', k: 'primary', i: 'shuffle' }, this.hist.length ? { t: 'Letzten Zug zurück', v: 'undo', i: 'undo' } : null, { t: 'Neu starten', v: 're', i: 'restart' }].filter(Boolean) }); if (this.dead) return; if (v === 'mix') this.doShuffle(true); else if (v === 'undo') { this.undo(); this.check(); } else this.app.start(this.cfg); }
  removePair(a, b) { const ea = this.els[this.ids[a]], eb = this.els[this.ids[b]], [x, y] = this.fly([ea, eb]); this.g.c[a] = this.g.c[b] = null; this.ids[a] = this.ids[b] = null; this.cleared += 2; this.points(100, x, y); }
}

export class ConnectGame extends GridGame {
  constructor(app, cfg, sv) { super(app, cfg, sv); let [w, hh] = gridSize('connect', cfg.diff); if (!app.portrait()) [w, hh] = [hh + 2 & ~1, w]; if (w * hh % 2) hh++; if (this.m.grav && !cfg.shift) cfg.shift = freeShift(cfg.seed); const g = new Connect(sv?.w || w, sv?.h || hh, cfg.shift || 'none'); if (!sv) { let s = cfg.seed; while (!g.deal(s, [10, 18, 30][cfg.diff])) s++; } this.ini(g, sv); this.pad = .32; this.sel = null; }
  events() { this.stage.addEventListener('pointerdown', e => { const t = e.target.closest('.tile'); if (t) this.tap(+t.dataset.i); }); }
  pt(p) { const r = this.stage.getBoundingClientRect(), f = (v, n, c, o) => o + (v < 0 ? -.2 : v >= n ? n + .2 : v + .5) * c; return [r.left + f(p[0], this.g.w, this.cw, this.ox), r.top + f(p[1], this.g.h, this.ch, this.oy)]; }
  tap(i) {
    if (this.over || dialogOpen() || this.g.c[i] == null) return; this.idle = 0; const E = j => this.els[this.ids[j]], e = E(i), s = this.sel;
    if (s === null) { this.sel = i; e.classList.add('sel'); return play('tap'); } if (s === i) { this.sel = null; e.classList.remove('sel'); return play('tap'); }
    if (!matches(this.g.c[s], this.g.c[i])) { E(s).classList.remove('sel'); this.sel = i; e.classList.add('sel'); return play('tap'); }
    const p = this.g.path(s, i); if (!p) { this.shake(e); E(s).classList.remove('sel'); this.sel = i; e.classList.add('sel'); if ((db.seen.path = (db.seen.path || 0) + 1) < 5) toast('Kein Weg mit höchstens zwei Ecken frei.'); return; }
    this.push(); this.sel = null; line(p.map(q => this.pt(q))); this.removePair(s, i); if (this.g.shift !== 'none') { const c = new Connect(this.g.w, this.g.h, this.g.shift); c.c = this.ids; c.collapse(); this.ids = c.c; this.g.collapse(); setTimeout(() => !this.dead && this.place(), db.set.anim ? 260 : 0); } this.hudUpd(); this.persist(); this.check();
  }
  showHint(auto) { const m = this.g.findMove(); if (!m || !this.use('hint', auto)) return; this.flash(m.map(i => this.els[this.ids[i]])); play('hint'); this.hudUpd(); }
}

export class SlideGame extends GridGame {
  constructor(app, cfg, sv) { super(app, cfg, sv); let [w, hh] = gridSize('slide', cfg.diff); if (!app.portrait()) [w, hh] = [Math.max(w, hh) + 2, Math.min(w, hh)]; if (w * hh % 2) w++; const g = new Slide(sv?.w || w, sv?.h || hh); if (!sv) { let s = cfg.seed; while (!g.deal(s, [9, 14, 20][cfg.diff])) s++; } this.ini(g, sv); }
  events() {
    let d = null; const S = this.stage;
    const calc = e => { const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.ax && Math.hypot(dx, dy) > 9) d.ax = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; if (!d.ax) return; const v = d.ax === 'x' ? dx : dy, c = d.ax === 'x' ? this.cw : this.ch, sg = Math.sign(v) || 1, dir = d.ax === 'x' ? [sg, 0] : [0, sg]; if (sg !== d.sg) { this.reset(d); d.sg = sg; d.info = this.g.slideInfo(d.i, ...dir); d.dir = dir; d.pv = {}; } const off = Math.min(Math.abs(v), d.info.gap * c); d.n = Math.round(off / c); for (const b of d.info.block) { const el = this.els[this.ids[b]]; el.style.translate = `${dir[0] * off}px ${dir[1] * off}px`; el.classList.add('drag'); }
      if (!(d.n in d.pv)) { let p = null; if (d.n) { const sv = this.g.c.slice(), t = this.g.shift(d.info.block, ...dir, d.n); p = this.g.sees(t); this.g.c = sv; } d.pv[d.n] = p; } const p = d.pv[d.n]; if (p !== d.p) { if (d.p != null) this.els[this.ids[d.p]]?.classList.remove('sel'); if (p != null) { this.els[this.ids[p]].classList.add('sel'); vib(8); } d.p = p; } };
    S.addEventListener('pointerdown', e => { const t = e.target.closest('.tile'); if (!t || this.over || d || dialogOpen()) return; this.idle = 0; d = { i: +t.dataset.i, x: e.clientX, y: e.clientY, id: e.pointerId, el: t }; t.classList.add('sel'); try { S.setPointerCapture(e.pointerId); } catch { /* egal */ } });
    S.addEventListener('pointermove', e => { if (d && e.pointerId === d.id) calc(e); });
    const end = e => { if (!d || e.pointerId !== d.id) return; const q = d; d = null; q.el.classList.remove('sel'); if (q.p != null) this.els[this.ids[q.p]]?.classList.remove('sel'); if (e.type === 'pointercancel') { this.reset(q); return; }
      if (!q.ax) { const p = this.g.sees(q.i); if (p === null) { this.shake(q.el); if ((db.seen.slide = (db.seen.slide || 0) + 1) < 5) toast('Kein gleicher Stein in Sicht – ziehe ihn in eine Richtung.'); return; } this.push(); this.removePair(q.i, p); return this.done(); }
      if (q.n && q.pv[q.n] != null) { this.push(); const st = q.dir[0] + q.dir[1] * this.g.w, B = q.info.block; for (let k = B.length - 1; k >= 0; k--) { this.ids[B[k] + st * q.n] = this.ids[B[k]]; this.ids[B[k]] = null; } const t = this.g.shift(B, ...q.dir, q.n), p = this.g.sees(t); this.layer.classList.remove('glide'); this.reset(q, true); this.place(); void this.layer.offsetWidth; this.layer.classList.add('glide'); this.removePair(t, p); return this.done(); }
      if (q.n) play('no'); this.reset(q); };
    S.addEventListener('pointerup', end); S.addEventListener('pointercancel', end);
  }
  reset(q, fast) { if (q.info) for (const el of Object.values(this.els)) if (el.classList.contains('drag')) { const f = el.style.translate; el.style.translate = ''; el.classList.remove('drag'); if (!fast && db.set.anim && f) el.animate([{ translate: f }, { translate: '0px 0px' }], { duration: 160, easing: 'ease-out' }); } }
  done() { this.hudUpd(); this.persist(); this.check(); }
  showHint(auto) {
    const m = this.g.findMove(); if (!m || !this.use('hint', auto)) return; const a = this.els[this.ids[m.i]], b = this.els[this.ids[m.n ? this.partner(m) : m.p]]; this.flash([a, b]); play('hint');
    if (m.n) { const A = { '1,0': 'nach rechts', '-1,0': 'nach links', '0,1': 'nach unten', '0,-1': 'nach oben' }[m.dx + ',' + m.dy]; toast(`Schiebe den wippenden Stein ${A}.`, { ms: 3200 }); if (db.set.anim) a.animate([{ translate: '0 0' }, { translate: `${m.dx * this.cw * .35}px ${m.dy * this.ch * .35}px` }, { translate: '0 0' }], { duration: 800, iterations: 3 }); } this.hudUpd();
  }
  partner(m) { const { block } = this.g.slideInfo(m.i, m.dx, m.dy), st = m.dx + m.dy * this.g.w, k = block.findIndex(b => b + st * m.n === m.p); return k > 0 ? block[k] : m.p; }
}

export class MemoryGame extends Game {
  constructor(app, cfg, sv) { super(app, cfg, sv); let [w, hh] = gridSize('memory', cfg.diff); if (!app.portrait()) [w, hh] = [hh, w]; this.w = sv?.w || w; this.h = sv?.h || hh; this.total = this.w * this.h; this.moves = sv?.moves || 0; if (sv) this.c = sv.c; else { const r = rng(cfg.seed), b = new Connect(this.w, this.h); this.c = shuffle(b.faces(this.total, this.total / 2, r).map(f => (keyOf(f) === 'f' ? 'f1' : keyOf(f) === 's' ? 's2' : f)), r); } this.open = []; this.fresh = !sv; }
  get tools() { return ['hint', 'peek']; } left() { return this.c.filter(Boolean).length; } ser() { return { c: this.c, w: this.w, h: this.h, moves: this.moves }; }
  stars() { const p = this.total / 2, q = this.moves + this.helps * 2; return q <= p * 2 ? 3 : q <= p * 3 ? 2 : 1; }
  sub() { return super.sub() + ' · ' + (this.moves || 0) + (this.moves === 1 ? ' Versuch' : ' Versuche'); }
  bind() { this.els = this.c.map((f, i) => { const e = this.tileEl(f || 'b1', i); e.classList.add('back'); if (!f) e.style.display = 'none'; this.layer.append(e); return e; }); this.stage.addEventListener('pointerdown', e => { const t = e.target.closest('.tile'); if (t) this.tap(+t.dataset.i); }); this.layout(); if (this.fresh) this.dealAnim(this.els); }
  layout() { const W = this.stage.clientWidth, H = this.stage.clientHeight; if (W < 40 || H < 40) return; const gap = 7; let w = Math.min((W - 16) / this.w - gap, 92), hh = Math.min(w * 1.34, (H - 16) / this.h - gap); w = Math.floor(Math.min(w, hh / 1.1)); hh = Math.floor(hh); tileVars(this.layer, w, hh); const ox = (W - this.w * (w + gap)) / 2, oy = (H - this.h * (hh + gap)) / 2; this.els.forEach((e, i) => { e.style.left = ox + (i % this.w) * (w + gap) + 'px'; e.style.top = oy + Math.floor(i / this.w) * (hh + gap) + 'px'; }); }
  turn(i, up) { const e = this.els[i]; if (!db.set.anim) return e.classList.toggle('back', !up); e.animate([{ transform: 'none' }, { transform: 'scaleX(0)' }], 110).onfinish = () => { e.classList.toggle('back', !up); e.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], 120); }; }
  tap(i) {
    if (this.over || dialogOpen() || this.peeking || !this.c[i]) return; this.idle = 0; if (this.open.length === 2) this.closeOpen(); if (this.open.includes(i)) return; play('tap'); this.turn(i, true); this.open.push(i); if (this.open.length < 2) return; this.moves++; this.cleared ||= 1; const [a, b] = this.open;
    if (this.c[a] === this.c[b]) { this.open = []; this.c[a] = this.c[b] = null; this.cleared += 2; setTimeout(() => { if (this.dead) return; const [x, y] = this.fly([this.els[a], this.els[b]]); this.points(120, x, y); this.hudUpd(); this.persist(); if (!this.left()) this.win(); }, 420); } else { clearTimeout(this.ct); this.ct = setTimeout(() => this.closeOpen(), 1300); } this.root.querySelector('.ttl small').textContent = this.sub(); this.persist();
  }
  closeOpen() { clearTimeout(this.ct); this.open.forEach(i => this.turn(i, false)); this.open = []; }
  showHint(auto) { if (this.peeking) return; if (this.open.length === 2) this.closeOpen(); const a = this.open[0] ?? this.c.findIndex((f, i) => f && !this.open.includes(i)); if (a < 0) return; const b = this.c.findIndex((f, i) => i !== a && f === this.c[a]); if (b < 0 || !this.use('hint', auto)) return; this.flash([this.els[a], this.els[b]]); play('hint'); this.hudUpd(); }
  peek() { if (this.peeking || !this.use('peek')) return; this.closeOpen(); this.peeking = true; const l = this.c.map((f, i) => (f ? i : -1)).filter(i => i >= 0); l.forEach(i => this.turn(i, true)); play('hint'); this.hudUpd(); setTimeout(() => { if (this.dead) return; l.forEach(i => this.turn(i, false)); setTimeout(() => (this.peeking = false), 260); }, 1800); }
}
export const ENG = { board: BoardGame, connect: ConnectGame, slide: SlideGame, memory: MemoryGame };
