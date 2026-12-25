import { forwardRef, useRef } from "react";
import type { SceneIndex } from "../state/presets";
import { bindFishbowlRef } from "./bindFishbowlRef";
import type { FishbowlElement } from "./fishbowl";
import { useFishbowlEvent } from "./useFishbowlEvent";

type Props = {
  onSceneChange: (value: SceneIndex, label: string) => void;
};

export const TabsControl = forwardRef<FishbowlElement, Props>(function TabsControl(
  { onSceneChange },
  ref,
) {
  const innerRef = useRef<FishbowlElement | null>(null);

  useFishbowlEvent<{ value: number; label: string }>(innerRef, "change", (detail) => {
    const value = Number(detail?.value ?? innerRef.current?.value ?? 0);
    const scene = (value === 1 || value === 2 ? value : 0) as SceneIndex;
    onSceneChange(scene, String(detail?.label ?? ""));
  });

  return (
    <fishbowl-tabs
      ref={(node) =>
        bindFishbowlRef(node, innerRef, ref, {
          tabs: "Reef,Kelp,Lagoon",
          label: "Scene",
        })
      }
      value={0}
    />
  );
});
