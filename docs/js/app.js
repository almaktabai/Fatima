import { h, en, icon, toast } from './ui.js';
import { S, load, save, finishPart, rollover, streak, dayKey, addDays, PARTS, TALK_GOAL, exportData, importData, reset } from './store.js';
import { LESSONS } from './lessons.js';
import { makeLesson, testKey, explain, forgetModels } from './ai.js';
import { voicesFor, say, unlock, hush } from './audio.js';
import { avatar } from './avatar.js';
import { talkView } from './talk.js';
import { translateView } from './translate.js';
import { installed, installView } from './install.js';
import { wordsView, readView, writeView } from './activities.js';

const main = document.querySelector('main'), nav = document.querySelector('nav'), title = document.querySelector('#title'), backBtn = document.querySelector('#back');
let view = null, current = '';

const VIEWS = { install: () => installView({ onContinue: () => { sessionStorage.setItem('browser', '1'); document.body.classList.remove('landing'); go('home'); } }), home, talk: o => talkView(o), translate: o => translateView(o), more, setup, words: o => wordsView(o), read: o => readView(o), write: o => writeView(o) };
const TITLES = { install: 'أهلاً فاطمة', home: 'اليوم', talk: 'المحادثة مع نور', translate: 'استمعي وترجمي', more: 'المزيد', setup: 'المفتاح المجاني', words: 'كلمات اليوم', read: 'القراءة', write: 'الكتابة' };

export const lessonNow = () => LESSONS[S.lesson - 1] || S.custom[S.lesson] || LESSONS[(S.lesson - 1) % LESSONS.length];

// Screens change without touching the URL: iPhones drop microphone permission when it changes.
function go(name) {
  view?.destroy?.(); hush(); document.querySelector('.toast')?.remove();
  rollover(S, dayKey()); save();
  current = name; title.textContent = TITLES[name]; backBtn.hidden = ['home', 'talk', 'translate', 'more', 'install'].includes(name);
  view = VIEWS[name]({ lesson: lessonNow(), go, finish });
  main.className = name; main.replaceChildren(view.el || view); window.scrollTo(0, 0);
  nav.querySelectorAll('button').forEach(b => b.toggleAttribute('aria-current', b.dataset.go === name));
}
function finish(part, leave) {
  const all = finishPart(S, part, dayKey()); save();
  if (all && leave) return celebrate();
  if (all) toast('أكملتِ كل مهام اليوم! 🎉');
  if (leave) { go('home'); toast('أحسنتِ! انتهت هذه المهمة.'); }
  return all;
}
function celebrate() {
  go('home');
  const face = avatar();
  main.prepend(h('section', { class: 'party' }, face.el, h('h2', {}, 'أكملتِ درس اليوم!'), h('p', {}, `عدد الأيام المتتالية: ${streak(S, dayKey())}. نلتقي غداً.`)));
  say('Well done, Fatima! See you tomorrow.');
}

