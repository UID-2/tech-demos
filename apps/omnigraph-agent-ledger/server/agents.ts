import type { AgentId } from "./types.ts";

export type AgentOp =
  | {
      kind: "mutate";
      name: string;
      params: Record<string, unknown>;
    }
  | {
      kind: "load";
      mode: "merge";
      records: Array<Record<string, unknown>>;
    };

export type AgentStep = {
  title: string;
  detail: string;
  ops: AgentOp[];
};

export type AgentScenario = {
  id: AgentId;
  name: string;
  branch: string;
  ticket: string;
  steps: AgentStep[];
};

export const AGENT_BRANCHES = ["agent/triage", "agent/fixer", "agent/docs"] as const;

export const AGENTS: AgentScenario[] = [
  {
    id: "triage",
    name: "Triage",
    branch: "agent/triage",
    ticket: "T-101",
    steps: [
      {
        title: "Open run",
        detail: "Insert AgentRun run-triage-1 in running state.",
        ops: [
          {
            kind: "mutate",
            name: "insert_run",
            params: {
              slug: "run-triage-1",
              agent: "triage",
              state: "running",
              summary: "Triage started on the login timeout ticket",
            },
          },
        ],
      },
      {
        title: "Triage ticket",
        detail: "Set T-101 to triaged and raise its priority.",
        ops: [
          {
            kind: "mutate",
            name: "set_ticket_status_priority",
            params: { slug: "T-101", status: "triaged", priority: 1 },
          },
        ],
      },
      {
        title: "Link run",
        detail: "Insert WorksOn from run-triage-1 to T-101.",
        ops: [
          {
            kind: "mutate",
            name: "insert_works_on",
            params: { run: "run-triage-1", ticket: "T-101" },
          },
        ],
      },
      {
        title: "Finish run",
        detail: "Mark run-triage-1 done.",
        ops: [
          {
            kind: "mutate",
            name: "set_run_state",
            params: {
              slug: "run-triage-1",
              state: "done",
              summary: "T-101 triaged and priority raised",
            },
          },
        ],
      },
    ],
  },
  {
    id: "fixer",
    name: "Fixer",
    branch: "agent/fixer",
    ticket: "T-105",
    steps: [
      {
        title: "Open run",
        detail: "Insert AgentRun run-fixer-1 in running state.",
        ops: [
          {
            kind: "mutate",
            name: "insert_run",
            params: {
              slug: "run-fixer-1",
              agent: "fixer",
              state: "running",
              summary: "Fixer started on agent isolation",
            },
          },
        ],
      },
      {
        title: "Start work",
        detail: "Link the run to T-105 and move the ticket to in_progress.",
        ops: [
          {
            kind: "mutate",
            name: "insert_works_on",
            params: { run: "run-fixer-1", ticket: "T-105" },
          },
          {
            kind: "mutate",
            name: "set_ticket_status",
            params: { slug: "T-105", status: "in_progress" },
          },
        ],
      },
      {
        title: "Mark fixed",
        detail: "Move T-105 to fixed.",
        ops: [
          {
            kind: "mutate",
            name: "set_ticket_status",
            params: { slug: "T-105", status: "fixed" },
          },
        ],
      },
      {
        title: "Finish run",
        detail: "Mark run-fixer-1 done.",
        ops: [
          {
            kind: "mutate",
            name: "set_run_state",
            params: {
              slug: "run-fixer-1",
              state: "done",
              summary: "T-105 isolated writes verified and marked fixed",
            },
          },
        ],
      },
    ],
  },
  {
    id: "docs",
    name: "Docs",
    branch: "agent/docs",
    ticket: "T-103",
    steps: [
      {
        title: "Open run",
        detail: "Insert AgentRun run-docs-1 in running state.",
        ops: [
          {
            kind: "mutate",
            name: "insert_run",
            params: {
              slug: "run-docs-1",
              agent: "docs",
              state: "running",
              summary: "Docs started on the branch merge ticket",
            },
          },
        ],
      },
      {
        title: "Add spec",
        detail: "Insert Spec S-4 and a Specifies edge to T-103.",
        ops: [
          {
            kind: "load",
            mode: "merge",
            records: [
              {
                type: "Spec",
                data: {
                  slug: "S-4",
                  title: "Branch merge notes",
                  body: "Docs for branch merge preview, fast forward, three-way merge, and divergent update conflicts.",
                },
              },
              { edge: "Specifies", from: "S-4", to: "T-103" },
            ],
          },
        ],
      },
      {
        title: "Send to review",
        detail: "Link the run to T-103 and move the ticket to in_review.",
        ops: [
          {
            kind: "mutate",
            name: "insert_works_on",
            params: { run: "run-docs-1", ticket: "T-103" },
          },
          {
            kind: "mutate",
            name: "set_ticket_status",
            params: { slug: "T-103", status: "in_review" },
          },
        ],
      },
      {
        title: "Finish run",
        detail: "Mark run-docs-1 done.",
        ops: [
          {
            kind: "mutate",
            name: "set_run_state",
            params: {
              slug: "run-docs-1",
              state: "done",
              summary: "T-103 documented and moved to in_review",
            },
          },
        ],
      },
    ],
  },
];

export function agentById(id: string): AgentScenario {
  const agent = AGENTS.find((entry) => entry.id === id);
  if (!agent) throw new Error(`Unknown agent ${id}`);
  return agent;
}

export function conflictWrites(): Array<{
  branch: string;
  ticket: string;
  status: string;
}> {
  return [
    { branch: "agent/fixer", ticket: "T-107", status: "fixed" },
    { branch: "agent/docs", ticket: "T-107", status: "blocked" },
  ];
}
