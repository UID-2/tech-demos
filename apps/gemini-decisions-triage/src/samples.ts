import { normalizeMime } from "@/shared/rubric";
import type { TriageItem } from "@/shared/types";

export const SAMPLES = [
  {
    id: "bug-screenshot",
    label: "Bug screenshot",
    file: "bug-screenshot.png",
  },
  {
    id: "invoice",
    label: "Invoice PDF",
    file: "invoice.pdf",
  },
  {
    id: "voicemail",
    label: "Audio clip",
    file: "voicemail.wav",
  },
  {
    id: "feature-request",
    label: "Feature request",
    file: "feature-request.txt",
  },
] as const;

export type SampleId = (typeof SAMPLES)[number]["id"];

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x4000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }
  return btoa(binary);
}

export async function loadSample(id: SampleId): Promise<TriageItem> {
  const sample = SAMPLES.find((entry) => entry.id === id);
  if (!sample) throw new Error("Unknown sample.");
  const response = await fetch(`/samples/${sample.file}`);
  if (!response.ok) throw new Error(`Could not load the ${sample.label} sample.`);
  if (sample.id === "feature-request") {
    return {
      name: sample.file,
      mimeType: "text/plain",
      text: await response.text(),
      sampleId: sample.id,
    };
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  const mimeType = normalizeMime("", sample.file);
  if (!mimeType) throw new Error(`Could not read the ${sample.label} sample.`);
  return {
    name: sample.file,
    mimeType,
    base64: bytesToBase64(bytes),
    sampleId: sample.id,
    previewUrl: `/samples/${sample.file}`,
  };
}

export function itemKind(item: TriageItem): "text" | "image" | "document" | "audio" {
  if (item.text !== undefined && item.base64 === undefined) return "text";
  if (item.mimeType === "application/pdf") return "document";
  if (item.mimeType.startsWith("audio/")) return "audio";
  return "image";
}
