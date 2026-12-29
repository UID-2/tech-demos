import { DEMO_PEER_LINKS, buildDemoStatus } from "./demo-status.ts";
import {
  createPingEngine,
  pregeneratePings,
  recordPingRound,
  type PingEngine,
} from "./mock-pings.ts";
import { normalizeCliStatus } from "./normalize.ts";
import type { DashboardSnapshot } from "./types.ts";

const TABLET_SWITCH_MS = 30_000;

export type DemoRuntime = {
  startedAt: number;
  engine: PingEngine;
  isTabletDirect: () => boolean;
  snapshot: () => DashboardSnapshot;
  tick: (now?: number) => DashboardSnapshot;
};

export function createDemoRuntime(startedAt = Date.now()): DemoRuntime {
  const engine = createPingEngine();
  let tabletDirect = false;
  let lastSwitchAt = startedAt;

  const currentNodes = () => {
    const status = buildDemoStatus(startedAt, tabletDirect);
    return normalizeCliStatus(status, "demo");
  };

  const initial = currentNodes();
  pregeneratePings(engine, initial.nodes, startedAt);

  const snapshot = (): DashboardSnapshot => {
    const normalized = currentNodes();
    return {
      ...normalized,
      links: [...normalized.links, ...DEMO_PEER_LINKS],
      pings: engine.history,
      generatedAt: new Date().toISOString(),
    };
  };

  const tick = (now = Date.now()): DashboardSnapshot => {
    if (now - lastSwitchAt >= TABLET_SWITCH_MS) {
      tabletDirect = !tabletDirect;
      lastSwitchAt = now;
    }
    const normalized = currentNodes();
    recordPingRound(engine, normalized.nodes, new Date(now).toISOString());
    return snapshot();
  };

  return {
    startedAt,
    engine,
    isTabletDirect: () => tabletDirect,
    snapshot,
    tick,
  };
}
