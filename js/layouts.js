// Layouts: Halbraster-Koordinaten, jeder Stein belegt 2×2 Einheiten.
// m = Höhenkarte (Ziffer = Stapelhöhe), b = zusätzliche Blöcke [x, y, z, spalten, zeilen] im Halbraster.
import { rng } from './util.js';

const RAW = [
  // — Handlich: große Steine, ideal für Hochkant-Handys —
  { id: 'pagode', n: 'Pagode', c: 'Handlich', m: ['..22..', '.1331.', '123321', '.1441.', '123321', '.1331.', '122221'] },
  { id: 'herz', n: 'Herz', c: 'Handlich', m: ['.22.22.', '2332332', '2334332', '2344432', '.23432.', '..232..', '...1...'] },
  { id: 'blume', n: 'Lotusblüte', c: 'Handlich', m: ['..11..', '.2222.', '223322', '134431', '223322', '.2222.', '..11..'] },
  { id: 'diamant', n: 'Diamant', c: 'Handlich', m: ['...1...', '..222..', '.23332.', '1234321', '.23332.', '..222..', '...1...'] },
  { id: 'tuerme', n: 'Vier Türme', c: 'Handlich', m: ['331133', '331133', '112211', '112211', '331133', '331133'] },
  { id: 'kreuz', n: 'Kreuzweg', c: 'Handlich', m: ['..22..', '..33..', '223322', '334433', '223322', '..33..', '..22..'] },
  { id: 'laterne', n: 'Laterne', c: 'Handlich', m: ['..11..', '.1221.', '123321', '133331', '133331', '123321', '.1221.', '..11..'] },
  { id: 'fenster', n: 'Mondfenster', c: 'Handlich', m: ['122221', '233332', '23..32', '23..32', '23..32', '233332', '122221'] },
  { id: 'treppe', n: 'Teehaustreppe', c: 'Handlich', m: ['1111..', '12221.', '123321', '123321', '.12221', '..1111'] },
  { id: 'sanduhr', n: 'Sanduhr', c: 'Handlich', m: ['222222', '.3333.', '..44..', '..33..', '..44..', '.3333.', '222222'] },
  // — Motive —
  { id: 'schmetterling', n: 'Schmetterling', c: 'Motive', m: ['11....11', '122..221', '12322321', '.123321.', '..1441..', '.123321.', '12322321', '122..221', '11....11'] },
  { id: 'fisch', n: 'Koi', c: 'Motive', m: ['...22...', '..2332..', '.233332.', '.234432.', '.234432.', '..2332..', '...22...', '..1221..', '.12..21.'] },
  { id: 'katze', n: 'Katze', c: 'Motive', m: ['2......2', '32....23', '33222233', '23333332', '23433432', '23344332', '.233332.', '..2222..'] },
  { id: 'krone', n: 'Kaiserkrone', c: 'Motive', m: ['2..22..2', '2..33..2', '32.33.23', '33344333', '33344333', '22222222', '22222222'] },
  { id: 'baum', n: 'Kiefer', c: 'Motive', m: ['...22...', '..2332..', '.123321.', '..2332..', '.234432.', '12333321', '...22...', '...22...', '..1221..'] },
  { id: 'schiff', n: 'Dschunke', c: 'Motive', m: ['...2....', '..232...', '.23332..', '2333332.', '...2....', '22222222', '.333333.', '..2222..'] },
  { id: 'stern', n: 'Glücksstern', c: 'Motive', m: ['...22...', '...33...', '22333322', '.234432.', '..3443..', '.233332.', '.22..22.', '22....22'] },
  { id: 'schildi', n: 'Kleine Schildkröte', c: 'Motive', m: ['...11...', '1.2222.1', '11333311', '.134431.', '.134431.', '11333311', '1.2222.1', '...11...'] },
  { id: 'mond', n: 'Mondsichel', c: 'Motive', m: ['..2222..', '.23332..', '2333....', '233.....', '233.....', '2333...2', '.2333322', '..22222.'] },
  { id: 'spinne', n: 'Spinne', c: 'Motive', m: ['1.1..1.1', '1.1221.1', '.123321.', '11344311', '11344311', '.123321.', '1.1221.1', '1.1..1.1'] },
  { id: 'vogel', n: 'Kranich', c: 'Motive', m: ['22....22', '222..222', '.233332.', '..3443..', '..3443..', '..2332..', '...22...', '..1221..', '.1.22.1.'] },
  { id: 'fuchs', n: 'Fuchs', c: 'Motive', m: ['33....33', '33311333', '23333332', '22344322', '.234432.', '..2332..', '...22...'] },
  // — Bauwerke —
  { id: 'tempel', n: 'Tempel', c: 'Bauwerke', m: ['...22...', '..2332..', '.233332.', '22222222', '.3.33.3.', '.3.33.3.', '.3.33.3.', '22222222'] },
  { id: 'bruecke', n: 'Brücke', c: 'Bauwerke', m: ['22222222', '33333333', '33344333', '33.33.33', '33....33', '22....22', '22....22'] },
  { id: 'torii', n: 'Torii', c: 'Bauwerke', m: ['22222222', '33333333', '.22..22.', '.332233.', '.332233.', '.22..22.', '.22..22.', '.22..22.', '.33..33.'] },
  { id: 'arena', n: 'Arena', c: 'Bauwerke', m: ['44333344', '43222234', '32111123', '321..123', '32111123', '43222234', '44333344'] },
  { id: 'mauer', n: 'Große Mauer', c: 'Bauwerke', m: ['3.3..3.3', '33333333', '22222222', '1..11..1', '1..11..1', '22222222', '33333333', '3.3..3.3'] },
  { id: 'zwillinge', n: 'Zwillingspagoden', c: 'Bauwerke', m: ['.2....2.', '232..232', '343..343', '34311343', '34322343', '34311343', '343..343', '232..232', '.2....2.'] },
  { id: 'burg', n: 'Himmelsburg', c: 'Bauwerke', m: ['3.2..2.3', '33222233', '.234432.', '.245542.', '.245542.', '.234432.', '33222233', '3.2..2.3'] },
  { id: 'labyrinth', n: 'Labyrinth', c: 'Bauwerke', m: ['22222222', '2......2', '2.3333.2', '2.3..3.2', '2.3..3.2', '2.3333.2', '2......2', '22222222'] },
  // — Groß & klassisch —
  { id: 'schildkroete', n: 'Schildkröte', c: 'Klassisch groß', b: [[2, 0, 0, 12, 1], [6, 2, 0, 8, 1], [4, 4, 0, 10, 1], [2, 6, 0, 12, 2], [4, 10, 0, 10, 1], [6, 12, 0, 8, 1], [2, 14, 0, 12, 1], [0, 7, 0, 1, 1], [26, 7, 0, 2, 1], [8, 2, 1, 6, 6], [10, 4, 2, 4, 4], [12, 6, 3, 2, 2], [13, 7, 4, 1, 1]] },
  { id: 'pyramide', n: 'Große Pyramide', c: 'Klassisch groß', b: [[0, 0, 0, 8, 9], [1, 2, 1, 7, 7], [4, 5, 2, 4, 4], [5, 7, 3, 3, 2], [7, 8, 4, 1, 1]] },
  { id: 'festung', n: 'Festung', c: 'Klassisch groß', m: ['444222444', '433222334', '432111234', '221111122', '221111122', '432111234', '433222334', '444222444'] },
  { id: 'drache', n: 'Drachenrücken', c: 'Klassisch groß', b: [[0, 0, 0, 3, 12], [6, 2, 0, 3, 10], [12, 0, 0, 3, 12], [1, 2, 1, 2, 10], [13, 2, 1, 2, 10], [7, 6, 1, 2, 6], [2, 8, 2, 1, 4], [14, 8, 2, 1, 4]] },
  { id: 'kaiser', n: 'Kaiserpalast', c: 'Klassisch groß', m: ['11.....11', '112222211', '.2333332.', '.2344432.', '.2345432.', '.2344432.', '.2333332.', '112222211', '11.....11'] },
  { id: 'ozean', n: 'Ozeanwellen', c: 'Klassisch groß', m: ['123212321', '232123212', '321232123', '212321232', '123212321', '232123212', '321232123', '212321232'] },
];

