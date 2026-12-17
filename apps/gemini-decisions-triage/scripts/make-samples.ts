import { mkdir } from "node:fs/promises";
import { deflateSync } from "node:zlib";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const samplesDir = join(root, "public/samples");
await mkdir(samplesDir, { recursive: true });

const featureRequest = `Could you add a dark mode and keyboard shortcuts to the export dialog? Our team exports the weekly report every morning, and the current dialog is slow when the sheet is large. This is a feature request, not a bug.
`;
await Bun.write(join(samplesDir, "feature-request.txt"), featureRequest);

await Bun.write(join(samplesDir, "invoice.pdf"), invoicePdf());
await Bun.write(join(samplesDir, "bug-screenshot.png"), await bugScreenshot());
await Bun.write(join(samplesDir, "voicemail.wav"), await voicemail());

console.log(`[gemini-decisions-triage] wrote samples in ${samplesDir}`);

function invoicePdf(): Uint8Array {
  const lines = [
    { size: 22, x: 72, y: 730, text: "INVOICE 1042" },
    { size: 12, x: 72, y: 700, text: "Northwind Workspace" },
    { size: 12, x: 72, y: 660, text: "Bill to" },
    { size: 12, x: 72, y: 642, text: "Jordan Hale" },
    { size: 12, x: 72, y: 624, text: "18 Cedar Lane" },
    { size: 12, x: 72, y: 606, text: "Portland, OR 97205" },
    { size: 12, x: 72, y: 588, text: "jordan.hale@example.com" },
    { size: 12, x: 72, y: 546, text: "Description: Workspace subscription, December" },
    { size: 12, x: 72, y: 528, text: "Amount due: $240.00" },
    { size: 12, x: 72, y: 500, text: "Please pay by January 5." },
  ];
  const escape = (value: string) => value.replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)");
  const stream = lines
    .map((line) => `BT /F1 ${line.size} Tf 1 0 0 1 ${line.x} ${line.y} Tm (${escape(line.text)}) Tj ET`)
    .join("\n");
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Count 1 /Kids [3 0 R] >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
    `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream\nendobj\n`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const object of objects) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += object;
  }
  const xrefAt = Buffer.byteLength(pdf);
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let index = 1; index <= objects.length; index += 1) {
    xref += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `${xref}trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`;
  return new TextEncoder().encode(pdf);
}

async function bugScreenshot(): Promise<Uint8Array> {
  const destination = join(samplesDir, "bug-screenshot.png");
  const htmlPath = "/tmp/gemini-decisions-bug.html";
  await Bun.write(htmlPath, bugHtml());
  const chromeBin = (await Bun.file("/opt/google/chrome/chrome").exists())
    ? "/opt/google/chrome/chrome"
    : "google-chrome";
  const chrome = Bun.spawn({
    cmd: [
      "timeout",
      "20",
      chromeBin,
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--hide-scrollbars",
      "--force-device-scale-factor=1",
      "--window-size=960,640",
      `--screenshot=${destination}`,
      `file://${htmlPath}`,
    ],
    stdout: "pipe",
    stderr: "pipe",
  });
  const code = await chrome.exited;
  const file = Bun.file(destination);
  if (code === 0 && (await file.exists()) && file.size > 1000) {
    return new Uint8Array(await file.arrayBuffer());
  }
  const stderr = await new Response(chrome.stderr).text();
  console.warn(`[gemini-decisions-triage] chrome screenshot failed (${code}); using the built-in rasterizer. ${stderr.slice(0, 400)}`);
  return rasterBugPng();
}

