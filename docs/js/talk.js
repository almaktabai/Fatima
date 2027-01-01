// Conversation with the chosen tutor.
import { h, en, icon, toast } from './ui.js';
import { S, save, stat, adjustLevel, addWord, dayKey, TALK_GOAL } from './store.js';
import { talkTurn, tutorPrompt, makeMemory, explain } from './ai.js';
import { record, speak, hush, say, unlock, micMessage } from './audio.js';
import { avatar } from './avatar.js';
import { tutor } from './tutors.js';

export function talkView({ lesson, go, finish }) {
  const who = tutor(), face = avatar(), free = !!S.done.talk;
  let alive = true, busy = false, rec = null, started = false, last = null, lastTouch = Date.now(), ctl = null;
  const log = S.history;
  const caption = h('div', { class: 'caption', 'aria-live': 'polite' }, `${who.hi} اضغطي «ابدئي».`);
  const heard = h('p', { class: 'heard' }), target = h('div', { class: 'target', hidden: true }), hints = h('div', { class: 'hints' });
  const clock = h('span', { class: 'clock' }), bar = h('i');
  const mic = h('button', { class: 'mic', onclick: onMic }), micLabel = h('p', { class: 'mic-label' });
  const input = h('input', { type: 'text', 'aria-label': 'اكتبي ردك', placeholder: 'اكتبي هنا…', dir: 'auto' });
  const typing = h('form', { class: 'typing', hidden: true, onsubmit: e => { e.preventDefault(); const t = input.value.trim(); if (t && !busy) { input.value = ''; stopMic(); turn({ text: t }); } } }, input, h('button', { class: 'btn small' }, 'أرسلي'));
  const tools = h('div', { class: 'tools', hidden: true },
    h('button', { class: 'chip strong', onclick: () => quick('ما فهمت. اشرحي لي بالعربية ببساطة أكثر.') }, 'ما فهمت'),
    h('button', { class: 'chip', onclick: () => replay(S.settings.rate) }, 'أعيدي'),
    h('button', { class: 'chip', onclick: () => replay(0.55) }, 'ببطء'),
    h('button', { class: 'chip', onclick: () => { typing.hidden = !typing.hidden; if (!typing.hidden) input.focus(); } }, 'كتابة'));

  const swap = h('button', { class: 'chip swap', onclick: () => go('tutors') }, 'تغيير المعلم');
  const el = h('section', { class: 'talk' },
    h('div', { class: 'timebar' }, h('div', { class: 'track' }, bar), clock),
    face.el, swap, caption, target, heard, hints, h('div', { class: 'dock' }, mic, micLabel, tools, typing));
  state('idle'); drawClock();

  const tick = setInterval(() => {
    if (!started || document.hidden || Date.now() - lastTouch > 60000) return;
    if (++stat(S, dayKey()).sec % 10 === 0) save();
    if (free) return;
    S.talkSec++; drawClock();
    if (S.talkSec >= TALK_GOAL && !S.done.talk) { if (!finish('talk')) toast('أحسنتِ! أكملتِ 15 دقيقة من المحادثة. يمكنك المتابعة أو العودة إلى «اليوم».'); }
  }, 1000);

  function drawClock() {
    const s = Math.min(S.talkSec, TALK_GOAL);
    bar.style.width = `${s / TALK_GOAL * 100}%`;
    clock.textContent = S.done.talk ? 'محادثة حرة' : `${Math.floor(s / 60)} من 15 دقيقة`;
  }
  function state(s) {
    face.set(s);
    mic.className = `mic ${s}`; mic.disabled = s === 'thinking';
    mic.replaceChildren(started ? icon(s === 'listening' ? 'stop' : 'mic') : 'ابدئي');
    mic.setAttribute('aria-label', !started ? 'ابدئي' : s === 'listening' ? 'انتهيت من الكلام' : 'تكلمي');
    micLabel.textContent = !started ? '' : { idle: 'اضغطي وتكلمي', listening: 'أسمعك… تكلمي', thinking: `${who.name} ${who.male ? 'يفكر' : 'تفكر'}…`, speaking: 'لحظة…' }[s];
  }
  function stopMic() { rec?.cancel(); rec = null; }

  function onMic() {
    lastTouch = Date.now();
    if (!S.apiKey) return go('setup');
    if (!started) { started = true; unlock(); tools.hidden = false; swap.hidden = true; return log.length ? turn({ text: '[She has just come back to the same lesson. Welcome her back in one sentence and continue.]', hidden: true }) : turn({ text: '[The call starts now. Greet her by name, say the topic in one sentence, and begin.]', hidden: true }); }
    if (rec) return rec.stop();
    if (!busy) listen();
  }
  async function listen() {
    if (!alive || rec) return;
    hush(); face.talk(false); state('listening');
    const mine = rec = record({ silenceMs: 1700, onLevel: l => mic.style.setProperty('--level', l) });
    let got = null;
    try { got = await mine.done; } catch (e) { if (alive) { toast(micMessage(e)); typing.hidden = false; } }
    if (!alive || (rec && rec !== mine)) return;
    const cancelled = rec === null; rec = null;
    if (got) return turn({ audio: got.audio });
    if (!cancelled) state('idle');
  }
  function quick(text) { lastTouch = Date.now(); if (busy) return; stopMic(); turn({ text }); }
  async function play(rate) {
    if (!last) return;
    state('speaking');
    const done = await speak(last.speech, { rate, tone: who, onTalk: on => face.talk(on) });
    if (!alive || !done) return;
    face.talk(false); state('idle');
    return true;
  }
  function replay(rate) { lastTouch = Date.now(); if (busy) return; stopMic(); play(rate); }

  async function turn({ text, audio, hidden }) {
    if (busy) return;
    busy = true; hush(); face.talk(false); state('thinking'); lastTouch = Date.now();
    try {
      ctl = new AbortController();
      const r = await talkTurn({
        system: tutorPrompt(S, lesson, Math.floor(S.talkSec / 60), free),
        turns: log.slice(-16), text, audio, signal: ctl.signal,
      });
      if (!alive) return;
      r.speech = (r.speech || []).filter(x => x.text?.trim());
      if (!r.speech.length) throw new Error('empty');
      log.push({ role: 'user', text: text || r.heard || '(unclear audio)' }, { role: 'model', text: r.speech.map(x => x.text).join(' ') });
      if (log.length > 120) log.splice(0, log.length - 120);
      if (!hidden) S.level = adjustLevel(S.level, r.confused ? 'hard' : r.result);
      for (const w of (r.new_words || []).slice(0, 4)) addWord(S, w, dayKey());
      save(); last = r; show(r, !hidden && !text);
      busy = false; lastTouch = Date.now();
      if (await play() && S.settings.handsfree && !document.hidden && typing.hidden) listen();
    } catch (e) {
      if (!alive) return;
      busy = false; state('idle'); toast(explain(e));
      if (hidden && !last) { started = false; tools.hidden = true; state('idle'); }
      if (e.kind === 'nokey' || e.kind === 'key') go('setup');
    }
  }
  function show(r, spoken) {
    caption.replaceChildren(...r.speech.flatMap(x => [x.lang === 'en' ? en(x.text) : x.text, ' ']));
    heard.textContent = spoken && r.heard ? `سمعتُ: ${r.heard}` : '';
    target.hidden = !r.target?.en;
    if (r.target?.en) target.replaceChildren(h('button', { class: 'hear', 'aria-label': 'استمعي', onclick: () => { if (!busy) { stopMic(); state('idle'); say(r.target.en); } } }, icon('sound')),
      h('div', {}, en(r.target.en, 'big'), h('small', {}, r.target.say), h('span', {}, r.target.ar)));
    hints.replaceChildren(...(r.hints || []).filter(x => x.en && x.en !== r.target?.en).slice(0, 2).map(x => h('button', { class: 'hint', onclick: () => quick(x.en) }, en(x.en), h('small', {}, x.ar))));
  }
  return { el, destroy() {
    alive = false; clearInterval(tick); stopMic(); ctl?.abort(); hush(); face.stop(); save();
    // Once a lesson's conversation is long enough, keep short notes for next time.
    const turns = log.slice(S.noted || 0);
    if (started && turns.length >= 10 && S.apiKey) {
      const size = log.length, lessonNo = S.lesson;
      makeMemory(S, turns).then(r => { if (r.notes) { S.memory = r.notes.slice(0, 1200); if (S.lesson === lessonNo) S.noted = size; save(); } }).catch(() => {});
    }
  } };
}
