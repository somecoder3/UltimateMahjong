import { dayKey } from './util.js';
const K = 'umj.v1', S = 'umj.save.';
export const DEFAULTS = { name: '', set: 'klassisch', style: 'elfenbein', theme: 'auto', ui: 'auto', text: 1, idx: true, dim: true, anim: true, live: true, sfx: .7, music: 0, vib: true, helps: 'frei', timer: true, score: true, idle: 0, match: false, wake: true, big: false, calm: false };
const fresh = () => ({ v: 1, set: { ...DEFAULTS }, journey: {}, daily: {}, stats: {}, ach: {}, bonus: 0, streak: { n: 0, best: 0, last: '' }, tot: { win: 0, tiles: 0, time: 0, combo: 0, perfect: 0, gold: 0, row: 0, rowBest: 0 }, pref: {}, seen: {}, garden: 0, last: 'classic' });
export let db = fresh();
function merge(d) { const f = fresh(); return { ...f, ...d, set: { ...f.set, ...d.set }, tot: { ...f.tot, ...d.tot }, streak: { ...f.streak, ...d.streak } }; }
try { const d = JSON.parse(localStorage.getItem(K)); if (d && d.v) db = merge(d); } catch { /* erster Start */ }
export function save() { try { localStorage.setItem(K, JSON.stringify(db)); } catch { /* Speicher voll/gesperrt */ } }
export const stars = () => Object.values(db.journey).reduce((a, b) => a + b, 0) + Object.values(db.daily).reduce((a, b) => a + b, 0) + db.bonus;
export const level = () => { let n = 1; while (db.journey[n]) n++; return n; };
export function putGame(key, g) { try { g ? localStorage.setItem(S + key, JSON.stringify(g)) : localStorage.removeItem(S + key); } catch { /* egal */ } }
export function getGame(key) { try { return JSON.parse(localStorage.getItem(S + key)); } catch { return null; } }
export function allGames() { const r = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(S)) { const g = getGame(k.slice(S.length)); if (g) r.push({ key: k.slice(S.length), ...g }); } } return r.sort((a, b) => b.at - a.at); }
export function streakNow() { const y = new Date(); y.setDate(y.getDate() - 1); return db.streak.last === dayKey() || db.streak.last === dayKey(y) ? db.streak.n : 0; }
export function exportData() { return JSON.stringify({ app: 'UltimateMahjong', db }, null, 1); }
export function importData(t) { const d = JSON.parse(t); if (d.app !== 'UltimateMahjong' || !d.db || typeof d.db !== 'object') throw Error('Falsche Datei'); db = merge(d.db); save(); }
export function resetAll() { for (const g of allGames()) putGame(g.key, null); const s = db.set; db = fresh(); db.set = s; save(); }
