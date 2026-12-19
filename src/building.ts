export const sizes = {
  block: [1, 1, 1],
  generator: [1.5, 1.2, 1.2],
  lamp: [0.5, 1.4, 0.5],
  beam: [2, 0.25, 0.25],
  panel: [2, 0.12, 2],
  wheel: [0.4, 1.15, 1.15],
  seat: [0.8, 1, 0.8],
  engine: [1, 0.75, 1.2],
  frame: [2.2, 0.3, 3.8],
};
export type Kind = keyof typeof sizes;
export type Point = { x: number; y: number; z: number };
export type Part = Point & {
  type: Kind;
  rot: number;
  id: number;
  parent?: number;
  port?: number;
};
export function extent(p: Part) {
  const [x, y, z] = sizes[p.type];
  return Math.abs(Math.sin(p.rot)) > 0.5 ? { x: z, y, z: x } : { x, y, z };
}
export const axes = ["x", "y", "z"] as const;
export const snap = (n: number, s: number) => (s ? Math.round(n / s) * s : n);
export function face(
  p: Part,
  base: Part,
  normal: Point,
  hit: Point,
  step: number,
) {
  const side = axes.reduce((a, b) =>
    Math.abs(normal[a]) >= Math.abs(normal[b]) ? a : b,
  );
  const q = { ...p };
  for (const a of axes)
    q[a] =
      a === side
        ? base[a] +
          (Math.sign(normal[a]) * (extent(base)[a] + extent(p)[a])) / 2
        : snap(hit[a], step);
  return q;
}
export function valid(p: Part, parts: Part[], player: Point) {
  return (
    Math.hypot(p.x - player.x, p.y - player.y, p.z - player.z) <= 11 &&
    !parts.some((b) =>
      axes.every(
        (a) => Math.abs(p[a] - b[a]) + 1e-6 < (extent(p)[a] + extent(b)[a]) / 2,
      ),
    )
  );
}
