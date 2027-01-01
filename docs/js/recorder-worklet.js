class Tap extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(2048); this.n = 0; }
  process(inputs) {
    const ch = inputs[0]?.[0];
    if (ch) for (const v of ch) {
      this.buf[this.n++] = v;
      if (this.n === this.buf.length) { this.port.postMessage(this.buf.slice()); this.n = 0; }
    }
    return true;
  }
}
registerProcessor('tap', Tap);
// For live calls: 40 ms packets of 16 kHz, 16-bit audio.
class Pcm16 extends AudioWorkletProcessor {
  constructor() { super(); this.step = Math.max(1, sampleRate / 16000); this.need = this.step; this.sum = 0; this.n = 0; this.out = new Int16Array(640); this.k = 0; }
  process(inputs) {
    const ch = inputs[0]?.[0];
    if (ch) for (const v of ch) {
      this.sum += v; this.n++;
      if (this.n >= this.need) {
        this.out[this.k++] = Math.max(-1, Math.min(1, this.sum / this.n)) * 32767;
        this.need += this.step - this.n; this.sum = 0; this.n = 0;
        if (this.k === 640) { const b = this.out.slice(); this.port.postMessage(b, [b.buffer]); this.k = 0; }
      }
    }
    return true;
  }
}
registerProcessor('pcm16', Pcm16);
