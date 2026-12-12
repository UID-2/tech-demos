class CaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ratio = sampleRate / 16000;
    this.cursor = 0;
    this.chunk = [];
  }

  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (!channel || channel.length === 0) return true;

    const samples = [];
    let index = this.cursor;
    while (index < channel.length) {
      const left = Math.floor(index);
      const right = Math.min(left + 1, channel.length - 1);
      const fraction = index - left;
      samples.push(channel[left] * (1 - fraction) + channel[right] * fraction);
      index += this.ratio;
    }
    this.cursor = index - channel.length;

    for (const sample of samples) this.chunk.push(sample);
    while (this.chunk.length >= 1600) {
      const pcm = new Int16Array(1600);
      for (let i = 0; i < 1600; i += 1) {
        const clamped = Math.max(-1, Math.min(1, this.chunk[i]));
        pcm[i] = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
      }
      this.chunk = this.chunk.slice(1600);
      this.port.postMessage(pcm.buffer, [pcm.buffer]);
    }
    return true;
  }
}

registerProcessor("capture-processor", CaptureProcessor);
