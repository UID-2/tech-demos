export const FISHBOWL_TAGS = [
  "fishbowl-switch",
  "fishbowl-stepper",
  "fishbowl-slider",
  "fishbowl-search",
  "fishbowl-tabs",
  "fishbowl-checkbox",
  "fishbowl-button",
  "fishbowl-progress",
  "fishbowl-delete",
] as const;

export function waitForFishbowl(): Promise<void> {
  return Promise.all(FISHBOWL_TAGS.map((tag) => customElements.whenDefined(tag))).then(
    () => undefined,
  );
}

export function fishbowlReady(): boolean {
  return FISHBOWL_TAGS.every((tag) => Boolean(customElements.get(tag)));
}
