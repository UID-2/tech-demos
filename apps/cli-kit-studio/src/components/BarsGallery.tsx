import { BAR_NAMES } from "@/cli-kit/names";
import { barPieces, percentText, previewTiming } from "@/cli-kit/render";
import { tickFromMs } from "@/cli-kit/clock";
import { Pieces } from "@/components/Pieces";
import { TerminalWindow } from "@/components/TerminalWindow";
import type { TerminalTheme } from "@/theme/themes";

export function BarsGallery({
  now,
  theme,
  selected,
  onSelect,
}: {
  now: number;
  theme: TerminalTheme;
  selected: string | null;
  onSelect: (name: string) => void;
}) {
  const t = now / 1000;
  const f = tickFromMs(now);

  return (
    <TerminalWindow title="24 loading states" theme={theme}>
      <div className="flex flex-col gap-0.5" data-testid="bars-gallery">
        {BAR_NAMES.map((name) => {
          const { p, h } = previewTiming(name, t);
          const pieces = barPieces(name, p, 26, f, h);
          const active = selected === name;
          return (
            <button
              key={name}
              type="button"
              data-bar={name}
              onClick={() => onSelect(name)}
              className={`grid w-full grid-cols-[5.5rem_minmax(0,1fr)_2.5rem] items-center gap-2 px-1 py-0.5 text-left ${
                active ? "bg-white/10" : "hover:bg-white/5"
              }`}
            >
              <span className="truncate opacity-80">{name}</span>
              <span className="overflow-x-auto whitespace-pre">
                <Pieces pieces={pieces} />
              </span>
              <span className="text-right tabular-nums opacity-80">{percentText(p)}</span>
            </button>
          );
        })}
      </div>
    </TerminalWindow>
  );
}
