import { useEffect, useRef, type RefObject } from "react";
import type { FishbowlElement } from "./fishbowl";

export function useFishbowlEvent<T>(
  ref: RefObject<FishbowlElement | null>,
  type: string,
  handler: (detail: T, event: CustomEvent<T>) => void,
): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const listener = (event: Event) => {
      const custom = event as CustomEvent<T>;
      handlerRef.current(custom.detail, custom);
    };

    el.addEventListener(type, listener);
    return () => {
      el.removeEventListener(type, listener);
    };
  }, [ref, type]);
}
