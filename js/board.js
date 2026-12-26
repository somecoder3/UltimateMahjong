// Brett-Engine (ohne DOM): stapelbare Layouts für Paare, Drillinge und Ablage-Spiele.
import { rng, shuffle, pick } from './util.js';

export const NUM = f => 'bcd'.includes(f[0]) && f.length === 2 && f[1] >= '1' && f[1] <= '9' && f !== 'dr' ? +f[1] : 0;
export const keyOf = f => (/^f\d/.test(f) ? 'f' : /^s\d/.test(f) ? 's' : f);
export const HONORS = ['we', 'ws', 'ww', 'wn', 'zr', 'zg', 'zw'];
export const ALL_KINDS = [...'bcd'].flatMap(s => [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => s + n)).concat(HONORS, ['f', 's']);
export function matches(a, b, ten) { if (ten) { const x = NUM(a), y = NUM(b); if (x || y) return x > 0 && y > 0 && x + y === 10; } return keyOf(a) === keyOf(b); }

export class Board {
  /** opt: {group:2|3, tray:0|4|7, top:bool, ten:bool} */
  constructor(pos, opt) {
    this.pos0 = pos; this.o = opt; const n = pos.length; this.n = n;
    this.f = Array(n).fill(''); this.s = Array(n).fill(0); this.sp = Array(n).fill(null); this.tray = []; this.setPos(pos);
  }
  setPos(pos) {
    this.pos = pos; const n = pos.length; this.over = pos.map(() => []); this.left = pos.map(() => []); this.right = pos.map(() => []);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) {
      const a = pos[i], b = pos[j], dx = b[0] - a[0], dy = Math.abs(b[1] - a[1]);
      if (b[2] > a[2] && Math.abs(dx) < 2 && dy < 2) this.over[i].push(j);
      if (b[2] === a[2] && dy < 2) { if (dx === -2) this.left[i].push(j); if (dx === 2) this.right[i].push(j); }
    }
  }
  // Zustand: 0 = Brett, 1 = weg, 2 = Ablage, 3 = Zwischenlager
  geoFree(i, s = this.s) {
    if (s[i] === 3) return true; if (s[i] !== 0) return false;
    for (const j of this.over[i]) if (s[j] === 0) return false;
    if (this.o.top) return true;
    return !(this.left[i].some(j => s[j] === 0) && this.right[i].some(j => s[j] === 0));
  }
  covered(i) { return this.over[i].some(j => this.s[j] === 0); }
  isFree(i) { const p = this.sp[i]; return !(p && (p.t === 'ice' || p.t === 'lock')) && this.geoFree(i); }
  free() { const r = []; for (let i = 0; i < this.n; i++) if (this.isFree(i)) r.push(i); return r; }
  left_() { let c = 0; for (const s of this.s) if (s === 0 || s === 3) c++; return c; }
  get remaining() { return this.left_() + this.tray.length; }

  /** Spielt das Abräumen rückwärts-sicher durch → Folge von Gruppen (Indexlisten), garantiert lösbar. */
  simulate(r, maxOpen = 1, preset = []) {
    const g = this.o.group, seq = this.o.tray > 0;
    for (let t = 0; t < 400; t++) {
      const s = this.s.slice(), res = []; let todo = s.filter(v => v === 0 || v === 3).length, order = [];
      const open = preset.map(p => ({ need: p.need, key: p.key, m: [] })); res.push(...open); let ok = true;
      const active = open.slice();
      while (todo > 0) {
        let fr = []; for (let i = 0; i < this.n; i++) if ((s[i] === 0 || s[i] === 3) && this.geoFree(i, s)) fr.push(i);
        if (seq) {
          const i = pick(fr, r); let gr;
          if (active.length && (preset.length && !active[0].m.length || active.length >= maxOpen || r() < .5 || todo <= active.reduce((a, q) => a + q.need, 0))) gr = preset.length && active[0].key ? active[0] : pick(active, r);
          else { gr = { need: g, m: [] }; res.push(gr); active.push(gr); }
          gr.m.push(i); order.push(i); s[i] = 1; todo--; if (--gr.need === 0) active.splice(active.indexOf(gr), 1);
        } else {
          if (fr.length < g) { ok = false; break; }
          const w = fr.map(i => [i, r() + this.pos[i][2] * .12 + (t > 60 ? this.pos[i][2] * .3 : 0)]).sort((a, b) => b[1] - a[1]).slice(0, g).map(a => a[0]);
          w.forEach(i => { s[i] = 1; order.push(i); }); todo -= g; res.push({ m: w });
        }
      }
      if (ok) return { groups: res, order };
    }
    return null;
  }
  deal(seed, { kinds = 18, maxOpen = 1, pool } = {}) {
    const r = rng(seed), sim = this.simulate(r, maxOpen); if (!sim) return false;
    const G = sim.groups.length, faces = this.makeFaces(G, kinds, r, pool);
    sim.groups.forEach((g, i) => { shuffle(faces[i], r); g.m.forEach((t, j) => (this.f[t] = faces[i][j])); });
    this.solution = sim.groups.map(g => g.m); return true;
  }
  makeFaces(G, kinds, r, pool) {
    const g = this.o.group, out = [];
    if (this.o.ten) {
      const set = [...'bcd'].flatMap(s => [[1, 9], [2, 8], [3, 7], [4, 6], [5, 5]].map(p => p.map(n => s + n))).concat(HONORS.slice(0, 4).map(x => [x, x]));
      const ch = shuffle(set, r).slice(0, Math.max(6, kinds)); for (let i = 0; i < G; i++) out.push(ch[i % ch.length].slice()); return shuffle(out, r);
    }
    const ks = shuffle((pool || ALL_KINDS).slice(), r).slice(0, Math.max(2, Math.min(kinds, G))), cnt = { f: 0, s: 0 };
    for (let i = 0; i < G; i++) { const k = ks[i % ks.length]; out.push(Array.from({ length: g }, () => (k === 'f' || k === 's' ? k + (1 + cnt[k]++ % 4) : k))); }
    return shuffle(out, r);
  }
  /** Mischt alle liegenden Steine so, dass das Brett danach garantiert lösbar ist. */
  reshuffle(seed) {
    const r = rng(seed), g = this.o.group, idx = []; for (let i = 0; i < this.n; i++) if (this.s[i] === 0 || this.s[i] === 3) idx.push(i);
    if (idx.length < 2) return 'none';
    const by = new Map(); for (const i of idx) { const k = this.o.ten && NUM(this.f[i]) ? 'n' + NUM(this.f[i]) : keyOf(this.f[i]); (by.get(k) || by.set(k, []).get(k)).push(this.f[i]); }
    for (const l of by.values()) shuffle(l, r);
    const preset = [], pf = [];
    if (this.tray.length) { const c = new Map(); for (const i of this.tray) { const k = keyOf(this.f[i]); c.set(k, (c.get(k) || 0) + 1); } for (const [k, v] of [...c].sort((a, b) => b[1] - a[1])) { const need = g - v; preset.push({ key: k, need }); pf.push(by.get(k).splice(0, need)); } }
    const groups = [];
    if (this.o.ten) { for (let n = 1; n <= 5; n++) { const a = by.get('n' + n) || [], b = n === 5 ? a : by.get('n' + (10 - n)) || []; while (a.length && b.length && !(n === 5 && a.length < 2)) groups.push([a.pop(), b.pop()]); } for (const [k, l] of by) if (k[0] !== 'n') while (l.length >= g) groups.push(l.splice(0, g)); }
    else for (const l of by.values()) while (l.length >= g) groups.push(l.splice(0, g));
    shuffle(groups, r);
    let sim = this.simulate(r, 1, preset), mode = 'ok';
    if (!sim) { // geometrisch unlösbar (z. B. ein einzelner Turm): Steine flach neu auslegen
      mode = 'flat'; const w = Math.max(4, Math.min(8, Math.ceil(Math.sqrt(idx.length)))), np = this.pos.map(p => p.slice()); idx.forEach((i, k) => { np[i] = [(k % w) * 2 + 1, Math.floor(k / w) * 2 + 1, 0]; });
      this.setPos(np); sim = this.simulate(r, 1, preset); if (!sim) return 'none';
    }
    const all = pf.concat(groups); sim.groups.forEach((gr, i) => { shuffle(all[i], r); gr.m.forEach((t, j) => (this.f[t] = all[i][j])); });
    this.solution = sim.groups.map(q => q.m); this.fixSpecials(); return mode;
  }

  // ── Spezialsteine ──
  addSpecials(seed, set, amount = 1) {
    const r = rng(seed ^ 0x5bd1e995), sol = this.solution, G = sol.length, used = new Set(); let link = 1;
    const at = (a, b) => { for (let k = 0; k < 40; k++) { const g = Math.floor(a + r() * (b - a)); if (g >= 0 && g < G && !used.has(g)) { used.add(g); return g; } } return -1; };
    const N = Math.max(1, Math.round(G / 14 * amount));
    for (let k = 0; k < N; k++) {
      if (set.includes('ice')) { const g = at(G * .3, G * .9); if (g > 0) { const c = Math.max(2, Math.min(9, Math.floor(g * (.3 + r() * .4)))); this.sp[sol[g][0]] = { t: 'ice', c }; } }
      if (set.includes('lock')) { const a = at(0, G * .5), b = a < 0 ? -1 : at(a + 1, G); if (b > a) { sol[a].forEach(i => (this.sp[i] = { t: 'key', l: link })); this.sp[sol[b][0]] = { t: 'lock', l: link }; link++; } }
      if (set.includes('gold')) { const g = at(0, G); if (g >= 0) sol[g].forEach(i => (this.sp[i] = { t: 'gold' })); }
      if (set.includes('bolt') && k % 2 === 0) { const g = at(0, G * .7); if (g >= 0) sol[g].forEach(i => (this.sp[i] = { t: 'bolt' })); }
      if (set.includes('bomb') && k % 2 === 0) { const g = at(G * .15, G * .8); if (g >= 0) this.sp[sol[g][0]] = { t: 'bomb', c: 12 }; }
    }
  }
  fixSpecials() { // nach dem Mischen: nichts darf sich gegenseitig blockieren
    const at = new Map(); this.solution.forEach((g, k) => g.forEach(i => at.set(i, k)));
    const keys = {}; this.sp.forEach((p, i) => { if (p?.t === 'key' && this.s[i] !== 1) keys[p.l] = Math.max(keys[p.l] ?? -1, at.get(i) ?? 0); });
    this.sp.forEach((p, i) => { if (!p || this.s[i] === 1) return; if (p.t === 'lock' && !(p.l in keys && keys[p.l] < at.get(i))) this.sp[i] = null; if (p.t === 'ice') { p.c = Math.min(p.c, at.get(i)); if (p.c <= 0) this.sp[i] = null; } });
    this.sp.forEach((p, i) => { if (p?.t === 'key' && !this.sp.some((q, j) => q?.t === 'lock' && q.l === p.l && this.s[j] === 0)) this.sp[i] = null; });
  }
  /** Nach jedem entfernten Paar: liefert Ereignisse für die Anzeige. */
  tickSpecials(removed) {
    const ev = [];
    for (const i of removed) { const p = this.sp[i]; if (!p) continue; if (p.t === 'gold') ev.push({ t: 'gold', i }); if (p.t === 'bolt') ev.push({ t: 'bolt', i }); if (p.t === 'key') this.sp.forEach((q, j) => { if (q?.t === 'lock' && q.l === p.l) { this.sp[j] = null; ev.push({ t: 'unlock', i: j }); } }); if (p.t === 'bomb') ev.push({ t: 'defused', i }); }
    this.sp.forEach((p, i) => { if (!p || this.s[i] !== 0) return; if (p.t === 'ice' && --p.c <= 0) { this.sp[i] = null; ev.push({ t: 'thaw', i }); } if (p.t === 'bomb' && this.geoFree(i) && --p.c <= 0) { this.sp[i] = null; ev.push({ t: 'boom', i }); } });
    return ev;
  }
  melt() { let n = 0; this.sp.forEach((p, i) => { if (p && (p.t === 'ice' || p.t === 'lock') && this.s[i] === 0) { this.sp[i] = null; n++; } }); return n; }

  // ── Züge ──
  /** Alle aktuell möglichen Gruppen (je Art eine). */
  moves() {
    const fr = this.free(), g = this.o.group, out = [];
    if (this.o.ten) { for (let a = 0; a < fr.length; a++) for (let b = a + 1; b < fr.length; b++) if (matches(this.f[fr[a]], this.f[fr[b]], true)) out.push([fr[a], fr[b]]); return out; }
    const by = new Map(); for (const i of fr) { const k = keyOf(this.f[i]); (by.get(k) || by.set(k, []).get(k)).push(i); }
    for (const l of by.values()) if (l.length >= g) { out.push(l.slice(0, g)); if (g === 2 && l.length === 3) out.push([l[0], l[2]], [l[1], l[2]]); }
    return out;
  }
  hasMove() { return this.o.tray ? this.left_() > 0 : this.moves().length > 0; }
  /** Zufallsdurchläufe: findet einen Zug, der nachweislich zum Ziel führt. */
  smartMove(ms = 60, r = Math.random) {
    const end = performance.now() + ms, g = this.o.group; let first = null;
    if (this.o.tray) return this.smartTray(end, r);
    const base = this.moves(); if (!base.length) return null;
    do {
      const s = this.s.slice(); first = null; let left = s.filter(v => v === 0 || v === 3).length;
      while (left > 0) {
        const by = new Map(), tot = new Map(); for (let i = 0; i < this.n; i++) if (s[i] === 0 || s[i] === 3) { const k = this.o.ten && NUM(this.f[i]) ? 'n' + Math.min(NUM(this.f[i]), 10 - NUM(this.f[i])) : keyOf(this.f[i]); tot.set(k, (tot.get(k) || 0) + 1); if (first ? this.geoFree(i, s) : this.isFree(i)) (by.get(k) || by.set(k, []).get(k)).push(i); }
        const c = []; for (const [k, l] of by) {
          if (this.o.ten && k[0] === 'n' && k !== 'n5') { const lo = l.filter(i => NUM(this.f[i]) < 5), hi = l.filter(i => NUM(this.f[i]) > 5); if (lo.length && hi.length) c.push([[pick(lo, r), pick(hi, r)], l.length === tot.get(k)]); }
          else if (l.length >= g) c.push([shuffle(l.slice(), r).slice(0, g), l.length === tot.get(k)]);
        }
        if (!c.length) break; const sure = c.find(x => x[1]), m = (sure || pick(c, r))[0]; if (!first) first = m; for (const i of m) s[i] = 1; left -= g;
      }
      if (left === 0) return { move: first, sure: true };
    } while (performance.now() < end);
    return { move: pick(base, r), sure: false };
  }
  smartTray(end, r) {
    const g = this.o.group, cap = this.o.tray; let best = null, bestLeft = 1e9;
    do {
      const s = this.s.slice(), held = new Map(); for (const i of this.tray) { const k = keyOf(this.f[i]); held.set(k, (held.get(k) || 0) + 1); }
      let h = this.tray.length, left = this.left_(); const path = [];
      while (left > 0) {
        const by = new Map(); for (let i = 0; i < this.n; i++) if ((s[i] === 0 || s[i] === 3) && this.geoFree(i, s)) { const k = keyOf(this.f[i]); (by.get(k) || by.set(k, []).get(k)).push(i); }
        let ch = []; for (const [k, l] of by) { const need = g - (held.get(k) || 0); if (l.length >= need && h + need <= cap) ch.push([k, l, need, 10 - need]); }
        if (!ch.length) { for (const [k, l] of by) if (h + 1 < cap) ch.push([k, l, 1, (held.get(k) || 0) * 2]); }
        if (!ch.length) break; const mx = Math.max(...ch.map(c => c[3])); const [k, l, n] = r() < .8 ? pick(ch.filter(c => c[3] === mx), r) : pick(ch, r);
        for (const i of shuffle(l.slice(), r).slice(0, n)) { s[i] = 1; path.push(i); left--; h++; held.set(k, (held.get(k) || 0) + 1); if (held.get(k) === g) { held.delete(k); h -= g; } }
      }
      if (left < bestLeft && path.length) { bestLeft = left; best = path; }
      if (left === 0) break;
    } while (performance.now() < end);
    if (!best) return null; const k = keyOf(this.f[best[0]]), m = []; for (const i of best) { if (keyOf(this.f[i]) !== k) break; m.push(i); if (m.length >= g) break; }
    return { move: m, sure: bestLeft === 0 };
  }
  remove(group) { for (const i of group) this.s[i] = 1; }
  /** Legt Stein i in die Ablage. → {matched:[…]|null, full:bool} */
  toTray(i) {
    this.s[i] = 2; const k = keyOf(this.f[i]); let p = -1; this.tray.forEach((j, q) => { if (keyOf(this.f[j]) === k) p = q; }); this.tray.splice(p < 0 ? this.tray.length : p + 1, 0, i);
    const same = this.tray.filter(j => keyOf(this.f[j]) === k);
    if (same.length >= this.o.group) { const m = same.slice(0, this.o.group); m.forEach(j => (this.s[j] = 1)); this.tray = this.tray.filter(j => !m.includes(j)); return { matched: m, full: false }; }
    return { matched: null, full: this.tray.length >= this.o.tray };
  }
  /** Nimmt die ersten n Steine aus der Ablage ins Zwischenlager. */
  unload(n = 3) { const m = this.tray.splice(0, n); m.forEach(i => (this.s[i] = 3)); return m; }
  snap() { return { s: this.s.join(''), f: this.f.join(','), sp: this.sp.some(Boolean) ? JSON.stringify(this.sp) : '', tray: this.tray.slice(), pos: this.pos === this.pos0 ? 0 : this.pos }; }
  load(q) { this.s = [...q.s].map(Number); this.f = q.f.split(','); this.sp = q.sp ? JSON.parse(q.sp) : Array(this.n).fill(null); this.tray = q.tray.slice(); const p = q.pos || this.pos0; if (p !== this.pos) this.setPos(p); }
}
