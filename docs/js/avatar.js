// Drawn faces that blink, listen, think and move their mouths while the voice speaks.
import { tutor } from './tutors.js';

const BASE = { bg: '#F6C65B', glow: '#F9D684', skin: '#EDB48F', shade: '#D99A74', hair: '#33211F', iris: '#3B2418', top: '#0F6B5C', back: '', front: '', neck: '', ears: true, brows: true };
const hijab = (c, d) => `<path fill-rule="evenodd" fill="${c}" d="M120 30c-48 0-66 36-62 86 2 30-6 54-16 78 22 26 52 30 78 30s56-4 78-30c-10-24-18-48-16-78 4-50-14-86-62-86ZM120 66c27 0 41 18 41 48 0 36-18 62-41 62s-41-26-41-62c0-30 14-48 41-48Z"/><path d="M84 160c12 26 48 36 82 22M70 150c4 34 34 56 74 58" fill="none" stroke="${d}" stroke-width="4" stroke-linecap="round"/><path d="M80 92c6-24 22-34 42-34s34 10 39 32" fill="none" stroke="${d}" stroke-width="4" stroke-linecap="round"/>`;
const glasses = c => `<g fill="#fff" fill-opacity=".18" stroke="${c}" stroke-width="4"><circle cx="100" cy="118" r="17"/><circle cx="140" cy="118" r="17"/><path d="M117 116q3-3 6 0" fill="none"/></g>`;
const LOOKS = {
  nour: { back: '<path d="M62 128C52 60 82 30 122 30s70 32 58 100c-3 22 8 40 4 62H58c-6-22 6-42 4-64Z" fill="#33211F"/>',
    neck: '<path d="M92 190c8 16 48 16 56 0l8 5c-10 26-62 26-72 0Z" fill="#F4F8F6"/>',
    front: '<path d="M72 116c0-46 20-64 50-64 28 0 48 20 46 64-8-10-14-24-17-36-20 12-48 12-58 6-6 10-12 22-21 30Z" fill="#33211F"/><circle cx="74" cy="139" r="4" fill="#fff"/><circle cx="166" cy="139" r="4" fill="#fff"/>' },
  layla: { bg: '#7CCBD9', glow: '#A4DDE6', skin: '#E3A57C', shade: '#CC8A61', top: '#6B3FA0', ears: false, iris: '#2E4A1F',
    front: hijab('#E4577B', '#B93A5C') + '<path d="M84 112l-7-5M156 112l7-5" stroke="#33211F" stroke-width="3" stroke-linecap="round"/><path d="M176 62l5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1Z" fill="#F6C65B"/>' },
  salma: { bg: '#F2A98F', glow: '#F7C4B1', skin: '#E6B08C', shade: '#CC926E', hair: '#9A8F8A', top: '#1E1B22', ears: false,
    front: hijab('#FBF7F0', '#D9CFC0') + glasses('#7A4B2A') + '<g stroke="#C48A66" stroke-width="2" fill="none" stroke-linecap="round"><path d="M86 134l-5 4M154 134l5 4M98 144q-5 6-3 12M142 144q5 6 3 12M108 84q12-4 24 0"/></g><g fill="#C8313F"><path d="M64 224l7-7 7 7-7 7ZM86 232l7-7 7 7-7 7ZM113 234l7-7 7 7-7 7ZM140 232l7-7 7 7-7 7ZM162 224l7-7 7 7-7 7Z"/></g>' },
  sami: { bg: '#8FC79A', glow: '#B1DAB8', skin: '#D99B70', shade: '#BD7F56', hair: '#8D8A88', top: '#27406B',
    neck: '<path d="M92 188l28 24 28-24 12 10-26 30h-28l-26-30Z" fill="#F4F1EA"/>',
    front: '<path d="M74 110c-4-42 16-62 46-62s50 20 46 62c-6-6-8-16-10-26-20-8-50-10-70-2-4 8-6 20-12 28Z" fill="#8D8A88"/><path d="M76 120c2 40 20 62 44 62s42-22 44-62c-6 12-12 18-20 20-14-8-34-8-48 0-8-2-14-8-20-20Z" fill="#A9A5A2"/><path d="M98 143c8-9 17-7 22-2 5-5 14-7 22 2-8 3-16 3-22 0-6 3-14 3-22 0Z" fill="#7C7977"/><ellipse cx="120" cy="153" rx="17" ry="7" fill="#D99B70"/>' },
  emily: { bg: '#9CC9EC', glow: '#C3DFF4', skin: '#F6CDB2', shade: '#E2AC8C', hair: '#C98A3C', iris: '#2F6FA8', top: '#2B4C7E',
    back: '<path d="M70 110c-8 40-20 66-8 96 14 4 24-6 24-20V110ZM170 110c8 40 20 66 8 96-14 4-24-6-24-20V110Z" fill="#DFA650"/>',
    neck: '<path d="M78 184c20 18 64 18 84 0l6 16c-26 20-70 20-96 0Z" fill="#D5303E"/><path d="M140 200l24-4 8 40h-24Z" fill="#B8232F"/><path d="M84 196q36 16 74 0" stroke="#fff" stroke-width="4" fill="none"/>',
    front: '<path d="M76 104c4-14 14-22 24-26 20 8 42 6 62 2 4 6 4 14 4 24-10-4-16-12-20-18-24 6-52 4-70 18Z" fill="#DFA650"/><path d="M70 88c0-36 20-54 50-54s50 18 50 54Z" fill="#D5303E"/><rect x="64" y="76" width="112" height="20" rx="10" fill="#fff"/><path d="M76 78v16M90 78v16M104 78v16M118 78v16M132 78v16M146 78v16M160 78v16" stroke="#E3E7EA" stroke-width="3"/><circle cx="120" cy="28" r="15" fill="#fff"/><path d="M120 44l4 7 7-2-2 7 7 4-10 4 1 6h-14l1-6-10-4 7-4-2-7 7 2Z" fill="#fff"/><g fill="#D9906C"><circle cx="92" cy="131" r="1.6"/><circle cx="98" cy="134" r="1.6"/><circle cx="142" cy="134" r="1.6"/><circle cx="148" cy="131" r="1.6"/></g>' },
};
const human = o => `${o.back}
  <path d="M38 244c4-42 36-58 82-58s78 16 82 58Z" fill="${o.top}"/>
  <path d="M98 160h44v28c0 12-10 20-22 20s-22-8-22-20Z" fill="${o.shade}"/>${o.neck}
  <g class="head">${o.ears ? `<ellipse cx="74" cy="124" rx="8" ry="12" fill="${o.shade}"/><ellipse cx="166" cy="124" rx="8" ry="12" fill="${o.shade}"/>` : ''}
    <path d="M76 108c0-34 18-50 44-50s44 16 44 50c0 42-20 68-44 68s-44-26-44-68Z" fill="${o.skin}"/>${o.front}
    <circle cx="90" cy="138" r="8" fill="#E5705F" opacity=".32"/><circle cx="150" cy="138" r="8" fill="#E5705F" opacity=".32"/>
    <g stroke="${o.hair}" stroke-width="3.5" fill="none" stroke-linecap="round"><path d="M90 102q10-6 20-1"/><path d="M130 101q10-5 20 1"/></g>
    <g class="eyes"><ellipse cx="101" cy="117" rx="9" ry="8" fill="#fff"/><ellipse cx="139" cy="117" rx="9" ry="8" fill="#fff"/>
      <g class="pupils"><circle cx="101" cy="117" r="5.5" fill="${o.iris}"/><circle cx="139" cy="117" r="5.5" fill="${o.iris}"/><circle cx="103" cy="115" r="1.8" fill="#fff"/><circle cx="141" cy="115" r="1.8" fill="#fff"/></g>
      <g stroke="#33211F" stroke-width="3" fill="none" stroke-linecap="round"><path d="M91 113q10-8 20 1"/><path d="M129 114q10-9 20-1"/></g></g>
    <path d="M120 120q-5 14 1 16" stroke="${o.shade}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path class="smile" d="M106 148q14 13 28 0" stroke="#A8434A" stroke-width="4" fill="none" stroke-linecap="round"/>
    <g class="mouth"><ellipse class="lips" cx="120" cy="151" rx="13" ry="6" fill="#7C2A33" stroke="#C25560" stroke-width="3"/></g></g>`;
