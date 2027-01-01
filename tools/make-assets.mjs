// Regenerates icons and reminder files: node tools/make-assets.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = new URL('../docs/', import.meta.url).pathname;
mkdirSync(out + 'icons', { recursive: true }); mkdirSync(out + 'reminders', { recursive: true });
for (let h = 8; h <= 22; h++) {
  const p = String(h).padStart(2, '0');
  const title = 'وقت الإنجليزية مع نور';
  writeFileSync(`${out}reminders/daily-${p}.ics`, ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fatima English//AR', 'BEGIN:VEVENT', `UID:fatima-english-${p}@daily`,
    'DTSTAMP:20270101T000000Z', `DTSTART:20270101T${p}0000`, `DTEND:20270101T${p}3000`, 'RRULE:FREQ=DAILY', `SUMMARY:${title}`, 'DESCRIPTION:30 دقيقة: كلمات ومحادثة وقراءة وكتابة',
    'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${title}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n'));
}
const b = await chromium.launch(), pg = await b.newPage();
for (const s of [180, 192, 512]) {
  await pg.setViewportSize({ width: s, height: s });
  await pg.setContent(`<body style="margin:0"><svg width="${s}" height="${s}" viewBox="0 0 100 100" style="display:block"><rect width="100" height="100" fill="#0F6B5C"/><path d="M24 28h52a6 6 0 0 1 6 6v30a6 6 0 0 1-6 6H46L32 81V70h-8a6 6 0 0 1-6-6V34a6 6 0 0 1 6-6Z" fill="#F6C65B"/><path d="M36 62 46 37h8l10 25M40 54h20" fill="none" stroke="#15302B" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
  await pg.screenshot({ path: `${out}icons/icon-${s}.png` });
}
await b.close();
