const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const seed = 18471;
export function noise(x: number, z: number) {
  let v = Math.sin(x * 127.1 + z * 311.7 + seed * 3.1) * 43758.5453;
  return v - Math.floor(v);
}
function smooth(x: number, z: number) {
  let ix = Math.floor(x),
    iz = Math.floor(z),
    fx = x - ix,
    fz = z - iz;
  fx = fx * fx * (3 - 2 * fx);
  fz = fz * fz * (3 - 2 * fz);
  return lerp(
    lerp(noise(ix, iz), noise(ix + 1, iz), fx),
    lerp(noise(ix, iz + 1), noise(ix + 1, iz + 1), fx),
    fz,
  );
}
export function height(x: number, z: number) {
  return (
    (smooth(x / 24, z / 24) - 0.5) * 7 + (smooth(x / 8, z / 8) - 0.5) * 1.5
  );
}
