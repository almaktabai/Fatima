// Prints every English text the lessons read aloud, as JSON {slug: text}. Used by tools/make-clips.py
import { LESSONS, LETTERS, QUICK } from '../docs/js/lessons.js';
import { TUTORS } from '../docs/js/tutors.js';
import { slug } from '../docs/js/ui.js';
const out = {}, add = (t, spoken = t) => { const s = slug(t); if (s && !out[s]) out[s] = spoken; };
for (const l of LESSONS) { for (const x of [...l.words, ...l.lines]) add(x.en); for (const x of l.lines) x.en.split(' ').forEach(w => add(w, w.replace(/[.,?!]/g, ''))); add(l.letters.map(c => c.toLowerCase()).join(' '), l.letters.map(c => c === 'Z' ? 'zed' : c).join(', ')); }
for (const [c, L] of Object.entries(LETTERS)) { const k = /\d/.test(c) ? c : `letter ${c}`, n = c === 'Z' ? 'zed' : c; add(k, n); add(`${k}. ${L.word}`, `${n}. ${L.word}.`); }
for (const q of QUICK) add(q.en);
add('How are you today?'); add('Well done, Fatima! Great work!');
for (const t of TUTORS) out[`hello-${t.id}`] = `Hi Fatima! I'm ${t.en}. ${t.hiEn}`;
console.log(JSON.stringify(out, null, 1));
