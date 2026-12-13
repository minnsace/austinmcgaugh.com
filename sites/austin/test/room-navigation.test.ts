import assert from "node:assert/strict";
import test from "node:test";
import {
  APARTMENT_BOUNDS,
  canStand,
  clearLine,
  DOORWAYS,
  FURNITURE,
  ROOMS,
  roomAt,
  routeTo,
} from "../src/scripts/room-navigation.ts";

/** Room stances plus every hotspot focus position, in floor coordinates. */
const STANCES = {
  living: { x: 0, z: 3.65 },
  kitchen: { x: 3.25, z: 1.95 },
  hall: { x: 3.4, z: 3.35 },
  bedroom: { x: 6.95, z: 1.9 },
  bathroom: { x: 6.05, z: 4.75 },
};
const HOTSPOT_FOCI = [
  { x: -1.45, z: 0.25 }, // bible
  { x: -0.95, z: -0.5 }, // setup
  { x: -0.95, z: -0.68 }, // cross, clear of the turned chair
  { x: -0.85, z: -0.25 }, // chair
  { x: -1.2, z: 3.29 }, // Mia on her cat tree
  { x: -1.1, z: -0.35 }, // window
  ...[0.5, 1.3, 2.1].map((x) => ({ x, z: -0.8 })), // posters
  { x: 4.6, z: -0.65 }, // kitchen counter
  { x: 3.22, z: -0.75 }, // fridge screen
  { x: 7.0, z: 1.55 }, // bed
  { x: 6.15, z: 5.25 }, // bathroom mirror
];

test("apartment is 13.05 m × 9.7 m and the living room is unchanged", () => {
  assert.equal(APARTMENT_BOUNDS.maxX - APARTMENT_BOUNDS.minX, 13.05);
  assert.equal(APARTMENT_BOUNDS.maxZ - APARTMENT_BOUNDS.minZ, 9.7);
  assert.deepEqual(ROOMS.living, { minX: -2.7, maxX: 2.7, minZ: -2.4, maxZ: 4.2 });
});

test("walk around both sides and the foot of the expanded bedroom", () => {
  for (const point of [{ x: 9.5, z: -2.62 }, { x: 7.68, z: -0.64 }, { x: 9.82, z: 1.36 }]) {
    assert.equal(roomAt(point), "bedroom");
    assert.ok(canStand(point));
    assert.ok(routeTo(STANCES.living, point)?.length);
  }
});

test("the reading chair and window seat have a clear approach", () => {
  for (const p of [{ x: -1.25, z: -0.46 }, { x: 8.55, z: -2.1 }, { x: 8.7, z: 1.38 }]) {
    assert.ok(canStand(p));
    assert.ok(routeTo(STANCES.living, p)?.length);
  }
});

test("bounds, walls and furniture reject a player footprint", () => {
  assert.equal(canStand(STANCES.living), true);
  for (const b of FURNITURE)
    assert.equal(
      canStand({ x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2 }),
      false,
      JSON.stringify(b),
    );
  for (const p of [
    { x: -2.6, z: 3 }, // window wall
    { x: 0, z: 4.1 }, // front wall
    { x: 0, z: -2.3 }, // poster wall
    { x: 2.76, z: 1 }, // inside the living/kitchen wall, away from doorways
    { x: 5.0, z: 2.46 }, // inside the kitchen/hall wall
    { x: 4.0, z: 5.0 }, // outside the apartment, south of the hall
    { x: 9.25, z: 3.3 }, // beyond the end of the hall
  ])
    assert.equal(canStand(p), false, JSON.stringify(p));
});

test("every doorway is walkable through its centre and at least 0.8 m wide", () => {
  for (const d of DOORWAYS) {
    const width = d.axis === "x" ? d.maxZ - d.minZ : d.maxX - d.minX;
    assert.ok(width >= 0.8 - 1e-9, JSON.stringify(d));
    assert.equal(
      canStand({ x: (d.minX + d.maxX) / 2, z: (d.minZ + d.maxZ) / 2 }),
      true,
      JSON.stringify(d),
    );
  }
});

test("each named room stance stands in its own room", () => {
  for (const [name, p] of Object.entries(STANCES)) {
    assert.equal(canStand(p), true, name);
    assert.equal(roomAt(p), name, name);
  }
});

test("every stance and hotspot is reachable from every other without crossing furniture or walls", () => {
  const points = [...Object.values(STANCES), ...HOTSPOT_FOCI];
  for (const p of points) assert.equal(canStand(p), true, JSON.stringify(p));
  for (const a of points)
    for (const b of points) {
      const path = routeTo(a, b);
      assert.ok(path.length, JSON.stringify({ a, b }));
      let from = a;
      for (const p of path) {
        assert.equal(clearLine(from, p), true, JSON.stringify({ a, b, p }));
        from = p;
      }
      assert.deepEqual(path.at(-1), b);
    }
});

test("floor walking rejects blocked straight lines while glides route around", () => {
  const a = { x: 0.7, z: 2.6 },
    b = { x: 1.1, z: -0.15 }; // beyond the recentered table
  assert.equal(canStand({ x: 1.1, z: 0.4 }), false);
  assert.equal(clearLine(a, b), false);
  assert.ok(routeTo(a, b).length > 1);
  assert.deepEqual(routeTo(a, { x: 2.1, z: 1 }), []);
  // Living room to bathroom has to pass through two doorways.
  assert.equal(clearLine(STANCES.living, STANCES.bathroom), false);
  assert.ok(routeTo(STANCES.living, STANCES.bathroom).length >= 2);
});
