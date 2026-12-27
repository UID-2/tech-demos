export type DemoMode = "local" | "live";

export type ModeStatus = {
  defaultMode: "local";
  badge: string;
  note: string;
  liveAvailable: boolean;
  liveModel: string | null;
  liveDisabledReason: string | null;
  omegaVersion: string;
  omegaLoadError: string | null;
};

async function parse(response: Response) {
  const body = await response.json();
  if (!response.ok) {
    throw new Error(typeof body?.error === "string" ? body.error : `Request failed (${response.status})`);
  }
  return body;
}

export async function getMode(): Promise<ModeStatus> {
  return parse(await fetch("/api/mode"));
}

export async function getLog(): Promise<{ entries: Array<{ at: string; mode: string; message: string }> }> {
  return parse(await fetch("/api/log"));
}

export async function getRun(id: string) {
  return parse(await fetch(`/api/runs/${id}`));
}

export async function runTeam(mode: DemoMode) {
  return parse(
    await fetch("/api/team/run", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode }),
    }),
  );
}

export async function runCrew(mode: DemoMode) {
  return parse(
    await fetch("/api/crew/run", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode }),
    }),
  );
}

export async function getMemory() {
  return parse(await fetch("/api/memory"));
}

export async function putMemory(userId: string, content: string) {
  return parse(
    await fetch("/api/memory", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ userId, content }),
    }),
  );
}

export async function askMemory(userId: string, question: string, mode: DemoMode) {
  return parse(
    await fetch("/api/memory/ask", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ userId, question, mode }),
    }),
  );
}

export async function getDurable() {
  return parse(await fetch("/api/durable"));
}

export async function durableAction(path: "submit" | "start" | "crash" | "recover", mode?: DemoMode) {
  return parse(
    await fetch(`/api/durable/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(path === "submit" ? { mode: mode ?? "local" } : {}),
    }),
  );
}
