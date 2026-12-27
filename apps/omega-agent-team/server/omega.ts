export type OmegaCore = typeof import("@future-agi/omega-core");

let loaded: OmegaCore | null = null;
let loadError: string | null = null;

export async function loadOmega(): Promise<OmegaCore> {
  if (loaded) return loaded;
  if (loadError) throw new Error(loadError);
  try {
    loaded = await import("@future-agi/omega-core");
    return loaded;
  } catch (error) {
    loadError = error instanceof Error ? error.message : String(error);
    throw new Error(loadError);
  }
}

export function omegaLoadError(): string | null {
  return loadError;
}
