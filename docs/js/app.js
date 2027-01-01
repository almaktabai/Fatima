import { h, en, icon, toast } from './ui.js';
import { S, DIALECTS, load, save, finishPart, nextLesson, rollover, streak, dayKey, addDays, PARTS, TALK_GOAL, exportData, importData, reset } from './store.js';
import { LESSONS } from './lessons.js';
import { makeLesson, testKey, explain, forgetModels, checkVoice } from './ai.js';
import { slug } from './ui.js';
import { CLIPS } from './clips.js';
import { voicesFor, say, speak, unlock, hush, playBlob } from './audio.js';
import { checkLive } from './live.js';
import { avatar } from './avatar.js';
import { tutor } from './tutors.js';
import { pickerView } from './picker.js';
import { talkView } from './talk.js';
import { translateView } from './translate.js';
import { progressView } from './progress.js';
import { installed, installView } from './install.js';
import { wordsView, readView, writeView } from './activities.js';

const main = document.querySelector('main'), nav = document.querySelector('nav'), title = document.querySelector('#title'), backBtn = document.querySelector('#back');
let view = null, current = '';

const VIEWS = { install: () => installView({ onContinue: () => { sessionStorage.setItem('browser', '1'); document.body.classList.remove('landing'); go(first()); } }), home, tutors: o => pickerView(o), progress: progressView, talk: o => talkView(o), translate: o => translateView(o), more, setup, words: o => wordsView(o), read: o => readView(o), write: o => writeView(o) };
const TITLES = { install: 'أهلاً فاطمة', progress: 'تقدمي', tutors: 'من سيعلمك؟', talk: 'المحادثة', translate: 'استمعي وترجمي', more: 'المزيد', setup: 'المفتاح المجاني', words: 'كلمات اليوم', read: 'القراءة', write: 'الكتابة' };

export const lessonNow = () => LESSONS[S.lesson - 1] || S.custom[S.lesson] || LESSONS[(S.lesson - 1) % LESSONS.length];

const first = () => S.settings.tutor ? 'home' : 'tutors'; // the very first thing she does is meet the tutors
const dateIn = locale => new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
let shownDay = '';

