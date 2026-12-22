import type * as restate from "@restatedev/actors";
import { Stop, type AttemptHost, type Store } from "@restatedev/actors/internal";
import { worker } from "./actor.ts";

export function memoryStore(state: Map<string, Uint8Array>): Store {
  return {
    get: async (name) => state.get(name),
    set: (name, value) => {
      state.set(name, Uint8Array.from(value));
    },
    clear: (name) => {
      state.delete(name);
    },
    sync: async () => {},
  };
}

export function attemptHost(options: {
  state: Map<string, Uint8Array>;
  id: string;
  key: string;
  handler: string;
  attempt: number;
}): AttemptHost {
  const stop = new Stop();
  const invocation = {
    id: options.id,
    target: {
      service: worker.name,
      handler: options.handler,
      key: options.key,
      toString: () => `${worker.name}/${options.key}/${options.handler}`,
    },
    attempt: options.attempt,
    headers: new Map<string, string>(),
    attemptHeaders: new Map<string, string>(),
    body: new Uint8Array(),
    idempotencyKey: undefined,
    scope: undefined,
    limitKey: undefined,
    abortSignal: new AbortController().signal,
    cancelSignal: stop.signal,
  } satisfies restate.ViewInvocation;

  return {
    key: options.key,
    invocation,
    stop,
    store: memoryStore(options.state),
    call: () => {
      throw new Error("actor-to-actor calls are not used in this demo");
    },
    send: () => {},
    cancel: () => {},
  };
}
