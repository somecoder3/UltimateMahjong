import { rng, hash, pick } from './util.js';
import { LAYOUTS } from './layouts.js';
export const DIFF = ['Leicht', 'Mittel', 'Schwer'];
// eng: board | connect | slide | memory
export const MODES = {
  classic: { n: 'Klassisch', s: 'Freie Paare finden', eng: 'board', o: { group: 2, tray: 0 }, f: ['c1', 'zr', 'd5'], lay: 1, how: ['Tippe zwei <b>gleiche</b> Steine an, um sie zu entfernen.', 'Ein Stein ist <b>frei</b>, wenn nichts auf ihm liegt und seine linke <b>oder</b> rechte Seite offen ist.', 'Alle Blumen passen zueinander, ebenso alle Jahreszeiten.'] },
  triple: { n: 'Triple Mahjong', s: 'Drei gleiche sammeln', eng: 'board', o: { group: 3, tray: 7, top: true }, f: ['d1', 'd1', 'd1'], lay: 1, how: ['Tippe Steine an, um sie in die <b>Ablage</b> zu legen.', '<b>Drei gleiche</b> Steine in der Ablage verschwinden.', 'Die Ablage hat <b>7 Plätze</b>. Wird sie voll, hilft „Leeren“ weiter.', 'Hier zählt nur, dass <b>nichts auf dem Stein liegt</b>.'] },
  connect: { n: 'Vier Flüsse', s: 'Paare mit Linien verbinden', eng: 'connect', f: ['b2', 'b2'], how: ['Tippe zwei gleiche Steine an.', 'Sie verschwinden, wenn eine Linie sie mit <b>höchstens zwei Ecken</b> verbinden kann.', 'Die Linie darf nur über freie Felder und außen herum laufen.'] },
  magic: { n: 'Zaubersteine', s: 'Eis, Schlösser, Gold & Blitze', eng: 'board', o: { group: 2, tray: 0 }, f: ['f3', 'zg', 's4'], lay: 1, sp: ['ice', 'lock', 'gold', 'bolt', 'bomb'], how: ['Es gelten die klassischen Regeln, dazu kommen besondere Steine:', '<b>Eis</b> schmilzt nach der angezeigten Zahl an Paaren.', '<b>Schloss</b>: Entferne das Paar mit dem passenden Schlüssel.', '<b>Gold</b> bringt Bonuspunkte, ein <b>Blitz</b> räumt ein weiteres Paar ab.', '<b>Knallfrosch</b>: Räume ihn weg, bevor die Zahl 0 erreicht, sonst wird gemischt.'] },
  memory: { n: 'Mahjong-Memory', s: 'Merken und aufdecken', eng: 'memory', f: ['?', 'f1', '?'], how: ['Decke immer zwei Steine auf.', 'Sind sie gleich, bleiben sie weg. Sonst drehen sie sich wieder um.', 'Je weniger Versuche, desto mehr Sterne.'] },
  tray: { n: 'Paar-Ablage', s: 'Paare mit 4 Plätzen', eng: 'board', o: { group: 2, tray: 4 }, f: ['c3', 'c3'], lay: 1, how: ['Tippe freie Steine an – sie wandern in die <b>Ablage</b>.', 'Zwei gleiche in der Ablage verschwinden.', 'Es gibt nur <b>4 Plätze</b>, also gut überlegen.', 'Frei ist ein Stein, wenn nichts auf ihm liegt und eine Seite offen ist.'] },
  slide: { n: 'Schiebe-Mahjong', s: 'Reihen verschieben', eng: 'slide', f: ['zg', 'zg'], how: ['Zwei gleiche Steine verschwinden, wenn sie in einer Reihe <b>direkt nebeneinander</b> liegen oder nur <b>Lücken</b> zwischen ihnen sind. Einfach antippen!', '<b>Ziehe</b> einen Stein in eine Richtung – Steine davor werden mitgeschoben.', 'Passt nach dem Schieben nichts zusammen, rutscht alles zurück.'] },
  fog: { n: 'Verdeckte Steine', s: 'Nur freie zeigen ihr Bild', eng: 'board', o: { group: 2, tray: 0 }, f: ['?', 'c7', '?'], lay: 1, fog: 1, how: ['Klassische Regeln – aber blockierte Steine liegen <b>verdeckt</b>.', 'Sobald ein Stein frei wird, dreht er sich um.'] },
  ten: { n: 'Summe 10', s: 'Zwei Zahlen ergeben 10', eng: 'board', o: { group: 2, tray: 0, ten: true }, f: ['d3', 'b7'], lay: 1, how: ['Entferne zwei freie Steine, die zusammen <b>10</b> ergeben: 1+9, 2+8, 3+7, 4+6, 5+5.', 'Die Farbe spielt dabei keine Rolle.', 'Buchstaben-Steine (Winde) werden als gleiche Paare entfernt.'] },
  trio: { n: 'Drillinge', s: 'Drei gleiche auf einmal', eng: 'board', o: { group: 3, tray: 0 }, f: ['b5', 'b5', 'b5'], lay: 1, how: ['Wie klassisch – aber du brauchst <b>drei gleiche</b> freie Steine.', 'Tippe sie nacheinander an.'] },
  rush: { n: 'Zeitrausch', s: 'Jedes Paar bringt Zeit', eng: 'board', o: { group: 2, tray: 0 }, f: ['s2', 'zr'], lay: 1, rush: 1, how: ['Klassische Regeln – aber die Uhr läuft rückwärts.', 'Jedes Paar bringt <b>Extra-Sekunden</b>.', 'Zeit abgelaufen? Du darfst trotzdem weiterspielen.'] },
  fall: { n: 'Fallende Steine', s: 'Verbinden mit Schwerkraft', eng: 'connect', f: ['c5', 'c5'], grav: 1, how: ['Es gelten die Regeln von „Vier Flüsse“.', 'Nach jedem Paar <b>rutschen</b> die übrigen Steine nach: nach unten, zur Seite oder zur Mitte.'] },
};
const GRID = { connect: [[6, 8], [8, 9], [8, 12]], slide: [[6, 7], [7, 8], [8, 9]], memory: [[4, 5], [5, 6], [6, 7]] };
export const gridSize = (eng, d) => GRID[eng][d];
export const randParams = (mode, d, seed = 0) => MODES[mode].o?.tray === 7 ? { cols: [5, 6, 7][d], rows: [6, 7, 8][d], target: [48, 78, 117][d], overlap: true } : { cols: [6, 7, 8][d], rows: [7, 8, 9][d], target: [54, 84, 126][d], overlap: mode === 'fog' || seed % 2 === 1 };

