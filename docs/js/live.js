// A live voice call with Google's Gemini Live model: her voice streams up, a natural human-like voice streams back.
// Protocol: ai.google.dev/api/live (BidiGenerateContent over WebSocket).
import { S } from './store.js';
import { Vad, base64, hush, session } from './audio.js';

const URL_ = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=';
export const LIVE_MODEL = 'gemini-live-1';

export function setupMessage({ voice, system, lang }) {
  return { setup: {
    model: `models/${LIVE_MODEL}`,
    generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } }, ...(lang && { languageCode: lang }) } }, // without a language Google assumes American English, which spoils the Arabic
    systemInstruction: { parts: [{ text: system }] },
    inputAudioTranscription: {}, outputAudioTranscription: {},
    contextWindowCompression: { slidingWindow: {} },
    // A beginner pauses to think, so wait a little before answering.
    realtimeInputConfig: { automaticActivityDetection: { endOfSpeechSensitivity: 'END_SENSITIVITY_LOW', prefixPaddingMs: 200, silenceDurationMs: 800 } },
  } };
}
// Why a call ended: 'key', 'quota' or 'lost'.
export function closeKind(code, reason = '') {
  if (/api key|permission|unauthenticated/i.test(reason)) return 'key';
  if (/quota|exhausted|rate limit|too many/i.test(reason)) return 'quota';
  return 'lost';
}
const toFloat = b64 => { const s = atob(b64), n = s.length >> 1, out = new Float32Array(n); for (let i = 0; i < n; i++) { let v = s.charCodeAt(2 * i) | s.charCodeAt(2 * i + 1) << 8; if (v > 32767) v -= 65536; out[i] = v / 32768; } return out; };
const SILENCE = base64(new Uint8Array(1280));

