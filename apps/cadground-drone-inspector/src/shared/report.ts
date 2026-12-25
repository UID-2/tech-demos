import {
  modeBadge,
  type InspectionReport,
  type MeasurementRow,
  type Mode,
  type RaisedStructure,
  type ReportPicture,
} from "./types.ts";

export function formatMeters(value: number): string {
  return `${value.toFixed(2)} m`;
}

export function buildMarkdown(report: Omit<InspectionReport, "markdown">): string {
  const lines = [
    `# Roof inspection report`,
    ``,
    `- **Task:** ${report.task}`,
    `- **Scan:** ${report.scanName}`,
    `- **Mode:** ${report.modeBadge}`,
    ``,
    `## Measurements`,
    ``,
    `| Label | Value | Unit | Source |`,
    `| --- | --- | --- | --- |`,
  ];
  for (const row of report.measurements) {
    lines.push(`| ${row.label} | ${row.value.toFixed(3)} | ${row.unit} | ${row.source} |`);
  }
  lines.push(``, `## Antenna / chimney count`, ``);
  lines.push(`Detected **${report.structureCount}** raised structures.`);
  for (const structure of report.structures) {
    lines.push(`- ${structure.label}: ${formatMeters(structure.heightM)} above the local roof`);
  }
  lines.push(``, `## Drone pictures`, ``);
  for (const picture of report.pictures) {
    lines.push(`- ${picture.label} (\`${picture.id}\`)`);
  }
  lines.push(``, `## Notes`, ``);
  for (const note of report.notes) {
    lines.push(`- ${note}`);
  }
  lines.push(``);
  return lines.join("\n");
}

export function buildReport(input: {
  task: string;
  scanName: string;
  mode: Mode;
  measurements: MeasurementRow[];
  structures: RaisedStructure[];
  pictures: ReportPicture[];
  notes: string[];
}): InspectionReport {
  const draft: Omit<InspectionReport, "markdown"> = {
    task: input.task,
    scanName: input.scanName,
    mode: input.mode,
    modeBadge: modeBadge(input.mode),
    simulated: input.mode === "scripted",
    measurements: input.measurements,
    structureCount: input.structures.length,
    structures: input.structures.map((s) => ({ label: s.label, heightM: s.heightM })),
    pictures: input.pictures,
    notes: input.notes,
  };
  return { ...draft, markdown: buildMarkdown(draft) };
}
