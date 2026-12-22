import { forwardRef, useRef } from "react";
import { bindFishbowlRef } from "./bindFishbowlRef";
import type { FishbowlElement } from "./fishbowl";
import { useFishbowlEvent } from "./useFishbowlEvent";

type Props = {
  onInput: (value: number) => void;
  onChange: (value: number) => void;
};

export const SliderControl = forwardRef<FishbowlElement, Props>(function SliderControl(
  { onInput, onChange },
  ref,
) {
  const innerRef = useRef<FishbowlElement | null>(null);

  useFishbowlEvent<{ value: number }>(innerRef, "input", (detail) => {
    onInput(Number(detail?.value ?? innerRef.current?.value ?? 0));
  });
  useFishbowlEvent<{ value: number }>(innerRef, "change", (detail) => {
    onChange(Number(detail?.value ?? innerRef.current?.value ?? 0));
  });

  return (
    <fishbowl-slider
      ref={(node) => bindFishbowlRef(node, innerRef, ref, { label: "Water clarity" })}
      value={35}
    />
  );
});
