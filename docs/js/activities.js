// The three short activities: words (flashcards), reading, writing.
import { h, en, icon, shuffle, typing, marks } from './ui.js';
import { S, save, addWord, gradeWord, dueWords, dayKey } from './store.js';
import { LETTERS } from './lessons.js';
import { say, hush, unlock } from './audio.js';

const hear = (text, rate) => h('button', { class: 'hear', 'aria-label': 'استمعي', onclick: () => say(text, 'en', rate) }, icon('sound'));
const sound = c => /^z$/i.test(c) ? 'zed' : c; // Canadian, whatever voice the phone has
const next = (label, fn, attrs = {}) => h('button', { class: 'btn', onclick: fn, ...attrs }, label);

// Runs a list of step builders one after another. A builder gets `done` and returns an element.
function runner(steps, onEnd) {
  let i = 0;
  const bar = h('i'), body = h('div', { class: 'step' });
  const el = h('section', { class: 'lesson' }, h('div', { class: 'track' }, bar), body);
  const show = () => {
    hush(); bar.style.width = `${i / steps.length * 100}%`;
    if (i >= steps.length) return onEnd();
    let used = false; // ignore double taps
    body.replaceChildren(steps[i](() => { if (!used) { used = true; i++; show(); } }));
    window.scrollTo(0, 0);
  };
  el.addEventListener('pointerdown', unlock, { once: true });
  show();
  return { el, destroy: hush };
}

export function wordsView({ lesson, finish }) {
  const today = dayKey();
  lesson.words.forEach(w => addWord(S, w, today)); save();
  const fromLesson = lesson.words.map(w => w.en.toLowerCase());
  const ids = [...new Set([...fromLesson, ...dueWords(S, today, 14)])];
  const learn = lesson.words.map(w => done => h('div', { class: 'card' }, h('p', { class: 'ask' }, 'كلمة جديدة: استمعي وكرري بصوت عالٍ'),
    h('div', { class: 'emoji' }, w.emoji), en(w.en, 'huge'), h('p', { class: 'say' }, w.say), h('p', { class: 'mean' }, w.ar),
    h('div', { class: 'row' }, hear(w.en), next('قلتُها', done))));
  const steps = S.done.words ? [] : learn;
  const recall = (id, retry) => done => {
    const w = S.words[id], back = h('div', { class: 'back', hidden: true }, h('p', { class: 'say' }, w.say), h('p', { class: 'mean' }, w.ar));
    const grade = knew => { if (!retry) gradeWord(S, id, knew, today); save(); if (!knew && !retry) { all.push(recall(id, true)); } done(); };
    const reveal = next('أظهري المعنى', () => { back.hidden = false; reveal.replaceWith(h('div', { class: 'row' }, next('عرفتُها', () => grade(true)), h('button', { class: 'btn ghost', onclick: () => grade(false) }, 'ليس بعد'))); });
    return h('div', { class: 'card' }, h('p', { class: 'ask' }, 'هل تتذكرين معناها؟'), en(w.en, 'huge'), hear(w.en), back, reveal);
  };
  const all = [...steps, ...shuffle(ids).map(id => recall(id, false))];
  return runner(all, () => finish('words', true));
}

function choice(question, right, options, show, done) {
  const note = h('p', { class: 'note', 'aria-live': 'polite' });
  const box = h('div', { class: 'choices' }, shuffle(options).map(o => h('button', { class: 'choice', onclick: e => {
    if (o === right) { e.currentTarget.classList.add('ok'); box.querySelectorAll('button').forEach(b => { b.disabled = true; }); note.textContent = 'أحسنتِ!'; setTimeout(done, 900); }
    else { e.currentTarget.classList.add('no'); e.currentTarget.disabled = true; note.textContent = 'ليست هذه. حاولي مرة أخرى.'; }
  } }, show(o))));
  return h('div', { class: 'card' }, question, box, note);
}
const some = (list, right, n) => [right, ...shuffle(list.filter(x => x !== right)).slice(0, n - 1)];