const SHIFT = ['down', 'left', 'center', 'right', 'up'];
export const SHIFT_N = { none: '', down: 'nach unten', up: 'nach oben', left: 'nach links', right: 'nach rechts', center: 'zur Mitte' };
export const CHAPTERS = [['Bambuspfad', 'bambus'], ['Teehaus am See', 'jade'], ['Kirschtal', 'kirsche'], ['Laternengasse', 'laterne'], ['Koi-Bucht', 'ozean'], ['Zen-Garten', 'sand'], ['Abendtempel', 'abend'], ['Schneegipfel', 'schnee'], ['Altes Teehaus', 'holz'], ['Kaiserstadt', 'jade']];
const INTRO = { 1: 'classic', 3: 'triple', 5: 'connect', 7: 'magic', 9: 'memory', 12: 'tray', 14: 'fog', 16: 'slide', 18: 'ten', 22: 'fall', 24: 'trio', 27: 'rush' };
const WEIGHT = { classic: 4, triple: 4, connect: 2, magic: 3, memory: 1, tray: 2, fog: 2, slide: 2, ten: 1.5, fall: 1.5, trio: 1.5, rush: 1 };
const modeOf = n => { if (INTRO[n]) return INTRO[n]; if (n % 10 === 0) return n % 20 ? 'classic' : 'triple'; const un = Object.entries(INTRO).filter(([k]) => +k < n).map(e => e[1]), r = rng(hash('modus' + n)); let t = un.reduce((a, m) => a + WEIGHT[m], 0) * r(); for (const m of un) if ((t -= WEIGHT[m]) <= 0) return m; return 'classic'; };
export function levelDef(n) {
  let m = modeOf(n); if (!INTRO[n] && n > 2 && n % 10 && m === modeOf(n - 1)) m = m === 'classic' ? 'triple' : 'classic';
  const r = rng(hash('level' + n)), master = n % 10 === 0, base = Math.min(1, n / 60), d = master ? Math.min(2, 1 + (n > 20)) : r() < base * .55 ? 2 : r() < .35 + base * .4 ? 1 : 0, dd = INTRO[n] ? 0 : d;
  const c = { kind: 'journey', level: n, mode: m, diff: dd, seed: hash('seed' + n), master, chapter: Math.floor((n - 1) / 10) };
  c.layout = 'zufall'; if (MODES[m].lay && (master || r() < (m === 'fog' ? .2 : .5))) { const L = LAYOUTS.filter(l => master ? l.count > 110 : dd === 0 ? l.count < 74 : dd === 1 ? l.count < 112 : l.count > 88); c.layout = pick(L, r).id; }
  if (n <= 2) { c.layout = 'zufall'; c.rand = { cols: 5, rows: 5 + n, target: 20 + n * 8, overlap: false }; } if (m === 'fall') c.shift = pick(SHIFT, r);
  return c;
}
const WEEK = ['schildkroete', 'classic', 'triple', 'connect', 'magic', 'fog', 'slide'];
export function dailyDef(date) {
  const r = rng(hash('tag' + date)), wd = new Date(date + 'T12:00').getDay(); let m = WEEK[wd]; if (r() < .35 && wd) m = pick(['tray', 'ten', 'trio', 'fall', 'memory', 'triple'], r);
  const c = { kind: 'daily', date, mode: m === 'schildkroete' ? 'classic' : m, diff: 1, seed: hash('d' + date), layout: 'zufall' };
  if (!wd) c.layout = 'schildkroete'; else if (MODES[m].lay && r() < .6) c.layout = pick(LAYOUTS.filter(l => l.count < 130), r).id; if (m === 'fall') c.shift = pick(SHIFT, r); return c;
}
export const freeShift = seed => SHIFT[seed % 5];
export const slot = c => (c.kind === 'free' ? 'free-' + c.mode : c.kind);
export function cfgTitle(c) { return c.kind === 'journey' ? 'Level ' + c.level : c.kind === 'daily' ? 'Tagesrätsel' : MODES[c.mode].n; }

