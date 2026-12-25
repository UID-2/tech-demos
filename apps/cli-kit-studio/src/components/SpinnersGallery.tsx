import { SPINNER_NAMES } from "@/cli-kit/names";
import { spinnerFrame, spinnerVerb } from "@/cli-kit/render";
import { TerminalWindow } from "@/components/TerminalWindow";
import type { TerminalTheme } from "@/theme/themes";

export function SpinnersGallery({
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
  return (
    <TerminalWindow title="23 agent spinners" theme={theme}>
      <div className="flex flex-col gap-0.5" data-testid="spinners-gallery">
        {SPINNER_NAMES.map((name) => {
          const frame = spinnerFrame(name, now);
          const verb = spinnerVerb(name);
          const active = selected === name;
          return (
            <button
              key={name}
              type="button"
              data-spinner={name}
              onClick={() => onSelect(name)}
              className={`grid w-full grid-cols-[4.5rem_minmax(0,1fr)_8rem] items-center gap-2 px-1 py-0.5 text-left ${
                active ? "bg-white/10" : "hover:bg-white/5"
              }`}
            >
              <span className="whitespace-pre">{frame}</span>
              <span>{verb}</span>
              <span className="truncate text-right opacity-50">{name}</span>
            </button>
          );
        })}
      </div>
    </TerminalWindow>
  );
}