// on: { state(name), level(0-1 of her voice), mouth(0-1 of the tutor), said(text so far), turn({heard, said}), end(kind, error) }
export class LiveCall {
  constructor({ voice, system, hello, lang, on }) {
    Object.assign(this, { on, lang, over: false, ready: false, generating: false, drop: false, sources: new Set(), at: 0, heard: '', said: '', take: [], lastTake: [], now: '', quiet: 0 });
    this.start(voice, system, hello).catch(e => this.finish(e?.name === 'NotAllowedError' || e?.name === 'NotFoundError' ? 'mic' : 'lost', e));
  }
  state(s) { if (this.now !== s && !this.over) { this.now = s; this.on.state(s); } }
  async start(voice, system, hello) {
    this.state('connecting'); hush(); session('play-and-record');
    const AC = window.AudioContext || window.webkitAudioContext;
    this.out = new AC({ sampleRate: 24000 }); this.out.resume(); // inside her tap, so sound is allowed
    this.meter = this.out.createAnalyser(); this.meter.fftSize = 512; this.meter.connect(this.out.destination);
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    if (this.over) return this.release();
    this.mic = new AC(); await this.mic.audioWorklet.addModule(new URL('./recorder-worklet.js', import.meta.url));
    if (this.over) return this.release();
    await this.mic.resume();
    const node = new AudioWorkletNode(this.mic, 'pcm16', { numberOfOutputs: 1 });
    node.port.onmessage = e => this.hearHer(e.data);
    this.mic.createMediaStreamSource(this.stream).connect(node).connect(this.mic.destination);
    this.resetVad();
    this.connect(voice, system, hello);
    const draw = () => { if (this.over) return; if (this.speaking()) { const d = new Uint8Array(this.meter.fftSize); this.meter.getByteTimeDomainData(d); let p = 0; for (const v of d) p = Math.max(p, Math.abs(v - 128)); this.on.mouth(Math.min(1, p / 70)); } this.frame = requestAnimationFrame(draw); };
    draw();
  }
  connect(voice, system, hello) {
    const ws = this.ws = new WebSocket(URL_ + encodeURIComponent(S.apiKey));
    ws.onopen = () => ws.send(JSON.stringify(setupMessage({ voice, system, lang: this.lang })));
    ws.onmessage = async e => { this.queue = (this.queue || Promise.resolve()).then(async () => this.receive(JSON.parse(typeof e.data === 'string' ? e.data : await e.data.text()), hello)).catch(err => console.warn('live', err)); };
    ws.onclose = e => {
      const kind = closeKind(e.code, e.reason);
      if (!this.over && !this.ready && this.lang && kind === 'lost') { clearTimeout(this.slow); this.lang = ''; return this.connect(voice, system, hello); } // in case the language setting is refused
      this.finish(kind, e);
    };
    this.slow = setTimeout(() => { if (!this.ready) this.finish('lost', new Error('slow connection')); }, 12000);
  }
  resetVad() { this.vad = new Vad({ silenceMs: 900, idleMs: 0 }); }
  speaking() { return this.out && this.at > this.out.currentTime; }
  send(o) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(o)); }

  hearHer(pcm) {
    if (!this.ready || this.over) return;
    const busy = this.speaking() || this.generating;
    // While the tutor talks, send silence: a phone speaker would otherwise make the tutor hear and interrupt itself.
    this.send({ realtimeInput: { audio: { mimeType: 'audio/pcm;rate=16000', data: busy ? SILENCE : base64(new Uint8Array(pcm.buffer)) } } });
    if (busy) { this.quiet = 0; return; }
    let sum = 0; for (const v of pcm) sum += v * v;
    const rms = Math.sqrt(sum / pcm.length) / 32768, r = this.vad.push(rms, 40);
    this.on.level(Math.min(1, rms * 9));
    this.quiet = r === 'speech' ? 0 : this.quiet + 40;
    if (r === 'end') { this.state('thinking'); this.resetVad(); } else if (r === 'speech' || this.now !== 'thinking' || this.quiet > 9000) this.state('listening');
    if (this.quiet === 40000) this.text('[She has been silent for a while. Encourage her warmly in one short Arabic sentence and make it easier.]');
    if (this.quiet > 100000) this.finish('idle');
  }
  receive(m, hello) {
    if (this.over) return;
    if (m.setupComplete) { clearTimeout(this.slow); this.ready = true; this.state('thinking'); this.text(hello); return; }
    if (m.goAway) { this.leaving = true; if (!this.generating) this.finish('lost'); return; }
    const c = m.serverContent; if (!c) return;
    if (c.inputTranscription?.text) this.heard += c.inputTranscription.text;
    if (c.interrupted) { this.flush(); this.drop = false; this.generating = false; this.said = ''; this.take = []; }
    if (!this.drop) {
      if (c.outputTranscription?.text) { this.said += c.outputTranscription.text; this.on.said(this.said); }
      for (const p of c.modelTurn?.parts || []) if (p.inlineData?.data?.length > 8) { this.generating = true; const f = toFloat(p.inlineData.data); this.take.push(f); this.play(f); }
    }
    if (c.turnComplete) {
      const turn = { heard: this.heard.trim(), said: this.said.trim() };
      if (this.take.length) this.lastTake = this.take;
      this.generating = this.drop = false; this.heard = this.said = ''; this.take = [];
      if (turn.said) this.on.turn(turn);
      if (!this.speaking()) this.rest();
      if (this.leaving) this.finish('lost');
    }
  }
  play(f) {
    const b = this.out.createBuffer(1, f.length, 24000); b.copyToChannel(f, 0);
    const s = this.out.createBufferSource(); s.buffer = b; s.connect(this.meter);
    this.at = Math.max(this.at, this.out.currentTime + 0.08); // tiny cushion against network hiccups
    s.start(this.at); this.at += b.duration; this.sources.add(s); this.state('speaking');
    s.onended = () => { this.sources.delete(s); if (!this.sources.size && !this.generating) this.rest(); };
  }
  rest() { if (this.over) return; this.on.mouth(0); this.resetVad(); this.quiet = 0; if (this.ready) this.state('listening'); }
  flush() { for (const s of this.sources) { s.onended = null; try { s.stop(); } catch { /* already finished */ } } this.sources.clear(); this.at = 0; this.on.mouth(0); }

  interrupt() { if (this.generating) this.drop = true; this.flush(); this.generating = false; this.rest(); }
  doneTalking() { this.send({ realtimeInput: { audioStreamEnd: true } }); this.state('thinking'); this.resetVad(); }
  text(t) { this.flush(); this.state('thinking'); this.quiet = 0; this.send({ clientContent: { turns: [{ role: 'user', parts: [{ text: t }] }], turnComplete: true } }); }
  replay() { if (this.generating || !this.lastTake.length) return; this.flush(); this.lastTake.forEach(f => this.play(f)); }
  release() { this.stream?.getTracks().forEach(t => t.stop()); this.mic?.close().catch(() => {}); this.out?.close().catch(() => {}); session('playback'); }
  finish(kind, error) {
    if (this.over) return; this.over = true;
    clearTimeout(this.slow); cancelAnimationFrame(this.frame); this.flush(); this.release();
    if (this.ws) { this.ws.onclose = null; try { this.ws.close(1000); } catch { /* not open yet */ } }
    this.on.end(kind, error);
  }
  hangUp() { this.finish('bye'); }
}
// Opens a call for a moment to see whether live voices work with this key. Resolves 'ok' or what Google answered.
export const checkLive = () => new Promise(res => {
  const ws = new WebSocket(URL_ + encodeURIComponent(S.apiKey)), done = r => { clearTimeout(t); ws.onclose = null; try { ws.close(1000); } catch { /* not open */ } res(r); };
  const t = setTimeout(() => done('no answer after 12 seconds'), 12000);
  ws.onopen = () => ws.send(JSON.stringify(setupMessage({ voice: 'Sulafat', system: 'Say hello.', lang: 'ar' })));
  ws.onmessage = async e => { const m = JSON.parse(typeof e.data === 'string' ? e.data : await e.data.text()); if (m.setupComplete) done('ok'); };
  ws.onclose = e => done(`${e.code} ${e.reason || 'connection closed'}`);
});
