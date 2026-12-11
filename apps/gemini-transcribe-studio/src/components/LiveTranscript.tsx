import type { LiveTranscriptState } from "@/live/transcript-reducer";

export function LiveTranscript({ state }: { state: LiveTranscriptState }) {
  return (
    <div className="bg-muted/40 min-h-40 border p-3 text-sm leading-relaxed" aria-live="polite">
      {state.finals.length === 0 && !state.interim ? (
        <p className="text-muted-foreground">Transcript appears here.</p>
      ) : null}
      {state.finals.map((segment, index) => (
        <p key={`${segment.arrivedAt}-${index}`} className="mb-2">
          {segment.text}
        </p>
      ))}
      {state.interim ? <p className="text-muted-foreground italic">{state.interim}</p> : null}
    </div>
  );
}
