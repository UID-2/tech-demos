import { FilePdfIcon, FileTextIcon, ImageIcon, MicrophoneIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { bytesToBase64, itemKind, loadSample, SAMPLES, type SampleId } from "@/samples";
import { normalizeMime } from "@/shared/rubric";
import { MAX_FILE_BYTES, type TriageItem } from "@/shared/types";

const ACCEPT = ".png,.jpg,.jpeg,.webp,.gif,.pdf,.wav,.mp3,.m4a,.ogg,.flac,.webm,image/png,image/jpeg,image/webp,image/gif,application/pdf,audio/*";

function readFile(file: File): Promise<TriageItem> {
  return new Promise((resolve, reject) => {
    if (file.type.startsWith("video/")) {
      reject(new Error("Video files are not part of this demo."));
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      reject(new Error("Files must be 15 MB or smaller."));
      return;
    }
    const mimeType = normalizeMime(file.type, file.name);
    if (!mimeType) {
      reject(new Error("Unsupported file type. Use a PNG, JPEG, WebP, GIF, PDF, or audio clip."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const buffer = reader.result;
      if (!(buffer instanceof ArrayBuffer)) {
        reject(new Error("Could not read that file."));
        return;
      }
      resolve({
        name: file.name,
        mimeType,
        base64: bytesToBase64(new Uint8Array(buffer)),
        previewUrl: URL.createObjectURL(file),
      });
    };
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.readAsArrayBuffer(file);
  });
}

export function Intake({
  item,
  onItem,
  onError,
}: {
  item: TriageItem | null;
  onItem: (item: TriageItem) => void;
  onError: (message: string) => void;
}) {
  const [over, setOver] = useState(false);
  const [snippet, setSnippet] = useState("");
  const [loadingSample, setLoadingSample] = useState<SampleId | null>(null);

  async function takeFile(file: File | undefined) {
    if (!file) return;
    try {
      onItem(await readFile(file));
    } catch (error) {
      onError(error instanceof Error ? error.message : "Could not read that file.");
    }
  }

  async function takeSample(id: SampleId) {
    setLoadingSample(id);
    try {
      onItem(await loadSample(id));
    } catch (error) {
      onError(error instanceof Error ? error.message : "Could not load that sample.");
    } finally {
      setLoadingSample(null);
    }
  }

  function useSnippet() {
    const text = snippet.trim();
    if (!text) {
      onError("Paste a text snippet before using it.");
      return;
    }
    onItem({ name: "pasted-snippet.txt", mimeType: "text/plain", text });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Item</CardTitle>
        <CardDescription>Drop a screenshot, PDF, or audio clip, paste text, or open a built-in sample.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <label
          data-testid="drop-zone"
          className={`flex cursor-pointer flex-col items-center gap-2 border border-dashed px-4 py-6 text-center ${over ? "border-foreground bg-muted" : "border-border"}`}
          onDragOver={(event) => {
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setOver(false);
            void takeFile(event.dataTransfer.files[0]);
          }}
        >
          <UploadSimpleIcon className="size-5" />
          <span>Drop a file here, or click to choose one</span>
          <span className="text-muted-foreground">PNG, JPEG, WebP, GIF, PDF, WAV, MP3, M4A, OGG, FLAC, WebM · 15 MB</span>
          <input
            data-testid="file-input"
            className="sr-only"
            type="file"
            accept={ACCEPT}
            onChange={(event) => {
              void takeFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          {SAMPLES.map((sample) => (
            <Button
              key={sample.id}
              type="button"
              variant={item?.sampleId === sample.id ? "default" : "outline"}
              data-testid={`sample-${sample.id}`}
              disabled={loadingSample !== null}
              onClick={() => void takeSample(sample.id)}
            >
              {sample.label}
            </Button>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          <Textarea
            data-testid="snippet-input"
            value={snippet}
            rows={3}
            placeholder="Or paste a text snippet"
            onChange={(event) => setSnippet(event.target.value)}
          />
          <Button type="button" variant="secondary" data-testid="use-snippet" onClick={useSnippet}>
            Use snippet
          </Button>
        </div>
        {item ? <ItemPreview item={item} /> : null}
      </CardContent>
    </Card>
  );
}

function ItemPreview({ item }: { item: TriageItem }) {
  const kind = itemKind(item);
  return (
    <div data-testid="current-item" className="flex flex-col gap-2 border p-3">
      <div className="flex items-center gap-2">
        {kind === "text" ? <FileTextIcon /> : kind === "audio" ? <MicrophoneIcon /> : kind === "document" ? <FilePdfIcon /> : <ImageIcon />}
        <div className="min-w-0">
          <div className="truncate font-medium">{item.name}</div>
          <div className="text-muted-foreground">{item.mimeType}{item.sampleId ? " · built-in sample" : ""}</div>
        </div>
      </div>
      {kind === "image" && item.previewUrl ? (
        <img src={item.previewUrl} alt="Screenshot to triage" className="max-h-48 w-full object-contain bg-muted" />
      ) : null}
      {kind === "document" && item.previewUrl ? (
        <iframe title="Invoice PDF" src={item.previewUrl} className="h-48 w-full bg-muted" />
      ) : null}
      {kind === "audio" && item.previewUrl ? <audio controls src={item.previewUrl} className="w-full" /> : null}
      {kind === "text" && item.text ? <pre className="max-h-40 overflow-auto whitespace-pre-wrap">{item.text}</pre> : null}
    </div>
  );
}
