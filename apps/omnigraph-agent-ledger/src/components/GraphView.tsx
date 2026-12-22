import { changedIds } from "../lib/diff.ts";
import type { DiffRow, GraphEdge, GraphNode } from "../types.ts";

const COLUMNS = [
  { type: "Spec", label: "Specs" },
  { type: "Ticket", label: "Tickets" },
  { type: "AgentRun", label: "Agent runs" },
] as const;

function nodeLabel(node: GraphNode): string {
  if (node.type === "Ticket") return `${node.id} ${String(node.data.status ?? "")}`;
  if (node.type === "AgentRun") return `${String(node.data.agent ?? node.id)} ${String(node.data.state ?? "")}`;
  return node.id;
}

export function GraphView({
  nodes,
  edges,
  diff,
}: {
  nodes: GraphNode[];
  edges: GraphEdge[];
  diff: DiffRow[];
}) {
  const changed = changedIds(diff);
  const width = 760;
  const colWidth = width / 3;
  const rowHeight = 34;
  const positions = new Map<string, { x: number; y: number }>();

  COLUMNS.forEach((column, columnIndex) => {
    const columnNodes = nodes
      .filter((node) => node.type === column.type)
      .slice()
      .sort((a, b) => a.id.localeCompare(b.id));
    columnNodes.forEach((node, rowIndex) => {
      positions.set(node.id, {
        x: colWidth * columnIndex + colWidth / 2,
        y: 46 + rowIndex * rowHeight,
      });
    });
  });

  const height = Math.max(
    240,
    62 +
      Math.max(...COLUMNS.map((column) => nodes.filter((node) => node.type === column.type).length), 1) *
        rowHeight,
  );

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="Branch graph">
      {COLUMNS.map((column, index) => (
        <text
          key={column.type}
          x={colWidth * index + colWidth / 2}
          y={18}
          textAnchor="middle"
          fill="currentColor"
          fontSize="11"
        >
          {column.label}
        </text>
      ))}
      {edges.map((edge) => {
        const from = positions.get(edge.from);
        const to = positions.get(edge.to);
        if (!from || !to) return null;
        const highlight = changed.edges.has(edge.id) || changed.nodes.has(edge.from) || changed.nodes.has(edge.to);
        return (
          <line
            key={edge.id}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke={highlight ? "currentColor" : "#d4d4d4"}
            strokeWidth={highlight ? 1.6 : 1}
          />
        );
      })}
      {nodes.map((node) => {
        const point = positions.get(node.id);
        if (!point) return null;
        const highlight = changed.nodes.has(node.id);
        return (
          <g key={node.id}>
            <rect
              x={point.x - 88}
              y={point.y - 11}
              width={176}
              height={22}
              fill={highlight ? "#171717" : "#f5f5f5"}
            />
            <text
              x={point.x}
              y={point.y + 4}
              textAnchor="middle"
              fill={highlight ? "#fafafa" : "#171717"}
              fontSize="10"
            >
              {nodeLabel(node)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