export function readView({ lesson, finish }) {
  const letters = lesson.letters.filter(c => LETTERS[c]);
  const steps = [
    ...letters.map(c => done => { const L = LETTERS[c]; return h('div', { class: 'card' }, h('p', { class: 'ask' }, /\d/.test(c) ? 'اقرئي الرقم' : 'اقرئي الحرف: الكبير والصغير'),
      en(/\d/.test(c) ? c : `${c} ${c.toLowerCase()}`, 'huge'), h('p', { class: 'say' }, L.name), h('p', { class: 'mean' }, L.emoji, ' ', en(L.word)),
      h('div', { class: 'row' }, hear(`${sound(c)}. ${L.word}`), next('التالي', done))); }),
    ...(letters.length > 1 ? letters.slice(0, 2).map(c => done => choice([h('p', { class: 'ask' }, 'استمعي ثم اختاري ما سمعتِ'), hear(`${sound(c)}.`)], c, letters, o => en(/\d/.test(o) ? o : `${o} ${o.toLowerCase()}`, 'big'), done)) : []),
    ...shuffle(lesson.words).slice(0, 3).map(w => done => choice([h('p', { class: 'ask' }, 'اقرئي الكلمة واختاري معناها'), en(w.en, 'huge'), hear(w.en)], w, some(lesson.words, w, 3), o => `${o.emoji} ${o.ar}`, done)),
    ...lesson.lines.map(l => done => { const ar = h('p', { class: 'mean', hidden: true }, l.ar); return h('div', { class: 'card' }, h('p', { class: 'ask' }, 'اقرئي الجملة بصوت عالٍ. اضغطي أي كلمة لسماعها.'),
      h('p', { class: 'sentence', dir: 'ltr', lang: 'en' }, l.en.split(' ').map(w => h('button', { class: 'word', onclick: () => say(w, 'en', 0.7) }, w))),
      h('p', { class: 'say' }, l.say), ar, h('div', { class: 'row' }, hear(l.en), h('button', { class: 'btn ghost', onclick: () => { ar.hidden = !ar.hidden; } }, 'المعنى'), next('التالي', done))); }),
    ...shuffle(lesson.lines).slice(0, 2).map(l => done => choice([h('p', { class: 'ask' }, 'ماذا تعني هذه الجملة؟'), en(l.en, 'big'), hear(l.en)], l, some(lesson.lines, l, 3), o => o.ar, done)),
  ];
  return runner(steps, () => finish('read', true));
}

