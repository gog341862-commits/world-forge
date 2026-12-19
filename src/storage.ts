import { sizes, type Part } from "./building";
import { attach } from "./vehicle";
export const encode = (parts: Part[]) => JSON.stringify({ version: 1, parts });
export function decode(raw: string): Part[] {
  const data = JSON.parse(raw);
  const rows = Array.isArray(data)
    ? data
    : data?.version === 1
      ? data.parts
      : null;
  if (!Array.isArray(rows)) throw Error("Unknown save");
  const parts: Part[] = [],
    ids = new Set<number>();
  for (const { type, id, x, y, z, rot = 0, parent, port } of rows) {
    if (
      !Object.hasOwn(sizes, type) ||
      !Number.isSafeInteger(id) ||
      id < 1 ||
      ids.has(id) ||
      ![x, y, z, rot].every(Number.isFinite) ||
      Math.abs(Math.sin(2 * rot)) > 1e-6
    )
      throw Error("Invalid part");
    ids.add(id);
    parts.push({ id, type, x, y, z, rot, parent, port });
  }
  const used = new Set<string>();
  for (const p of parts)
    if (p.parent !== undefined) {
      const frame = parts.find((b) => b.id === p.parent && b.type === "frame");
      const key = p.parent + "/" + p.port;
      if (
        !frame ||
        p.port === undefined ||
        !Number.isInteger(p.port) ||
        used.has(key)
      )
        throw Error("Invalid port");
      const q = attach(frame, p.port, p.id);
      if (
        q.type !== p.type ||
        q.rot !== p.rot ||
        Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) > 1e-6
      )
        throw Error("Invalid mount");
      used.add(key);
    }
  return parts;
}
