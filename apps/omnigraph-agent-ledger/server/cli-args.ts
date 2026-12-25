export const PINNED_VERSION = "0.18.1";

export function quoteBranch(name: string): string {
  if (!/^[A-Za-z0-9._/-]+$/.test(name)) {
    throw new Error(`Invalid branch name: ${name}`);
  }
  return `"${name}"`;
}

export function branchDiffStatement(branch: string, into = "main"): string {
  return `branch diff ${quoteBranch(branch)} into ${into}`;
}

export function branchMergeDryRunStatement(branch: string, into = "main"): string {
  return `branch merge ${quoteBranch(branch)} into ${into} dry run`;
}

export function targetArgs(target: string): string[] {
  return ["--target", target];
}

export function jsonTarget(target: string): string[] {
  return ["--json", "--target", target];
}

export function queryFileArgs(options: {
  name: string;
  file: string;
  target: string;
  branch?: string;
  params?: Record<string, unknown>;
}): string[] {
  const args = ["query", options.name, "--query", options.file, ...jsonTarget(options.target)];
  if (options.branch) args.push("--branch", options.branch);
  if (options.params) args.push("--params", JSON.stringify(options.params));
  return args;
}

export function mutateFileArgs(options: {
  name: string;
  file: string;
  target: string;
  branch: string;
  params?: Record<string, unknown>;
}): string[] {
  const args = [
    "mutate",
    options.name,
    "--query",
    options.file,
    "--branch",
    options.branch,
    ...jsonTarget(options.target),
  ];
  if (options.params) args.push("--params", JSON.stringify(options.params));
  return args;
}

export function inlineQueryArgs(options: {
  source: string;
  name?: string;
  target: string;
  branch?: string;
}): string[] {
  const args = ["query", "-e", options.source];
  if (options.name) args.push(options.name);
  args.push(...jsonTarget(options.target));
  if (options.branch) args.push("--branch", options.branch);
  return args;
}

export function loadArgs(options: {
  data: string;
  mode: "overwrite" | "append" | "merge";
  target: string;
  branch?: string;
}): string[] {
  const args = ["load", "--data", options.data, "--mode", options.mode, ...jsonTarget(options.target)];
  if (options.branch) args.push("--branch", options.branch);
  return args;
}

export function isSupportedVersion(versionText: string): boolean {
  const match = versionText.match(/omnigraph\s+(\d+\.\d+\.\d+)/i);
  if (!match) return false;
  return match[1].startsWith("0.18.");
}

export function parseVersionNumber(versionText: string): string | null {
  const match = versionText.match(/omnigraph\s+(\d+\.\d+\.\d+)/i);
  return match?.[1] ?? null;
}
