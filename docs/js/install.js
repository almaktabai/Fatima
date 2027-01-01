// First thing seen when the link is opened in a browser: how to put the app on the phone.
import { h, icon } from './ui.js';

let prompt = null, redraw = () => {};
globalThis.addEventListener?.('beforeinstallprompt', e => { e.preventDefault(); prompt = e; redraw(); });
globalThis.addEventListener?.('appinstalled', () => { prompt = null; redraw(true); });

export const installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const ua = navigator.userAgent;
const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const android = /Android/.test(ua);

export function installView({ onContinue }) {
  const box = h('div', { class: 'panel' });
  const steps = {
    ios: () => [h('h2', {}, 'على آيفون'), h('ol', { class: 'big-steps' },
      h('li', {}, 'في متصفح Safari اضغطي زر المشاركة ', icon('share')),
      h('li', {}, 'انزلي واختاري «إضافة إلى الشاشة الرئيسية»'),
      h('li', {}, 'اضغطي «إضافة»، ثم افتحي التطبيق من أيقونته')),
      h('p', { class: 'fine' }, 'إذا لم تجدي الزر فافتحي هذا الرابط في Safari.')],
    android: () => [h('h2', {}, 'على أندرويد'), prompt
      ? h('button', { class: 'btn', onclick: async () => { const p = prompt; prompt = null; await p.prompt(); draw(); } }, 'تثبيت التطبيق')
      : h('ol', { class: 'big-steps' }, h('li', {}, 'في متصفح Chrome اضغطي القائمة ⋮'), h('li', {}, 'اختاري «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»'), h('li', {}, 'افتحي التطبيق من أيقونته'))],
  };
  const draw = done => box.replaceChildren(...(done ? [h('h2', {}, 'تم التثبيت!'), h('p', {}, 'افتحي التطبيق من أيقونته على شاشة هاتفك.')]
    : ios ? steps.ios() : android ? steps.android() : [...steps.ios(), ...steps.android()]));
  redraw = draw; draw();
  return h('section', { class: 'install' },
    h('div', { class: 'top' }, h('img', { src: 'icons/icon-192.png', alt: '', width: 84, height: 84 }), h('div', {}, h('h2', {}, 'إنجليزي فاطمة'), h('p', {}, 'معلمتك الخاصة للإنجليزية، 30 دقيقة كل يوم.'))),
    box, h('button', { class: 'btn ghost', onclick: onContinue }, 'المتابعة بدون تثبيت'));
}
