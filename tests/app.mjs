// Full walk through the app in a phone-sized browser. Gemini is faked; the microphone is Chromium's test tone.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('../docs', import.meta.url).pathname, shots = process.env.SHOTS;
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', mp3: 'audio/mpeg', webmanifest: 'application/manifest+json', ics: 'text/calendar' };
const srv = createServer(async (q, r) => { let p = new URL(q.url, 'http://x').pathname; if (p === '/') p = '/index.html'; try { const b = await readFile(root + p); r.writeHead(200, { 'content-type': types[p.split('.').pop()] }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
await new Promise(r => srv.once('listening', r));
const url = `http://localhost:${srv.address().port}/`;
const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, permissions: ['microphone'], hasTouch: true, serviceWorkers: 'allow' });
const page = await ctx.newPage(), errors = [], calls = [];
page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.addInitScript(() => {
  window.spoken = [];
  const s = { getVoices: () => [], cancel() {}, speak(u) { if (u.text.trim()) window.spoken.push([u.lang, u.text, u.pitch]); setTimeout(() => u.onstart?.(), 5); setTimeout(() => u.onend?.(), 120); } };
  Object.defineProperty(window, 'speechSynthesis', { value: s });
});
// A stand-in for Google's live voice service, following its documented messages
const live = { sockets: 0, setup: null, audio: 0, texts: [], refuse: false, dropNext: false };
const tone = (() => { const b = Buffer.alloc(24000 * 2 * 0.5); for (let i = 0; i < b.length / 2; i++) b.writeInt16LE(Math.sin(i / 9) * 9000, i * 2); return b.toString('base64'); })();
await ctx.routeWebSocket(/BidiGenerateContent/, ws => {
  live.sockets++; const send = o => ws.send(Buffer.from(JSON.stringify(o))); let loud = 0, turns = 0;
  if (live.refuse) return ws.close({ code: 1011, reason: 'You exceeded your current quota' });
  const reply = (ar, heard) => { if (heard) send({ serverContent: { inputTranscription: { text: heard } } }); send({ serverContent: { outputTranscription: { text: ar } } }); for (let i = 0; i < 2; i++) send({ serverContent: { modelTurn: { parts: [{ inlineData: { mimeType: 'audio/pcm;rate=24000', data: tone } }] } } }); send({ serverContent: { turnComplete: true, interactionStatus: 'IDLE' } }); turns++; };
  ws.onMessage(raw => { const m = JSON.parse(raw);
    if (m.setup) { live.setup = m.setup; return send({ setupComplete: {} }); }
    if (m.clientContent) { const t = m.clientContent.turns[0].parts[0].text; live.texts.push(t); return reply(t.startsWith('[') ? 'أهلاً فاطمة! قولي: Hello!' : 'طبعاً، أشرح لك: hello يعني مرحباً.'); }
    if (m.realtimeInput?.audio) { live.audio++; if (/[^A]{20}/.test(m.realtimeInput.audio.data) && ++loud === 12) { loud = -1e9; if (live.dropNext) { live.dropNext = false; return ws.close({ code: 1011, reason: 'Internal error' }); } reply('ممتاز! Now say: My name is Fatima.', 'hello مرحبا'); } } });
});
const wav = (() => { const pcm = Buffer.from(tone, 'base64').subarray(0, 9600), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(24000, 24); h.writeUInt32LE(48000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40); return Buffer.concat([h, pcm]).toString('base64'); })();
let quota = false, ttsFail = false;
await ctx.route('https://generativelanguage.googleapis.com/**', async route => {
  const q = route.request(), json = (o, status = 200) => route.fulfill({ status, json: o, headers: { 'access-control-allow-origin': '*' } });
  if (q.url().includes('models?')) return json({ models: ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'].map(n => ({ name: 'models/' + n, supportedGenerationMethods: ['generateContent'] })) });
  if (q.url().endsWith('/interactions')) { calls.push({ url: q.url(), b: q.postDataJSON() }); return ttsFail ? json({ error: { message: 'quota' } }, 429) : json({ steps: [{ type: 'model_output', content: [{ type: 'audio', data: wav }] }] }); }
  const b = q.postDataJSON(), sys = b.systemInstruction.parts[0].text; calls.push({ url: q.url(), b });
  if (quota && q.url().includes('3.5')) return json({ error: { message: 'quota' } }, 429);
  const out = o => json({ candidates: [{ content: { parts: [{ text: 'hidden', thought: true }, { text: JSON.stringify(o) }] } }] });
  if (sys.startsWith('You are Layla')) return out({ heard: 'هِلو hello', confused: false, result: 'good', speech: [{ lang: 'ar', text: 'أَحْسَنْتِ يا فَاطِمَة! الآنَ قُولِي:' }, { lang: 'en', text: 'My name is Fatima.' }], target: { en: 'My name is Fatima.', ar: 'اسمي فاطمة.', say: 'ماي نيم إز فاطمة' }, hints: [{ en: 'Hello!', ar: 'مرحباً!', say: 'هِلو' }, { en: 'My name is Fatima.', ar: 'اسمي فاطمة.', say: '' }], new_words: [{ en: 'friend', ar: 'صديقة', say: 'فريند' }] });
  if (sys.startsWith('You watch a spoken lesson')) return out({ result: 'good', target: { en: 'My name is Fatima.', ar: 'اسمي فاطمة.', say: 'ماي نيم إز فاطمة' }, hints: [{ en: 'Hello!', ar: 'مرحباً!', say: 'هِلو' }], new_words: [{ en: 'friend', ar: 'صديقة', say: 'فريند' }] });
  if (sys.includes('Detect the language')) return out({ lang: 'fr', original: "Bonjour madame, ça fait douze dollars. Voulez-vous un sac ?", arabic: 'مرحباً سيدتي، المجموع اثنا عشر دولاراً. هل تريدين كيساً؟', replies: [{ ar: 'نعم من فضلك', text: "Oui, s'il vous plaît" }, { ar: 'لا، شكراً', text: 'Non, merci' }] });
  if (sys.startsWith('You are an interpreter.')) return out({ heard: 'هل يمكنني الدفع بالبطاقة؟', translation: 'Est-ce que je peux payer par carte ?' });
  return out({ ok: true, notes: 'Can say hello.' });
});
const shot = n => shots && page.screenshot({ path: `${shots}/${n}.png` });
const click = (t, o = {}) => page.locator('main').getByRole('button', { name: t, exact: true, ...o }).first().click();
const tab = n => page.locator(`nav [data-go=${n}]`).click();
const fits = async n => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${n} scrolls sideways`);
const store = () => page.evaluate(() => JSON.parse(localStorage.getItem('fatima-app-v1')));

page.setDefaultTimeout(9000); await page.goto(url); await page.getByText('إضافة إلى الشاشة الرئيسية').first().waitFor(); await shot('install'); await fits('install'); await click('المتابعة بدون تثبيت');
// Meets the tutors first; each one looks and sounds different
assert.equal(await page.locator('.face').count(), 7);
for (const id of ['nour', 'layla', 'salma', 'sami', 'emily', 'mishmish', 'ziko']) { await page.locator(`.face[data-id=${id}]`).click(); await page.waitForTimeout(450); if (shots) await page.locator('.stage .avatar').screenshot({ path: `${shots}/tutor-${id}.png` }); }
assert.deepEqual((await page.evaluate(() => spoken)).filter(x => x[1].trim()), [], 'tutors never introduce themselves with the phone voice'); await page.getByText('أضيفوا المفتاح المجاني').waitFor(); await shot('picker'); await fits('picker');
await page.locator('.face[data-id=layla]').click(); await click('أريد ليلى'); await page.waitForSelector('.task'); await shot('home'); await fits('home');

// Setup
await tab('more'); await shot('more'); await fits('more'); await click('المفتاح المجاني');
await page.fill('input', 'test-key'); await click('Save and test'); await page.getByText('It works').waitFor(); await page.getByText('✓ Live conversation voice').waitFor(); await page.getByText('✓ Natural reading voice').waitFor(); await shot('setup'); await fits('setup');

// Words
await tab('home'); await page.locator('.task').nth(0).click(); await shot('words');
for (let i = 0; i < 40 && await page.locator('.task').count() === 0; i++) {
  const b = page.locator('main button', { hasText: /قلتُها|أظهري المعنى|عرفتُها/ }).first(); await b.click();
}
assert.ok((await store()).done.words);

// Picking a tutor again, now with the key: the real voice is fetched once and kept
await page.locator('.mine').click(); await page.locator('.face[data-id=sami]').click(); await page.waitForTimeout(700); await page.locator('.face[data-id=layla]').click(); await page.waitForTimeout(700); await page.locator('.face[data-id=sami]').click(); await page.waitForTimeout(500);
const voiced = calls.filter(c => c.url.endsWith('/interactions')).slice(1); assert.equal(voiced.length, 2); assert.equal(voiced[0].b.generation_config.speech_config[0].voice, 'Algieba'); assert.equal(voiced[1].b.generation_config.speech_config[0].voice, 'Leda');
await page.locator('.face[data-id=layla]').click(); await click('أريد ليلى');

// Live conversation: one tap, the tutor speaks first, then hears her and answers by itself
await page.locator('.task').nth(1).click(); await click('ابدئي');
await page.getByText('أهلاً فاطمة! قولي').waitFor(); assert.equal(live.setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, 'Leda'); assert.match(live.setup.systemInstruction.parts[0].text, /You are Layla/);
await page.locator('.avatar.talking').waitFor(); await page.locator('.mic.speaking').waitFor();
await page.getByText('سمعتُ: hello مرحبا').waitFor(); await page.locator('.target:not([hidden])').waitFor(); await shot('talk'); await fits('talk');
{ const m = await page.locator('.mic').boundingBox(), n = await page.locator('nav').boundingBox(); assert.ok(m.y + m.height <= n.y, 'talk button is hidden'); }
assert.equal(live.sockets, 2); assert.equal(live.setup.generationConfig.speechConfig.languageCode, 'ar'); assert.ok(live.audio > 20);
await click('ما فهمت'); await page.getByText('أشرح لك').waitFor(); assert.match(live.texts.at(-1), /ما فهمت/);
const before = await store(); assert.ok(before.words.friend); assert.ok(before.level > 0); assert.ok(before.history.some(t => t.role === 'user'));
await click('إنهاء'); await page.getByRole('button', { name: 'تابعي', exact: true }).waitFor();
// A dropped line reconnects by itself and remembers what was said
live.dropNext = true; await click('تابعي'); await page.waitForFunction(() => document.querySelector('.mic.listening')); for (let i = 0; i < 60 && live.sockets < 4; i++) await page.waitForTimeout(100);
assert.equal(live.sockets, 4); assert.match(live.setup.systemInstruction.parts[0].text, /EARLIER IN THIS LESSON:[\s\S]*hello مرحبا/); await page.waitForTimeout(600); await click('إنهاء');
// Free live calls used up: same lesson continues turn by turn, and the phone voice takes over if all else is refused
live.refuse = ttsFail = true; quota = true; await click('تابعي'); await page.getByText('سنكمل بالطريقة العادية').waitFor(); await page.locator('.mic.listening').waitFor(); quota = false;
assert.ok(calls.some(c => c.url.includes('3.1-flash-lite')), 'falls back to the second model'); assert.ok((await page.evaluate(() => spoken)).some(([l, t]) => l.startsWith('ar') && t.includes('فَاطِمَة')), 'the voice gets the vowels'); assert.match(await page.locator('.caption').innerText(), /أحسنتِ يا فاطمة! الآن قولي/);
await page.waitForTimeout(900); if (await page.locator('.mic.listening').count()) await page.locator('.mic').click(); await page.getByText('سمعتُ: هِلو hello').waitFor();
const heard = calls.find(c => c.b.contents?.at(-1).parts[0].inlineData);
assert.equal(heard.b.contents.at(-1).parts[0].inlineData.mimeType, 'audio/wav'); assert.ok(Buffer.from(heard.b.contents.at(-1).parts[0].inlineData.data, 'base64').length > 8000, 'real audio was recorded');
live.refuse = ttsFail = false;

// Translator: French in, Arabic out, Arabic reply back in French
await tab('translate'); assert.equal(await page.locator('.convo .hint').count(), 6); assert.ok(!(await page.locator('main').innerText()).includes('[object')); await shot('translate-empty'); await fits('translate');
await page.locator('.them').click(); await page.locator('.them.on').waitFor(); await page.waitForTimeout(1200); if (await page.locator('.them.on').count()) await page.locator('.them').click();
await page.getByText('المجموع اثنا عشر دولاراً').waitFor();
await page.locator('.her:not([disabled])').click(); await page.locator('.her.on').waitFor(); await page.waitForTimeout(1200); if (await page.locator('.her.on').count()) await page.locator('.her').click();
await page.getByText('Est-ce que je peux payer par carte ?').waitFor(); await page.waitForTimeout(300); await shot('translate'); await fits('translate');
assert.match(calls.filter(c => c.b.systemInstruction).at(-1).b.systemInstruction.parts[0].text, /natural Canadian French/);
assert.ok((await page.evaluate(() => spoken)).some(([l]) => l === 'fr-CA'));

// Reading: keep trying answers until each question is right
await tab('home'); await page.locator('.task').nth(2).click(); await shot('read');
for (let i = 0; i < 90 && await page.locator('.task').count() === 0; i++) {
  const c = page.locator('.choice:not([disabled])');
  if (await c.count()) { await c.first().click(); await page.waitForTimeout(100); if (await page.locator('.choice.ok').count()) await page.waitForTimeout(950); } else if (await page.locator('.choice').count()) await page.waitForTimeout(200);
  else await click('التالي');
}
assert.ok((await store()).done.read);

// Writing: an empty pad is refused, a traced letter passes, the rest is skipped or typed
await page.locator('.task').nth(3).click(); await click('تحقّقي'); await page.getByText('غطّي الحرف كله').waitFor();
const box = await page.locator('canvas').boundingBox(), at = (x, y) => [box.x + x * box.width / 300, box.y + y * box.height / 300];
for (const stroke of [[[78, 222], [150, 75], [222, 222]], [[100, 180], [200, 180]]]) { await page.mouse.move(...at(...stroke[0])); await page.mouse.down(); for (const p of stroke.slice(1)) await page.mouse.move(...at(...p), { steps: 12 }); await page.mouse.up(); }
await shot('write'); await click('تحقّقي'); await page.getByText('جميل جداً!').waitFor(); await page.waitForTimeout(1000);
let typed = 0;
for (let i = 0; i < 60 && await page.locator('.task').count() === 0; i++) {
  if (await page.locator('.typer').count()) {
    const input = page.locator('.typer input');
    if (!typed) { await input.fill('شسي'); await page.getByText('لوحة المفاتيح عربية').waitFor(); await input.fill('a x'); assert.ok(await page.locator('input.bad').count()); await input.fill('a '); await shot('typing'); }
    const help = page.locator('.typer button', { hasText: 'ساعديني' });
    if (await help.count()) { assert.match(await page.locator('.copy').innerText(), /_/); await help.click(); }
    const text = await page.locator('.copy').innerText(); typed++;
    await input.fill(''); await input.pressSequentially(text.toLowerCase().replace(/[^a-z ]/g, '')); await page.waitForTimeout(1400); continue;
  }
  if (await page.locator('main button', { hasText: 'تخطّي' }).count()) await click('تخطّي'); else await click('تحقّقي');
}
assert.equal(typed, 11);
assert.ok((await store()).done.write);

// 15 minutes reached -> lesson complete -> next day opens lesson 2
await page.goto(url + 'manifest.webmanifest'); await page.evaluate(() => { const k = 'fatima-app-v1', s = JSON.parse(localStorage[k]); s.talkSec = 898; localStorage[k] = JSON.stringify(s); });
await page.goto(url); await page.evaluate(() => navigator.serviceWorker.ready);
await page.locator('.task').nth(1).click(); await click('تابعي'); await page.getByText('أكملتِ كل مهام اليوم').waitFor({ timeout: 8000 });
assert.ok((await store()).completedOn); await tab('home'); await shot('home-done');
await fits('home-done'); await click('أريد المزيد: الدرس التالي'); await page.getByText('مرحباً فاطمة · الدرس 2').waitFor();
{ const s = await store(); assert.equal(s.lesson, 2); assert.deepEqual(s.done, {}); assert.equal(s.completedOn, null); assert.equal(Object.keys(s.log).length, 1, 'today still counts'); }
assert.equal(await page.locator('.next-lesson').count(), 0); await page.getByText('درس إضافي').waitFor(); await shot('extra');
await page.goto(url + 'manifest.webmanifest'); await page.evaluate(() => { const k = 'fatima-app-v1', s = JSON.parse(localStorage[k]); s.completedOn = '2020-01-01'; localStorage[k] = JSON.stringify(s); });
await page.goto(url); await page.getByText('الدرس 3').waitFor();

// Progress page: first as it is for real, then with 24 days of planted history
await tab('progress'); await page.getByText('مستواك').waitFor(); await fits('progress'); assert.ok((await store()).stats);
await page.goto(url + 'manifest.webmanifest'); await page.evaluate(() => {
  const k = 'fatima-app-v1', s = JSON.parse(localStorage[k]); s.level = 1.6; s.lesson = 20; s.stats = {}; s.log = {};
  for (let i = 23; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const q = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); if (i % 6 === 4) continue; s.stats[q] = { level: (23 - i) / 15, known: (23 - i) * 4, sec: (8 + i * 7 % 9) * 60, part: true }; if (i % 5) s.log[q] = true; }
  for (let i = 0; i < 92; i++) s.words['w' + i] = { en: 'w' + i, ar: 'ك', say: '', box: i % 5 + 1, due: '2099-01-01' };
  localStorage[k] = JSON.stringify(s); });
await page.goto(url); const now = new Date();
assert.ok((await page.locator('#title').innerText()).includes(String(now.getFullYear()))); assert.ok((await page.locator('.endate').innerText()).includes(now.toLocaleDateString('en-CA', { weekday: 'long' }))); await shot('home-date'); await fits('home-date');
await tab('progress'); assert.equal(await page.locator('.chart').count(), 2);
for (const c of await page.locator('.chart').all()) { await c.scrollIntoViewIfNeeded(); await c.click({ position: { x: 120, y: 60 } }); }
assert.match(await page.locator('.readout').first().innerText(), /كلم/); assert.match(await page.locator('.readout').last().innerText(), /دق/);
await fits('progress-full'); if (shots) await page.screenshot({ path: `${shots}/progress.png`, fullPage: true });
await page.goto(url + 'manifest.webmanifest'); await page.evaluate(() => { const k = 'fatima-app-v1', s = JSON.parse(localStorage[k]); s.lesson = 2; localStorage[k] = JSON.stringify(s); }); await page.goto(url);

// No internet: lessons still open, conversation explains itself
await ctx.unroute('https://generativelanguage.googleapis.com/**'); await ctx.setOffline(true); await page.goto(url); await page.getByText('الدرس 2').waitFor();
await page.locator('.task').nth(1).click(); await click('ابدئي'); await page.getByText('لا يوجد اتصال بالإنترنت').waitFor();
const real = errors.filter(e => !/429|ERR_INTERNET|Failed to load resource|WebSocket connection/.test(e));
assert.deepEqual(real, []);
const phoneWords = (await page.evaluate(() => spoken)).filter(([l]) => l.startsWith('en')); assert.deepEqual(phoneWords, [], 'lesson English uses recordings');
console.log(`App walk-through passed (${calls.length} AI calls).`);
await browser.close(); srv.close();
