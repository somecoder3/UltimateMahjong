import { h } from './util.js'; import { icon } from './icons.js'; import { play } from './audio.js';
let stack = [];
export const dialogOpen = () => stack.length > 0;
export function closeAll() { while (stack.length) stack.at(-1).close(null); }
export function closeTop() { const d = stack.at(-1); if (!d) return false; if (d.lock) return true; d.close(null); return true; }
/** Dialog → Promise mit dem Wert des gedrückten Knopfs. buttons: [{t, v, k:'primary', i}] */
export function dialog({ title, body, buttons = [{ t: 'OK', v: true, k: 'primary' }], cls = '', lock = false }) {
  return new Promise(res => {
    const prev = document.activeElement; const w = h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title || '' }), box = h('div.sheet' + (cls ? '.' + cls : ''));
    const d = { lock, close(v) { const i = stack.indexOf(d); if (i < 0) return; stack.splice(i, 1); w.classList.add('out'); setTimeout(() => w.remove(), 180); prev?.focus?.({ preventScroll: true }); res(v); } };
    if (!lock) box.append(h('button.x', { 'aria-label': 'Schließen', html: icon('close'), onclick: () => d.close(null) })); if (title) box.append(h('h2', null, title)); if (body) box.append(typeof body === 'string' ? h('div.body', { html: body }) : h('div.body', null, typeof body === 'function' ? body(d.close) : body));
    if (buttons.length) box.append(h('div.btns', null, buttons.map(b => h('button.btn' + (b.k ? '.' + b.k : ''), { html: (b.i ? icon(b.i, 22) : '') + `<span>${b.t}</span>`, onclick: () => { play('tap'); d.close(b.v); } }))));
    w.addEventListener('pointerdown', e => { if (e.target === w && !lock) d.close(null); }); w.append(box); document.body.append(w); stack.push(d); (box.querySelector('.primary') || box.querySelector('button'))?.focus({ preventScroll: true });
  });
}
let tw; export function toast(t, { ms = 2600, btn, fn, ic } = {}) { tw?.remove(); const e = h('div.toast', { role: 'status', html: (ic ? icon(ic, 22) : '') + `<span>${t}</span>` }); if (btn) e.append(h('button', { onclick: () => { e.remove(); fn(); } }, btn)); document.body.append(e); tw = e; if (ms) setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 250); }, ms); return e; }
