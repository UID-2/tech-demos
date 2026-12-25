import { forwardRef, useEffect, useRef } from "react";
import { bindFishbowlRef } from "./bindFishbowlRef";
import type { FishbowlElement } from "./fishbowl";
import { useFishbowlEvent } from "./useFishbowlEvent";

type Props = {
  value: number;
  onComplete: () => void;
};

export const ProgressControl = forwardRef<FishbowlElement, Props>(function ProgressControl(
  { value, onComplete },
  ref,
) {
  const innerRef = useRef<FishbowlElement | null>(null);

  useFishbowlEvent(innerRef, "complete", () => {
    onComplete();
  });

  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    el.max = 3;
    el.value = value;
  }, [value]);

  return (
    <fishbowl-progress
      ref={(node) => bindFishbowlRef(node, innerRef, ref, { label: "Daily care" })}
      value={0}
      max={3}
    />
  );
});
