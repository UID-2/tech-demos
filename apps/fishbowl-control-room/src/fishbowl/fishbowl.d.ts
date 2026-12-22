import type * as React from "react";

type FishbowlBase = React.HTMLAttributes<HTMLElement> & {
  name?: string;
  label?: string;
  disabled?: boolean | "";
  ref?: React.Ref<FishbowlElement>;
};

export interface FishbowlElement extends HTMLElement {
  value?: number | string;
  checked?: boolean;
  busy?: boolean;
  max?: number;
  gone?: boolean;
  undo?(quiet?: boolean): void;
}

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "fishbowl-switch": FishbowlBase & { checked?: boolean | ""; lights?: boolean | ""; value?: string };
      "fishbowl-stepper": FishbowlBase & { value?: number | string; min?: number | string; max?: number | string; unit?: string; "unit-one"?: string };
      "fishbowl-slider": FishbowlBase & { value?: number | string; min?: number | string; max?: number | string; step?: number | string };
      "fishbowl-search": FishbowlBase & { value?: string; placeholder?: string };
      "fishbowl-tabs": FishbowlBase & { tabs?: string; value?: number | string };
      "fishbowl-checkbox": FishbowlBase & { checked?: boolean | ""; value?: string };
      "fishbowl-button": FishbowlBase & { busy?: boolean | ""; "busy-label"?: string; "done-label"?: string };
      "fishbowl-progress": FishbowlBase & { value?: number | string; max?: number | string };
      "fishbowl-delete": FishbowlBase & { "label-hold"?: string; "label-look"?: string; "label-last"?: string; "label-done"?: string; "label-undo"?: string };
    }
  }
}

declare global {
  interface Window {
    Fishbowl?: { night: number; muted: boolean; [k: string]: unknown };
  }
}
