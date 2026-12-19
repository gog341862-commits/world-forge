import type { Part, Kind, Point } from "./building";
const mounts: [Kind, number, number, number][] = [
  ["seat", 0, 0.65, -0.65],
  ["engine", 0, 0.525, 0.9],
  ...[-1, 1].flatMap((s) =>
    [-1, 1].map(
      (t) =>
        ["wheel", s * 1.3, -0.25, t * 1.25] as [Kind, number, number, number],
    ),
  ),
];
export function attach(frame: Part, port: number, id: number): Part {
  const [type, x, y, z] = mounts[port],
    c = Math.cos(frame.rot),
    s = Math.sin(frame.rot);
  return {
    type,
    id,
    parent: frame.id,
    port,
    rot: frame.rot,
    x: frame.x + c * x + s * z,
    y: frame.y + y,
    z: frame.z + c * z - s * x,
  };
}
export function nearest(
  frame: Part,
  type: Kind,
  hit: Point,
  parts: Part[],
  id: number,
) {
  const distance = (p: Part) =>
    Math.hypot(p.x - hit.x, p.y - hit.y, p.z - hit.z);
  return mounts
    .map((_, i) => attach(frame, i, id))
    .filter(
      (p) =>
        p.type === type &&
        !parts.some((b) => b.parent === frame.id && b.port === p.port),
    )
    .sort((a, b) => distance(a) - distance(b))[0];
}
export function assembly(frame: Part, parts: Part[]) {
  const children = mounts.map((_, i) => attach(frame, i, -1));
  return children.every((p) =>
    parts.some(
      (b) => b.parent === frame.id && b.port === p.port && b.type === p.type,
    ),
  )
    ? children
    : undefined;
}
export function remove(parts: Part[], id: number) {
  return parts
    .filter((p) => p.id !== id)
    .map((p) =>
      p.parent === id ? { ...p, parent: undefined, port: undefined } : p,
    );
}
