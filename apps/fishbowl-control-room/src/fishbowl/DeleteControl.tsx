import { forwardRef, useRef } from "react";
import { bindFishbowlRef } from "./bindFishbowlRef";
import type { FishbowlElement } from "./fishbowl";
import { useFishbowlEvent } from "./useFishbowlEvent";

type Props = {
  onConfirm: () => void;
  onUndo: () => void;
};

export const DeleteControl = forwardRef<FishbowlElement, Props>(function DeleteControl(
  { onConfirm, onUndo },
  ref,
) {
  const innerRef = useRef<FishbowlElement | null>(null);

  useFishbowlEvent(innerRef, "confirm", () => {
    onConfirm();
  });
  useFishbowlEvent(innerRef, "undo", () => {
    onUndo();
  });

  return (
    <fishbowl-delete
      ref={(node) =>
        bindFishbowlRef(node, innerRef, ref, {
          label: "Hold to reset tank",
          "label-done": "Tank reset",
        })
      }
    />
  );
});
