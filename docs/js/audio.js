// Microphone capture (raw PCM -> WAV, works the same on iPhone and Android) and the phone's own voices.
import { S } from './store.js';
import { CLIPS } from './clips.js';
import { slug, toast } from './ui.js';
import { cloudVoice, voiceWhy } from './ai.js';

// Decides when she has started and finished talking, adapting to background noise.
export class Vad {
  constructor({ silenceMs, idleMs }) { Object.assign(this, { silenceMs, idleMs, floor: 0.02, voiced: 0, quiet: 0, spoke: false }); }
  push(rms, ms) {
    this.floor = Math.max(0.0005, Math.min(this.floor * 1.004, rms < this.floor ? this.floor * 0.7 + rms * 0.3 : Infinity));
    const loud = rms > Math.max(0.01, this.floor * 2.5);
    if (loud) { this.voiced += ms; this.quiet = 0; } else { this.quiet += ms; if (!this.spoke && this.quiet > 400) this.voiced = 0; }
    if (this.voiced >= 180) this.spoke = true;
    if (this.spoke && this.quiet >= this.silenceMs) return 'end';
    if (!this.spoke && this.idleMs && this.quiet >= this.idleMs) return 'idle';
    return this.spoke ? 'speech' : 'wait';
  }
}

export function toWav(chunks, rate, target = 16000) {
  const len = chunks.reduce((n, c) => n + c.length, 0), all = new Float32Array(len);
  let o = 0; for (const c of chunks) { all.set(c, o); o += c.length; }
  const ratio = Math.max(1, rate / target), outRate = Math.round(rate / ratio), n = Math.floor(len / ratio);
  const v = new DataView(new ArrayBuffer(44 + n * 2));
  const tag = (p, s) => [...s].forEach((c, i) => v.setUint8(p + i, c.charCodeAt(0)));
  tag(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); tag(8, 'WAVEfmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, outRate, true); v.setUint32(28, outRate * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); tag(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const a = Math.floor(i * ratio), b = Math.max(a + 1, Math.min(len, Math.floor((i + 1) * ratio)));
    let sum = 0; for (let j = a; j < b; j++) sum += all[j];
    v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sum / (b - a))) * 32767, true);
  }
  return new Uint8Array(v.buffer);
}
export function base64(bytes) {
  let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}
export const session = type => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* Safari only */ } };

// Returns { done: Promise<{audio, spoke} | null>, stop(), cancel() }
export function record({ silenceMs = 1500, idleMs = 12000, maxMs = 45000, onLevel = () => {}, onStart = () => {} } = {}) {
  let stream, ctx, finish, ended = false, chunks = [], total = 0;
  const vad = new Vad({ silenceMs, idleMs });
  const result = new Promise((res, rej) => {
    finish = (how) => {
      if (ended) return; ended = true;
      const rate = ctx?.sampleRate;
      stream?.getTracks().forEach(t => t.stop());
      ctx?.close().catch(() => {});
      session('playback');
      if (how instanceof Error) return rej(how);
      if (how !== 'send' || total < 400) return res(null);
      res({ audio: base64(toWav(chunks, rate)), spoke: vad.spoke });
    };
  });
  (async () => {
    try {
      hush(); session('play-and-record');
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (ended) return stream.getTracks().forEach(t => t.stop());
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      await ctx.audioWorklet.addModule(new URL('./recorder-worklet.js', import.meta.url));
      if (ctx.state !== 'running') await ctx.resume();
      if (ended) return ctx.close().catch(() => {});
      const node = new AudioWorkletNode(ctx, 'tap', { numberOfOutputs: 1 });
      node.port.onmessage = ({ data }) => {
        if (ended) return;
        const ms = data.length / ctx.sampleRate * 1000;
        chunks.push(data); total += ms;
        const rms = Math.sqrt(data.reduce((a, x) => a + x * x, 0) / data.length);
        onLevel(Math.min(1, rms * 9));
        const r = vad.push(rms, ms);
        if (r === 'end' || total >= maxMs) finish('send'); else if (r === 'idle') finish('idle');
      };
      ctx.createMediaStreamSource(stream).connect(node).connect(ctx.destination); // node outputs silence
      onStart();
    } catch (e) { finish(e); }
  })();
  return { done: result, stop: () => finish('send'), cancel: () => finish('cancel') };
}
export const micMessage = e => e?.name === 'NotAllowedError'
  ? 'لم يُسمح باستخدام الميكروفون. افتحي إعدادات الهاتف واسمحي به لهذا التطبيق.'
  : 'لم يعمل الميكروفون. أغلقي التطبيق وافتحيه ثم حاولي مرة أخرى.';

