import { forwardRef, useRef } from "react";
import { bindFishbowlRef } from "./bindFishbowlRef";
import type { FishbowlElement } from "./fishbowl";
import { useFishbowlEvent } from "./useFishbowlEvent";

type Props = {
  onValueChange: (value: number) => void;
};

export const StepperControl = forwardRef<FishbowlElement, Props>(function StepperControl(
  { onValueChange },
  ref,
) {
  const innerRef = useRef<FishbowlElement | null>(null);

  useFishbowlEvent<{ value: number }>(innerRef, "change", (detail) => {
    onValueChange(Number(detail?.value ?? innerRef.current?.value ?? 0));
  });

  return (
    <fishbowl-stepper
      ref={(node) =>
        bindFishbowlRef(node, innerRef, ref, {
          min: "0",
          max: "6",
          unit: "fish",
          "unit-one": "fish",
          label: "Tank population",
        })
      }
      value={3}
    />
  );
});
