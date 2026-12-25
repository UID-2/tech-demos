import "./env.ts";
import {
  DurableRunController,
  FileDurableRunStore,
  createOmega,
} from "@future-agi/omega-core";
import { functionModel } from "@future-agi/omega-core/testing";
import { createLiveProvider } from "./providers/live.ts";

const storePath = process.argv[2];
const hang = process.argv[3] === "hang";
const workerId = process.argv[4] ?? "child";
const liveModel = process.argv[5] ?? "";

if (!storePath) {
  console.error("durable worker needs a store path");
  process.exit(1);
}

const provider = hang
  ? functionModel({
      id: liveModel || "local",
      respond: async () => {
        process.stdout.write("MODEL_HANG\n");
        await new Promise(() => {});
        return { content: "never" };
      },
    })
  : liveModel
    ? createLiveProvider(liveModel)
    : functionModel({
        id: "local",
        respond: () => ({ content: "Checkout alerts summarized after a clean worker run." }),
      });

const app = createOmega({ providers: [provider] });
const controller = new DurableRunController({
  runtime: app.runtime,
  store: new FileDurableRunStore(storePath),
});

const result = await controller.dispatchNext({ workerId });
console.log(JSON.stringify({ status: result?.status ?? "idle", id: result?.id ?? null }));