// ---- voices ----
const synth = globalThis.speechSynthesis;
const LOCALE = { ar: 'ar-SA', en: 'en-CA', fr: 'fr-CA' };
const PREFER = { ar: ['ar-jo', 'ar-sa', 'ar-001'], en: ['en-ca', 'en-us'], fr: ['fr-ca', 'fr-fr'] };
// Joke and robotic voices that iPhones list next to the real ones.
const ODD = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|junior|organ|superstar|trinoids|whisper|wobble|zarvox|fred|ralph|kathy|eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley/i;
const WOMAN = /ava|samantha|allison|zoe|susan|nicky|karen|moira|clara|aria|jenny|laila|mariam|amira|salma|sana|zariyah|amelie|amélie|audrey|sylvie|\bfemale/i;
const MAN = /aaron|nathan|evan|\btom\b|daniel|liam|guy\b|majed|maged|tarik|taim|hamed|nicolas|antoine|thomas|\bmale/i;
const region = v => v.lang.toLowerCase().replace('_', '-');
export const voicesFor = lang => (synth?.getVoices() || []).filter(v => region(v).startsWith(lang));
export function pick(lang, male = false, list = voicesFor(lang), want = S.settings.voices[lang]) {
  const score = v => { const i = PREFER[lang].indexOf(region(v)); return (i < 0 ? 0 : 30 - i * 10) + ((male ? MAN : WOMAN).test(v.name) ? 5 : 0) - ((male ? WOMAN : MAN).test(v.name) ? 3 : 0) + (/premium|enhanced|natural/i.test(v.name) ? 2 : 0) - (ODD.test(v.name) ? 100 : 0); };
  return list.find(v => v.voiceURI === want) || [...list].sort((a, b) => score(b) - score(a))[0];
}
let token = 0, keep = null;
let clip = null;
export function hush() { token++; synth?.cancel(); clip?.pause(); clip = null; }
// iPhone only lets a page speak after a tap, so call this inside the first tap.
export function unlock() { if (!synth) return; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); }

// Backup only: the phone's built-in voice, at its natural pitch.
// Resolves true when finished, false if interrupted.
async function phone(segments, { rate = S.settings.rate, tone = null, onTalk = () => {} } = {}) {
  hush(); const me = token;
  if (!synth) return true;
  session('playback');
  await new Promise(r => setTimeout(r, 60)); // some phones drop speech queued right after cancel()
  for (const seg of segments) {
    if (me !== token) return false;
    if (!seg.text?.trim()) continue;
    await new Promise(res => {
      const u = keep = new SpeechSynthesisUtterance(seg.text);
      u.lang = LOCALE[seg.lang] || seg.lang;
      const v = pick(seg.lang, tone?.male); if (v) { u.voice = v; u.lang = v.lang; }
      u.rate = (seg.lang === 'ar' ? Math.max(1, rate) : rate);
      let t = setTimeout(end, 4000); // voice never started: do not hang the lesson
      function end() { clearTimeout(t); onTalk(false); res(); }
      u.onstart = () => { clearTimeout(t); if (me === token) onTalk(true); t = setTimeout(() => { if (me === token) synth.cancel(); end(); }, 4000 + seg.text.length * 220 / u.rate); };
      u.onend = u.onerror = end;
      synth.speak(u);
    });
  }
  return me === token;
}

// Plays a sound file. Resolves true at the end, false if interrupted, null if it cannot play.
function playUrl(url, rate, onTalk, free) {
  const me = token, a = clip = new Audio(url); a.playbackRate = rate; a.preservesPitch = true;
  return new Promise(res => {
    const end = v => { onTalk(false); free?.(); res(v); };
    a.onplaying = () => onTalk(true); a.onended = () => end(true); a.onpause = () => { if (!a.ended) end(me === token ? null : false); }; a.onerror = () => end(null);
    a.play().catch(() => end(me === token ? null : false));
  });
}
const WHY = { nokey: 'هذا صوت الهاتف المؤقت. الصوت الطبيعي يحتاج المفتاح المجاني.', offline: 'هذا صوت الهاتف المؤقت، لأن الإنترنت غير متصل.', quota: 'هذا صوت الهاتف المؤقت، لأن حد الأصوات المجاني انتهى الآن.', bad: 'هذا صوت الهاتف المؤقت، لأن الصوت الطبيعي لم يعمل. افحصي الأصوات من صفحة المفتاح.' };
let told = '';
// Speaks with the best voice available: recorded clip, then Google's natural voice, then the phone.
export async function speak(segments, { rate = S.settings.rate, tone = null, onTalk = () => {}, clip: file = '' } = {}) {
  hush(); session('playback'); const me = token;
  const name = s => slug(s.text).replace(/^letter-zed/, 'letter-z');
  const recorded = segments.every(s => s.lang === 'en' && CLIPS.has(name(s)));
  const clips = async () => { let r = true; for (const s of segments) { r = await playUrl(`clips/${name(s)}.mp3`, rate, onTalk); if (r !== true) break; } return r; };
  if (recorded && !tone) { const r = await clips(); if (r !== null) return r; } else {
    const blob = await cloudVoice(segments.map(s => s.text).join(' '), tone);
    if (me !== token) return false;
    if (blob) { const u = URL.createObjectURL(blob), r = await playUrl(u, 1, onTalk, () => URL.revokeObjectURL(u)); if (r !== null) return r; }
  }
  if (me !== token) return false;
  if (file || recorded) { const r = file ? await playUrl(`clips/${file}.mp3`, 1, onTalk) : await clips(); if (r !== null) return r; }
  if (me !== token) return false;
  if (voiceWhy && voiceWhy !== told) { told = voiceWhy; toast(WHY[told]); }
  return phone(segments, { rate, tone, onTalk });
}
export const playBlob = b => { hush(); session('playback'); const u = URL.createObjectURL(b); return playUrl(u, 1, () => {}, () => URL.revokeObjectURL(u)); };
export const say = (text, lang = 'en', rate) => speak([{ lang, text }], rate ? { rate } : {});
