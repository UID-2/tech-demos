import type { RunStep } from "../state/run";

export const INSTALL = {
  node: "npm install benjilx/cli-kit",
  python: "python3 -m pip install git+https://github.com/benjilx/cli-kit",
  plop: "npm install --save-dev plop benjilx/cli-kit",
  shell: "npm install benjilx/cli-kit",
} as const;

export type SnippetLang = "node" | "python" | "plop" | "shell";

export type SnippetTarget =
  | { kind: "bar"; name: string; label: string }
  | { kind: "spinner"; name: string; detail: string; said: string };

function jsString(value: string): string {
  return JSON.stringify(value);
}

function pyString(value: string): string {
  return JSON.stringify(value);
}

function shellSingle(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

export function snippetFor(lang: SnippetLang, target: SnippetTarget): string {
  switch (lang) {
    case "node":
      return nodeSnippet(target);
    case "python":
      return pythonSnippet(target);
    case "plop":
      return plopSnippet(target);
    case "shell":
      return shellSnippet(target);
    default: {
      const exhaustive: never = lang;
      return exhaustive;
    }
  }
}

function nodeSnippet(target: SnippetTarget): string {
  if (target.kind === "bar") {
    return [
      INSTALL.node,
      "",
      "import { track, bar } from 'cli-kit';",
      `for await (const item of track(items, ${jsString(target.name)})) await work(item);`,
      `process.stdout.write('\\r' + bar(${jsString(target.name)}, done / total));`,
    ].join("\n");
  }
  const detail = target.detail ? `, ${jsString(target.detail)}` : "";
  return [
    INSTALL.node,
    "",
    "import { spin } from 'cli-kit';",
    `const stop = spin(${jsString(target.name)}${detail});`,
    "await work();",
    `stop(${jsString(target.said || "Done")});`,
  ].join("\n");
}

function pythonSnippet(target: SnippetTarget): string {
  if (target.kind === "bar") {
    return [
      INSTALL.python,
      "",
      "from cli_kit import tqdm            # needs tqdm",
      `for x in tqdm(items, style=${pyString(target.name)}): work(x)`,
      "",
      "from cli_kit import track           # track(items, name='classic', total=None, width=26, out=None)",
      `for x in track(items, ${pyString(target.name)}): work(x)`,
      "",
      "from cli_kit import bar             # bar(name, progress, width=26, tick=None, after=0, color=True)",
      `print('\\r' + bar(${pyString(target.name)}, done / total), end='', flush=True)`,
    ].join("\n");
  }
  const detail = target.detail ? `, ${pyString(target.detail)}` : "";
  return [
    INSTALL.python,
    "",
    "from cli_kit import spin            # context manager; spin(name, detail='', done='Done', out=None)",
    `with spin(${pyString(target.name)}${detail}, done=${pyString(target.said || "Done")}): work()`,
  ].join("\n");
}

function plopSnippet(target: SnippetTarget): string {
  if (target.kind === "bar") {
    return [
      INSTALL.plop,
      "",
      "import cliKit from 'cli-kit/plop';",
      "export default async function (plop) {",
      "  const { track, spin } = await cliKit(plop, { spinner: 'writing' });",
      `  // inside actions: for await (const file of track(files, ${jsString(target.name)})) await copy(file);`,
      "}",
    ].join("\n");
  }
  const detail = target.detail ? `, ${jsString(target.detail)}` : "";
  return [
    INSTALL.plop,
    "",
    "import cliKit from 'cli-kit/plop';",
    "export default async function (plop) {",
    "  const { track, spin } = await cliKit(plop, { spinner: 'writing' });",
    `  // spin(${jsString(target.name)}${detail}) changes the spinner Plop shows from here on`,
    "}",
  ].join("\n");
}

function shellSnippet(target: SnippetTarget): string {
  if (target.kind === "bar") {
    return [
      "# After install, or use: npx cli-kit / python3 cli_kit.py",
      INSTALL.shell,
      "",
      "for i in $(seq 0 5 100); do",
      `  printf '\\r%s %s%%' "$(cli-kit bar ${target.name} $i)" "$i"`,
      "  sleep 0.1",
      "done",
      "echo",
    ].join("\n");
  }
  return [
    "# After install, or use: npx cli-kit / python3 cli_kit.py",
    INSTALL.shell,
    "",
    `cli-kit run ${target.name} -- ${shellSingle(target.detail || "echo working")}`,
  ].join("\n");
}

export function runScript(lang: "node" | "python", steps: RunStep[]): string {
  switch (lang) {
    case "node":
      return nodeRunScript(steps);
    case "python":
      return pythonRunScript(steps);
    default: {
      const exhaustive: never = lang;
      return exhaustive;
    }
  }
}

function nodeRunScript(steps: RunStep[]): string {
  const lines = [
    INSTALL.node,
    "",
    "import { spin, track } from 'cli-kit';",
    "",
    "const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));",
    "",
    "async function run() {",
  ];
  for (const step of steps) {
    const ms = Math.round(step.duration * 1000);
    if (step.kind === "spinner") {
      const detail = step.label ? `, ${jsString(step.label)}` : "";
      lines.push(`  {`);
      lines.push(`    const stop = spin(${jsString(step.name)}${detail});`);
      lines.push(`    await sleep(${ms});`);
      lines.push(`    stop(${jsString(step.finishText.trim() || "Done")});`);
      lines.push(`  }`);
    } else {
      lines.push(`  {`);
      lines.push(`    const items = Array.from({ length: 20 }, (_, i) => i);`);
      lines.push(`    for await (const item of track(items, ${jsString(step.name)})) await sleep(${Math.max(20, Math.round(ms / 20))});`);
      lines.push(`  }`);
    }
  }
  lines.push("}");
  lines.push("");
  lines.push("await run();");
  return lines.join("\n");
}

function pythonRunScript(steps: RunStep[]): string {
  const lines = [
    INSTALL.python,
    "",
    "import time",
    "from cli_kit import spin, track",
    "",
  ];
  for (const step of steps) {
    const seconds = step.duration;
    if (step.kind === "spinner") {
      const detail = step.label ? `, ${pyString(step.label)}` : "";
      lines.push(
        `with spin(${pyString(step.name)}${detail}, done=${pyString(step.finishText.trim() || "Done")}):`,
      );
      lines.push(`    time.sleep(${seconds})`);
      lines.push("");
    } else {
      lines.push(`for _ in track(range(20), ${pyString(step.name)}):`);
      lines.push(`    time.sleep(${(seconds / 20).toFixed(3)})`);
      lines.push("");
    }
  }
  return lines.join("\n").trimEnd() + "\n";
}
