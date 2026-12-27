import type { Piece } from "@/cli-kit/cli-kit";
import { toneClass } from "@/cli-kit/render";

export function Pieces({ pieces }: { pieces: Piece[] }) {
  return (
    <>
      {pieces.map(([text, tone], index) => (
        <span key={index} className={toneClass(tone)}>
          {text}
        </span>
      ))}
    </>
  );
}
