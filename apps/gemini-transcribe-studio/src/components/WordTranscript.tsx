import { groupTurns } from "@/file/speakers";
import type { TranscriptWord } from "@/file/types";
import { wordMatchesVocab } from "@/file/vocab";
import { speakerStyle } from "@/components/speaker-style";
import { cn } from "@/lib/utils";

export function WordTranscript({
  words,
  activeIndex,
  vocabulary,
  highlightVocab,
  onSeek,
}: {
  words: readonly TranscriptWord[];
  activeIndex: number;
  vocabulary: readonly string[];
  highlightVocab: boolean;
  onSeek: (word: TranscriptWord) => void;
}) {
  if (words.length === 0) {
    return <p className="text-muted-foreground">The transcript appears here after you load audio.</p>;
  }

  return (
    <div className="flex max-h-80 flex-col gap-3 overflow-auto text-sm leading-relaxed">
      {groupTurns([...words]).map((turn, turnIndex) => (
        <p key={`${turn.speaker}-${turnIndex}`}>
          <span className="mr-2 font-medium" style={speakerStyle(turn.speaker)}>
            {turn.speaker}
          </span>
          {turn.words.map((word, wordIndex) => {
            const index = words.indexOf(word);
            const highlighted = highlightVocab && wordMatchesVocab(word.text, vocabulary);
            const active = index === activeIndex;
            return (
              <button
                key={`${word.text}-${wordIndex}-${word.start ?? "x"}`}
                type="button"
                className={cn(
                  "mr-1 rounded-none px-0.5 text-left underline-offset-2 hover:underline",
                  active && "bg-foreground text-background",
                  highlighted && !active && "bg-amber-200 font-medium text-foreground dark:bg-amber-400/40",
                )}
                style={active || highlighted ? undefined : speakerStyle(word.speaker)}
                onClick={() => onSeek(word)}
              >
                {word.text}
              </button>
            );
          })}
        </p>
      ))}
    </div>
  );
}
