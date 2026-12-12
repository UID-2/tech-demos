import { speakerStyle } from "@/components/speaker-style";

export function SpeakerLegend({ speakers }: { speakers: readonly string[] }) {
  const unique = [...new Set(speakers)];
  if (unique.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-3">
      {unique.map((speaker) => (
        <li key={speaker} className="flex items-center gap-1.5">
          <span className="inline-block size-2.5" style={{ background: speakerStyle(speaker).color }} />
          <span>{speaker}</span>
        </li>
      ))}
    </ul>
  );
}
