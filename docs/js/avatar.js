// Nour: a drawn face that blinks, listens, thinks and moves her mouth while the voice speaks.
export function avatar() {
  const el = document.createElement('div');
  el.className = 'avatar'; el.dataset.state = 'idle';
  el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'المعلمة نور');
  el.innerHTML = `<svg viewBox="0 0 240 240">
  <defs><clipPath id="disc"><circle cx="120" cy="120" r="112"/></clipPath></defs>
  <circle class="halo" cx="120" cy="120" r="116"/>
  <g clip-path="url(#disc)">
    <rect width="240" height="240" fill="#F6C65B"/>
    <circle cx="196" cy="58" r="44" fill="#F9D684"/>
    <g class="body">
      <path d="M62 128C52 60 82 30 122 30s70 32 58 100c-3 22 8 40 4 62H58c-6-22 6-42 4-64Z" fill="#33211F"/>
      <path d="M38 244c4-42 36-58 82-58s78 16 82 58Z" fill="#0F6B5C"/>
      <path d="M98 160h44v28c0 12-10 20-22 20s-22-8-22-20Z" fill="#D99A74"/>
      <path d="M92 190c8 16 48 16 56 0l8 5c-10 26-62 26-72 0Z" fill="#F4F8F6"/>
      <g class="head">
        <ellipse cx="74" cy="124" rx="8" ry="12" fill="#E3A781"/><ellipse cx="166" cy="124" rx="8" ry="12" fill="#E3A781"/>
        <circle cx="74" cy="139" r="4" fill="#fff"/><circle cx="166" cy="139" r="4" fill="#fff"/>
        <path d="M76 108c0-34 18-50 44-50s44 16 44 50c0 42-20 68-44 68s-44-26-44-68Z" fill="#EDB48F"/>
        <path d="M72 116c0-46 20-64 50-64 28 0 48 20 46 64-8-10-14-24-17-36-20 12-48 12-58 6-6 10-12 22-21 30Z" fill="#33211F"/>
        <circle cx="90" cy="138" r="9" fill="#E58E7A" opacity=".45"/><circle cx="150" cy="138" r="9" fill="#E58E7A" opacity=".45"/>
        <g class="brows" stroke="#33211F" stroke-width="3.5" fill="none" stroke-linecap="round"><path d="M90 102q10-6 20-1"/><path d="M130 101q10-5 20 1"/></g>
        <g class="eyes"><ellipse cx="101" cy="117" rx="9" ry="8" fill="#fff"/><ellipse cx="139" cy="117" rx="9" ry="8" fill="#fff"/>
          <g class="pupils"><circle cx="101" cy="117" r="5.5" fill="#3B2418"/><circle cx="139" cy="117" r="5.5" fill="#3B2418"/><circle cx="103" cy="115" r="1.8" fill="#fff"/><circle cx="141" cy="115" r="1.8" fill="#fff"/></g>
          <g stroke="#33211F" stroke-width="3" fill="none" stroke-linecap="round"><path d="M91 113q10-8 20 1"/><path d="M129 114q10-9 20-1"/></g></g>
        <path d="M120 120q-5 14 1 16" stroke="#C98763" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <path class="smile" d="M106 148q14 13 28 0" stroke="#A8434A" stroke-width="4" fill="none" stroke-linecap="round"/>
        <g class="mouth"><ellipse class="lips" cx="120" cy="151" rx="13" ry="6" fill="#7C2A33" stroke="#C25560" stroke-width="3"/></g>
      </g>
    </g>
  </g></svg>`;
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
    stop() { clearInterval(timer); },
  };
}
