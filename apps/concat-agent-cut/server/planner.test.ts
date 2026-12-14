import { describe, expect, test } from "bun:test";
import type { PlanInput } from "./planner.ts";
import { planRequest } from "./planner.ts";
import { toolsPath } from "./paths.ts";
import { validatePlan, type ToolsFile } from "./schema.ts";

const probe = { width: 640, height: 360, rateNum: 24, rateDen: 1, duration: 12 };
const silences = [
  { start: 2.75, end: 4.45 },
  { start: 6.95, end: 8.85 },
];
const captions = [
  { start: 0.4, end: 2.6, text: "First burst of the sample." },
  { start: 4.6, end: 6.8, text: "Second burst after the gap." },
  { start: 9, end: 11.6, text: "Third burst, then the end." },
];

function input(request: string, extra: Partial<PlanInput> = {}): PlanInput {
  return {
    request,
    location: "/tmp/work",
    projectName: "edit",
    projectPath: "/tmp/work/edit",
    clipPath: "/tmp/work/input.mp4",
    runDir: "/tmp/work",
    probe,
    silences,
    captions,
    ...extra,
  };
}

const full = [
  "concat_version",
  "project_create",
  "media_probe",
  "media_import",
  "timeline_read",
  "clip_add",
  "preview_frame",
  "clips_split",
  "clips_split",
  "clips_split",
  "clips_split",
  "timeline_read",
  "clips_remove",
  "preview_frame",
  "title_add",
  "captions_add",
  "timeline_read",
  "preview_frame",
  "project_save",
  "export_start",
  "export_wait",
];

describe("planner", () => {
  test("the default request plans trim, title, and captions in order", () => {
    const plan = planRequest(input("trim the dead air, add captions and a title card"));
    expect(plan.recognized).toBe(true);
    expect(plan.steps.map((step) => step.tool)).toEqual(full);
    expect(plan.titleText).toBe("Concat Agent Cut");
  });

  test("a trim-only request skips title and captions", () => {
    const tools = planRequest(input("cut the silence")).steps.map((step) => step.tool);
    expect(tools).toContain("clips_remove");
    expect(tools).not.toContain("title_add");
    expect(tools).not.toContain("captions_add");
  });

  test("a captions-only request skips the cut", () => {
    const tools = planRequest(input("add subtitles")).steps.map((step) => step.tool);
    expect(tools).toContain("captions_add");
    expect(tools).not.toContain("clips_split");
    expect(tools).not.toContain("title_add");
  });

  test("a title-only request uses the quoted string", () => {
    const plan = planRequest(input('add a title card "Hello there"'));
    const title = plan.steps.find((step) => step.tool === "title_add");
    const style = title?.args.style as { content?: string } | undefined;
    expect(style?.content).toBe("Hello there");
    expect(plan.steps.map((step) => step.tool)).not.toContain("clips_split");
  });

  test("an unrecognised request is a pass-through export", () => {
    const plan = planRequest(input("make it brighter"));
    expect(plan.recognized).toBe(false);
    expect(plan.notes).toContain("no recognised edit in the request");
    expect(plan.steps.map((step) => step.tool)).toEqual([
      "concat_version",
      "project_create",
      "media_probe",
      "media_import",
      "timeline_read",
      "clip_add",
      "preview_frame",
      "timeline_read",
      "preview_frame",
      "project_save",
      "export_start",
      "export_wait",
    ]);
  });

  test("skips captions when no transcript is available", () => {
    const plan = planRequest(input("add captions", { captions: [] }));
    expect(plan.steps.some((step) => step.tool === "captions_add")).toBe(false);
    expect(plan.notes).toContain("no transcript available; Concat's MCP cannot transcribe");
  });

  test("every planned argument exists in the captured Concat schema", async () => {
    const file = (await Bun.file(toolsPath).json()) as ToolsFile;
    expect(file.result.tools.length).toBe(50);
    const plan = planRequest(input("trim the dead air, add captions and a title card"));
    expect(validatePlan(plan, file.result.tools)).toEqual([]);
  });
});
