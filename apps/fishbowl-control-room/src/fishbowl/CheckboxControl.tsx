import { forwardRef, useRef, type ReactNode } from "react";
import { bindFishbowlRef } from "./bindFishbowlRef";
import type { FishbowlElement } from "./fishbowl";
import { useFishbowlEvent } from "./useFishbowlEvent";

type Props = {
  children: ReactNode;
  onCheckedChange: (checked: boolean) => void;
};

export const CheckboxControl = forwardRef<FishbowlElement, Props>(function CheckboxControl(
  { children, onCheckedChange },
  ref,
) {
  const innerRef = useRef<FishbowlElement | null>(null);

  useFishbowlEvent<{ checked: boolean }>(innerRef, "change", (detail) => {
    onCheckedChange(Boolean(detail?.checked));
  });

  return (
    <fishbowl-checkbox ref={(node) => bindFishbowlRef(node, innerRef, ref)}>
      {children}
    </fishbowl-checkbox>
  );
});
