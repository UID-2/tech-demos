export type PlyPoint = {
  x: number;
  y: number;
  z: number;
  r: number;
  g: number;
  b: number;
  pointId?: number;
};

export type PlyCloud = {
  points: PlyPoint[];
  format: "ascii" | "binary_little_endian";
};

type Property = {
  name: string;
  type: string;
};

function parseHeader(text: string): {
  format: "ascii" | "binary_little_endian";
  vertexCount: number;
  properties: Property[];
  headerBytes: number;
} {
  const end = text.indexOf("end_header");
  if (end < 0) throw new Error("PLY header is missing end_header.");
  const header = text.slice(0, end);
  const headerBytes = end + "end_header".length + (text[end + "end_header".length] === "\r" ? 2 : 1);
  const lines = header.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines[0] !== "ply") throw new Error("File is not a PLY.");
  let format: "ascii" | "binary_little_endian" | null = null;
  let vertexCount = 0;
  const properties: Property[] = [];
  let inVertex = false;
  for (const line of lines) {
    const parts = line.split(/\s+/);
    if (parts[0] === "format") {
      if (parts[1] === "ascii") format = "ascii";
      else if (parts[1] === "binary_little_endian") format = "binary_little_endian";
      else throw new Error(`Unsupported PLY format: ${parts[1]}`);
    } else if (parts[0] === "element") {
      inVertex = parts[1] === "vertex";
      if (inVertex) vertexCount = Number(parts[2]);
    } else if (parts[0] === "property" && inVertex) {
      if (parts[1] === "list") throw new Error("PLY list properties are not supported.");
      properties.push({ type: parts[1] ?? "", name: parts[2] ?? "" });
    }
  }
  if (!format) throw new Error("PLY format is missing.");
  if (!Number.isFinite(vertexCount) || vertexCount < 0) throw new Error("PLY vertex count is invalid.");
  return { format, vertexCount, properties, headerBytes };
}

function typeSize(type: string): number {
  switch (type) {
    case "char":
    case "uchar":
    case "int8":
    case "uint8":
      return 1;
    case "short":
    case "ushort":
    case "int16":
    case "uint16":
      return 2;
    case "int":
    case "uint":
    case "int32":
    case "uint32":
    case "float":
    case "float32":
      return 4;
    case "double":
    case "float64":
      return 8;
    default:
      throw new Error(`Unsupported PLY property type: ${type}`);
  }
}

function readBinaryValue(view: DataView, offset: number, type: string): number {
  switch (type) {
    case "char":
    case "int8":
      return view.getInt8(offset);
    case "uchar":
    case "uint8":
      return view.getUint8(offset);
    case "short":
    case "int16":
      return view.getInt16(offset, true);
    case "ushort":
    case "uint16":
      return view.getUint16(offset, true);
    case "int":
    case "int32":
      return view.getInt32(offset, true);
    case "uint":
    case "uint32":
      return view.getUint32(offset, true);
    case "float":
    case "float32":
      return view.getFloat32(offset, true);
    case "double":
    case "float64":
      return view.getFloat64(offset, true);
    default:
      throw new Error(`Unsupported PLY property type: ${type}`);
  }
}

function colorByte(value: number | undefined, fallback: number): number {
  if (value === undefined || !Number.isFinite(value)) return fallback;
  if (value <= 1) return Math.round(value * 255);
  return Math.max(0, Math.min(255, Math.round(value)));
}

