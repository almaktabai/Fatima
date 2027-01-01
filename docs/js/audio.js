// Microphone capture (raw PCM -> WAV, works the same on iPhone and Android) and the phone's own voices.
import { S } from './store.js';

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
const session = type => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* Safari only */ } };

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
const LOCALE = { ar: 'ar-SA', en: 'en-US', fr: 'fr-FR' };
const NICE = /ava|samantha|allison|zoe|laila|mariam|amira|salma|zariyah|amelie|audrey|google/i;
export const voicesFor = lang => (synth?.getVoices() || []).filter(v => v.lang.toLowerCase().replace('_', '-').startsWith(lang));
function pick(lang) {
  const list = voicesFor(lang), want = S.settings.voices[lang];
  return list.find(v => v.voiceURI === want) || list.find(v => NICE.test(v.name) && /^en.us/i.test(v.lang)) || list.find(v => NICE.test(v.name))
    || list.find(v => v.lang.replace('_', '-') === LOCALE[lang]) || list[0];
}
let token = 0, keep = null;
export function hush() { token++; synth?.cancel(); }
// iPhone only lets a page speak after a tap, so call this inside the first tap.
export function unlock() { if (!synth) return; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); }

// segments: [{lang, text}]. Resolves true when finished, false if interrupted.
export async function speak(segments, { rate = S.settings.rate, onTalk = () => {} } = {}) {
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
      const v = pick(seg.lang); if (v) { u.voice = v; u.lang = v.lang; }
      u.rate = seg.lang === 'ar' ? Math.max(0.9, rate) : rate;
      let t = setTimeout(end, 4000); // voice never started: do not hang the lesson
      function end() { clearTimeout(t); onTalk(false); res(); }
      u.onstart = () => { clearTimeout(t); if (me === token) onTalk(true); t = setTimeout(() => { if (me === token) synth.cancel(); end(); }, 4000 + seg.text.length * 220 / u.rate); };
      u.onend = u.onerror = end;
      synth.speak(u);
    });
  }
  return me === token;
}
export const say = (text, lang = 'en', rate) => speak([{ lang, text }], rate ? { rate } : {});
