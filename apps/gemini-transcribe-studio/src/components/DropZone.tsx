import { Input } from "@/components/ui/input";

export function DropZone({
  onFile,
  filename,
}: {
  onFile: (file: File) => void;
  filename: string | null;
}) {
  return (
    <div
      className="flex flex-col items-center gap-3 border border-dashed px-4 py-6 text-center"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const file = event.dataTransfer.files[0];
        if (file) onFile(file);
      }}
    >
      <p>{filename ? filename : "Drop an audio file here"}</p>
      <Input
        type="file"
        accept="audio/*,.wav,.mp3,.m4a,.flac,.ogg,.webm,.aiff,.aac"
        aria-label="Audio file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
        }}
      />
    </div>
  );
}
