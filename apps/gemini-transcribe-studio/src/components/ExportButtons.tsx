import { Button } from "@/components/ui/button";

export function ExportButtons({
  disabled,
  onMarkdown,
  onSrt,
}: {
  disabled: boolean;
  onMarkdown: () => void;
  onSrt: () => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" disabled={disabled} onClick={onMarkdown}>
        Export .md
      </Button>
      <Button type="button" variant="outline" disabled={disabled} onClick={onSrt}>
        Export .srt
      </Button>
    </div>
  );
}
