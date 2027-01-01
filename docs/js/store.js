// All progress lives on the phone, in localStorage. Pure logic is exported for tests.
export const PARTS = ['words', 'talk', 'read', 'write'];
export const TALK_GOAL = 15 * 60;
export const DIALECTS = ['العربية الفصحى المبسطة', 'اللهجة الأردنية'];
const KEY = 'fatima-app-v1';
const INTERVALS = [0, 1, 2, 4, 8, 16]; // days until a word comes back, by box

export const fresh = () => ({
  v: 1, apiKey: '', level: 0, lesson: 1, done: {}, completedOn: null, talkSec: 0,
  history: [], noted: 0, memory: '', words: {}, log: {}, stats: {}, custom: {},
  settings: { dialect: 'العربية الفصحى المبسطة', rate: 1, paced: true, handsfree: true, voices: {}, reminder: 19, tutor: '' },
});

export function dayKey(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n, 12));
}

// A lesson stays open until she finishes it. The next one opens the following day, or at once if she asks for more.
export function nextLesson(s) {
  if (!s.completedOn) return false;
  s.lesson++; s.done = {}; s.talkSec = 0; s.history = []; s.noted = 0; s.completedOn = null;
  return true;
}
export function rollover(s, today) {
  if (s.completedOn && s.completedOn < today) nextLesson(s);
  return s;
}
export function finishPart(s, part, today) {
  s.done[part] = true;
  stat(s, today).part = true;
  if (!s.completedOn && PARTS.every(p => s.done[p])) {
    s.completedOn = today;
    s.log[today] = true;
    return true;
  }
  return false;
}
export function streak(s, today) {
  let d = s.log[today] ? today : addDays(today, -1), n = 0;
  while (s.log[d]) { n++; d = addDays(d, -1); }
  return n;
}

// One small record per day: her level and known words at the end of it, and seconds spent talking.
export const known = s => Object.values(s.words).filter(w => w.box >= 1).length;
export function stat(s, today) { return s.stats[today] ??= { level: s.level, known: known(s), sec: 0 }; }
export function snapshot(s, today) { const d = stat(s, today); d.level = s.level; d.known = known(s); }
// Every day from the first record to today; days without the app keep the last values.
export function series(s, today) {
  const out = []; let last = null, d = Object.keys(s.stats).sort()[0];
  for (; d && d <= today; d = addDays(d, 1)) { last = { ...(s.stats[d] || { ...last, sec: 0 }), day: d }; out.push(last); }
  return out;
}

const STEP = { easy: 0.02, good: 0.006, hard: -0.03, none: 0 };
export function adjustLevel(level, result) {
  return Math.min(5, Math.max(0, Math.round((level + (STEP[result] ?? 0)) * 1000) / 1000));
}

export function addWord(s, w, today) {
  const en = (w.en || '').trim(), id = en.toLowerCase();
  if (!en || !w.ar || Object.hasOwn(s.words, id)) return;
  s.words[id] = { en, ar: w.ar, say: w.say || '', emoji: w.emoji || '', box: 0, due: today };
}
export function gradeWord(s, id, knew, today) {
  const w = s.words[id];
  if (!w) return;
  w.box = knew ? Math.min(w.box + 1, INTERVALS.length - 1) : 0;
  w.due = addDays(today, INTERVALS[w.box]);
}
export function dueWords(s, today, max = 12) {
  return Object.entries(s.words).filter(([, w]) => w.due <= today)
    .sort((a, b) => a[1].box - b[1].box || (a[1].due < b[1].due ? -1 : 1)).slice(0, max).map(([id]) => id);
}

export function merge(saved) {
  const b = fresh();
  if (!saved || saved.v !== 1) return b;
  const out = { ...b, ...saved, settings: { ...b.settings, ...saved.settings } };
  if (!saved.settings?.paced) { out.settings.rate = 1; out.settings.paced = true; } // everyone moves to the faster pace once
  // Older versions offered more dialects.
  if (!DIALECTS.includes(out.settings.dialect)) out.settings.dialect = DIALECTS[/الشامية/.test(out.settings.dialect) ? 1 : 0];
  return out;
}
export function exportData(s) { const { apiKey, ...rest } = s; return JSON.stringify(rest); }

export let S = fresh();
export function load() {
  try { S = merge(JSON.parse(localStorage.getItem(KEY))); } catch { S = fresh(); }
  // Progress made before daily records existed is counted on the day it belongs to.
  if (!Object.keys(S.stats).length && S.talkSec) stat(S, S.completedOn || dayKey()).sec = S.talkSec;
  rollover(S, dayKey());
  return S;
}
export function save() {
  snapshot(S, dayKey());
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.warn('save failed', e); }
}
export function importData(text) {
  const d = JSON.parse(text);
  if (d?.v !== 1 || typeof d.words !== 'object' || typeof d.lesson !== 'number') throw new Error('not a backup file');
  S = merge({ ...d, apiKey: S.apiKey });
  rollover(S, dayKey());
  save();
}
export function reset() { const k = S.apiKey; S = fresh(); S.apiKey = k; save(); }