const INFO = { words: ['كلمات اليوم', 5], talk: ['تحدثي مع نور', 15], read: ['القراءة', 5], write: ['الكتابة', 5] };
function home() {
  const l = lessonNow(), today = dayKey(), nextPart = PARTS.find(p => !S.done[p]);
  const left = PARTS.filter(p => !S.done[p]).reduce((n, p) => n + (p === 'talk' ? Math.max(1, Math.ceil((TALK_GOAL - S.talkSec) / 60)) : INFO[p][1]), 0);
  if (S.lesson > LESSONS.length && !S.custom[S.lesson] && S.apiKey) prepare(S.lesson);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const DAY = ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];
  return h('section', { class: 'homeview' },
    h('div', { class: 'hero' }, h('div', {}, h('p', {}, `مرحباً فاطمة · الدرس ${S.lesson}`), h('h2', {}, l.title), h('p', { class: 'left' }, nextPart ? `بقي حوالي ${left} دقيقة` : 'انتهى درس اليوم. أحسنتِ!')), avatar().el),
    h('div', { class: 'tasks' }, PARTS.map(p => h('button', { class: `task ${S.done[p] ? 'done' : ''} ${p === nextPart ? 'next' : ''}`, onclick: () => { unlock(); go(p); } },
      h('span', { class: 'tick' }, S.done[p] ? icon('check') : ''), h('b', {}, INFO[p][0]),
      h('small', {}, S.done[p] ? 'تمّ' : p === 'talk' && S.talkSec > 30 ? `${Math.floor(S.talkSec / 60)} من 15 دقيقة` : `${INFO[p][1]} ${p === 'talk' ? 'دقيقة' : 'دقائق'}`)))),
    h('div', { class: 'week' }, week.map(d => h('div', { class: S.log[d] ? 'hit' : '' }, h('i', {}, S.log[d] ? icon('check') : ''), h('small', {}, DAY[new Date(`${d}T12:00`).getDay()])))),
    h('p', { class: 'stats' }, `${streak(S, today)} يوم متتالٍ · ${Object.keys(S.words).length} كلمة · المستوى ${Math.floor(S.level) + 1} من 6`),
    !S.apiKey && h('button', { class: 'btn ghost', onclick: () => go('setup') }, 'تفعيل المحادثة والترجمة (مرة واحدة)'));
}
let preparing = false;
async function prepare(n) {
  if (preparing) return; preparing = true;
  try {
    const recent = [...LESSONS.slice(-8).map(l => l.title), ...Object.values(S.custom).slice(-15).map(l => l.title)];
    const l = await makeLesson(S, recent);
    if (S.lesson === n && !Object.keys(S.done).length && !S.talkSec) { S.custom[n] = l; for (const k of Object.keys(S.custom)) if (k < n - 20) delete S.custom[k]; save(); if (current === 'home') go('home'); }
  } catch (e) { console.warn('lesson', e); } finally { preparing = false; }
}

function setup() {
  const input = h('input', { type: 'password', dir: 'ltr', autocomplete: 'off', spellcheck: 'false', value: S.apiKey, 'aria-label': 'Gemini API key', placeholder: 'Paste key here' });
  const note = h('p', { class: 'note', 'aria-live': 'polite' });
  const btn = h('button', { class: 'btn' }, 'Save and test');
  return h('section', { class: 'panel', dir: 'ltr', lang: 'en' },
    h('p', { lang: 'ar', dir: 'rtl' }, 'هذه الصفحة لزوجك. يحتاجها مرة واحدة فقط.'),
    h('ol', {}, h('li', {}, 'Open ', h('a', { href: 'https://aistudio.google.com/apikey', target: '_blank', rel: 'noopener' }, 'Google AI Studio'), ' and sign in.'),
      h('li', {}, 'Create an API key. Leave billing off, so it can never charge you.'), h('li', {}, 'Paste it below. It is stored only on this phone.')),
    h('form', { onsubmit: async e => { e.preventDefault(); const old = S.apiKey; S.apiKey = input.value.trim(); forgetModels(); btn.disabled = true; note.textContent = 'Testing…';
      try { await testKey(); save(); note.textContent = 'It works. Conversation and translation are ready.'; }
      catch (err) { if (err.kind === 'quota') { save(); note.textContent = 'Key saved, but its free limit is used up right now. Try again in a few minutes.'; } else { S.apiKey = old; note.textContent = `Not saved. ${err.message}`; } }
      btn.disabled = false; } }, input, btn), note,
    h('p', { class: 'fine' }, "On Google's free tier, recordings sent to the tutor and translator may be reviewed and used by Google to improve its products. Avoid bank, medical or other private conversations."));
}

