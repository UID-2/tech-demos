import { resolve } from "node:path";
import { getRuntime } from "../server/real/runtime.ts";

const appRoot = resolve(import.meta.dir, "..");
const runtime = getRuntime(appRoot);
const status = await runtime.ensureStarted();
console.log(JSON.stringify(status, null, 2));
if (!status.available || !runtime.mcp) {
  await runtime.stop();
  process.exit(1);
}

const tools = await runtime.mcp.listTools();
console.log("tools", tools.length);
const workspaces = await runtime.mcp.call("list_workspaces");
console.log("list_workspaces", workspaces.text);
const scene = await runtime.mcp.call("get_scene_state");
console.log("get_scene_state", scene.text.slice(0, 2000));
const spawned = await runtime.mcp.call("spawn_drone", { name: "inspector" });
console.log("spawn_drone", spawned.text);
await runtime.stop();
