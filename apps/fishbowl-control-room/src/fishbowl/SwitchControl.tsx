import { forwardRef, useRef } from "react";
import { bindFishbowlRef } from "./bindFishbowlRef";
import type { FishbowlElement } from "./fishbowl";
import { useFishbowlEvent } from "./useFishbowlEvent";

type Props = {
  onCheckedChange: (checked: boolean) => void;
};

export const SwitchControl = forwardRef<FishbowlElement, Props>(function SwitchControl(
  { onCheckedChange },
  ref,
) {
  const innerRef = useRef<FishbowlElement | null>(null);

  useFishbowlEvent<{ checked: boolean }>(innerRef, "change", (detail) => {
    onCheckedChange(Boolean(detail?.checked));
  });

  return (
    <fishbowl-switch
      ref={(node) => bindFishbowlRef(node, innerRef, ref, { lights: "", label: "Tank lights" })}
      lights=""
      checked={true}
    />
  );
});
