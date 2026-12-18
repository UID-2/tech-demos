import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { parseSilenceLog, shrinkIntervals } from "../server/silence.ts";

const root = new URL("..", import.meta.url);
const outDir = new URL("public/sample/", root);
const clipPath = join(outDir.pathname, "sample.mp4");
const captionsPath = join(outDir.pathname, "sample.captions.json");

const captions = [
  { start: 0.4, end: 2.6, text: "First burst of the sample." },
  { start: 4.6, end: 6.8, text: "Second burst after the gap." },
  { start: 9.0, end: 11.6, text: "Third burst, then the end." },
];

await mkdir(outDir, { recursive: true });

const filter =
  "[1:a]volume=0:enable='lt(t,0.4)+between(t,2.6,4.6)+between(t,6.8,9.0)+gte(t,11.6)'[a]";

async function render(crf: number): Promise<void> {
  const proc = Bun.spawn(
    [
      "ffmpeg",
      "-y",
      "-hide_banner",
      "-f",
      "lavfi",
      "-i",
      "testsrc2=size=640x360:rate=24:duration=12",
      "-f",
      "lavfi",
      "-i",
      "sine=frequency=440:sample_rate=44100:duration=12",
      "-filter_complex",
      filter,
      "-map",
      "0:v",
      "-map",
      "[a]",
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-crf",
      String(crf),
      "-preset",
      "veryfast",
      "-c:a",
      "aac",
      "-b:a",
      "48k",
      "-shortest",
      "-movflags",
      "+faststart",
      clipPath,
    ],
    { stdout: "ignore", stderr: "pipe" },
  );
  const stderr = await new Response(proc.stderr).text();
  const code = await proc.exited;
  if (code !== 0) {
    throw new Error(stderr.slice(-800) || `ffmpeg exited ${code}`);
  }
}

let crf = 32;
await render(crf);
let size = Bun.file(clipPath).size;
while (size > 900_000 && crf < 42) {
  crf += 4;
  await render(crf);
  size = Bun.file(clipPath).size;
}

const detect = Bun.spawn(
  ["ffmpeg", "-hide_banner", "-i", clipPath, "-af", "silencedetect=noise=-35dB:d=0.5", "-f", "null", "-"],
  { stdout: "ignore", stderr: "pipe" },
);
const detectLog = await new Response(detect.stderr).text();
await detect.exited;
const raw = parseSilenceLog(detectLog, 12);
const shrunk = shrinkIntervals(raw);
const expected = [
  { start: 2.6, end: 4.6 },
  { start: 6.8, end: 9.0 },
];

function near(actual: { start: number; end: number }, want: { start: number; end: number }): boolean {
  return Math.abs(actual.start - want.start) <= 0.2 && Math.abs(actual.end - want.end) <= 0.2;
}

const found = expected.every((want) => raw.some((interval) => near(interval, want)));
if (!found) {
  throw new Error(`silence gaps were not found: ${JSON.stringify(raw)}`);
}
if (size > 2 * 1024 * 1024) {
  throw new Error(`sample is ${size} bytes, over the 2 MB cap`);
}

await Bun.write(captionsPath, `${JSON.stringify(captions, null, 2)}\n`);
console.log(`sample ${size} bytes crf ${crf}`);
console.log("raw silence", raw);
console.log("shrunk", shrunk);
