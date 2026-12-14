import { UploadSimple } from "@phosphor-icons/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function ClipPicker({
  selected,
  fileName,
  previewUrl,
  busy,
  onSample,
  onFiles,
}: {
  selected: "sample" | "upload" | null;
  fileName: string | null;
  previewUrl: string | null;
  busy: boolean;
  onSample: () => void;
  onFiles: (video: File, srt: File | null) => void;
}) {
  const [hot, setHot] = useState(false);

  function take(list: FileList | File[] | null) {
    if (!list) return;
    const files = [...list];
    const video = files.find((file) => /\.(mp4|mov|webm)$/i.test(file.name));
    const srt = files.find((file) => /\.srt$/i.test(file.name)) ?? null;
    if (video) onFiles(video, srt);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Clip</CardTitle>
        <CardDescription>Use the generated sample, or drop one MP4, MOV, or WEBM. An .srt beside it supplies captions.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Button type="button" disabled={busy} onClick={onSample} variant={selected === "sample" ? "default" : "outline"}>
          Use sample clip
        </Button>
        <label
          className={`flex cursor-pointer flex-col items-center gap-2 border border-dashed px-3 py-6 text-center text-muted-foreground ${hot ? "border-foreground bg-muted" : "border-border"}`}
          onDragOver={(event) => {
            event.preventDefault();
            setHot(true);
          }}
          onDragLeave={() => setHot(false)}
          onDrop={(event) => {
            event.preventDefault();
            setHot(false);
            take(event.dataTransfer.files);
          }}
        >
          <UploadSimple size={20} />
          <span>Drop a clip here</span>
          <input
            className="sr-only"
            type="file"
            accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.srt"
            multiple
            disabled={busy}
            onChange={(event) => {
              take(event.target.files);
              event.target.value = "";
            }}
          />
        </label>
        <p className="text-muted-foreground">{fileName ?? "No clip selected"}</p>
        {previewUrl ? <video className="w-full bg-black" src={previewUrl} controls muted playsInline /> : null}
      </CardContent>
    </Card>
  );
}
