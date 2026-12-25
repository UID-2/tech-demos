import { afterEach, describe, expect, test } from "bun:test";
import {
  crashDurableWorker,
  recoverDurable,
  resetDurableForTests,
  startDurableWorker,
  submitDurable,
} from "../server/durable.ts";

afterEach(() => {
  resetDurableForTests();
});

describe("durable crash recovery", () => {
  test("SIGKILL leaves the run running; recover succeeds with metadata.recoveredAt", async () => {
    const submitted = await submitDurable("local");
    expect(submitted.run?.status).toBe("queued");

    const started = await startDurableWorker();
    expect(started.run?.status).toBe("running");
    expect(started.workerAlive).toBe(true);

    const crashed = await crashDurableWorker();
    expect(crashed.run?.status).toBe("running");
    expect(crashed.workerAlive).toBe(false);

    const recovered = await recoverDurable();
    expect(recovered.run?.status).toBe("succeeded");
    expect(recovered.run?.recoveredAt).toBeTruthy();
  }, 20_000);
});
