import type { ForwardedRef, MutableRefObject } from "react";
import type { FishbowlElement } from "./fishbowl";

export function bindFishbowlRef(
  node: FishbowlElement | null,
  innerRef: MutableRefObject<FishbowlElement | null>,
  ref: ForwardedRef<FishbowlElement>,
  attrs?: Record<string, string>,
): void {
  innerRef.current = node;
  if (node && attrs) {
    for (const [name, value] of Object.entries(attrs)) {
      if (node.getAttribute(name) !== value) node.setAttribute(name, value);
    }
  }
  if (typeof ref === "function") ref(node);
  else if (ref) ref.current = node;
}