function build(raw) {
  const t = [];
  (raw.m || []).forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') for (let z = 0; z < +c; z++) t.push([x * 2, y * 2, z]); }));
  for (const [x, y, z, w, hh] of raw.b || []) for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) t.push([x + i * 2, y + j * 2, z]);
  return t;
}
export function bounds(t) { let w = 0, hh = 0, d = 0, x0 = 99, y0 = 99; for (const [x, y, z] of t) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); w = Math.max(w, x + 2); hh = Math.max(hh, y + 2); d = Math.max(d, z + 1); } return { x0, y0, w: w - x0, h: hh - y0, d }; }
export const LAYOUTS = RAW.map(r => { const t = build(r), b = bounds(t); return { id: r.id, name: r.n, cat: r.c, tiles: t, count: t.length, ...b }; });
export const LAYOUT_CATS = ['Handlich', 'Motive', 'Bauwerke', 'Klassisch groß'];
export const layoutById = id => LAYOUTS.find(l => l.id === id);

/** Kürzt von oben/aussen, bis die Anzahl durch `mult` teilbar ist (und höchstens max). */
export function trim(tiles, mult, max = 999) {
  const t = tiles.slice(), b = bounds(t), cx = b.x0 + b.w / 2 - 1, cy = b.y0 + b.h / 2 - 1;
  while (t.length % mult || t.length > max) {
    let bi = 0, bs = -1; t.forEach(([x, y, z], i) => { const s = z * 100 + Math.abs(x - cx) + Math.abs(y - cy) * 1.01 + y * .001; if (s > bs) { bs = s; bi = i; } });
    t.splice(bi, 1);
  }
  return t;
}
/** Dreht breite Layouts auf Hochkant (und umgekehrt), damit die Steine so groß wie möglich sind. */
export function orient(tiles, portrait) { const b = bounds(tiles); const tall = b.h * 1.3 > b.w; return tall === portrait || Math.abs(b.w - b.h) < 3 ? tiles : tiles.map(([x, y, z]) => [y, x, z]); }

