// All progress lives on the phone, in localStorage. Pure logic is exported for tests.
export const PARTS = ['words', 'talk', 'read', 'write'];
export const TALK_GOAL = 15 * 60;
const KEY = 'fatima-app-v1';
const INTERVALS = [0, 1, 2, 4, 8, 16]; // days until a word comes back, by box

export const fresh = () => ({
  v: 1, apiKey: '', level: 0, lesson: 1, done: {}, completedOn: null, talkSec: 0,
  history: [], noted: 0, memory: '', words: {}, log: {}, custom: {},
  settings: { dialect: 'العربية الفصحى المبسطة', rate: 0.8, handsfree: true, voices: {}, reminder: 19 },
});

export function dayKey(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n, 12));
}

// A lesson stays open until she finishes it; the next one opens the following day.
export function rollover(s, today) {
  if (s.completedOn && s.completedOn < today) {
    s.lesson++; s.done = {}; s.talkSec = 0; s.history = []; s.noted = 0; s.completedOn = null;
  }
  return s;
}
export function finishPart(s, part, today) {
  s.done[part] = true;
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
  return { ...b, ...saved, settings: { ...b.settings, ...saved.settings } };
}
export function exportData(s) { const { apiKey, ...rest } = s; return JSON.stringify(rest); }

export let S = fresh();
export function load() {
  try { S = merge(JSON.parse(localStorage.getItem(KEY))); } catch { S = fresh(); }
  rollover(S, dayKey());
  return S;
}
export function save() {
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