function more() {
  const set = (k, v) => { S.settings[k] = v; save(); };
  const field = (label, ctl) => h('label', { class: 'field' }, h('span', {}, label), ctl);
  const select = (opts, val, fn) => h('select', { onchange: e => fn(e.target.value) }, opts.map(([v, t]) => h('option', { value: v, selected: String(v) === String(val) }, t)));
  const box = h('div', {});
  const voices = () => box.replaceChildren(...[['ar', 'صوت العربية', 'مرحباً فاطمة'], ['en', 'صوت الإنجليزية', 'Hello Fatima'], ['fr', 'صوت الفرنسية', 'Bonjour Fatima']].map(([l, label, test]) => {
    const list = voicesFor(l);
    return field(label, list.length ? select([['', 'تلقائي'], ...list.map(v => [v.voiceURI, v.name])], S.settings.voices[l] || '', v => { S.settings.voices[l] = v; save(); say(test, l); }) : h('small', {}, 'غير موجود. أضيفيه من إعدادات الصوت في الهاتف.'));
  }));
  voices(); if (globalThis.speechSynthesis) speechSynthesis.onvoiceschanged = voices;
  const hour = Math.min(22, Math.max(8, S.settings.reminder)), ics = h('a', { class: 'btn' }, 'أضيفي التذكير (آيفون)'), gcal = h('a', { class: 'btn ghost', target: '_blank', rel: 'noopener' }, 'تقويم جوجل (أندرويد)');
  const links = n => {
    const p = String(n).padStart(2, '0'), d = dayKey().replaceAll('-', '');
    ics.href = `reminders/daily-${p}.ics`;
    gcal.href = `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: 'وقت الإنجليزية مع نور (30 دقيقة)', dates: `${d}T${p}0000/${d}T${p}3000`, recur: 'RRULE:FREQ=DAILY' })}`;
  };
  links(hour);
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async e => { const f = e.target.files[0]; if (!f || !confirm('سيُستبدل التقدم الحالي بالنسخة المحفوظة. متابعة؟')) return; try { importData(await f.text()); go('home'); toast('تمت استعادة التقدم.'); } catch { toast('هذا الملف ليس نسخة احتياطية صالحة.'); } } });
  return h('section', { class: 'panel' },
    h('h2', {}, 'التذكير اليومي'),
    field('الساعة', select(Array.from({ length: 15 }, (_, i) => [i + 8, `${(i + 8) % 12 || 12} ${i + 8 < 12 ? 'صباحاً' : 'مساءً'}`]), hour, v => { set('reminder', +v); links(+v); })),
    h('div', { class: 'row' }, ics, gcal), h('p', { class: 'fine' }, 'يُضاف موعد يومي إلى تقويم الهاتف ويذكّرك حتى لو كان التطبيق مغلقاً.'),
    h('h2', {}, 'نور'),
    field('لهجة الشرح', select(['العربية الفصحى المبسطة', 'اللهجة المغربية', 'اللهجة الجزائرية', 'اللهجة التونسية', 'اللهجة المصرية', 'اللهجة اللبنانية والشامية', 'اللهجة العراقية', 'اللهجة الخليجية', 'اللهجة السودانية'].map(x => [x, x]), S.settings.dialect, v => set('dialect', v))),
    field('سرعة الكلام الإنجليزي', select([[0.6, 'بطيء جداً'], [0.8, 'بطيء'], [1, 'عادي']], S.settings.rate, v => { set('rate', +v); say('How are you today?'); })),
    field('تستمع نور تلقائياً بعد كلامها', select([[1, 'نعم'], [0, 'لا، أضغط بنفسي']], S.settings.handsfree ? 1 : 0, v => set('handsfree', v === '1'))), box,
    h('h2', {}, 'التقدم والمفتاح'),
    h('div', { class: 'row' }, h('button', { class: 'btn ghost', onclick: () => go('setup') }, 'المفتاح المجاني'),
      h('button', { class: 'btn ghost', onclick: backup }, 'حفظ نسخة احتياطية'), h('button', { class: 'btn ghost', onclick: () => file.click() }, 'استعادة نسخة'), file,
      h('button', { class: 'btn ghost danger', onclick: () => { if (confirm('سيُمحى كل التقدم ولا يمكن استرجاعه. متابعة؟')) { reset(); go('home'); } } }, 'البدء من جديد')));
}
async function backup() {
  const f = new File([exportData(S)], `fatima-english-${dayKey()}.json`, { type: 'application/json' });
  try { if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
  const a = h('a', { href: URL.createObjectURL(f), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

load();
nav.querySelectorAll('button').forEach(b => { b.prepend(icon(b.dataset.icon)); b.addEventListener('click', () => go(b.dataset.go)); });
backBtn.addEventListener('click', () => go(current === 'setup' ? 'more' : 'home'));
const start = new URLSearchParams(location.search).get('go');
const landing = !installed() && !sessionStorage.getItem('browser');
document.body.classList.toggle('landing', landing);
go(landing ? 'install' : ['talk', 'translate'].includes(start) ? start : 'home');
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else if (S.completedOn && S.completedOn < dayKey() && current === 'home') go('home'); });
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('offline mode unavailable', e));