function bugHtml(): string {
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    html, body { margin: 0; width: 960px; height: 640px; background: #f4f4f5; color: #18181b;
      font-family: "Segoe UI", sans-serif; }
    .app { display: grid; grid-template-columns: 200px 1fr; height: 640px; }
    aside { background: #18181b; color: #fafafa; padding: 24px 18px; }
    aside strong { display: block; margin-bottom: 28px; }
    aside div { margin: 10px 0; color: #a1a1aa; }
    main { padding: 28px; }
    h1 { margin: 0 0 8px; font-size: 22px; }
    .dialog { margin-top: 28px; background: white; border: 1px solid #e4e4e7; padding: 22px; width: 560px; }
    h2 { margin: 0 0 8px; color: #b91c1c; font-size: 18px; }
    .error { margin: 0 0 12px; font-size: 15px; }
    pre { margin: 0 0 16px; background: #fafafa; padding: 10px; font-size: 13px; }
    button { background: #18181b; color: white; border: 0; padding: 8px 12px; }
  </style>
</head>
<body>
  <div class="app">
    <aside>
      <strong>Reports</strong>
      <div>Weekly export</div>
      <div>History</div>
    </aside>
    <main>
      <h1>Weekly export</h1>
      <p>December sheet · 1,284 rows</p>
      <div class="dialog">
        <h2>Export failed</h2>
        <p class="error">TypeError: Cannot read properties of undefined (reading 'rows')</p>
        <pre>at exportReport (report.ts:42)</pre>
        <button>Retry export</button>
      </div>
    </main>
  </div>
</body>
</html>`;
}

async function voicemail(): Promise<Uint8Array> {
  const raw = "/tmp/gemini-decisions-voicemail-raw.wav";
  const destination = join(samplesDir, "voicemail.wav");
  const speech = Bun.spawn({
    cmd: [
      "espeak-ng",
      "-s",
      "132",
      "-v",
      "en-us",
      "-w",
      raw,
      "Hi, this is Jordan Hale calling about invoice ten forty two. I was charged twice, two hundred forty dollars. Please call me back at five five five, zero one four eight.",
    ],
    stdout: "pipe",
    stderr: "pipe",
  });
  const speechCode = await speech.exited;
  if (speechCode !== 0) {
    console.warn("[gemini-decisions-triage] espeak-ng failed; writing a synthetic tone clip.");
    return syntheticWav();
  }
  const ffmpeg = Bun.spawn({
    cmd: ["ffmpeg", "-y", "-i", raw, "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", destination],
    stdout: "pipe",
    stderr: "pipe",
  });
  const ffmpegCode = await ffmpeg.exited;
  const file = Bun.file(destination);
  if (ffmpegCode === 0 && (await file.exists())) return new Uint8Array(await file.arrayBuffer());
  console.warn("[gemini-decisions-triage] ffmpeg failed; writing a synthetic tone clip.");
  return syntheticWav();
}

function syntheticWav(): Uint8Array {
  const sampleRate = 16000;
  const seconds = 3;
  const length = sampleRate * seconds;
  const data = Buffer.alloc(length * 2);
  for (let index = 0; index < length; index += 1) {
    const time = index / sampleRate;
    const frequency = 220 + (Math.floor(time * 4) % 5) * 40;
    const sample = Math.sin(2 * Math.PI * frequency * time) * 0.25;
    data.writeInt16LE(Math.round(sample * 32767), index * 2);
  }
  return wavFromPcm(data, sampleRate);
}

function wavFromPcm(pcm: Buffer, sampleRate: number): Uint8Array {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return new Uint8Array(Buffer.concat([header, pcm]));
}

function rasterBugPng(): Uint8Array {
  const width = 960;
  const height = 640;
  const pixels = new Uint8Array(width * height * 4);
  const set = (x: number, y: number, r: number, g: number, b: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const offset = (y * width + x) * 4;
    pixels[offset] = r;
    pixels[offset + 1] = g;
    pixels[offset + 2] = b;
    pixels[offset + 3] = 255;
  };
  const fill = (x: number, y: number, w: number, h: number, r: number, g: number, b: number) => {
    for (let yy = y; yy < y + h; yy += 1) {
      for (let xx = x; xx < x + w; xx += 1) set(xx, yy, r, g, b);
    }
  };
  fill(0, 0, width, height, 244, 244, 245);
  fill(0, 0, 200, height, 24, 24, 27);
  fill(240, 180, 560, 220, 255, 255, 255);
  fill(240, 180, 560, 8, 185, 28, 28);
  drawText(set, 260, 210, "EXPORT FAILED", 3, 185, 28, 28);
  drawText(set, 260, 260, "TYPEERROR", 2, 24, 24, 27);
  drawText(set, 260, 310, "REPORT.TS:42", 2, 82, 82, 91);
  return encodePng(width, height, pixels);
}

const GLYPHS: Record<string, number[]> = {
  A: [0b01110, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  E: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b11111],
  F: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b10000],
  D: [0b11110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b11110],
  I: [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b11111],
  L: [0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b11111],
  O: [0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  P: [0b11110, 0b10001, 0b10001, 0b11110, 0b10000, 0b10000, 0b10000],
  R: [0b11110, 0b10001, 0b10001, 0b11110, 0b10100, 0b10010, 0b10001],
  T: [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100],
  X: [0b10001, 0b10001, 0b01010, 0b00100, 0b01010, 0b10001, 0b10001],
  Y: [0b10001, 0b10001, 0b01010, 0b00100, 0b00100, 0b00100, 0b00100],
  S: [0b01111, 0b10000, 0b10000, 0b01110, 0b00001, 0b00001, 0b11110],
  "4": [0b00110, 0b01010, 0b10010, 0b11111, 0b00010, 0b00010, 0b00010],
  "2": [0b01110, 0b10001, 0b00001, 0b00110, 0b01000, 0b10000, 0b11111],
  ".": [0b00000, 0b00000, 0b00000, 0b00000, 0b00000, 0b01100, 0b01100],
  ":": [0b00000, 0b01100, 0b01100, 0b00000, 0b01100, 0b01100, 0b00000],
  " ": [0b00000, 0b00000, 0b00000, 0b00000, 0b00000, 0b00000, 0b00000],
};

function drawText(
  set: (x: number, y: number, r: number, g: number, b: number) => void,
  x: number,
  y: number,
  text: string,
  scale: number,
  r: number,
  g: number,
  b: number,
) {
  let cursor = x;
  for (const character of text) {
    const glyph = GLYPHS[character] ?? GLYPHS[" "];
    if (!glyph) continue;
    glyph.forEach((row, rowIndex) => {
      for (let column = 0; column < 5; column += 1) {
        if ((row & (1 << (4 - column))) === 0) continue;
        for (let sy = 0; sy < scale; sy += 1) {
          for (let sx = 0; sx < scale; sx += 1) {
            set(cursor + column * scale + sx, y + rowIndex * scale + sy, r, g, b);
          }
        }
      }
    });
    cursor += 6 * scale;
  }
}

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;
  for (const value of buffer) {
    crc ^= value;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const name = Buffer.from(type);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, checksum]);
}

function encodePng(width: number, height: number, rgba: Uint8Array): Uint8Array {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0;
    rgba.subarray(y * width * 4, (y + 1) * width * 4).forEach((value, index) => {
      raw[rowStart + 1 + index] = value;
    });
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return new Uint8Array(
    Buffer.concat([signature, pngChunk("IHDR", ihdr), pngChunk("IDAT", deflateSync(raw)), pngChunk("IEND", Buffer.alloc(0))]),
  );
}
