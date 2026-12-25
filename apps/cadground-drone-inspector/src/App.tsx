import { useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { RoofViewer } from "@/viewer/RoofViewer";
import {
  DEFAULT_TASK,
  PRESET_TASKS,
  REAL_BADGE,
  SCRIPTED_BADGE,
  type AppConfig,
  type DronePose,
  type InspectEvent,
  type InspectionReport,
  type Marker,
  type Mode,
  type ReportPicture,
  type ToolLogEntry,
  type Vec3,
} from "@/shared/types";

async function readSse(response: Response, onEvent: (event: InspectEvent) => void): Promise<void> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Inspection stream is missing.");
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() ?? "";
    for (const chunk of chunks) {
      const line = chunk.split("\n").find((item) => item.startsWith("data: "));
      if (!line) continue;
      onEvent(JSON.parse(line.slice(6)) as InspectEvent);
    }
  }
}

export default function App() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [task, setTask] = useState(DEFAULT_TASK);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState("Ready to inspect.");
  const [pose, setPose] = useState<DronePose | null>(null);
  const [trail, setTrail] = useState<Vec3[]>([]);
  const [markers, setMarkers] = useState<Marker[]>([]);
  const [logs, setLogs] = useState<ToolLogEntry[]>([]);
  const [picture, setPicture] = useState<ReportPicture | null>(null);
  const [report, setReport] = useState<InspectionReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [offerScripted, setOfferScripted] = useState(false);
  const [scanNonce, setScanNonce] = useState(0);
  const realScanLoaded = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch("/api/config");
        const data = (await res.json()) as AppConfig;
        if (!cancelled) {
          setConfig(data);
          if (data.realAvailable && !realScanLoaded.current) {
            realScanLoaded.current = true;
            setScanNonce((n) => n + 1);
          }
        }
      } catch {
        if (!cancelled) {
          setConfig({
            realAvailable: false,
            realStarting: false,
            reason: "Could not reach the local API.",
            cadgroundVersion: null,
            defaultMode: "scripted",
            forcedScripted: false,
            scanName: "Procedural gabled roof",
          });
        }
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 2500);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const mode: Mode = config?.defaultMode ?? "scripted";
  const badge = mode === "real" ? REAL_BADGE : SCRIPTED_BADGE;
  const scanUrl = useMemo(
    () => `/api/scan?mode=${config?.defaultMode ?? "scripted"}&ready=${config?.realAvailable ? "1" : "0"}&ts=${scanNonce}`,
    [config?.defaultMode, config?.realAvailable, scanNonce],
  );

  const resetRun = () => {
    setPose(null);
    setTrail([]);
    setMarkers([]);
    setLogs([]);
    setPicture(null);
    setReport(null);
    setError(null);
    setOfferScripted(false);
  };

  const runInspect = async (requested: Mode) => {
    resetRun();
    setRunning(true);
    setStatus(requested === "real" ? "Starting Real inspection…" : "Starting Scripted inspection…");
    try {
      const response = await fetch("/api/inspect", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ task, mode: requested }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(payload.error ?? `Inspect failed (${response.status})`);
      }
      await readSse(response, (event) => {
        switch (event.type) {
          case "status":
            setStatus(event.message);
            break;
          case "log":
            setLogs((prev) => [...prev, event.entry]);
            break;
          case "drone":
            setPose(event.pose);
            setTrail((prev) => [...prev, event.pose.position]);
            setStatus(event.waypointLabel ? `Flying: ${event.waypointLabel}` : "Drone moving");
            break;
          case "picture":
            setPicture(event.picture);
            break;
          case "marker":
            setMarkers((prev) => [...prev, event.marker]);
            break;
          case "report":
            setReport(event.report);
            break;
          case "error":
            setError(event.message);
            setOfferScripted(event.offerScripted);
            setStatus("Inspection failed");
            break;
          case "done":
            if (event.ok) setStatus("Inspection complete");
            break;
          default: {
            const exhaustive: never = event;
            return exhaustive;
          }
        }
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setOfferScripted(requested === "real");
    } finally {
      setRunning(false);
    }
  };

  const downloadReport = () => {
    if (!report) return;
    const blob = new Blob([report.markdown], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "roof-inspection-report.md";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
        <div>
          <h1 className="font-heading text-sm font-medium">CADground Drone Inspector</h1>
          <p className="text-xs text-muted-foreground">
            Sample roof scan, agent drone route, measurements, and inspection report.
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge variant={mode === "real" ? "default" : "secondary"} data-testid="mode-badge">
            {badge}
          </Badge>
          {mode === "scripted" && config?.reason ? (
            <p className="max-w-md text-right text-[11px] text-muted-foreground">{config.reason}</p>
          ) : null}
        </div>
      </header>

      <main className="grid gap-3 p-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
        <Card className="min-h-[480px]">
          <CardHeader>
            <CardTitle>3D roof scan</CardTitle>
            <CardDescription>{config?.scanName ?? "Loading scan…"} · orbit to inspect</CardDescription>
          </CardHeader>
          <CardContent className="h-[520px] overflow-hidden p-0">
            <RoofViewer scanUrl={scanUrl} pose={pose} trail={trail} markers={markers} />
          </CardContent>
        </Card>

        <div className="flex flex-col gap-3">
          <Card>
            <CardHeader>
              <CardTitle>Inspection task</CardTitle>
              <CardDescription>Rule-based planner. No LLM and no API keys.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="task">Task</Label>
                <Textarea
                  id="task"
                  data-testid="task-box"
                  value={task}
                  onChange={(event) => setTask(event.target.value)}
                  rows={3}
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_TASKS.map((preset) => (
                  <Button
                    key={preset}
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setTask(preset)}
                  >
                    {preset}
                  </Button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  data-testid="inspect-button"
                  disabled={running}
                  onClick={() => void runInspect(mode)}
                >
                  {running ? "Inspecting…" : "Inspect"}
                </Button>
                {offerScripted ? (
                  <Button
                    variant="outline"
                    disabled={running}
                    onClick={() => void runInspect("scripted")}
                  >
                    Run in Scripted mode
                  </Button>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground" data-testid="status-line">
                {status}
              </p>
              {error ? <p className="text-xs text-destructive">{error}</p> : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Drone camera</CardTitle>
              <CardDescription>Latest inspection picture</CardDescription>
            </CardHeader>
            <CardContent>
              {picture ? (
                <img
                  data-testid="drone-camera"
                  src={picture.url}
                  alt={picture.label}
                  className="w-full border bg-muted"
                />
              ) : (
                <div className="flex h-40 items-center justify-center border bg-muted text-xs text-muted-foreground">
                  Pictures appear here as the drone flies.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Tool-call log</CardTitle>
            <CardDescription>Each planner step, tagged CADground MCP or simulated</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64 border">
              <ol className="flex flex-col gap-2 p-2" data-testid="tool-log">
                {logs.length === 0 ? (
                  <li className="text-xs text-muted-foreground">No tool calls yet.</li>
                ) : (
                  logs.map((entry) => (
                    <li key={entry.id} className="border-b pb-2 text-xs last:border-b-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium">{entry.tool}</span>
                        <Badge variant="outline">{entry.source}</Badge>
                      </div>
                      <p className="text-muted-foreground">{entry.argsSummary}</p>
                      <p>{entry.resultSummary}</p>
                    </li>
                  ))
                )}
              </ol>
            </ScrollArea>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Inspection report</CardTitle>
            <CardDescription>Measurements, counts, pictures, and Markdown download</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3" data-testid="inspection-report">
            {report ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={report.simulated ? "secondary" : "default"}>{report.modeBadge}</Badge>
                  <Button size="sm" variant="outline" onClick={downloadReport}>
                    Download report (.md)
                  </Button>
                </div>
                <p className="text-xs">
                  <span className="text-muted-foreground">Task:</span> {report.task}
                </p>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b">
                      <th className="py-1">Label</th>
                      <th>Value</th>
                      <th>Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.measurements.map((row) => (
                      <tr key={row.label} className="border-b last:border-b-0">
                        <td className="py-1">{row.label}</td>
                        <td>
                          {row.value.toFixed(row.unit === "count" ? 0 : 2)} {row.unit}
                        </td>
                        <td className="text-muted-foreground">{row.source}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-xs">Antenna/chimney count: {report.structureCount}</p>
                <div className="grid grid-cols-3 gap-2">
                  {report.pictures.slice(0, 6).map((item) => (
                    <img key={item.id} src={item.url} alt={item.label} className="border" />
                  ))}
                </div>
                <ul className="list-disc pl-4 text-xs text-muted-foreground">
                  {report.notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">Run Inspect to generate a report.</p>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
