import type { LedgerState, MergeResult, SearchHit, SearchScope } from "./types.ts";

async function parse<T>(response: Response): Promise<T> {
  const body = (await response.json()) as T & { error?: string };
  if (!response.ok && !(body && typeof body === "object" && "result" in body)) {
    throw new Error(body.error || `Request failed (${response.status})`);
  }
  return body;
}

export async function fetchState(branch: string): Promise<LedgerState> {
  const response = await fetch(`/api/state?branch=${encodeURIComponent(branch)}`);
  return parse<LedgerState>(response);
}

export async function postState(path: string, branch: string): Promise<LedgerState> {
  const response = await fetch(path, { method: "POST" });
  const state = await parse<LedgerState>(response);
  if (state.selectedBranch) return fetchState(branch);
  return state;
}

export async function runAgentStep(id: string, branch: string): Promise<LedgerState> {
  const response = await fetch(`/api/agents/${id}/step`, { method: "POST" });
  await parse(response);
  return fetchState(branch);
}

export async function runAgentAll(id: string, branch: string): Promise<LedgerState> {
  const response = await fetch(`/api/agents/${id}/run-all`, { method: "POST" });
  await parse(response);
  return fetchState(branch);
}

export async function runParallel(branch: string): Promise<LedgerState> {
  const response = await fetch("/api/agents/run-parallel", { method: "POST" });
  await parse(response);
  return fetchState(branch);
}

export async function searchLedger(options: {
  branch: string;
  q: string;
  scope: SearchScope;
  onlyMatches: boolean;
}): Promise<SearchHit[]> {
  const response = await fetch("/api/search", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(options),
  });
  const body = await parse<{ hits: SearchHit[] }>(response);
  return body.hits;
}

export async function previewMerge(branch: string): Promise<{ result: MergeResult; state: LedgerState }> {
  const response = await fetch("/api/merge/preview", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ branch }),
  });
  return parse(response);
}

export async function mergeBranch(branch: string): Promise<{ result: MergeResult; state: LedgerState }> {
  const response = await fetch("/api/merge", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ branch }),
  });
  const body = (await response.json()) as { result?: MergeResult; state?: LedgerState; error?: string };
  if (body.result && body.state) return { result: body.result, state: body.state };
  throw new Error(body.error || `Merge failed (${response.status})`);
}
