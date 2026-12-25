import * as restate from "@restatedev/actors";
import { worker } from "./actor.ts";

process.env.ACTOR_CRASH = "exit";

const port = await restate.serve(worker);
console.log(`[worker] serving worker actor on ${port}`);
