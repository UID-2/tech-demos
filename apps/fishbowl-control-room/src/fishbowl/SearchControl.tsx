import { forwardRef, useRef } from "react";
import { bindFishbowlRef } from "./bindFishbowlRef";
import type { FishbowlElement } from "./fishbowl";
import { useFishbowlEvent } from "./useFishbowlEvent";

type Props = {
  onInput: (value: string) => void;
  onSearch: (value: string) => void;
};

export const SearchControl = forwardRef<FishbowlElement, Props>(function SearchControl(
  { onInput, onSearch },
  ref,
) {
  const innerRef = useRef<FishbowlElement | null>(null);

  useFishbowlEvent<{ value: string }>(innerRef, "input", (detail) => {
    onInput(String(detail?.value ?? innerRef.current?.value ?? ""));
  });
  useFishbowlEvent<{ value: string }>(innerRef, "search", (detail) => {
    onSearch(String(detail?.value ?? innerRef.current?.value ?? ""));
  });

  return (
    <fishbowl-search
      ref={(node) =>
        bindFishbowlRef(node, innerRef, ref, {
          placeholder: "Search presets and notes",
          label: "Search presets and notes",
        })
      }
    />
  );
});
