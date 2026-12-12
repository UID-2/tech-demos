import { mkdir, writeFile } from "node:fs/promises";
import { buildSampleInteraction, buildSampleWords, sampleDuration } from "../src/mock/conversation.ts";

const SPEAKER_FREQUENCY: Record<string, number> = {
  spk_1: 392,
  spk_2: 523.25,
  spk_3: 659.25,
};

function encodeWav(pcm: Int16Array, sampleRate: number): Uint8Array {
  const dataSize = pcm.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const write = (offset: number, value: string) => {
    for (let index = 0; index < value.length; index += 1) {
      view.setUint8(offset + index, value.charCodeAt(index));
    }
  };
  write(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, dataSize, true);
  let offset = 44;
  for (const sample of pcm) {
    view.setInt16(offset, sample, true);
    offset += 2;
  }
  return new Uint8Array(buffer);
}

const words = buildSampleWords();
const duration = sampleDuration(words);
const sampleRate = 16000;
const pcm = new Int16Array(Math.ceil(duration * sampleRate));

for (const word of words) {
  const frequency = SPEAKER_FREQUENCY[word.speaker] ?? 440;
  const start = Math.floor(word.start * sampleRate);
  const end = Math.min(pcm.length, Math.floor(word.end * sampleRate));
  for (let index = start; index < end; index += 1) {
    const time = (index - start) / sampleRate;
    const attack = Math.min(1, (index - start) / 120, (end - index) / 120);
    const sample = Math.sin(2 * Math.PI * frequency * time) * 0.32 * attack;
    pcm[index] = Math.max(-32767, Math.min(32767, Math.round(sample * 32767)));
  }
}

const root = new URL("..", import.meta.url);
const wavPath = new URL("public/samples/multi-speaker-sample.wav", root);
const jsonPath = new URL("src/mock/sample-transcript.json", root);
await mkdir(new URL("./", wavPath), { recursive: true });
await writeFile(wavPath, encodeWav(pcm, sampleRate));
await writeFile(jsonPath, `${JSON.stringify(buildSampleInteraction(words), null, 2)}\n`);
console.log(`wrote ${wavPath.pathname} (${duration}s) and ${jsonPath.pathname}`);
