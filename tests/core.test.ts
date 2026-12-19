import test from "node:test";
import assert from "node:assert/strict";
import { height, noise } from "../src/world";
import { face, snap, valid, type Part } from "../src/building";
import { attach, assembly, nearest, remove } from "../src/vehicle";
import { encode, decode } from "../src/storage";
const frame: Part = {
  id: 1,
  type: "frame",
  x: 0,
  y: 0,
  z: 0,
  rot: Math.PI / 2,
};
test("terrain seed and interpolation", () => {
  assert.equal(height(0, 0), (noise(0, 0) - 0.5) * 8.5);
  assert.ok(Math.abs(height(0, 4) + 0.14600877313831806) < 1e-8);
  assert.notEqual(height(-5, 9), height(5, 9));
});
test("rotated face contact, penetration and range", () => {
  assert.deepEqual(
    [0.25, 0.5, 1].map((s) => snap(-0.72, s)),
    [-0.75, -0.5, -1],
  );
  const p = face(
    { ...frame, type: "beam", id: 2 },
    frame,
    { x: 1, y: 0, z: 0 },
    frame,
    0.5,
  );
  assert.equal(p.x, 2.025);
  assert.ok(valid(p, [frame], frame));
  assert.ok(!valid({ ...p, x: 2 }, [frame], frame));
  assert.ok(!valid({ ...p, y: 15 }, [], frame));
});
test("rotated mounts, disconnection, saved graph", () => {
  let parts = [frame];
  for (const type of [
    "wheel",
    "wheel",
    "wheel",
    "wheel",
    "engine",
    "seat",
  ] as const) {
    assert.ok(!assembly(frame, parts));
    const p = nearest(frame, type, frame, parts, parts.length + 1)!;
    assert.ok(valid(p, parts, frame));
    parts.push(p);
  }
  assert.equal(nearest(frame, "wheel", frame, parts, 8), undefined);
  assert.equal(assembly(frame, decode(encode(parts)))?.length, 6);
  assert.ok(remove(parts, 1).every((p) => !p.parent));
  assert.ok(!assembly(frame, remove(parts, 3)));
  assert.throws(() => decode(encode([...parts, attach(frame, 0, 9)])));
});
test("legacy save and invalid data", () => {
  assert.equal(decode(JSON.stringify([{ ...frame, type: "block" }]))[0].id, 1);
  assert.throws(() => decode(encode([frame, frame])));
  assert.throws(() => decode(encode([attach(frame, 1, 2)])));
});
