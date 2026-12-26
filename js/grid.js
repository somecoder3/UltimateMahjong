// Gitter-Engines (ohne DOM): Vier Flüsse (Shisen-Sho) und Schiebe-Mahjong.
import { rng, shuffle, pick } from './util.js';
import { keyOf, ALL_KINDS } from './board.js';

export class Grid {
  constructor(w, h) { this.w = w; this.h = h; this.c = Array(w * h).fill(null); }
  at(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.c[y * this.w + x]; }
  xy(i) { return [i % this.w, Math.floor(i / this.w)]; }
  get remaining() { return this.c.filter(v => v !== null).length; }
  faces(n, kinds, r) { const ks = shuffle(ALL_KINDS.slice(), r).slice(0, kinds), out = [], cnt = { f: 0, s: 0 }; for (let i = 0; i < n / 2; i++) { const k = ks[i % ks.length]; for (let j = 0; j < 2; j++) out.push(k === 'f' || k === 's' ? k + (1 + cnt[k]++ % 4) : k); } return out; }
}

/** Verbinden: gleiche Steine über einen Weg mit höchstens zwei Abbiegungen. */
export class Connect extends Grid {
  constructor(w, h, shift = 'none') { super(w, h); this.shift = shift; }
  // Wegsuche über Zeilen/Spalten-Strahlen inkl. Rand (−1 … w/h)
  path(a, b) {
    const [ax, ay] = this.xy(a), [bx, by] = this.xy(b), ok = (x, y) => (x === ax && y === ay) || (x === bx && y === by) || this.at(x, y) === null;
    const hor = (y, x1, x2) => { for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) if (!ok(x, y)) return false; return true; };
    const ver = (x, y1, y2) => { for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) if (!ok(x, y)) return false; return true; };
    let best = null, bl = 1e9; const put = p => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.abs(p[i][0] - p[i - 1][0]) + Math.abs(p[i][1] - p[i - 1][1]); if (l < bl) { bl = l; best = p; } };
    for (let x = -1; x <= this.w; x++) if (hor(ay, ax, x) && ver(x, ay, by) && hor(by, x, bx)) put([[ax, ay], [x, ay], [x, by], [bx, by]]);
    for (let y = -1; y <= this.h; y++) if (ver(ax, ay, y) && hor(y, ax, bx) && ver(bx, y, by)) put([[ax, ay], [ax, y], [bx, y], [bx, by]]);
    return best && best.filter((p, i) => !i || p[0] !== best[i - 1][0] || p[1] !== best[i - 1][1]);
  }
  collapse() {
    const { w, h: H, shift } = this; if (shift === 'none') return;
    const line = (n, get, set, end) => { const v = []; for (let i = 0; i < n; i++) if (get(i) !== null) v.push(get(i)); for (let i = 0; i < n; i++) set(i, end ? (i >= n - v.length ? v[i - (n - v.length)] : null) : v[i] ?? null); };
    if (shift === 'down' || shift === 'up') for (let x = 0; x < w; x++) line(H, y => this.c[y * w + x], (y, v) => (this.c[y * w + x] = v), shift === 'down');
    if (shift === 'left' || shift === 'right') for (let y = 0; y < H; y++) line(w, x => this.c[y * w + x], (x, v) => (this.c[y * w + x] = v), shift === 'right');
    if (shift === 'center') for (let y = 0; y < H; y++) { const m = w >> 1; line(m, x => this.c[y * w + x], (x, v) => (this.c[y * w + x] = v), true); line(w - m, x => this.c[y * w + m + x], (x, v) => (this.c[y * w + m + x] = v), false); }
  }
  /** Weist Steine durch simuliertes Abräumen zu → garantiert lösbar. */
  assign(faces, r) {
    const cells = this.c.slice(), shape = cells.map(v => v !== null);
    for (let t = 0; t < 150; t++) {
      this.c = shape.map((v, i) => (v ? i : null)); const pairs = []; let left = shape.filter(Boolean).length, ok = true;
      while (left) {
        const occ = shuffle(this.c.map((v, i) => (v !== null ? i : -1)).filter(i => i >= 0), r); let found = null;
        outer: for (const a of occ) { const o2 = shuffle(occ.slice(), r); for (const b of o2) if (a !== b && this.path(a, b)) { found = [a, b]; break outer; } }
        if (!found) { ok = false; break; } pairs.push([this.c[found[0]], this.c[found[1]]]); this.c[found[0]] = this.c[found[1]] = null; this.collapse(); left -= 2;
      }
      if (ok) { const by = new Map(); faces.forEach(f => { const k = keyOf(f); (by.get(k) || by.set(k, []).get(k)).push(f); }); const ps = []; for (const l of by.values()) while (l.length > 1) ps.push([l.pop(), l.pop()]); shuffle(ps, r); this.c = shape.map(() => null); pairs.forEach(([a, b], i) => { this.c[a] = ps[i][0]; this.c[b] = ps[i][1]; }); return true; }
    }
    this.c = cells; return false;
  }
  deal(seed, kinds) { const r = rng(seed); this.c.fill('x'); return this.assign(this.faces(this.w * this.h, kinds, r), r); }
  reshuffle(seed) { return this.assign(this.c.filter(v => v !== null), rng(seed)); }
  findMove() { const by = new Map(); for (let i = 0; i < this.c.length; i++) if (this.c[i] !== null) { const k = keyOf(this.c[i]); (by.get(k) || by.set(k, []).get(k)).push(i); } for (const l of shuffle([...by.values()])) for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) if (this.path(l[a], l[b])) return [l[a], l[b]]; return null; }
  remove(a, b) { this.c[a] = this.c[b] = null; }
}

