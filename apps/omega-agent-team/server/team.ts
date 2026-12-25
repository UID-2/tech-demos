import type { SocietyTreeResult, SocietyTreeStreamEvent } from "@future-agi/omega-core";
import { check, LOGS, main, team } from "./omega-examples/incident-team.ts";
import { createMembers, createPlanner } from "./providers/local-incident.ts";
import { createLiveProvider } from "./providers/live.ts";
import { resolveRequestedMode, type DemoMode } from "./mode.ts";
import { loadOmega } from "./omega.ts";
import { appendLog, saveRun, type DebuggerEvent } from "./run-store.ts";

export { LOGS, team };

type TreeEvent = SocietyTreeResult["events"][number];

function meta(event: TreeEvent): Record<string, unknown> {
  return (event.metadata ?? {}) as Record<string, unknown>;
}

function lastLabeled(text: string, label: string): string | undefined {
  return [...text.matchAll(new RegExp(`^${label} (.+)$`, "gm"))].at(-1)?.[1];
}

function summarizeSocietyEvent(event: SocietyTreeStreamEvent): string {
  const metadata = meta(event);
  switch (event.kind) {
    case "agent.task.delegated":
      return `${String(metadata.memberId ?? "member")} took ${String(metadata.subtaskId ?? "subtask")}`;
    case "agent.task.progress":
      return `${String(metadata.memberId ?? "member")} progress on ${String(metadata.subtaskId ?? "subtask")}`;
    case "agent.task.completed":
      return `${String(metadata.memberId ?? "member")} completed ${String(metadata.subtaskId ?? "subtask")}`;
    case "agent.negotiation.updated":
      if (metadata.kind === "verify") {
        const verdict = metadata.verifiedOk === true ? "passed" : "rejected";
        return `verification ${String(metadata.phase ?? "")} ${verdict}${metadata.reason ? `: ${String(metadata.reason)}` : ""}`;
      }
      return "negotiation updated";
    case "agent.society.expanded":
      return `helper team grown (${String(metadata.trigger ?? "expand")})`;
    default:
      return event.kind;
  }
}

function toDebuggerEvents(events: readonly SocietyTreeStreamEvent[]): DebuggerEvent[] {
  return events.map((event) => ({
    sequence: event.sequence,
    timestamp: event.timestamp,
    kind: event.kind,
    nodeId: event.nodeId,
    source: "society",
    metadata: (event.metadata ?? {}) as Record<string, unknown>,
    summary: summarizeSocietyEvent(event),
  }));
}

function assignments(events: readonly TreeEvent[], nodeId: string): Array<{ memberId: string; subtaskId: string }> {
  return events
    .filter((event) => event.kind === "agent.task.delegated" && event.nodeId === nodeId && meta(event).memberId)
    .map((event) => ({
      memberId: String(meta(event).memberId),
      subtaskId: String(meta(event).subtaskId ?? ""),
    }));
}

export async function runIncidentTeam(mode: DemoMode) {
  await loadOmega();
  const resolved = resolveRequestedMode(mode);
  const planner = resolved.mode === "live" && resolved.model
    ? createLiveProvider(resolved.model)
    : createPlanner();
  const members = resolved.mode === "live" && resolved.model
    ? createLiveProvider(resolved.model)
    : createMembers();

  const tree = await main(planner, members);
  const events = tree.events;
  const rootId = tree.rootNode.id;
  const firstCause = events.find(
    (event) => event.kind === "agent.task.completed" && meta(event).subtaskId === "cause" && event.nodeId === rootId,
  );
  const rejection = events.find((event) => {
    const metadata = meta(event);
    return metadata.kind === "verify" && metadata.phase === "node-output" && metadata.verifiedOk !== true;
  });
  const growth = events.find(
    (event) => event.kind === "agent.society.expanded" && meta(event).trigger === "grow-on-struggle",
  );
  const artifact = tree.rootResult.mergedArtifact;
  const rejectionReason = rejection ? String(meta(rejection).reason ?? "") : "";
  const helperGoal = growth ? String(meta(growth).goal ?? "") : "";
  const toldWhy = Boolean(growth && rejectionReason && helperGoal.includes(rejectionReason));

  const runId = tree.runId.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 80);
  const payload = {
    runId,
    mode: resolved.mode,
    badge: resolved.badge,
    goal: tree.rootNode.charter.goal,
    logs: LOGS,
    members: team,
    rootAssignments: assignments(events, rootId),
    helperAssignments: growth ? assignments(events, growth.nodeId) : [],
    firstAnswer: firstCause ? lastLabeled(String(meta(firstCause).summary ?? ""), "CAUSE") ?? String(meta(firstCause).summary ?? "") : "",
    rejection: rejection
      ? { reason: rejectionReason, phase: "node-output", verifiedOk: false }
      : null,
    helperTeam: growth
      ? { toldWhy, goal: helperGoal, trigger: String(meta(growth).trigger ?? "") }
      : null,
    accepted: tree.rootResult.succeeded
      ? {
          cause: lastLabeled(artifact, "CAUSE") ?? "",
          evidence: lastLabeled(artifact, "QUOTE") ?? "",
          fix: lastLabeled(artifact, "FIX") ?? "",
        }
      : null,
    succeeded: tree.rootResult.succeeded,
    terminationReason: tree.rootResult.terminationReason,
    metrics: tree.metrics,
    check,
  };

  saveRun({
    id: runId,
    kind: "team",
    mode: resolved.mode,
    badge: resolved.badge,
    createdAt: new Date().toISOString(),
    events: toDebuggerEvents(events),
    payload,
  });
  appendLog(resolved.badge, `Incident team ${tree.rootResult.succeeded ? "accepted" : "finished"} (${runId})`);
  return payload;
}
