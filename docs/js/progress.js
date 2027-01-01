// "تقدمي": what has improved, drawn from the daily record in store.js.
// In charts time runs left to right, so getting better always looks like climbing.
import { h, icon, count } from './ui.js';
import { S, dayKey, addDays, streak, known, series } from './store.js';
import { LESSONS } from './lessons.js';

const LEVELS = [
  ['البداية', 'الحروف والكلمات الأولى'],
  ['كلمات', 'الرد بكلمة أو كلمتين'],
  ['جمل قصيرة', 'جمل بسيطة في المتجر والشارع'],
  ['محادثة بسيطة', 'أسئلة وأجوبة بمساعدة قليلة'],
  ['محادثة يومية', 'الكلام بالإنجليزية معظم الوقت'],
  ['ثقة كاملة', 'محادثة طبيعية في الحياة اليومية'],
];
const day = (k, o = { day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat('ar-u-nu-latn-ca-gregory', o).format(new Date(`${k}T12:00`));
const words = n => count(n, 'كلمة', 'كلمتان', 'كلمات');
const minutes = n => count(n, 'دقيقة', 'دقيقتان', 'دقائق');
const svg = (tag, attrs, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); e.append(...kids); return e; };

// One series; touching or hovering anywhere reads out the nearest day.
function chart({ data, kind, unit, label }) {
  const W = 340, H = 170, L = 34, R = 8, T = 12, B = 26, n = data.length;
  const peak = Math.max(...data.map(d => d.v), 1), step = [1, 2, 5, 10, 15, 20, 25, 50, 100, 200, 500, 1000].find(x => x * 3 >= peak) || Math.ceil(peak / 3);
  const top = step * Math.max(1, Math.ceil(peak / step));
  const slot = (W - L - R) / n, x = i => kind === 'bars' ? L + slot * (i + 0.5) : L + 6 + (W - L - R - 12) * (i / (n - 1)), y = v => H - B - (H - T - B) * v / top;
  const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': label });
  for (let v = 0; v <= top; v += step) { const t = svg('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end', direction: 'ltr' }, String(v)); g.append(svg('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: v ? 'grid' : 'axis' }), t); }
  if (kind === 'bars') {
    const w = Math.min(22, slot - 2);
    data.forEach((d, i) => { if (!d.v) return; const a = x(i) - w / 2, b = y(d.v), r = Math.min(4, (y(0) - b)); g.append(svg('path', { class: 'bar', d: `M${a} ${y(0)}V${b + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${y(0)}Z` })); });
  } else {
    const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i)} ${y(d.v)}`).join('');
    g.append(svg('path', { class: 'area', d: `${line}L${x(n - 1)} ${y(0)}L${x(0)} ${y(0)}Z` }), svg('path', { class: 'line', d: line }), svg('circle', { class: 'dot', cx: x(n - 1), cy: y(data[n - 1].v), r: 5 }));
  }
  g.append(svg('text', { x: L, y: H - 6, 'text-anchor': 'start', direction: 'ltr' }, day(data[0].day)), svg('text', { x: W - R, y: H - 6, 'text-anchor': 'end', direction: 'ltr' }, 'اليوم'));
  const cross = svg('line', { class: 'cross', y1: T, y2: H - B, visibility: 'hidden' }); g.append(cross);
  const out = h('p', { class: 'readout', 'aria-live': 'polite' }, 'المسي الرسم لرؤية كل يوم');
  const read = e => {
    const r = g.getBoundingClientRect(), px = (e.clientX - r.left) * W / r.width;
    let i = 0; for (let j = 1; j < n; j++) if (Math.abs(x(j) - px) < Math.abs(x(i) - px)) i = j;
    cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
    out.textContent = `${day(data[i].day)}: ${unit(data[i].v)}`;
  };
  g.addEventListener('pointermove', read); g.addEventListener('pointerdown', read);
  return h('div', {}, g, out);
}

export function progressView() {
  const today = dayKey(), all = series(S, today), band = Math.min(5, Math.floor(S.level)), part = band === 5 ? 1 : S.level - band;
  const sum = (from, to) => Math.round(all.filter(d => d.day >= from && d.day <= to).reduce((n, d) => n + d.sec, 0) / 60);
  const week = sum(addDays(today, -6), today), before = sum(addDays(today, -13), addDays(today, -7));
  const total = Math.round(all.reduce((n, d) => n + d.sec, 0) / 60), firm = Object.values(S.words).filter(w => w.box >= 3).length;
  const finished = S.lesson - 1 + (S.completedOn ? 1 : 0);

  const ladder = h('ol', { class: 'ladder' }, LEVELS.map(([name, what], i) => h('li', { class: i < band ? 'past' : i === band ? 'here' : '', 'aria-current': i === band ? 'step' : null },
    h('i', {}, i < band ? icon('check') : String(i + 1)), h('div', {}, h('b', {}, name), h('small', {}, what),
      i === band && band < 5 && h('div', { class: 'track', role: 'progressbar', 'aria-label': 'التقدم نحو المستوى التالي', 'aria-valuenow': Math.round(part * 100), 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i', { style: `width:${Math.max(3, part * 100)}%` })),
      i === band && band < 5 && h('small', {}, `${Math.round(part * 100)}% نحو «${LEVELS[i + 1][0]}»`)))));

  const recent = all.slice(-30), bars = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13)).map(k => ({ day: k, v: Math.round((all.find(d => d.day === k)?.sec || 0) / 60) }));

  const [y, m] = today.split('-').map(Number), blanks = new Date(y, m - 1, 1).getDay(), len = new Date(y, m, 0).getDate();
  const cells = Array.from({ length: len }, (_, i) => {
    const k = `${today.slice(0, 8)}${String(i + 1).padStart(2, '0')}`, full = S.log[k], some = !full && (S.stats[k]?.part || S.stats[k]?.sec >= 60);
    return h('div', { class: `${full ? 'full' : some ? 'some' : ''} ${k === today ? 'now' : ''}`, 'aria-label': `${day(k)}: ${full ? 'درس كامل' : some ? 'جزء من الدرس' : k > today ? 'لم يأتِ بعد' : 'بدون تدريب'}` }, String(i + 1));
  });

  return h('section', { class: 'progress' },
    h('div', { class: 'tiles3' }, [[streak(S, today), 'أيام متتالية'], [known(S), 'كلمات تعرفينها'], [total, 'دقائق محادثة']].map(([n, t]) => h('div', {}, h('b', {}, String(n)), h('small', {}, t)))),
    h('article', {}, h('h2', {}, 'مستواك'), ladder),
    h('article', {}, h('h2', {}, 'الكلمات التي تعرفينها'), h('p', { class: 'sub' }, `${words(known(S))} الآن${firm ? `، منها ${words(firm)} ثابتة في ذاكرتك` : ''}`),
      recent.length > 1 ? chart({ data: recent.map(d => ({ day: d.day, v: d.known })), kind: 'line', unit: words, label: `عدد الكلمات من ${recent[0].known} إلى ${recent.at(-1).known}` })
        : h('p', { class: 'empty' }, 'سيبدأ الرسم من الغد، ويرتفع مع كل كلمة جديدة تحفظينها.')),
    h('article', {}, h('h2', {}, 'وقت المحادثة'), h('p', { class: 'sub' }, `${minutes(week)} في آخر 7 أيام${before ? `، و${minutes(before)} في الأيام السبعة قبلها` : ''}`),
      total ? chart({ data: bars, kind: 'bars', unit: minutes, label: `دقائق المحادثة في آخر 14 يوماً` }) : h('p', { class: 'empty' }, 'ابدئي محادثة وستظهر دقائقك هنا.')),
    h('article', {}, h('h2', {}, day(today, { month: 'long', year: 'numeric' })),
      h('div', { class: 'cal' }, ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'].map(d => h('small', {}, d)), Array.from({ length: blanks }, () => h('span')), cells),
      h('p', { class: 'key' }, h('i', { class: 'full' }), 'درس كامل', h('i', { class: 'some' }), 'جزء من الدرس')),
    h('article', {}, h('h2', {}, 'مواضيع أكملتِها'), h('p', { class: 'sub' }, `${Math.min(finished, LESSONS.length)} من ${LESSONS.length}${finished > LESSONS.length ? `، و${finished - LESSONS.length} إضافية` : ''}`),
      h('ul', { class: 'topics' }, LESSONS.map((l, i) => h('li', { class: i < finished ? 'hit' : '' }, i < finished && icon('check'), l.title, i >= finished && h('span', { class: 'vh' }, ' (لم يكتمل بعد)'))))),
    all.length > 1 && h('details', {}, h('summary', {}, 'عرض الأرقام في جدول'), h('table', {}, h('thead', {}, h('tr', {}, ['اليوم', 'المستوى', 'الكلمات', 'المحادثة'].map(t => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, recent.slice().reverse().map(d => h('tr', {}, h('th', { scope: 'row' }, day(d.day)), h('td', {}, (d.level + 1).toFixed(1)), h('td', {}, String(d.known)), h('td', {}, minutes(Math.round(d.sec / 60)))))))));
}