const cat = () => `<path d="M58 244c0-46 24-64 62-64s62 18 62 64Z" fill="#F0913C"/><path d="M96 244c0-30 8-44 24-44s24 14 24 44Z" fill="#FFF3E2"/>
  <g class="head"><path d="M62 92 58 34l44 26ZM178 92l4-58-44 26Z" fill="#F0913C"/><path d="M70 74l-3-24 20 13ZM170 74l3-24-20 13Z" fill="#F7B9A8"/>
    <path d="M120 54c-42 0-66 26-66 64s28 66 66 66 66-28 66-66-24-64-66-64Z" fill="#F0913C"/>
    <path d="M120 56v24M102 59l4 18M138 59l-4 18M56 112l18 4M56 128l18-1M184 112l-18 4M184 128l-18-1" stroke="#C96A1E" stroke-width="7" stroke-linecap="round"/>
    <ellipse cx="120" cy="150" rx="36" ry="27" fill="#FFF3E2"/>
    <g class="eyes"><ellipse cx="94" cy="116" rx="15" ry="17" fill="#fff"/><ellipse cx="146" cy="116" rx="15" ry="17" fill="#fff"/><g class="pupils"><ellipse cx="95" cy="117" rx="9" ry="13" fill="#3E8E57"/><ellipse cx="145" cy="117" rx="9" ry="13" fill="#3E8E57"/><ellipse cx="95" cy="117" rx="4.5" ry="11" fill="#17130F"/><ellipse cx="145" cy="117" rx="4.5" ry="11" fill="#17130F"/><circle cx="99" cy="110" r="3" fill="#fff"/><circle cx="149" cy="110" r="3" fill="#fff"/></g></g>
    <path d="M111 134h18l-9 10Z" fill="#D9566B"/><path d="M84 146 48 140M84 153l-36 4M156 146l36-6M156 153l36 4" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
    <path class="smile" d="M102 151q9 11 18-5 9 16 18 5" stroke="#8A3B2A" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <g class="mouth"><ellipse class="lips" cx="120" cy="158" rx="13" ry="6" fill="#7C2A33" stroke="#B5524A" stroke-width="3"/></g></g>
  <path d="M120 192l-30-13v28ZM120 192l30-13v28Z" fill="#2E62B8"/><circle cx="120" cy="193" r="8" fill="#214A8E"/>`;