// How well her strokes follow the letter: coverage of the guide, and how much ink stayed near it.
export function traceScore(guide, ink, near) {
  let g = 0, hit = 0, k = 0, good = 0;
  for (let i = 0; i < guide.length; i++) { if (guide[i]) { g++; if (ink[i]) hit++; } if (ink[i]) { k++; if (near[i]) good++; } }
  return { cover: g ? hit / g : 0, tidy: k ? good / k : 0 };
}
function trace(ch) {
  return done => {
    const N = 300, cv = h('canvas', { width: N, height: N, class: 'pad', 'aria-label': `ارسمي ${ch}` }), c = cv.getContext('2d');
    const ink = document.createElement('canvas'); ink.width = ink.height = N; const ic = ink.getContext('2d', { willReadFrequently: true });
    const note = h('p', { class: 'note', 'aria-live': 'polite' }, 'مرّري إصبعك فوق الحرف الرمادي');
    const glyph = (x, extra) => { x.font = '600 230px Arial, Helvetica, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const y = /[gjpqy]/.test(ch) ? 190 : 230; x.fillText(ch, 150, y); if (extra) { x.lineWidth = extra; x.lineJoin = 'round'; x.strokeText(ch, 150, y); } };
    const draw = () => { c.clearRect(0, 0, N, N); c.fillStyle = '#D5DEDA'; glyph(c); c.drawImage(ink, 0, 0); };
    for (const x of [ic]) { x.strokeStyle = '#0F6B5C'; x.lineWidth = 30; x.lineCap = x.lineJoin = 'round'; }
    let p = null;
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * N / r.width, (e.clientY - r.top) * N / r.height]; };
    cv.onpointerdown = e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); p = at(e); move(e); };
    cv.onpointermove = e => { if (p) move(e); };
    cv.onpointerup = cv.onpointercancel = () => { p = null; };
    const move = e => { const q = at(e); ic.beginPath(); ic.moveTo(...p); ic.lineTo(q[0] + 0.01, q[1]); ic.stroke(); p = q; draw(); };
    const mask = extra => { const m = document.createElement('canvas'); m.width = m.height = N; const x = m.getContext('2d'); glyph(x, extra); return alpha(x); };
    const alpha = x => { const d = x.getImageData(0, 0, N, N).data, out = new Uint8Array(N * N); for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] > 100 ? 1 : 0; return out; };
    const wipe = () => { ic.clearRect(0, 0, N, N); draw(); };
    let tries = 0;
    const check = next('تحقّقي', () => {
      const { cover, tidy } = traceScore(mask(0), alpha(ic), mask(26));
      if (cover > 0.72 && tidy > 0.6) { note.textContent = 'جميل جداً!'; check.disabled = true; say(sound(ch)); setTimeout(done, 900); return; }
      note.textContent = cover <= 0.72 ? 'اقتربتِ. غطّي الحرف كله.' : 'حاولي أن تبقي فوق الحرف الرمادي.';
      if (++tries === 2) row.append(h('button', { class: 'btn ghost', onclick: done }, 'تخطّي'));
    });
    const row = h('div', { class: 'row' }, check, h('button', { class: 'btn ghost', onclick: wipe }, 'امسحي'));
    draw();
    return h('div', { class: 'card' }, h('p', { class: 'ask' }, 'اكتبي ', en(ch, 'big'), ' ', hear(sound(ch))), cv, note, row);
  };
}
// Typing on the phone's own keyboard, with every letter marked as she goes.
// memory: the English is hidden; she hears it and sees the Arabic. A hint shows it.
function typeIt(ask, x, { memory = false, rate = 0.7 } = {}) {
  return done => {
    let open = !memory, over = false;
    const input = h('input', { type: 'text', lang: 'en', dir: 'ltr', inputmode: 'text', enterkeyhint: 'done', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'اكتبي بالإنجليزية' });
    const line = h('p', { class: 'copy', dir: 'ltr', lang: 'en' }), note = h('p', { class: 'note', 'aria-live': 'polite' });
    const draw = right => line.replaceChildren(...marks(x.en, right).map(([c, s]) => h('span', { class: s }, open || s === 'hit' || !/[a-z0-9]/i.test(c) ? c : '_')));
    const check = () => {
      if (over) return;
      const r = typing(x.en, input.value);
      draw(r.right); input.classList.toggle('bad', r.wrong);
      if (r.done) { over = true; note.textContent = 'ممتاز!'; say(x.en); setTimeout(done, 1300); }
      else note.textContent = r.arabic ? 'لوحة المفاتيح عربية. اضغطي 🌐 لتصبح English. إن لم تجديها فأضيفيها من إعدادات لوحة المفاتيح في الهاتف.'
        : r.wrong ? 'امسحي الحرف الأخير وانظري إلى الحرف المميّز.' : '';
    };
    input.addEventListener('input', check);
    const hint = memory && h('button', { class: 'btn ghost', type: 'button', onclick: e => { open = true; e.currentTarget.remove(); check(); input.focus(); } }, 'ساعديني');
    draw(0);
    setTimeout(() => input.isConnected && input.focus({ preventScroll: true }), 50);
    if (memory) say(x.en, 'en', rate);
    return h('form', { class: 'card typer', onsubmit: e => { e.preventDefault(); check(); } },
      h('p', { class: 'ask' }, ask), x.ar && h('p', { class: 'mean' }, x.ar, ' ', x.emoji || ''), line, input, note,
      h('div', { class: 'row' }, hear(x.en, rate), hint, h('button', { class: 'btn ghost', type: 'button', onclick: done }, 'تخطّي')));
  };
}
// A little handwriting first, then mostly typing.
export function writingPlan(lesson, level) {
  const letters = lesson.letters, alphabetDay = letters.some(c => /[A-Z]/.test(c)) && lesson.alphabet;
  const hand = alphabetDay ? letters.flatMap(c => [c, c.toLowerCase()]) : letters.slice(0, 2).map(c => c.toLowerCase());
  const words = lesson.words, lines = [...lesson.lines].sort((a, b) => a.en.length - b.en.length);
  return [
    ...hand.map(ch => ({ kind: 'trace', ch })),
    { kind: 'copy', ask: 'ابحثي عن هذه الحروف على لوحة المفاتيح', item: { en: letters.map(c => c.toLowerCase()).join(' ') } },
    ...words.slice(0, 4).map(item => ({ kind: 'copy', ask: 'اكتبي الكلمة بلوحة المفاتيح', item })),
    ...[...words.slice(4), words[0]].map(item => ({ kind: 'memory', ask: 'استمعي واكتبي الكلمة من ذاكرتك', item })),
    ...lines.slice(0, level >= 1 ? 3 : 2).map(item => ({ kind: 'copy', ask: 'اكتبي الجملة', item })),
    { kind: 'memory', ask: 'استمعي واكتبي الجملة', item: lines[0] },
  ];
}
export function writeView({ lesson, finish }) {
  return runner(writingPlan(lesson, S.level).map(s => s.kind === 'trace' ? trace(s.ch) : typeIt(s.ask, s.item, { memory: s.kind === 'memory' })), () => finish('write', true));
}