export const ACH = [
  ['first', 'Erster Schritt', 'Gewinne dein erstes Spiel', d => [d.tot.win, 1]], ['w10', 'Auf den Geschmack gekommen', 'Gewinne 10 Spiele', d => [d.tot.win, 10]], ['w50', 'Steinfreund', 'Gewinne 50 Spiele', d => [d.tot.win, 50]], ['w200', 'Mahjong-Meister', 'Gewinne 200 Spiele', d => [d.tot.win, 200]], ['w500', 'Lebende Legende', 'Gewinne 500 Spiele', d => [d.tot.win, 500]],
  ['t1k', 'Fleißige Hände', 'Räume 1.000 Steine ab', d => [d.tot.tiles, 1000]], ['t10k', 'Steinflüsterer', 'Räume 10.000 Steine ab', d => [d.tot.tiles, 10000]], ['p1', 'Ganz allein', 'Gewinne ohne jede Hilfe', d => [d.tot.perfect, 1]], ['p25', 'Aus eigener Kraft', 'Gewinne 25-mal ohne Hilfe', d => [d.tot.perfect, 25]],
  ['c5', 'Schwungvoll', 'Schaffe eine 5er-Serie', d => [d.tot.combo, 5]], ['c15', 'Im Rausch', 'Schaffe eine 15er-Serie', d => [d.tot.combo, 15]], ['s3', 'Dranbleiben', '3 Tagesrätsel in Folge', d => [d.streak.best, 3]], ['s7', 'Eine ganze Woche', '7 Tagesrätsel in Folge', d => [d.streak.best, 7]], ['s30', 'Treue Seele', '30 Tagesrätsel in Folge', d => [d.streak.best, 30]],
  ['l10', 'Bambuspfad', 'Schließe Level 10 ab', d => [Object.keys(d.journey).length, 10]], ['l50', 'Weit gereist', 'Schließe 50 Level ab', d => [Object.keys(d.journey).length, 50]], ['l100', 'Kaiserstadt', 'Schließe 100 Level ab', d => [Object.keys(d.journey).length, 100]],
  ['m6', 'Neugierig', 'Gewinne in 6 Spielarten', d => [Object.values(d.stats).filter(s => s.w).length, 6]], ['m12', 'Alleskönner', 'Gewinne in allen 12 Spielarten', d => [Object.values(d.stats).filter(s => s.w).length, 12]], ['g20', 'Goldgräber', 'Sammle 20 Goldpaare', d => [d.tot.gold, 20]],
  ['tri', 'Dreifach gut', 'Gewinne 20-mal Triple Mahjong', d => [d.stats.triple?.w || 0, 20]], ['row', 'Lauf!', 'Gewinne 10 Spiele in Folge', d => [d.tot.rowBest, 10]], ['h10', 'Zeit für mich', 'Spiele insgesamt 10 Stunden', d => [Math.floor(d.tot.time / 3600), 10]], ['tur', 'Große Schildkröte', 'Gewinne das klassische 144er-Brett', d => [d.seen.turtle ? 1 : 0, 1]],
];
