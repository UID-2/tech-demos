import { createDemoRuntime, type DemoRuntime } from "../../src/lib/demo-runtime.ts";
import type { DashboardSnapshot } from "../../src/lib/types.ts";

export type DemoSource = {
  snapshot: () => DashboardSnapshot;
  tick: (now?: number) => DashboardSnapshot;
  runtime: DemoRuntime;
};

export function createDemoSource(startedAt = Date.now()): DemoSource {
  const runtime = createDemoRuntime(startedAt);
  return {
    runtime,
    snapshot: () => runtime.snapshot(),
    tick: (now) => runtime.tick(now),
  };
}
