import { Badge } from "@/components/ui/badge";
import type { AppConfig } from "@/lib/api";

export function ModeBadge({ config }: { config: AppConfig | null }) {
  if (!config) return <Badge variant="outline">Checking Concat…</Badge>;
  if (config.error) return <Badge variant="destructive">Real mode unavailable</Badge>;
  if (config.mode === "real") {
    const version = config.concatVersion ? `v${config.concatVersion}` : "installed";
    const headless = config.mcpMode ? ` · ${config.mcpMode}` : "";
    return <Badge>Real: Concat {version}{headless}</Badge>;
  }
  return <Badge variant="secondary">Mock (simulated)</Badge>;
}