const robot = () => `<path d="M34 244c4-40 34-56 86-56s82 16 86 56Z" fill="#E9EFF5"/><path d="M72 196c10 22 86 22 96 0l12 6c-16 34-104 34-120 0Z" fill="#B9C8D8"/><circle cx="120" cy="226" r="10" fill="#3FD0C9"/><circle cx="120" cy="226" r="5" fill="#E8FFFD"/>
  <path d="M100 166h40v30h-40Z" fill="#7F93A8"/><path d="M100 174h40M100 182h40M100 190h40" stroke="#5E7288" stroke-width="3"/>
  <g class="head"><path d="M120 46V26" stroke="#7F93A8" stroke-width="5" stroke-linecap="round"/><circle cx="120" cy="21" r="8" fill="#F6C65B"/>
    <rect x="54" y="98" width="20" height="38" rx="9" fill="#7F93A8"/><rect x="166" y="98" width="20" height="38" rx="9" fill="#7F93A8"/><circle cx="62" cy="117" r="4" fill="#3FD0C9"/><circle cx="178" cy="117" r="4" fill="#3FD0C9"/>
    <path d="M68 106c0-40 20-60 52-60s52 20 52 60c0 46-22 72-52 72s-52-26-52-72Z" fill="#E9EFF5"/><path d="M120 46c32 0 52 20 52 60 0 46-22 72-52 72 20-12 32-36 32-70 0-34-10-54-32-62Z" fill="#CFDAE6"/>
    <path d="M80 108c0-24 14-34 40-34s40 10 40 34c0 36-16 58-40 58s-40-22-40-58Z" fill="#F7D9C4"/><path d="M84 92c8-12 20-17 36-17s28 5 36 17" stroke="#3FD0C9" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M81 124h11l6 9M159 124h-11l-6 9" stroke="#C9A58C" stroke-width="2" fill="none"/><circle cx="98" cy="134" r="2" fill="#C9A58C"/><circle cx="142" cy="134" r="2" fill="#C9A58C"/>
    <g stroke="#5E7288" stroke-width="3.5" fill="none" stroke-linecap="round"><path d="M93 99q9-5 17 0"/><path d="M130 99q9-5 17 0"/></g>
    <g class="eyes"><ellipse cx="102" cy="114" rx="10" ry="9" fill="#fff"/><ellipse cx="138" cy="114" rx="10" ry="9" fill="#fff"/><g class="pupils"><circle cx="102" cy="114" r="7" fill="#1FA9B8"/><circle cx="138" cy="114" r="7" fill="#1FA9B8"/><circle cx="102" cy="114" r="3" fill="#0E3B49"/><circle cx="138" cy="114" r="3" fill="#0E3B49"/><circle cx="104" cy="111" r="2" fill="#fff"/><circle cx="140" cy="111" r="2" fill="#fff"/></g></g>
    <path d="M120 118q-4 11 1 13" stroke="#C9A58C" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path class="smile" d="M107 145q13 11 26 0" stroke="#A8434A" stroke-width="4" fill="none" stroke-linecap="round"/>
    <g class="mouth"><ellipse class="lips" cx="120" cy="148" rx="13" ry="6" fill="#7C2A33" stroke="#C25560" stroke-width="3"/></g></g>`;

