import type { ProbeInfo } from "./model.ts";

type FfprobeJson = {
  streams?: {
    codec_type?: string;
    width?: number;
    height?: number;
    r_frame_rate?: string;
  }[];
  format?: { duration?: string };
};

export async function probeFile(file: string): Promise<ProbeInfo> {
  const proc = Bun.spawn(
    ["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", file],
    { stdout: "pipe", stderr: "pipe" },
  );
  const stdout = await new Response(proc.stdout).text();
  const stderr = await new Response(proc.stderr).text();
  const code = await proc.exited;
  if (code !== 0) {
    throw new Error(stderr.trim() || `ffprobe exited ${code}`);
  }
  const parsed = JSON.parse(stdout) as FfprobeJson;
  const video = parsed.streams?.find((stream) => stream.codec_type === "video");
  const [numText, denText] = (video?.r_frame_rate ?? "24/1").split("/");
  const rateNum = Number(numText);
  const rateDen = Number(denText);
  return {
    width: video?.width ?? 640,
    height: video?.height ?? 360,
    rateNum: Number.isFinite(rateNum) && rateNum > 0 ? rateNum : 24,
    rateDen: Number.isFinite(rateDen) && rateDen > 0 ? rateDen : 1,
    duration: Number(parsed.format?.duration ?? 0),
  };
}
