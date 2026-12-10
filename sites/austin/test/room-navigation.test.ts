import assert from "node:assert/strict";
import test from "node:test";
import {
  canStand,
  clearLine,
  routeTo,
  FURNITURE,
} from "../src/scripts/room-navigation.ts";

test("bounds and furniture reject a player footprint", () => {
  assert.equal(canStand({ x: 0, z: 3.65 }), true);
  for (const b of FURNITURE)
    assert.equal(
      canStand({ x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2 }),
      false,
    );
  for (const p of [
    { x: -2.6, z: 3 },
    { x: 2.6, z: 3 },
    { x: 0, z: 4.1 },
    { x: 0, z: -2.3 },
  ])
    assert.equal(canStand(p), false);
});
test("all hotspot stances are reachable from the doorway and each other without crossing furniture", () => {
  const stances = [
    { x: 0, z: 3.65 },
    { x: -1.45, z: 0.25 },
    { x: -0.95, z: -0.5 },
    { x: -0.95, z: -1 },
    { x: -0.85, z: -0.25 },
    { x: -0.35, z: 1 },
    { x: -1.1, z: -0.35 },
    ...[0.5, 1.3, 2.1].map((x) => ({ x, z: -0.8 })),
  ];
  for (const a of stances)
    for (const b of stances) {
      const path = routeTo(a, b);
      assert.ok(path.length, JSON.stringify({ a, b }));
      let from = a;
      for (const p of path) {
        assert.equal(clearLine(from, p), true);
        from = p;
      }
      assert.deepEqual(path.at(-1), b);
    }
});
test("floor walking rejects blocked straight lines while hotspot glides route around", () => {
  const a = { x: 0.7, z: 2.6 },
    b = { x: 1.1, z: 0.4 };
  assert.equal(clearLine(a, b), false);
  assert.ok(routeTo(a, b).length > 1);
  assert.deepEqual(routeTo(a, { x: 2.1, z: 1 }), []);
});
