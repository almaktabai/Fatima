import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import * as st from '../docs/js/store.js';
import { LESSONS, LETTERS } from '../docs/js/lessons.js';
import { TUTORS, tutor } from '../docs/js/tutors.js';
import { setupMessage, closeKind } from '../docs/js/live.js';
import { CLIPS } from '../docs/js/clips.js';
import { Vad, toWav, pick } from '../docs/js/audio.js';
import { rankModels, validLesson, tutorPrompt } from '../docs/js/ai.js';
import { typing, marks, slug, bare } from '../docs/js/ui.js';
import { traceScore, writingPlan } from '../docs/js/activities.js';

test('30 complete lessons that cover the whole alphabet', () => {
  assert.equal(LESSONS.length, 30);
  for (const l of LESSONS) {
    assert.ok(validLesson(l), l.title); assert.equal(l.words.length, 6); assert.equal(l.lines.length, 4);
    for (const x of [...l.words, ...l.lines]) { assert.match(x.ar, /[\u0600-\u06ff]/, x.en); assert.match(x.say, /[\u0600-\u06ff]/, x.en); assert.doesNotMatch(x.en, /[\u0600-\u06ff]/); }
    for (const c of l.letters) assert.ok(LETTERS[c], c);
  }
  assert.equal(new Set(LESSONS.slice(0, 9).flatMap(l => l.letters)).size, 26);
});
test('a lesson waits until finished, then the next opens the following day', () => {
  const s = st.fresh();
  st.finishPart(s, 'words', '2027-01-01'); st.rollover(s, '2027-01-03');
  assert.equal(s.lesson, 1); assert.ok(s.done.words);
  for (const p of ['talk', 'read']) assert.equal(st.finishPart(s, p, '2027-01-03'), false);
  assert.equal(st.finishPart(s, 'write', '2027-01-03'), true);
  st.rollover(s, '2027-01-03'); assert.equal(s.lesson, 1);
  st.rollover(s, '2027-01-04'); assert.equal(s.lesson, 2); assert.deepEqual(s.done, {});
});
test('streak survives until the end of today', () => {
  const s = st.fresh(); s.log = { '2026-12-30': true, '2026-12-31': true };
  assert.equal(st.streak(s, '2027-01-01'), 2); assert.equal(st.streak(s, '2027-01-02'), 0);
});
test('level adapts both ways and stays in range', () => {
  assert.ok(st.adjustLevel(1, 'easy') > 1); assert.ok(st.adjustLevel(1, 'hard') < 1);
  assert.equal(st.adjustLevel(0, 'hard'), 0); assert.equal(st.adjustLevel(5, 'easy'), 5); assert.equal(st.adjustLevel(1, 'junk'), 1);
});
test('words return later when known, immediately when not', () => {
  const s = st.fresh(); st.addWord(s, { en: 'Milk', ar: 'حليب' }, '2027-01-01'); st.addWord(s, { en: 'constructor', ar: 'x' }, '2027-01-01');
  assert.ok(Object.hasOwn(s.words, 'constructor'));
  st.gradeWord(s, 'milk', true, '2027-01-01'); assert.ok(!st.dueWords(s, '2027-01-01').includes('milk')); assert.ok(st.dueWords(s, '2027-01-02').includes('milk'));
  st.gradeWord(s, 'milk', false, '2027-01-02'); assert.equal(s.words.milk.box, 0);
});
test('backup never contains the key', () => { const s = st.fresh(); s.apiKey = 'SECRET'; assert.doesNotMatch(st.exportData(s), /SECRET/); });
test('voice detection: waits, hears, ends; ignores a steady noisy street', () => {
  const v = new Vad({ silenceMs: 1000, idleMs: 5000 }); const run = (rms, n) => { let r; for (let i = 0; i < n; i++) r = v.push(rms, 50); return r; };
  assert.equal(run(0.002, 20), 'wait'); assert.equal(run(0.1, 20), 'speech'); assert.equal(run(0.002, 10), 'speech'); assert.equal(run(0.002, 10), 'end');
  const n = new Vad({ silenceMs: 1000, idleMs: 5000 }); let r; for (let i = 0; i < 40; i++) r = n.push(0.03, 50); assert.equal(r, 'wait');
  for (let i = 0; i < 10; i++) r = n.push(0.2, 50); assert.equal(r, 'speech');
  for (let i = 0; i < 20; i++) r = n.push(0.03, 50); assert.equal(r, 'end');
});
test('WAV is 16 kHz mono with the right length', () => {
  const w = toWav([new Float32Array(48000).fill(0.5)], 48000), d = new DataView(w.buffer);
  assert.equal(d.getUint32(24, true), 16000); assert.equal(w.length, 44 + 32000); assert.equal(d.getInt16(44, true), 16383);
});
test('prefers the newest free Flash-Lite model', () => {
  const m = n => ({ name: `models/${n}`, supportedGenerationMethods: ['generateContent'] });
  assert.deepEqual(rankModels(['gemini-3.8-flash', 'gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.5-flash-lite-tts', 'gemini-3.1-pro'].map(m)), ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.8-flash']);
});
test('tracing needs coverage and neatness', () => {
  const g = [1, 1, 0, 0]; assert.deepEqual(traceScore(g, [1, 1, 0, 0], g), { cover: 1, tidy: 1 }); assert.equal(traceScore(g, [1, 1, 1, 1], g).tidy, 0.5); assert.equal(traceScore(g, [0, 0, 0, 0], g).cover, 0);
});
test('tutor prompt follows her level', () => {
  const s = st.fresh(); assert.match(tutorPrompt(s, LESSONS[0], 0), /almost entirely in Arabic/); s.level = 4.2; assert.doesNotMatch(tutorPrompt(s, LESSONS[0], 0), /almost entirely in Arabic/);
});
test('offline list matches the real files', async () => {
  const { readFileSync } = await import('node:fs'); const sw = readFileSync(new URL('../docs/sw.js', import.meta.url), 'utf8');
  for (const f of readdirSync(new URL('../docs/js/', import.meta.url))) assert.ok(sw.includes(`'${f.replace('.js', '')}'`), f);
  for (let h = 8; h <= 22; h++) assert.ok(existsSync(new URL(`../docs/reminders/daily-${String(h).padStart(2, '0')}.ics`, import.meta.url)));
});
test('writing includes handwriting but is mostly typing, every day', () => {
  for (const l of LESSONS) { const p = writingPlan(l, 0), hand = p.filter(x => x.kind === 'trace').length; assert.ok(hand >= 2 && hand < p.length / 2, l.title); }
});
test('typing ignores capitals and punctuation but catches real mistakes', () => {
  assert.ok(typing("I don't understand.", 'i dont understand').done); assert.ok(typing("I don't understand.", 'I don’t understand. ').done);
  assert.deepEqual(typing('milk', 'mi'), { right: 2, wrong: false, done: false, arabic: false });
  assert.ok(typing('milk', 'mo').wrong); assert.ok(typing('milk', 'milkk').wrong); assert.ok(typing('milk', 'ميلك').arabic);
  for (const l of LESSONS) for (const x of [...l.words, ...l.lines]) assert.ok(typing(x.en, x.en).done, x.en);
  assert.deepEqual(marks('ab', 1).map(m => m[1]), ['hit', 'now']);
});
test('daily record fills gaps and keeps each day separate', () => {
  const s = st.fresh(); assert.deepEqual(st.series(s, '2027-01-04'), []);
  st.addWord(s, { en: 'milk', ar: 'حليب' }, '2027-01-01'); st.gradeWord(s, 'milk', true, '2027-01-01'); st.snapshot(s, '2027-01-01'); st.stat(s, '2027-01-01').sec = 600;
  s.level = 0.5; st.snapshot(s, '2027-01-03');
  const d = st.series(s, '2027-01-04'); assert.equal(d.length, 4);
  assert.deepEqual(d.map(x => x.sec), [600, 0, 0, 0]); assert.deepEqual(d.map(x => x.level), [0, 0, 0.5, 0.5]); assert.equal(d[3].known, 1);
  st.gradeWord(s, 'milk', false, '2027-01-04'); assert.equal(st.known(s), 0);
  assert.deepEqual(st.merge({ v: 1 }).stats, {});
});
test('tutors are distinct and shape the prompt; teaching is Canadian, Arabic is Fusha or Jordanian', () => {
  for (const k of ['id', 'name', 'voice', 'style', 'tone', 'persona']) assert.equal(new Set(TUTORS.map(t => t[k])).size, 7, k);
  assert.equal(tutor('gone').id, 'nour');
  const s = st.fresh(); let p = tutorPrompt(s, LESSONS[0], 0); assert.match(p, /You are Nour/); assert.match(p, /Canadian spelling/); assert.match(p, /Fusha/); assert.doesNotMatch(p, /Amman/);
  s.settings.dialect = 'اللهجة الأردنية'; assert.match(tutorPrompt(s, LESSONS[0], 0), /Amman/);
  assert.equal(st.merge({ v: 1, settings: { dialect: 'اللهجة المصرية' } }).settings.dialect, 'العربية الفصحى المبسطة');
  assert.equal(st.merge({ v: 1, settings: { dialect: 'اللهجة اللبنانية والشامية' } }).settings.dialect, 'اللهجة الأردنية');
  assert.doesNotMatch(JSON.stringify(LESSONS), /neighbor\b|\bcolor\b|bathroom/);
});
test('picks a Canadian voice first, a man for Uncle Sami, and never a joke voice', () => {
  const v = (name, lang) => ({ name, lang, voiceURI: name }), list = [v('Zarvox', 'en-US'), v('Samantha', 'en-US'), v('Aaron', 'en-US'), v('Daniel', 'en-GB')];
  assert.equal(pick('en', false, list).name, 'Samantha'); assert.equal(pick('en', true, list).name, 'Aaron');
  assert.equal(pick('en', false, [...list, v('English Canada', 'en_CA')]).name, 'English Canada'); assert.equal(pick('en', false, list, 'Daniel').name, 'Daniel'); assert.equal(pick('en', false, []), undefined);
});
test('live call setup matches the documented protocol', () => {
  const { setup } = setupMessage({ voice: 'Leda', system: 'hi' });
  assert.equal(setup.model, 'models/gemini-live-1'); assert.deepEqual(setup.generationConfig.responseModalities, ['AUDIO']);
  assert.equal(setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, 'Leda'); assert.ok(!('historyConfig' in setup));
  assert.equal(closeKind(1007, 'API key not valid. Please pass a valid API key.'), 'key'); assert.equal(closeKind(1011, 'You exceeded your current quota'), 'quota'); assert.equal(closeKind(1006, ''), 'lost');
  const p = tutorPrompt(st.fresh(), LESSONS[0], 0, false, true); assert.match(p, /real phone call/); assert.doesNotMatch(p, /"speech"/); assert.match(tutorPrompt(st.fresh(), LESSONS[0], 0), /"speech"/);
});
test('every lesson text has a natural recording', () => {
  for (const l of LESSONS) for (const t of [...l.words, ...l.lines].map(x => x.en).concat(l.letters.map(c => /\d/.test(c) ? c : `letter ${c}`), l.lines.flatMap(x => x.en.split(' ')))) { assert.ok(CLIPS.has(slug(t)), t); assert.ok(existsSync(new URL(`../docs/clips/${slug(t)}.mp3`, import.meta.url)), t); }
});
test('the slow default pace is upgraded once, then her choice is kept', () => {
  assert.equal(st.merge({ v: 1, settings: { rate: 0.8 } }).settings.rate, 1); assert.equal(st.merge({ v: 1, settings: { rate: 0.75, paced: true } }).settings.rate, 0.75);
});
test('she can open the next lesson the same day, only after finishing', () => {
  const s = st.fresh(); assert.equal(st.nextLesson(s), false); assert.equal(s.lesson, 1);
  for (const p of st.PARTS) st.finishPart(s, p, '2027-01-03');
  assert.equal(st.nextLesson(s), true); assert.equal(s.lesson, 2); assert.deepEqual(s.done, {}); assert.equal(s.talkSec, 0);
  st.finishPart(s, 'words', '2027-01-03'); st.rollover(s, '2027-01-04');
  assert.equal(s.lesson, 2); assert.equal(s.done.words, true, 'an unfinished extra lesson continues tomorrow'); assert.equal(st.streak(s, '2027-01-04'), 1);
});
test('voices get vowelled Arabic, the screen gets plain Arabic', () => {
  assert.equal(bare('أَهْلاً! أَنْتِ كَتَبْتِ الكِتَابَ، لَكِ.'), 'أهلاً! أنتِ كتبتِ الكتاب، لكِ.');
  for (const t of TUTORS) { assert.match(t.hi, /[\u064B-\u0652]/); assert.doesNotMatch(bare(t.hi), /[\u064C-\u064F\u0651\u0652]/); assert.ok(CLIPS.has(`hello-${t.id}`)); }
  assert.match(tutorPrompt(st.fresh(), LESSONS[0], 0), /full, correct tashkeel/); assert.doesNotMatch(tutorPrompt(st.fresh(), LESSONS[0], 0, false, true), /full, correct tashkeel/);
  assert.equal(setupMessage({ voice: 'Leda', system: '', lang: 'ar' }).setup.generationConfig.speechConfig.languageCode, 'ar'); assert.ok(!('languageCode' in setupMessage({ voice: 'Leda', system: '' }).setup.generationConfig.speechConfig));
});
