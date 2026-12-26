// Steinbilder als SVG – komplett selbst gezeichnet, keine externen Dateien.
import { GLYPHS } from './glyphs.js';
import { ALL_KINDS, keyOf } from './board.js';

export const STYLES = {
  elfenbein: { n: 'Elfenbein', face: '#fffaf0', face2: '#f3e7cd', edge: '#e3d2ac', side: '#2f8a5f', side2: '#1f6846', red: '#c22f26', green: '#1b7a48', blue: '#1f4f9c', ink: '#22252b' },
  porzellan: { n: 'Porzellan', face: '#ffffff', face2: '#e9f0f7', edge: '#ccd9e6', side: '#3b6ea8', side2: '#2a5080', red: '#c4302b', green: '#11784f', blue: '#1b4c9e', ink: '#1d2733' },
  kirsch: { n: 'Kirschholz', face: '#fff6ea', face2: '#f6dfc4', edge: '#dfbf98', side: '#a4502f', side2: '#7c3820', red: '#b9281f', green: '#256f3a', blue: '#26508f', ink: '#2b211b' },
  jade: { n: 'Jade', face: '#eefaf0', face2: '#cfeed9', edge: '#a9d8ba', side: '#2a9a7a', side2: '#1b7059', red: '#bb2a2a', green: '#0f6b41', blue: '#1d4a94', ink: '#16302a' },
  nacht: { n: 'Nacht', face: '#30384a', face2: '#222938', edge: '#4a5570', side: '#b98a35', side2: '#8a6422', red: '#ff8d7d', green: '#7fe0a4', blue: '#8fbcff', ink: '#f4ecd8' },
  kontrast: { n: 'Hoher Kontrast', face: '#ffffff', face2: '#ffffff', edge: '#000000', side: '#444444', side2: '#111111', red: '#c80000', green: '#006b2d', blue: '#0033b8', ink: '#000000' },
};
export const SETS = {
  klassisch: { n: 'Klassisch', d: 'Traditionelle Zeichen' }, gross: { n: 'Groß & klar', d: 'Große Zahlen und Formen' },
  tiere: { n: 'Tiere', e: '🐶🐱🐭🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐧🦉🦆🐴🦄🐝🦋🐞🐢🐍🐙🐠🐬🐳🦀🐘🦒🐑🦔🐿🐌' },
  garten: { n: 'Garten', e: '🌹🌻🌷🌸🌼🌺🍀🌵🌴🌲🍁🍄🌾🌽🥕🍅🍆🥦🍓🍒🍎🍐🍊🍋🍇🍉🍌🍍🥝🍑🌰🥔🌶🥒🥑🦋' },
  leckereien: { n: 'Leckereien', e: '🍰🧁🍩🍪🍫🍬🍭🍦🍨🍮🍯🥐🥨🥞🧀🍞🍕🍔🍟🌭🥪🍿🍳🍝🍣🍙🍜🥗🍵☕🍷🍺🥛🍓🍒🍋' },
  reise: { n: 'Reise & Freizeit', e: '🚗🚌🚂🚲🛵✈️🚀🚁⛵🚢🎈🎁🎨🎸🎺🎻🥁🎯🎲⚽🏀🎾⏰📷💡🔑☂️⌚👑💎🎩👓🏠🏰🌈⭐' },
  weihnacht: { n: 'Winter & Weihnacht', e: '🎄🎅⛄❄️🎁🔔⭐🌟🕯🧣🧤🧦🦌🍪🍎🌰🍊☕🎶⛸🛷🎿🏔🏠🔥🧸🎈🍷🍗🥧👼💌📖🧶🐧🌙' },
};
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? s => [...new Intl.Segmenter('de', { granularity: 'grapheme' }).segment(s)].map(x => x.segment) : s => [...s.matchAll(/\p{Extended_Pictographic}\uFE0F?/gu)].map(m => m[0]);
for (const s of Object.values(SETS)) if (s.e) s.e = seg(s.e);
export const KIND_POOL = set => ALL_KINDS;

const T = (x, y, s, t, fill, extra = '') => `<text x="${x}" y="${y}" font-size="${s}" fill="${fill}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="800" ${extra}>${t}</text>`;
const glyph = (c, x, y, size, col) => `<path transform="translate(${x} ${y}) scale(${size / 100})" d="${GLYPHS[c]}" fill="${col}" stroke="${col}" stroke-width="3.4" stroke-linejoin="round"/>`;