// Screens change without touching the URL: iPhones drop microphone permission when it changes.
function go(name) {
  view?.destroy?.(); hush(); document.querySelector('.toast')?.remove();
  rollover(S, dayKey()); save();
  current = name; shownDay = dayKey(); title.textContent = name === 'home' ? dateIn('ar-u-nu-latn-ca-gregory') : TITLES[name]; backBtn.hidden = ['home', 'talk', 'translate', 'more', 'progress', 'install'].includes(name);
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
// She finished early and wants more: open the next lesson today.
function extraLesson() { unlock(); if (nextLesson(S)) { save(); saveClips(); } go('home'); }
function celebrate() {
  go('home');
  const face = avatar();
  main.prepend(h('section', { class: 'party' }, face.el, h('h2', {}, `أكملتِ الدرس ${S.lesson}!`), h('p', {}, `عدد الأيام المتتالية: ${streak(S, dayKey())}. يمكنك أن ترتاحي الآن، أو تبدئي الدرس التالي.`)));
  speak([{ lang: 'en', text: 'Well done, Fatima! Great work!' }], { tone: tutor(), onTalk: on => face.talk(on) });
}

const INFO = { words: ['كلمات اليوم', 5], talk: ['المحادثة', 15], read: ['القراءة', 5], write: ['الكتابة', 5] };
function home() {
  const l = lessonNow(), today = dayKey(), nextPart = PARTS.find(p => !S.done[p]);
  const left = PARTS.filter(p => !S.done[p]).reduce((n, p) => n + (p === 'talk' ? Math.max(1, Math.ceil((TALK_GOAL - S.talkSec) / 60)) : INFO[p][1]), 0);
  if (S.lesson > LESSONS.length && !S.custom[S.lesson] && S.apiKey) prepare(S.lesson);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const DAY = ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];
  return h('section', { class: 'homeview' },
    h('button', { class: 'endate', 'aria-label': 'استمعي إلى التاريخ بالإنجليزية', onclick: () => say(dateIn('en-CA')) }, en(dateIn('en-CA')), icon('sound')),
    h('div', { class: 'hero' }, h('div', {}, h('p', {}, `مرحباً فاطمة · الدرس ${S.lesson}`), h('h2', {}, l.title), h('p', { class: 'left' }, nextPart ? `${S.log[today] ? 'درس إضافي · ' : ''}بقي حوالي ${left} دقيقة` : 'انتهى هذا الدرس. أحسنتِ!')), h('button', { class: 'mine', onclick: () => go('tutors') }, avatar().el, h('small', {}, `${tutor().name} · تغيير`))),
    !nextPart && h('button', { class: 'btn next-lesson', onclick: extraLesson }, 'أريد المزيد: الدرس التالي'),
    h('div', { class: 'tasks' }, PARTS.map(p => h('button', { class: `task ${S.done[p] ? 'done' : ''} ${p === nextPart ? 'next' : ''}`, onclick: () => { unlock(); go(p); } },
      h('span', { class: 'tick' }, S.done[p] ? icon('check') : ''), h('b', {}, p === 'talk' ? `تحدثي مع ${tutor().name}` : INFO[p][0]),
      h('small', {}, S.done[p] ? 'تمّ' : p === 'talk' && S.talkSec > 30 ? `${Math.floor(S.talkSec / 60)} من 15 دقيقة` : `${INFO[p][1]} ${p === 'talk' ? 'دقيقة' : 'دقائق'}`)))),
    h('div', { class: 'week' }, week.map(d => h('div', { class: S.log[d] ? 'hit' : '' }, h('i', {}, S.log[d] ? icon('check') : ''), h('small', {}, DAY[new Date(`${d}T12:00`).getDay()])))),
    h('button', { class: 'btn ghost', onclick: () => go('progress') }, icon('chart'), ' شاهدي تقدمك'),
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
  const report = h('div', { class: 'report' }), check = h('button', { class: 'btn ghost', type: 'button', onclick: voices }, 'Check the voices');
  async function voices() {
    if (!S.apiKey) { report.replaceChildren(h('p', {}, 'Add the key first. Without it the tutors cannot use their real voices.')); return; }
    unlock(); check.disabled = true; report.replaceChildren(h('p', {}, 'Checking the voices…'));
    const [live, read] = await Promise.all([checkLive(), checkVoice()]);
    const line = (ok, name, why) => h('p', { class: ok ? 'good' : 'bad' }, `${ok ? '✓' : '✗'} ${name}: ${ok ? 'working' : `not working (${why})`}`);
    report.replaceChildren(line(live === 'ok', 'Live conversation voice', live), line(!!read.blob, 'Natural reading voice', read.detail));
    check.disabled = false; if (read.blob) playBlob(read.blob);
  }
  return h('section', { class: 'panel', dir: 'ltr', lang: 'en' },
    h('p', { lang: 'ar', dir: 'rtl' }, 'هذه الصفحة لزوجك. يحتاجها مرة واحدة فقط.'),
    h('ol', {}, h('li', {}, 'Open ', h('a', { href: 'https://aistudio.google.com/apikey', target: '_blank', rel: 'noopener' }, 'Google AI Studio'), ' and sign in.'),
      h('li', {}, 'Create an API key. Leave billing off, so it can never charge you.'), h('li', {}, 'Paste it below. It is stored only on this phone.')),
    h('form', { onsubmit: async e => { e.preventDefault(); const old = S.apiKey; S.apiKey = input.value.trim(); forgetModels(); btn.disabled = true; note.textContent = 'Testing…';
      try { await testKey(); save(); note.textContent = 'It works. Conversation and translation are ready.'; voices(); }
      catch (err) { if (err.kind === 'quota') { save(); note.textContent = 'Key saved, but its free limit is used up right now. Try again in a few minutes.'; } else { S.apiKey = old; note.textContent = `Not saved. ${err.message}`; } }
      btn.disabled = false; } }, input, btn), note, check, report,
    h('p', { class: 'fine' }, "On Google's free tier, recordings sent to the tutor and translator may be reviewed and used by Google to improve its products. Avoid bank, medical or other private conversations."));
}

function more() {
  const set = (k, v) => { S.settings[k] = v; save(); };
  const field = (label, ctl) => h('label', { class: 'field' }, h('span', {}, label), ctl);
  const select = (opts, val, fn) => h('select', { onchange: e => fn(e.target.value) }, opts.map(([v, t]) => h('option', { value: v, selected: String(v) === String(val) }, t)));
  const box = h('div', {});
  const voices = () => box.replaceChildren(...[['ar', 'العربية', 'مرحباً فاطمة'], ['en', 'الإنجليزية', 'Hello Fatima'], ['fr', 'الفرنسية', 'Bonjour Fatima']].map(([l, label, test]) => {
    const list = voicesFor(l);
    return field(label, list.length ? select([['', 'تلقائي'], ...list.map(v => [v.voiceURI, v.name])], S.settings.voices[l] || '', v => { S.settings.voices[l] = v; save(); say(test, l); }) : h('small', {}, 'غير موجود. أضيفيه من إعدادات الصوت في الهاتف.'));
  }));
  voices(); if (globalThis.speechSynthesis) speechSynthesis.onvoiceschanged = voices;
  const hour = Math.min(22, Math.max(8, S.settings.reminder)), ics = h('a', { class: 'btn' }, 'أضيفي التذكير (آيفون)'), gcal = h('a', { class: 'btn ghost', target: '_blank', rel: 'noopener' }, 'تقويم جوجل (أندرويد)');
  const links = n => {
    const p = String(n).padStart(2, '0'), d = dayKey().replaceAll('-', '');
    ics.href = `reminders/daily-${p}.ics`;
    gcal.href = `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: 'وقت الإنجليزية (30 دقيقة)', dates: `${d}T${p}0000/${d}T${p}3000`, recur: 'RRULE:FREQ=DAILY' })}`;
  };
  links(hour);
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async e => { const f = e.target.files[0]; if (!f || !confirm('سيُستبدل التقدم الحالي بالنسخة المحفوظة. متابعة؟')) return; try { importData(await f.text()); go('home'); toast('تمت استعادة التقدم.'); } catch { toast('هذا الملف ليس نسخة احتياطية صالحة.'); } } });
  return h('section', { class: 'panel' },
    h('h2', {}, 'التذكير اليومي'),
    field('الساعة', select(Array.from({ length: 15 }, (_, i) => [i + 8, `${(i + 8) % 12 || 12} ${i + 8 < 12 ? 'صباحاً' : 'مساءً'}`]), hour, v => { set('reminder', +v); links(+v); })),
    h('div', { class: 'row' }, ics, gcal), h('p', { class: 'fine' }, 'يُضاف موعد يومي إلى تقويم الهاتف ويذكّرك حتى لو كان التطبيق مغلقاً.'),
    h('h2', {}, 'المعلم'),
    h('div', { class: 'row' }, h('button', { class: 'btn ghost', onclick: () => go('tutors') }, `${tutor().name} · اختاري معلماً آخر`)),
    field('لهجة الشرح', select(DIALECTS.map(x => [x, x]), S.settings.dialect, v => set('dialect', v))),
    field('سرعة الكلام', select([[0.75, 'بطيء'], [1, 'طبيعي'], [1.15, 'سريع']], S.settings.rate, v => { set('rate', +v); say('How are you today?'); })),
    field('الاستماع إليك تلقائياً بعد كلام المعلم', select([[1, 'نعم'], [0, 'لا، أضغط بنفسي']], S.settings.handsfree ? 1 : 0, v => set('handsfree', v === '1'))),
    h('details', {}, h('summary', {}, 'أصوات الهاتف الاحتياطية'), h('p', { class: 'fine' }, 'تُستخدم فقط بدون إنترنت أو عند انتهاء الحد المجاني.'), box),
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

// Quietly saves the recordings for this lesson and the next, so they work outside without internet.
async function saveClips() {
  for (const l of [lessonNow(), LESSONS[S.lesson]]) if (l) for (const t of [...l.words, ...l.lines].map(x => x.en).concat(l.letters.map(c => `letter ${c}`), l.lines.flatMap(x => x.en.split(' ')))) if (CLIPS.has(slug(t))) await fetch(`clips/${slug(t)}.mp3`).catch(() => {});
}
load();
nav.querySelectorAll('button').forEach(b => { b.prepend(icon(b.dataset.icon)); b.addEventListener('click', () => go(b.dataset.go)); });
backBtn.addEventListener('click', () => go(current === 'setup' ? 'more' : 'home'));
const start = new URLSearchParams(location.search).get('go');
const landing = !installed() && !sessionStorage.getItem('browser');
document.body.classList.toggle('landing', landing);
go(landing ? 'install' : ['talk', 'translate'].includes(start) ? start : first());
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else if (current === 'home' && shownDay !== dayKey()) go('home'); });
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => setTimeout(saveClips, 4000)).catch(e => console.warn('offline mode unavailable', e));
