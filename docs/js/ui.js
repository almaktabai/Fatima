// Tiny DOM helper. Text always goes in as text nodes, never as HTML.
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter(x => x != null && x !== false));
  return el;
}
export const en = (text, cls = '') => h('span', { lang: 'en', dir: 'ltr', class: `en ${cls}` }, text);
export const icon = n => { const s = h('span', { class: 'ic', 'aria-hidden': 'true' }); s.innerHTML = ICONS[n]; return s; };
const p = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONS = {
  home: p('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>'),
  talk: p('<path d="M4 5h16v11H9l-5 4z"/>'),
  translate: p('<path d="M7 4 3 8l4 4M3 8h13M17 12l4 4-4 4M21 16H8"/>'),
  chart: p('<path d="M4 20h16M7 16v-4M12 16V8M17 16V4"/>'),
  more: p('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  mic: p('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
  stop: p('<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>'),
  sound: p('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>'),
  share: p('<path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/>'),
  check: p('<path d="m5 13 4 4L19 7"/>'),
};
// Arabic counting: one, two, 3-10 plural, otherwise singular.
export const count = (n, one, two, few) => n === 1 ? `${one} واحدة` : n === 2 ? two : `${n} ${n % 100 >= 3 && n % 100 <= 10 ? few : one}`;
export function toast(msg) {
  document.querySelector('.toast')?.remove();
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  document.body.append(t); setTimeout(() => t.remove(), 2500 + msg.length * 55);
}
// Splits mixed Arabic and English text so each part gets its own direction and font.
export const mixed = t => t.split(/([A-Za-z][A-Za-z0-9'’,.?! -]*[A-Za-z0-9.?!]|[A-Za-z])/).filter(Boolean).map(x => /[A-Za-z]/.test(x) ? en(x) : x);
// Vowel marks (tashkeel) help the voices read Arabic correctly; on screen plain text is easier to read.
// Kept: the tanwin of أهلاً and the final kasra of أنتِ / لكِ, as in normal writing.
export const bare = t => (t || '').replace(/([تك]\u0650)(?![\u0621-\u0652])|[\u064C-\u0652\u0670]/g, (m, feminine) => feminine || '');
export const slug = s => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Only letters, digits and single spaces count when checking typing; capitals and punctuation never fail her.
const counts = c => /[a-z0-9 ]/i.test(c);
export function typing(target, typed) {
  const norm = s => [...s.toLowerCase()].filter(counts).join('').replace(/ +/g, ' ').trimStart();
  const want = norm(target), got = norm(typed);
  let n = 0; while (n < got.length && got[n] === want[n]) n++;
  return { right: n, wrong: got.slice(n).trim().length > 0, done: got.trimEnd() === want, arabic: /[\u0600-\u06ff]/.test(typed) };
}
// Splits the target into characters with their state, for live feedback.
export function marks(target, right) {
  let n = 0;
  return [...target].map(c => { if (!counts(c)) return [c, n <= right && n > 0 ? 'hit' : '']; const s = n < right ? 'hit' : n === right ? 'now' : ''; n++; return [c, s]; });
}
