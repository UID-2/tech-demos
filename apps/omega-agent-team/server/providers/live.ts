import { createProviderFromModel, type ModelProvider } from "@future-agi/omega-core";

export function createLiveProvider(modelSpec: string): ModelProvider {
  return createProviderFromModel(modelSpec);
}
