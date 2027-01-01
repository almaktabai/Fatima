// Choosing a tutor: tap a face to meet them and hear how they talk.
import { h, en, bare } from './ui.js';
import { S, save } from './store.js';
import { TUTORS, tutor } from './tutors.js';
import { avatar } from './avatar.js';
import { speak, hush, unlock } from './audio.js';

export function pickerView({ go }) {
  let t = tutor(), face = null;
  const stage = h('div', { class: 'stage', 'aria-live': 'polite' }), choose = h('button', { class: 'btn', onclick: () => { S.settings.tutor = t.id; save(); go('home'); } });
  const faces = TUTORS.map(x => h('button', { class: 'face', 'data-id': x.id, onclick: () => { unlock(); show(x); meet(); } }, avatar(x.id).el, h('b', {}, x.name), h('small', {}, x.tag)));
  function show(x) {
    face?.stop(); hush(); t = x; face = avatar(x.id);
    face.el.addEventListener('click', meet);
    stage.replaceChildren(face.el, h('h2', {}, x.name), h('p', { class: 'tone' }, x.tone), h('p', {}, bare(x.hi)), h('p', {}, en(x.hiEn)));
    face.el.classList.add('pop'); choose.textContent = `أريد ${x.name}`;
    faces.forEach(f => f.setAttribute('aria-pressed', String(f.dataset.id === x.id)));
  }
  function meet() { const f = face; speak([{ lang: 'ar', text: t.hi }, { lang: 'en', text: t.hiEn }], { tone: t, onTalk: on => f.talk(on), clip: `hello-${t.id}` }); }
  show(t);
  return { el: h('section', { class: 'picker' }, h('p', { class: 'lead' }, 'المسي أي وجه لتسمعي صوته، ثم اختاري من يعجبك. يمكنك التغيير متى شئتِ.'), stage, choose, !S.apiKey && h('div', { class: 'needkey' }, h('p', {}, 'هذه تحية قصيرة فقط. لتسمعي صوتي الحقيقي بالعربية وتتحدثي معي، أضيفوا المفتاح المجاني.'), h('button', { class: 'btn ghost', onclick: () => go('setup') }, 'إضافة المفتاح')), h('div', { class: 'faces' }, faces)), destroy() { face.stop(); hush(); } };
}