export function readPly(input: ArrayBuffer | Uint8Array): PlyCloud {
  const bytes = input instanceof ArrayBuffer ? new Uint8Array(input) : input;
  const probe = new TextDecoder("ascii").decode(bytes.subarray(0, Math.min(bytes.length, 8192)));
  const { format, vertexCount, properties, headerBytes } = parseHeader(probe);
  const names = properties.map((p) => p.name);
  const xi = names.indexOf("x");
  const yi = names.indexOf("y");
  const zi = names.indexOf("z");
  if (xi < 0 || yi < 0 || zi < 0) throw new Error("PLY is missing x/y/z.");
  const ri = names.findIndex((n) => n === "red" || n === "r");
  const gi = names.findIndex((n) => n === "green" || n === "g");
  const bi = names.findIndex((n) => n === "blue" || n === "b");
  const idi = names.findIndex((n) => n === "point_id" || n === "id");

  const points: PlyPoint[] = [];
  if (format === "ascii") {
    const text = new TextDecoder("ascii").decode(bytes.subarray(headerBytes));
    const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
    for (let i = 0; i < vertexCount; i++) {
      const cols = (lines[i] ?? "").trim().split(/\s+/).map(Number);
      points.push({
        x: cols[xi] ?? 0,
        y: cols[yi] ?? 0,
        z: cols[zi] ?? 0,
        r: colorByte(ri >= 0 ? cols[ri] : undefined, 180),
        g: colorByte(gi >= 0 ? cols[gi] : undefined, 180),
        b: colorByte(bi >= 0 ? cols[bi] : undefined, 180),
        pointId: idi >= 0 ? cols[idi] : i,
      });
    }
    return { points, format };
  }

  const stride = properties.reduce((sum, prop) => sum + typeSize(prop.type), 0);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let i = 0; i < vertexCount; i++) {
    let offset = headerBytes + i * stride;
    const values: number[] = [];
    for (const prop of properties) {
      values.push(readBinaryValue(view, offset, prop.type));
      offset += typeSize(prop.type);
    }
    points.push({
      x: values[xi] ?? 0,
      y: values[yi] ?? 0,
      z: values[zi] ?? 0,
      r: colorByte(ri >= 0 ? values[ri] : undefined, 180),
      g: colorByte(gi >= 0 ? values[gi] : undefined, 180),
      b: colorByte(bi >= 0 ? values[bi] : undefined, 180),
      pointId: idi >= 0 ? values[idi] : i,
    });
  }
  return { points, format };
}

export function downsample(points: PlyPoint[], maxPoints: number): PlyPoint[] {
  if (points.length <= maxPoints) return points;
  const step = points.length / maxPoints;
  const out: PlyPoint[] = [];
  for (let i = 0; i < maxPoints; i++) {
    const point = points[Math.min(points.length - 1, Math.floor(i * step))];
    if (point) out.push(point);
  }
  return out;
}

export function encodeBinaryPly(points: PlyPoint[]): Uint8Array {
  const header = [
    "ply",
    "format binary_little_endian 1.0",
    `element vertex ${points.length}`,
    "property float x",
    "property float y",
    "property float z",
    "property uchar red",
    "property uchar green",
    "property uchar blue",
    "end_header\n",
  ].join("\n");
  const headerBuf = new TextEncoder().encode(header);
  const body = new Uint8Array(points.length * 15);
  const view = new DataView(body.buffer);
  let offset = 0;
  for (const p of points) {
    view.setFloat32(offset, p.x, true);
    view.setFloat32(offset + 4, p.y, true);
    view.setFloat32(offset + 8, p.z, true);
    body[offset + 12] = p.r;
    body[offset + 13] = p.g;
    body[offset + 14] = p.b;
    offset += 15;
  }
  const out = new Uint8Array(headerBuf.length + body.length);
  out.set(headerBuf, 0);
  out.set(body, headerBuf.length);
  return out;
}

export function encodeAsciiPly(points: PlyPoint[]): string {
  const lines = [
    "ply",
    "format ascii 1.0",
    `element vertex ${points.length}`,
    "property float x",
    "property float y",
    "property float z",
    "property uchar red",
    "property uchar green",
    "property uchar blue",
    "end_header",
  ];
  for (const p of points) {
    lines.push(`${p.x} ${p.y} ${p.z} ${p.r} ${p.g} ${p.b}`);
  }
  return `${lines.join("\n")}\n`;
}
