import { forwardRef, useRef } from "react";
import { bindFishbowlRef } from "./bindFishbowlRef";
import type { FishbowlElement } from "./fishbowl";
import { useFishbowlEvent } from "./useFishbowlEvent";

type Props = {
  onPress: () => void;
  onDone: () => void;
};

export const ButtonControl = forwardRef<FishbowlElement, Props>(function ButtonControl(
  { onPress, onDone },
  ref,
) {
  const innerRef = useRef<FishbowlElement | null>(null);

  useFishbowlEvent(innerRef, "click", () => {
    onPress();
  });
  useFishbowlEvent(innerRef, "done", () => {
    onDone();
  });

  return (
    <fishbowl-button
      ref={(node) =>
        bindFishbowlRef(node, innerRef, ref, {
          "busy-label": "Feeding",
          "done-label": "Fed",
        })
      }
    >
      Feed
    </fishbowl-button>
  );
});
