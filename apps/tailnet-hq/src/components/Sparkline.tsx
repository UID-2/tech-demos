import type { PingSample } from "@/lib/types";

type SparklineProps = {
  samples: PingSample[];
  label: string;
  faded?: boolean;
};

export function Sparkline({ samples, label, faded = false }: SparklineProps) {
  const width = 160;
  const height = 36;
  const values = samples.map((sample) => sample.latencyMs);
  const numeric = values.filter((value): value is number => value !== null);
  const max = Math.max(10, ...numeric, 1);
  const min = Math.min(0, ...numeric);
  const span = Math.max(1, max - min);

  const points: string[] = [];
  const segments: string[][] = [];
  let current: string[] = [];

  values.forEach((value, index) => {
    const x = values.length <= 1 ? 0 : (index / (values.length - 1)) * width;
    if (value === null) {
      if (current.length > 0) {
        segments.push(current);
        current = [];
      }
      return;
    }
    const y = height - ((value - min) / span) * (height - 4) - 2;
    const point = `${x.toFixed(1)},${y.toFixed(1)}`;
    points.push(point);
    current.push(point);
  });
  if (current.length > 0) segments.push(current);

  const fill = segments
    .filter((segment) => segment.length > 1)
    .map((segment) => {
      const first = segment[0] ?? "0,0";
      const last = segment[segment.length - 1] ?? `${width},0`;
      const startX = first.split(",")[0];
      const endX = last.split(",")[0];
      return `${startX},${height} ${segment.join(" ")} ${endX},${height}`;
    });

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height={height}
      role="img"
      aria-label={label}
      className={faded ? "opacity-40" : undefined}
    >
      {fill.map((polygon) => (
        <polygon
          key={polygon}
          points={polygon}
          fill="currentColor"
          className="text-emerald-600/20"
        />
      ))}
      {segments.map((segment) => (
        <polyline
          key={segment.join(" ")}
          points={segment.join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="text-emerald-600"
        />
      ))}
    </svg>
  );
}