export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** Schieben: Steine (samt der davor liegenden Reihe) verschieben, bis zwei gleiche sich „sehen“. */
export class Slide extends Grid {
  sees(i) { const [x, y] = this.xy(i), k = keyOf(this.c[i]); let best = null, bd = 99; for (const [dx, dy] of DIRS) { let a = x + dx, b = y + dy, d = 1; while (a >= 0 && b >= 0 && a < this.w && b < this.h) { const v = this.at(a, b); if (v !== null) { if (keyOf(v) === k && d < bd) { bd = d; best = b * this.w + a; } break; } a += dx; b += dy; d++; } } return best; }
  /** Block, der beim Schieben in Richtung (dx,dy) mitkommt, und freie Felder davor. */
  slideInfo(i, dx, dy) { const [x, y] = this.xy(i), block = []; let a = x, b = y; const inn = () => a >= 0 && b >= 0 && a < this.w && b < this.h; while (inn() && this.at(a, b) !== null) { block.push(b * this.w + a); a += dx; b += dy; } let gap = 0; while (inn() && this.at(a, b) === null) { gap++; a += dx; b += dy; } return { block, gap }; }
  shift(block, dx, dy, n) { const st = dx + dy * this.w; for (let k = block.length - 1; k >= 0; k--) { this.c[block[k] + st * n] = this.c[block[k]]; this.c[block[k]] = null; } return block[0] + st * n; }
  allMoves() {
    const out = []; for (let i = 0; i < this.c.length; i++) if (this.c[i] !== null) { const p = this.sees(i); if (p !== null && p > i) out.push({ i, p, n: 0 }); }
    if (out.length) return out;
    for (let i = 0; i < this.c.length; i++) if (this.c[i] !== null) for (const [dx, dy] of DIRS) { const { block, gap } = this.slideInfo(i, dx, dy); for (let n = 1; n <= gap; n++) { const sv = this.c.slice(), t = this.shift(block, dx, dy, n), p = this.sees(t); this.c = sv; if (p !== null) out.push({ i, dx, dy, n, to: t, p }); } }
    return out;
  }
  findMove() { const m = this.allMoves(); return m.length ? pick(m) : null; }
  doMove(m) { let t = m.i; if (m.n) t = this.shift(this.slideInfo(m.i, m.dx, m.dy).block, m.dx, m.dy, m.n); const p = this.sees(t); this.c[t] = this.c[p] = null; }
  solvable(r, tries = 12) { const sv = this.c.slice(); let ok = false; for (let t = 0; t < tries && !ok; t++) { this.c = sv.slice(); while (this.remaining) { const m = this.allMoves(); if (!m.length) break; this.doMove(pick(m, r)); } ok = !this.remaining; } this.c = sv; return ok; }
  deal(seed, kinds) { const r = rng(seed); for (let t = 0; t < 60; t++) { this.c = shuffle(this.faces(this.w * this.h, kinds, r), r); if (this.solvable(r)) return true; } return false; }
  reshuffle(seed) { const r = rng(seed), idx = this.c.map((v, i) => (v !== null ? i : -1)).filter(i => i >= 0), f = idx.map(i => this.c[i]); for (let t = 0; t < 80; t++) { shuffle(f, r); if (t > 40) { this.c.fill(null); idx.splice(0, idx.length, ...shuffle(this.c.map((_, i) => i), r).slice(0, f.length)); } idx.forEach((i, k) => (this.c[i] = f[k])); if (this.solvable(r)) return true; } return this.allMoves().length > 0; }
}
