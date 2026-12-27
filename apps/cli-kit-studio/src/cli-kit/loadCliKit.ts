import { BAR_NAMES, SPINNER_NAMES } from "./names";

export type CliKitStatus =
  | { state: "loading" }
  | { state: "ready" }
  | { state: "error"; message: string };

function inspect(): CliKitStatus {
  if (typeof window === "undefined") {
    return { state: "error", message: "CLI kit can only load in the browser." };
  }
  if (window.__CLI_KIT_LOAD_ERROR__) {
    return { state: "error", message: window.__CLI_KIT_LOAD_ERROR__ };
  }
  const bars = window.BARS;
  const kit = window.CliKitSpinners;
  if (!bars || !window.barAt || !kit || !kit.spinners || typeof kit.frame !== "function") {
    return { state: "loading" };
  }
  const barKeys = Object.keys(bars);
  const spinnerKeys = Object.keys(kit.spinners);
  if (barKeys.length !== BAR_NAMES.length || BAR_NAMES.some((name, i) => barKeys[i] !== name)) {
    return {
      state: "error",
      message: `Expected 24 loading states from bars.js, found ${barKeys.length}.`,
    };
  }
  if (
    spinnerKeys.length !== SPINNER_NAMES.length ||
    SPINNER_NAMES.some((name, i) => spinnerKeys[i] !== name)
  ) {
    return {
      state: "error",
      message: `Expected 23 agent spinners from spinners.json, found ${spinnerKeys.length}.`,
    };
  }
  return { state: "ready" };
}

export function loadCliKit(timeoutMs = 4000): Promise<CliKitStatus> {
  const started = Date.now();
  return new Promise((resolve) => {
    const tick = () => {
      const status = inspect();
      if (status.state !== "loading") {
        resolve(status);
        return;
      }
      if (Date.now() - started >= timeoutMs) {
        resolve({
          state: "error",
          message: "CLI kit failed to load. bars.js, spinners.js, or the CommonJS shim did not expose the expected globals.",
        });
        return;
      }
      window.setTimeout(tick, 30);
    };
    tick();
  });
}
