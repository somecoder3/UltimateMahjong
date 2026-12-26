// Erzeugt js/glyphs.js aus einer lokalen Noto Serif JP (SIL Open Font License 1.1).
// Aufruf: node tools/extract-glyphs.mjs C:/Windows/Fonts/NotoSerifJP-VF.ttf
import fs from 'node:fs';
const b = fs.readFileSync(process.argv[2]);
const u16 = o => b.readUInt16BE(o), i16 = o => b.readInt16BE(o), u32 = o => b.readUInt32BE(o);
const T = {};
for (let i = 0; i < u16(4); i++) { const o = 12 + i * 16; T[b.toString('latin1', o, o + 4)] = u32(o + 8); }
const upm = u16(T.head + 18), longLoca = i16(T.head + 50) === 1;
let cm = 0;
for (let i = 0; i < u16(T.cmap + 2); i++) { const o = T.cmap + u32(T.cmap + 8 + i * 8); if (u16(o) === 12) cm = o; }
const gid = c => { for (let i = 0; i < u32(cm + 12); i++) { const o = cm + 16 + i * 12; if (c >= u32(o) && c <= u32(o + 4)) return u32(o + 8) + c - u32(o); } throw Error('fehlt ' + c); };
const loca = g => longLoca ? u32(T.loca + g * 4) : u16(T.loca + g * 2) * 2;
function contours(g) {
  let o = T.glyf + loca(g); const n = i16(o);
  if (n < 0) { let r = [], p = o + 10, f; do { f = u16(p); const g2 = u16(p + 2); p += 4; let dx, dy; if (f & 1) { dx = i16(p); dy = i16(p + 2); p += 4; } else { dx = b.readInt8(p); dy = b.readInt8(p + 1); p += 2; } if (f & 0xC8) throw Error('scale'); r.push(...contours(g2).map(c => c.map(q => ({ ...q, x: q.x + dx, y: q.y + dy })))); } while (f & 32); return r; }
  o += 10; const ends = []; for (let i = 0; i < n; i++) ends.push(u16(o + i * 2)); o += n * 2; o += 2 + u16(o);
  const N = ends[n - 1] + 1, fl = []; while (fl.length < N) { const f = b[o++]; fl.push(f); if (f & 8) { let r = b[o++]; while (r--) fl.push(f); } }
  const rd = (s, same) => { let v = 0; return fl.map(f => { if (f & s) { const d = b[o++]; v += f & same ? d : -d; } else if (!(f & same)) { v += i16(o); o += 2; } return v; }); };
  const X = rd(2, 16), Y = rd(4, 32); let s = 0;
  return ends.map(e => { const c = []; for (let i = s; i <= e; i++) c.push({ x: X[i], y: Y[i], on: fl[i] & 1 }); s = e + 1; return c; });
}
const k = 100 / upm, F = (x, y) => (x * k).toFixed(1).replace('.0', '') + ' ' + (88 - y * k).toFixed(1).replace('.0', '');
function path(ch) {
  return contours(gid(ch.codePointAt(0))).map(c => {
    if (!c[0].on) { const l = c.at(-1); c.unshift(l.on ? c.pop() : { x: (l.x + c[0].x) / 2, y: (l.y + c[0].y) / 2, on: 1 }); }
    let d = 'M' + F(c[0].x, c[0].y);
    for (let i = 1; i <= c.length; i++) { const p = c[i % c.length]; if (p.on) d += i < c.length ? 'L' + F(p.x, p.y) : ''; else { const q = c[(i + 1) % c.length]; if (q.on) { d += 'Q' + F(p.x, p.y) + ' ' + F(q.x, q.y); i++; } else d += 'Q' + F(p.x, p.y) + ' ' + F((p.x + q.x) / 2, (p.y + q.y) / 2); } }
    return d + 'Z';
  }).join('');
}
const out = {}; for (const c of '一二三四五六七八九萬東南西北中發') out[c] = path(c);
fs.writeFileSync('js/glyphs.js', '// Glyphen aus Noto Serif JP, © The Noto Project Authors, SIL Open Font License 1.1 (siehe LICENSE-FONT.txt)\nexport const GLYPHS = ' + JSON.stringify(out, null, 0) + ';\n');