let uid = 0;
export function avatar(id = tutor().id) {
  const t = tutor(id), o = { ...BASE, ...LOOKS[t.id] }, clip = `disc${++uid}`, draw = { mishmish: cat, ziko: robot }[t.id] || human;
  if (t.id === 'mishmish') { o.bg = '#B9A5EA'; o.glow = '#D2C5F3'; }
  if (t.id === 'ziko') { o.bg = '#3E5C8A'; o.glow = '#5A7BAE'; }
  const el = document.createElement('div');
  el.className = 'avatar'; el.dataset.state = 'idle';
  el.setAttribute('role', 'img'); el.setAttribute('aria-label', t.name);
  el.innerHTML = `<svg viewBox="0 0 240 240"><defs><clipPath id="${clip}"><circle cx="120" cy="120" r="112"/></clipPath></defs>
    <circle class="halo" cx="120" cy="120" r="116"/><g clip-path="url(#${clip})"><rect width="240" height="240" fill="${o.bg}"/><circle cx="196" cy="58" r="44" fill="${o.glow}"/><g class="body">${draw(o)}</g></g></svg>`;
  const lips = el.querySelector('.lips');
  let timer = null;
  const shapes = [[12, 3], [14, 8], [10, 9], [15, 5], [8, 7], [13, 2]];
  return {
    el,
    set(state) { el.dataset.state = state; },
    talk(on) {
      clearInterval(timer); el.classList.toggle('talking', on);
      if (on) timer = setInterval(() => { const [x, y] = shapes[Math.floor(Math.random() * shapes.length)]; lips.setAttribute('rx', x); lips.setAttribute('ry', y); }, 110);
    },
    mouth(v) { const on = v > 0.06; if (on !== el.classList.contains('talking')) el.classList.toggle('talking', on); if (on) { lips.setAttribute('ry', 2 + v * 9); lips.setAttribute('rx', 14 - v * 4); } },
    stop() { clearInterval(timer); },
  };
}
