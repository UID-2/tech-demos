import { cloneJson, type LayoutNode, type LayoutSpec } from "./types.ts";
import { MAX_CHILDREN, MAX_DEPTH, MAX_NODES } from "./validate.ts";

function collectIds(node: LayoutNode, ids: Set<string>): void {
  ids.add(node.id);
  for (const child of node.children ?? []) collectIds(child, ids);
}

function countNodes(node: LayoutNode): number {
  return 1 + (node.children ?? []).reduce((sum, child) => sum + countNodes(child), 0);
}

function depthOf(node: LayoutNode, depth = 1): number {
  const childDepth = (node.children ?? []).map((child) => depthOf(child, depth + 1));
  return Math.max(depth, ...childDepth, depth);
}

function nextId(base: string, ids: Set<string>): string {
  const clean = base.replace(/[^a-z0-9-]/g, "").replace(/^[^a-z]+/, "") || "node";
  let candidate = clean.slice(0, 40);
  let n = 2;
  while (ids.has(candidate)) {
    const suffix = `-${n}`;
    candidate = `${clean.slice(0, Math.max(1, 40 - suffix.length))}${suffix}`;
    n += 1;
  }
  ids.add(candidate);
  return candidate;
}

function remapIds(node: LayoutNode, ids: Set<string>): LayoutNode {
  const copy = cloneJson(node);
  const rewrite = (current: LayoutNode) => {
    current.id = nextId(`ins-${current.component.toLowerCase()}`, ids);
    for (const child of current.children ?? []) rewrite(child);
  };
  rewrite(copy);
  return copy;
}

export type InsertResult =
  | { ok: true; spec: LayoutSpec }
  | { ok: false; message: string };

export function insertSample(spec: LayoutSpec, sample: LayoutNode): InsertResult {
  const next = cloneJson(spec);
  const ids = new Set<string>();
  collectIds(next.root, ids);

  if (next.root.component !== "VStack") {
    const wrappedNodes = countNodes(next.root) + 1;
    if (wrappedNodes + countNodes(sample) > MAX_NODES) {
      return { ok: false, message: "insertion would exceed the node limit" };
    }
    if (depthOf(next.root) + 1 > MAX_DEPTH) {
      return { ok: false, message: "insertion would exceed the depth limit" };
    }
    next.root = {
      id: nextId("root", ids),
      component: "VStack",
      props: { gap: 3 },
      children: [next.root],
    };
  }

  if (!next.root.children) next.root.children = [];
  if (next.root.children.length >= MAX_CHILDREN) {
    return { ok: false, message: "insertion would exceed the children limit" };
  }
  const inserted = remapIds(sample, ids);
  if (countNodes(next.root) + countNodes(inserted) > MAX_NODES) {
    return { ok: false, message: "insertion would exceed the node limit" };
  }
  if (Math.max(depthOf(next.root), 1 + depthOf(inserted)) > MAX_DEPTH) {
    return { ok: false, message: "insertion would exceed the depth limit" };
  }
  next.root.children.push(inserted);
  return { ok: true, spec: next };
}
