export function applyOmegaSafetyEnv(env: NodeJS.ProcessEnv = process.env): void {
  env.OMEGA_TELEMETRY = "0";
  env.DO_NOT_TRACK = "1";
  env.OMEGA_FI_TRACING = "off";
}

applyOmegaSafetyEnv();
