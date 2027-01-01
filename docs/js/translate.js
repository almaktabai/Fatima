// Live interpreter: other person (English / French) <-> her (Arabic).
import { h, en, icon, toast, bare } from './ui.js';
import { S } from './store.js';
import { translateThem, translateHer, explain } from './ai.js';
import { record, speak, hush, unlock, micMessage } from './audio.js';
import { QUICK } from './lessons.js';

let lang = 'en', items = []; // stays in memory only; never saved
const NAMES = { en: 'الإنجليزية', fr: 'الفرنسية' };

export function translateView({ go }) {
  let alive = true, rec = null, who = null, busy = false, ctl = null;
  const list = h('div', { class: 'convo', 'aria-live': 'polite' });
  const them = h('button', { class: 'side them', onclick: () => press('them') });
  const her = h('button', { class: 'side her', onclick: () => press('her') });
  const pick = h('div', { class: 'langs', role: 'group', 'aria-label': 'لغة الشخص الآخر' });
  const el = h('section', { class: 'translate' },
    h('div', { class: 'langrow' }, h('span', {}, 'لغة الشخص الآخر'), pick), list, h('div', { class: 'sides' }, them, her));
  draw();

  function draw() {
    pick.replaceChildren(...['en', 'fr'].map(l => h('button', { class: 'chip', 'aria-pressed': String(l === lang), onclick: () => { lang = l; draw(); } }, NAMES[l])));
    const label = (b, me, title, sub) => {
      const on = who === me;
      b.classList.toggle('on', on && !!rec); b.disabled = busy || (!!who && !on);
      b.replaceChildren(icon(on && rec ? 'stop' : 'mic'), h('b', {}, on ? (rec ? 'أسمع… اضغطي عند الانتهاء' : 'أترجم…') : title), h('small', {}, on ? '' : sub));
    };
    label(them, 'them', 'استمعي إليه', 'إنجليزي أو فرنسي ← عربي');
    label(her, 'her', 'تكلمي أنتِ', `عربي ← ${NAMES[lang]}`);
    list.replaceChildren(...(items.length ? items.map(bubble) : [
      h('p', { class: 'lead' }, 'عندما يكلمك أحد اضغطي «استمعي إليه». سأعرف لغته وأترجمها لك. ثم اضغطي «تكلمي أنتِ» لترُدّي بالعربية.'),
      h('h2', {}, 'جمل جاهزة بدون إنترنت'),
      ...QUICK.map(q => h('button', { class: 'hint', onclick: () => { unlock(); push({ me: true, ar: q.ar, text: q[lang], lang }); } }, h('span', {}, q.ar), h('small', { lang, dir: 'ltr' }, q[lang])))]));
    list.scrollTop = list.scrollHeight;
  }
  const foreign = (t, l, cls) => h('p', { lang: l, dir: 'ltr', class: cls }, t);
  function bubble(i) {
    const play = h('button', { class: 'hear', 'aria-label': 'استمعي مرة أخرى', onclick: () => { if (!rec) voice(i); } }, icon('sound'));
    return h('article', { class: `bubble ${i.me ? 'me' : ''}` },
      i.me ? [foreign(i.text, i.lang, 'main'), h('p', { class: 'sub' }, bare(i.ar))] : [h('p', { class: 'main' }, bare(i.ar)), foreign(i.text, i.lang, 'sub')], play,
      i === items.at(-1) && i.replies?.length ? h('div', { class: 'hints' }, h('small', {}, 'ردود مقترحة'), i.replies.map(r => h('button', { class: 'hint', onclick: () => push({ me: true, ar: r.ar, text: r.text, lang: i.lang }) }, h('span', {}, bare(r.ar)), h('small', { lang: i.lang, dir: 'ltr' }, r.text)))) : null);
  }
  const voice = i => i.me ? speak([{ lang: i.lang, text: i.text }], { rate: 0.95 }) : speak([{ lang: 'ar', text: i.ar }], { rate: 1 });
  function push(i) { if (rec || busy) return; items.push(i); items = items.slice(-40); draw(); voice(i); }

  async function press(side) {
    if (!S.apiKey) { toast(explain({ kind: 'nokey' })); return go('setup'); }
    if (rec) return rec.stop();
    if (busy) return;
    unlock(); who = side;
    const b = side === 'them' ? them : her;
    rec = record({ silenceMs: 2000, idleMs: 15000, maxMs: 60000, onLevel: l => b.style.setProperty('--level', l) });
    draw();
    let got = null, err = null;
    try { got = await rec.done; } catch (e) { err = e; }
    rec = null;
    if (!alive) return;
    if (!got) { who = null; draw(); return toast(err ? micMessage(err) : 'لم أسمع شيئاً. اقتربي قليلاً وحاولي مرة أخرى.'); }
    busy = true; draw();
    let item = null;
    try {
      ctl = new AbortController();
      const ctx = items.slice(-6).map(i => `${i.me ? 'Her' : 'Other'}: ${i.text}`).join('\n');
      if (side === 'them') {
        const r = await translateThem(got.audio, ctx, ctl.signal);
        if (!r.arabic?.trim() || r.lang === 'none') toast('الصوت غير واضح. اطلبي منه أن يعيد ببطء.');
        else if (r.lang === 'ar') toast('سمعتُ كلاماً بالعربية. اضغطي «تكلمي أنتِ» لأترجم كلامك.');
        else {
          if (NAMES[r.lang]) lang = r.lang;
          if (r.lang === 'other') toast('هذه ليست إنجليزية ولا فرنسية، فقد تكون الترجمة أقل دقة.');
          item = { ar: r.arabic, text: r.original, lang, replies: r.lang === 'other' ? [] : (r.replies || []).filter(x => x.ar && x.text).slice(0, 3) };
        }
      } else {
        const r = await translateHer(got.audio, lang, ctx, ctl.signal);
        if (r.translation?.trim()) item = { me: true, ar: r.heard, text: r.translation, lang };
        else toast('لم أفهم الصوت جيداً. أعيدي من فضلك.');
      }
    } catch (e) { if (alive) toast(explain(e)); }
    busy = false; who = null;
    if (!alive) return;
    if (item) push(item); else draw();
  }
  return { el, destroy() { alive = false; rec?.cancel(); ctl?.abort(); hush(); } };
}
