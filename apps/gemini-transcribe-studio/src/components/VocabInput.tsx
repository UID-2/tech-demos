import { Textarea } from "@/components/ui/textarea";
import { parseVocabList } from "@/file/vocab";

export function VocabInput({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const count = parseVocabList(value).length;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        Custom word list
      </label>
      <Textarea
        id={id}
        value={value}
        rows={3}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Kubernetes, Gemini, BigQuery"
      />
      <p className="text-muted-foreground">
        {count} / 1000 terms, separated by commas or new lines. Applied on the next transcription.
      </p>
    </div>
  );
}