const DOTP = { 1: [[30, 40]], 2: [[30, 21], [30, 59]], 3: [[14, 17], [30, 40], [46, 63]], 4: [[16, 20], [44, 20], [16, 60], [44, 60]], 5: [[15, 18], [45, 18], [30, 40], [15, 62], [45, 62]], 6: [[17, 16], [43, 16], [17, 41], [43, 41], [17, 64], [43, 64]], 7: [[12, 12], [30, 20], [48, 28], [17, 48], [43, 48], [17, 68], [43, 68]], 8: [[17, 12], [43, 12], [17, 31], [43, 31], [17, 50], [43, 50], [17, 69], [43, 69]], 9: [[11, 14], [30, 14], [49, 14], [11, 40], [30, 40], [49, 40], [11, 66], [30, 66], [49, 66]] };
const DOTR = { 1: 23, 2: 14, 3: 11.5, 4: 12, 5: 10.5, 6: 11, 7: 8.8, 8: 9, 9: 9 };
function dots(n, c) {
  const cols = { 1: 'r', 2: 'gb', 3: 'brg', 4: 'bggb', 5: 'bgrgb', 6: 'ggrrrr', 7: 'gggrrrr', 8: 'bbbbbbbb', 9: 'gggrrrbbb' }[n], m = { r: c.red, g: c.green, b: c.blue }, r = DOTR[n];
  if (n === 1) { let p = ''; for (let i = 0; i < 12; i++) p += `<ellipse cx="30" cy="24.5" rx="3.1" ry="4.6" fill="${c.green}" transform="rotate(${i * 30} 30 40)"/>`; return `<circle cx="30" cy="40" r="25" fill="${c.blue}"/><circle cx="30" cy="40" r="22.3" fill="${c.face}"/>${p}<circle cx="30" cy="40" r="10" fill="${c.red}"/><circle cx="30" cy="40" r="6.2" fill="none" stroke="${c.face}" stroke-width="1.6"/><circle cx="30" cy="40" r="2.6" fill="${c.face}"/>`; }
  return DOTP[n].map(([x, y], i) => { const k = m[cols[i]]; return `<circle cx="${x}" cy="${y}" r="${r}" fill="${k}"/><circle cx="${x}" cy="${y}" r="${r * .7}" fill="none" stroke="${c.face}" stroke-width="${r * .15}"/><circle cx="${x}" cy="${y}" r="${r * .27}" fill="${c.face}"/>`; }).join('');
}
const stick = (x, y, hh, col, c, rot = 0) => { const w = 7.6, t = y - hh / 2, k = (yy, ww) => `<rect x="${x - ww / 2}" y="${yy}" width="${ww}" height="3.4" rx="1.6" fill="${col}"/>`; return `<g transform="rotate(${rot} ${x} ${y})"><rect x="${x - 2.9}" y="${t}" width="5.8" height="${hh}" rx="2.4" fill="${col}"/>${k(t, w)}${k(y - 1.7, w)}${k(t + hh - 3.4, w)}<path d="M${x} ${t + 5}V${y - 4}M${x} ${y + 4}V${t + hh - 5}" stroke="${c.face}" stroke-width="1.3" stroke-linecap="round"/></g>`; };
function bams(n, c) {
  const G = c.green, R = c.red, B = c.blue, row = (xs, y, hh, cols) => xs.map((x, i) => stick(x, y, hh, cols[i] || cols[0], c)).join('');
  switch (n) {
    case 1: return `<path d="M36 47C47 52 54 62 55 75 45 72 36 66 31 57z" fill="${B}"/><path d="M33 50C42 57 46 66 45 77 36 73 30 66 28 56z" fill="${G}"/><path d="M30 52C36 60 37 69 34 77 27 72 24 64 25 55z" fill="${R}"/><path d="M14 33C12 46 20 58 32 56 42 54 44 44 39 38 34 32 27 33 25 26z" fill="${G}"/><path d="M24 39C27 48 34 51 41 46 40 40 34 37 24 39z" fill="${B}"/><circle cx="20" cy="22" r="9.5" fill="${G}"/><circle cx="17.5" cy="20.5" r="3.1" fill="${c.face}"/><circle cx="17" cy="20.5" r="1.6" fill="${c.ink}"/><path d="M11.5 20 3 23.5 11.5 26.500z" fill="#e0962c"/><path d="M21 13C20 8 22 5 25 3M24 14C25 9 28 7 31 6M26 16.500C29 13 32 12 35 12" stroke="${R}" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M21 56 19 68M27 57 26 68M14 69H23M21.5 69H30" stroke="${R}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    case 2: return row([30], 22, 32, [G]) + row([30], 59, 32, [B]);
    case 3: return row([30], 22, 32, [B]) + row([16, 44], 59, 32, [G]);
    case 4: return row([16, 44], 22, 32, [B, G]) + row([16, 44], 59, 32, [G, B]);
    case 5: return row([13, 47], 22, 32, [G, B]) + row([30], 40, 32, [R]) + row([13, 47], 59, 32, [B, G]);
    case 6: return row([12, 30, 48], 22, 32, [G]) + row([12, 30, 48], 59, 32, [B]);
    case 7: return row([30], 14, 22, [R]) + row([12, 30, 48], 40, 22, [G, B, G]) + row([12, 30, 48], 66, 22, [G, B, G]);
    case 8: return [[10, 22, 0], [50, 22, 0], [23, 22, 28], [37, 22, -28]].map(([x, y, a]) => stick(x, y, 31, G, c, a)).join('') + [[10, 59, 0], [50, 59, 0], [23, 59, -28], [37, 59, 28]].map(([x, y, a]) => stick(x, y, 31, B, c, a)).join('');
    default: return [14, 40, 66].map(y => row([12, 30, 48], y, 22, [R, B, G])).join('');
  }
}
const petals = (n, rx, ry, d, col, x = 30, y = 40, st = '') => { let s = ''; for (let i = 0; i < n; i++) s += `<ellipse cx="${x}" cy="${y - d}" rx="${rx}" ry="${ry}" fill="${col}" ${st} transform="rotate(${i * 360 / n} ${x} ${y})"/>`; return s; };
const FLOW = {
  1: c => `<path d="M30 48C29 60 31 68 28 77" stroke="${c.green}" stroke-width="3" fill="none"/><path d="M29 64C20 62 14 66 12 72 20 74 27 71 29 64z" fill="${c.green}"/>` + petals(5, 8.5, 10.5, 13, '#e5578a', 30, 33) + `<circle cx="30" cy="33" r="6" fill="#ffd257"/>`,
  2: c => `<path d="M30 46C31 60 29 68 31 77" stroke="${c.green}" stroke-width="3" fill="none"/><path d="M31 66C40 62 47 65 50 71 42 75 34 73 31 66z" fill="${c.green}"/>` + petals(6, 6, 13, 12, '#8a56c9', 30, 32) + petals(6, 3, 6, 6, '#c9a4f2', 30, 32) + `<circle cx="30" cy="32" r="4" fill="#ffd257"/>`,
  3: c => `<path d="M30 48V77" stroke="${c.green}" stroke-width="3"/><path d="M30 62C22 58 15 60 11 66 19 71 27 70 30 62z" fill="${c.green}"/>` + petals(14, 3.5, 10, 14, '#e8871e', 30, 32) + petals(10, 3, 7, 8, '#ffbd3e', 30, 32) + `<circle cx="30" cy="32" r="5" fill="#a5561a"/>`,
  4: c => `<path d="M30 46V77" stroke="${c.green}" stroke-width="3"/><path d="M30 70C18 70 13 60 13 53 24 54 30 60 30 70zM30 70C42 70 47 60 47 53 36 54 30 60 30 70z" fill="${c.green}"/><path d="M14 16C20 20 23 24 30 12 37 24 40 20 46 16 49 36 42 48 30 48 18 48 11 36 14 16z" fill="#d8323c"/><path d="M30 12C24 24 24 38 30 48 36 38 36 24 30 12z" fill="#f2646a"/>`,
};
const ring = (c, k) => `<circle cx="30" cy="41" r="26" fill="${k}" opacity=".16"/><circle cx="30" cy="41" r="26" fill="none" stroke="${k}" stroke-width="2.6"/>`;
const SEAS = {
  1: c => ring(c, '#d98a1f') + `<path d="M30 60V40" stroke="${c.green}" stroke-width="4" stroke-linecap="round"/><path d="M30 44C30 31 21 26 11 27 12 39 19 45 30 44zM30 39C30 27 38 22 48 23 47 34 41 40 30 39z" fill="${c.green}"/>`,
  2: c => ring(c, '#d98a1f') + [...Array(8)].map((_, i) => `<path d="M30 20V25" stroke="#e8871e" stroke-width="4.5" stroke-linecap="round" transform="rotate(${i * 45} 30 41)"/>`).join('') + `<circle cx="30" cy="41" r="11" fill="#f5a623"/>`,
  3: c => ring(c, '#d98a1f') + `<path d="M30 21 34 30 43 27 41 36 49 41 40 45 41 53 32 50 30 62 28 50 19 53 20 45 11 41 19 36 17 27 26 30z" fill="#cf4a1c"/><path d="M30 30V60" stroke="#8c2c0c" stroke-width="1.8"/>`,
  4: c => ring(c, '#d98a1f') + [0, 60, 120].map(a => `<path d="M30 22V60M24.5 26 30 31 35.5 26M24.5 56 30 51 35.5 56" stroke="#2c86c9" stroke-width="3" fill="none" stroke-linecap="round" transform="rotate(${a} 30 41)"/>`).join(''),
};
const CN = ' 一二三四五六七八九', WI = { we: ['東', 'O'], ws: ['南', 'S'], ww: ['西', 'W'], wn: ['北', 'N'] };

function classic(f, c, idx) {
  const n = +f[1], s = f[0]; let body = '', tag = '';
  if (s === 'd') { body = dots(n, c); tag = n; } else if (s === 'b') { body = bams(n, c); tag = n; }
  else if (s === 'c') { body = glyph(CN[n], 11, 0, 38, c.ink) + glyph('萬', 9, 37, 42, c.red); tag = n; }
  else if (s === 'w') { body = glyph(WI[f][0], 3, 13, 54, c.ink); tag = WI[f][1]; }
  else if (f === 'zr') body = glyph('中', 1, 11, 58, c.red); else if (f === 'zg') body = glyph('發', 1, 11, 58, c.green);
  else if (f === 'zw') body = `<rect x="9" y="12" width="42" height="56" rx="4" fill="none" stroke="${c.blue}" stroke-width="5"/><rect x="16.5" y="19.5" width="27" height="41" rx="2" fill="none" stroke="${c.blue}" stroke-width="2"/>`;
  else body = (s === 'f' ? FLOW : SEAS)[n](c);
  if (idx && tag) return `<g transform="translate(10 11.5) scale(.81)">${body}</g>${T(9.5, 17, 16.5, tag, s === 'c' ? c.red : s === 'b' ? c.green : s === 'd' ? c.blue : c.ink)}`;
  return `<g transform="translate(3 4) scale(.9)">${body}</g>`;
}
function big(f, c) {
  const n = f[1], s = f[0], num = (shape, k) => shape + T(30, 57, 50, n, k === 0 ? '#fff' : k);
  const dk = c === STYLES.nacht, R = dk ? '#d9483b' : c.red, G = dk ? '#1f9a5a' : c.green, B = dk ? '#3b78d8' : c.blue;
  if (s === 'd') return num(`<circle cx="30" cy="40" r="28" fill="${B}"/>`, 0); if (s === 'b') return num(`<rect x="4" y="10" width="52" height="60" rx="9" fill="${G}"/>`, 0);
  if (s === 'c') return num(`<path d="M30 2 58 40 30 78 2 40z" fill="${R}"/>`, 0).replace('font-size="50"', 'font-size="42"').replace('y="57"', 'y="54.5"');
  if (s === 'w') return T(30, 56, 46, WI[f][1], c.ink) + `<path d="M5 66H55M5 12H55" stroke="${c.ink}" stroke-width="5" stroke-linecap="round"/>`;
  if (f === 'zr') return `<path d="M30 8 38 30 59 31 43 45 49 67 30 55 11 67 17 45 1 31 22 30z" fill="${R}"/>`; if (f === 'zg') return `<g fill="${G}"><circle cx="30" cy="25" r="13"/><circle cx="17" cy="43" r="13"/><circle cx="43" cy="43" r="13"/><path d="M27 44H33L37 72H23z"/></g>`;
  if (f === 'zw') return `<rect x="8" y="12" width="44" height="56" rx="5" fill="none" stroke="${c.blue}" stroke-width="8"/>`;
  return (s === 'f' ? FLOW[1] : SEAS[2])(c);
}
function picture(f, set) { const i = ALL_KINDS.indexOf(keyOf(f)), e = SETS[set].e[i] || '⭐'; return `<text x="30" y="56" font-size="45" text-anchor="middle" font-family="'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif">${e}</text>`; }

const cache = new Map();
export function faceSVG(f, set, style, idx) { const c = STYLES[style] || STYLES.elfenbein; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 80" width="180" height="240">${set === 'gross' ? big(f, c) : SETS[set]?.e ? picture(f, set) : classic(f, c, idx)}</svg>`; }
export function faceURL(f, o) { const k = [f, o.set, o.style, o.idx].join(); let u = cache.get(k); if (!u) cache.set(k, u = `url("data:image/svg+xml,${encodeURIComponent(faceSVG(f, o.set, o.style, o.idx))}")`); return u; }
const NAMES = { we: 'Ostwind', ws: 'Südwind', ww: 'Westwind', wn: 'Nordwind', zr: 'Roter Drache', zg: 'Grüner Drache', zw: 'Weißer Drache' };
export function faceName(f) { return NAMES[f] || (f[0] === 'f' ? 'Blume' : f[0] === 's' ? 'Jahreszeit' : { d: 'Kreis ', b: 'Bambus ', c: 'Zahl ' }[f[0]] + f[1]); }