const SHAPES = {
  oval: (x, y) => 1 - Math.sqrt(x * x + y * y) * .9, raute: (x, y) => 1 - (Math.abs(x) + Math.abs(y)) * .72, block: (x, y) => 1 - Math.max(Math.abs(x), Math.abs(y)) * .8,
  ring: (x, y) => 1 - Math.abs(Math.sqrt(x * x + y * y) - .72) * 1.7, kreuz: (x, y) => 1 - Math.min(Math.abs(x), Math.abs(y)) * 1.7, uhr: (x, y) => .95 - Math.max(0, Math.abs(x) - Math.abs(y) * .8) * 1.3, wellen: (x, y) => .55 + .4 * Math.cos(y * 5) * (1 - Math.abs(x) * .5),
};
/** Erzeugt endlos neue, symmetrische Layouts. overlap = versetzte Ebenen (für Triple). */
export function randomLayout(seed, { cols = 7, rows = 8, target = 72, overlap = false, mult = 2 } = {}) {
  const r = rng(seed), W = cols * 2, H = rows * 2, names = Object.keys(SHAPES);
  for (let tries = 0; ; tries++) {
    const f = SHAPES[names[Math.floor(r() * names.length)]], vs = r() < .6, grow = .1 + r() * .12, holes = tries > 25 ? 0 : r() * .14, base = tries > 25 ? -9 : .08 + r() * .22;
    const out = [], occ = new Set(); const maxZ = overlap ? 7 : 5;
    for (let z = 0; z < maxZ && out.length < target; z++) {
      const ox = overlap ? z % 2 : 0, oy = ox, memo = new Map(), layer = [];
      for (let y = oy; y <= H - 2 - oy; y += 2) for (let x = ox; x <= W - 2 - ox; x += 2) {
        const mx = Math.min(x, W - 2 - x), my = vs ? Math.min(y, H - 2 - y) : y, k = mx + ',' + my; if (!memo.has(k)) memo.set(k, [r(), r()]);
        const [n1, n2] = memo.get(k), nx = (x + 1 - W / 2) / (W / 2), ny = (y + 1 - H / 2) / (H / 2);
        let sup = 4; if (z) { sup = 0; for (const [a, c] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (occ.has((x + a) + ',' + (y + c) + ',' + (z - 1))) sup++; }
        if (sup === 4 && n1 >= holes && f(nx, ny) + (n2 - .5) * .22 > base + z * grow) layer.push([x, y, z]);
      }
      for (const t of layer) for (const [a, c] of [[0, 0], [1, 0], [0, 1], [1, 1]]) occ.add((t[0] + a) + ',' + (t[1] + c) + ',' + z);
      out.push(...layer); if (!layer.length) break;
    }
    if (out.length >= target * .8 || tries > 40) { const t = trim(out, mult, target), b = bounds(t); return t.map(([x, y, z]) => [x - b.x0, y - b.y0, z]); }
  }
}
