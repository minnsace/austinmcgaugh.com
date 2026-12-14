/**
 * Floor-space collision for the v3 apartment, shared by keyboard walking and
 * stance glides. Metres; x runs east, z runs south, y = 0 is the floor.
 *
 * Walkable space is the union of room interiors (inset by the player radius)
 * and the open doorway frames between them. Furniture footprints are then
 * subtracted. Layout rationale: docs/room-v3/DESIGN-RESEARCH.md.
 */
export interface FloorPoint {
  x: number;
  z: number;
}
export interface FloorRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}
export interface Doorway extends FloorRect {
  /** "x": the wall runs along z, so you cross it travelling in x. */
  axis: "x" | "z";
}
export const PLAYER_RADIUS = 0.19;
export const WALL_HEIGHT = 3.3;
export const DOOR_HEIGHT = 2.3;

/** Room interiors (wall faces). Interior walls are 0.12 m thick. */
export const ROOMS = {
  living: { minX: -2.7, maxX: 2.7, minZ: -2.4, maxZ: 4.2 },
  kitchen: { minX: 2.82, maxX: 6.3, minZ: -2.4, maxZ: 2.4 },
  bedroom: { minX: 6.42, maxX: 10.35, minZ: -3.1, maxZ: 2.4 },
  hall: { minX: 2.82, maxX: 7.8, minZ: 2.52, maxZ: 4.2 },
  bathroom: { minX: 5.4, maxX: 9.3, minZ: 4.32, maxZ: 6.6 },
} satisfies Record<string, FloorRect>;
export type RoomName = keyof typeof ROOMS;

/** Open frames, spanning the full wall thickness. */
export const DOORWAYS: Doorway[] = [
  { axis: "x", minX: 2.7, maxX: 2.82, minZ: -2.2, maxZ: -0.6 }, // living ↔ kitchen
  { axis: "x", minX: 2.7, maxX: 2.82, minZ: 2.75, maxZ: 3.95 }, // living ↔ hall
  { axis: "z", minX: 3.3, maxX: 4.5, minZ: 2.4, maxZ: 2.52 }, // kitchen ↔ hall
  { axis: "z", minX: 6.7, maxX: 7.6, minZ: 2.4, maxZ: 2.52 }, // bedroom ↔ hall
  { axis: "z", minX: 5.5, maxX: 6.3, minZ: 4.2, maxZ: 4.32 }, // bathroom ↔ hall
];

/** Whole-apartment extent: 13.05 m × 9.7 m. */
export const APARTMENT_BOUNDS = {
  minX: -2.7,
  maxX: 10.35,
  minZ: -3.1,
  maxZ: 6.6,
};
/** v2 name, kept for callers that only need the living room. */
export const ROOM_BOUNDS = ROOMS.living;

// Conservative footprints include rotated chair arms, lamp bases and stools.
export const FURNITURE: FloorRect[] = [
  // Living room (v2 set, Mia's rug spot replaced by the cat tree)
  { minX: -1.85, maxX: 0.36, minZ: -2.4, maxZ: -1.62 }, // desk / PC
  { minX: -0.66, maxX: -0.06, minZ: -1.54, maxZ: -0.94 }, // desk chair (v4), turned out from the desk
  { minX: -2.52, maxX: -1.48, minZ: -1.39, maxZ: -0.337 }, // chair
  { minX: -2.56, maxX: -2.08, minZ: -0.27, maxZ: 0.203 }, // Bible table
  { minX: 1.65, maxX: 2.65, minZ: -0.35, maxZ: 2.05 }, // sofa
  { minX: 0.23, maxX: 1.21, minZ: 0.335, maxZ: 1.365 }, // coffee table
  { minX: -2.65, maxX: -2.2, minZ: 0.85, maxZ: 1.88 }, // bookshelf
  { minX: -2.5, maxX: -2.12, minZ: 0.43, maxZ: 0.81 }, // plant
  { minX: -2.66, maxX: -1.98, minZ: 2.95, maxZ: 3.63 }, // Mia's cat tree
  { minX: 2.2, maxX: 2.62, minZ: 2.18, maxZ: 2.6 }, // dumbbells (moved off the hall doorway)
  { minX: 1.5, maxX: 1.9, minZ: 2.15, maxZ: 2.55 }, // floor lamp
  { minX: -2.515, maxX: -2.125, minZ: 2.533, maxZ: 2.923 }, // food
  { minX: 1.415, maxX: 1.805, minZ: 3.693, maxZ: 4.083 }, // water
  // Kitchen
  { minX: 2.82, maxX: 3.62, minZ: -2.4, maxZ: -1.66 }, // fridge
  { minX: 3.62, maxX: 6.3, minZ: -2.4, maxZ: -1.76 }, // north counter run (sink)
  { minX: 5.66, maxX: 6.3, minZ: -1.76, maxZ: 0.7 }, // east counter (stove)
  { minX: 3.6, maxX: 4.9, minZ: 0.3, maxZ: 0.92 }, // breakfast bar
  { minX: 3.78, maxX: 4.72, minZ: 1.08, maxZ: 1.5 }, // two stools
  // Bedroom
  { minX: 8.17, maxX: 10.35, minZ: -1.55, maxZ: 0.27 }, // bed
  { minX: 9.83, maxX: 10.35, minZ: -2.01, maxZ: -1.55 }, // north nightstand
  { minX: 9.83, maxX: 10.35, minZ: 0.27, maxZ: 0.73 }, // south nightstand + lamp
  { minX: 6.42, maxX: 7.32, minZ: -3.1, maxZ: -2.5 }, // wardrobe (north wall)
  { minX: 9.89, maxX: 10.35, minZ: -3.1, maxZ: -2.64 }, // plant
  { minX: 8.03, maxX: 9.89, minZ: 1.82, maxZ: 2.36 }, // dresser
  { minX: 7.45, maxX: 9.27, minZ: -3.06, maxZ: -2.608 }, // window seat
  // Bathroom
  { minX: 7.35, maxX: 9.3, minZ: 5.8, maxZ: 6.6 }, // tub + screen
  { minX: 5.7, maxX: 6.6, minZ: 6.08, maxZ: 6.6 }, // vanity
  { minX: 8.57, maxX: 9.3, minZ: 4.42, maxZ: 5.1 }, // toilet
];

const interiors = Object.values(ROOMS);
const entries = Object.entries(ROOMS);
const insideRoom = (p: FloorPoint, r: number) =>
  interiors.some(
    (room) =>
      p.x >= room.minX + r &&
      p.x <= room.maxX - r &&
      p.z >= room.minZ + r &&
      p.z <= room.maxZ - r,
  );
const insideDoorway = (p: FloorPoint, r: number) =>
  DOORWAYS.some((d) =>
    d.axis === "x"
      ? p.x >= d.minX - r - 0.01 &&
        p.x <= d.maxX + r + 0.01 &&
        p.z >= d.minZ + r &&
        p.z <= d.maxZ - r
      : p.z >= d.minZ - r - 0.01 &&
        p.z <= d.maxZ + r + 0.01 &&
        p.x >= d.minX + r &&
        p.x <= d.maxX - r,
  );

export function roomAt(p: FloorPoint): RoomName | null {
  for (const [name, room] of entries)
    if (
      p.x >= room.minX &&
      p.x <= room.maxX &&
      p.z >= room.minZ &&
      p.z <= room.maxZ
    )
      return name as RoomName;
  return null;
}

export function canStand(p: FloorPoint): boolean {
  const r = PLAYER_RADIUS;
  if (!insideRoom(p, r) && !insideDoorway(p, r)) return false;
  return !FURNITURE.some(
    (b) =>
      p.x > b.minX - r &&
      p.x < b.maxX + r &&
      p.z > b.minZ - r &&
      p.z < b.maxZ + r,
  );
}
export function clearLine(a: FloorPoint, b: FloorPoint): boolean {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    r = PLAYER_RADIUS;
  // Clip the segment against each expanded footprint once, instead of
  // checking all furniture at every 4 cm sample. Edges remain walkable.
  for (const box of FURNITURE) {
    const x0 = box.minX - r,
      x1 = box.maxX + r;
    const z0 = box.minZ - r,
      z1 = box.maxZ + r;
    if (
      Math.max(a.x, b.x) <= x0 ||
      Math.min(a.x, b.x) >= x1 ||
      Math.max(a.z, b.z) <= z0 ||
      Math.min(a.z, b.z) >= z1
    )
      continue;
    if (!dx || !dz) return false;
    const enter = Math.max(
      ((dx > 0 ? x0 : x1) - a.x) / dx,
      ((dz > 0 ? z0 : z1) - a.z) / dz,
    );
    const exit = Math.min(
      ((dx > 0 ? x1 : x0) - a.x) / dx,
      ((dz > 0 ? z1 : z0) - a.z) / dz,
    );
    if (enter < exit) return false;
  }
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.04));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = { x: a.x + dx * t, z: a.z + dz * t };
    if (!insideRoom(p, r) && !insideDoorway(p, r)) return false;
  }
  return true;
}

/** Waypoints either side of every doorway, on its centre line. */
const doorNodes = (): FloorPoint[] =>
  DOORWAYS.flatMap((d) => {
    const cx = (d.minX + d.maxX) / 2,
      cz = (d.minZ + d.maxZ) / 2,
      off = PLAYER_RADIUS + 0.12;
    return d.axis === "x"
      ? [
          { x: d.minX - off, z: cz },
          { x: cx, z: cz },
          { x: d.maxX + off, z: cz },
        ]
      : [
          { x: cx, z: d.minZ - off },
          { x: cx, z: cz },
          { x: cx, z: d.maxZ + off },
        ];
  });
/** Inside corners of every room, so glides can turn along walls. */
const roomNodes = (): FloorPoint[] => {
  const m = PLAYER_RADIUS + 0.05;
  return Object.values(ROOMS).flatMap((r) => [
    { x: r.minX + m, z: r.minZ + m },
    { x: r.maxX - m, z: r.minZ + m },
    { x: r.minX + m, z: r.maxZ - m },
    { x: r.maxX - m, z: r.maxZ - m },
  ]);
};
let staticNodes: FloorPoint[] | null = null;
const graphNodes = () => {
  if (staticNodes) return staticNodes;
  const margin = PLAYER_RADIUS + 0.045;
  staticNodes = [
    ...doorNodes(),
    ...roomNodes(),
    ...FURNITURE.flatMap((r) => [
      { x: r.minX - margin, z: r.minZ - margin },
      { x: r.maxX + margin, z: r.minZ - margin },
      { x: r.minX - margin, z: r.maxZ + margin },
      { x: r.maxX + margin, z: r.maxZ + margin },
    ]),
  ].filter(canStand);
  return staticNodes;
};

// The fixed edges do not depend on the visitor or their destination.
// Prepare them during loading so a tap only tests the two endpoints.
let edges: Uint8Array[] | undefined;
export function prepareRoutes() {
  if (edges) return edges;
  const nodes = graphNodes();
  const table = nodes.map(() => new Uint8Array(nodes.length));
  nodes.forEach((p, i) => {
    for (let j = 0; j < i; j++)
      table[i][j] = table[j][i] = Number(clearLine(p, nodes[j]));
  });
  return (edges = table);
}

/** A small visibility graph gives glides collision-free corners and doorways. */
export function routeTo(a: FloorPoint, b: FloorPoint): FloorPoint[] {
  if (!canStand(a) || !canStand(b)) return [];
  if (clearLine(a, b)) return [b];
  const nodes = [a, b, ...graphNodes()];
  const visibility = prepareRoutes();
  const costs = nodes.map(() => Infinity),
    previous = nodes.map(() => -1),
    visited = new Set<number>();
  // Euclidean distance never overestimates the remaining walk. Avoid
  // testing sight lines to corners that cannot improve the shortest route.
  const remaining = nodes.map((p) => Math.hypot(b.x - p.x, b.z - p.z));
  costs[0] = 0;
  while (visited.size < nodes.length) {
    let best = -1;
    nodes.forEach((_, i) => {
      if (
        !visited.has(i) &&
        (best < 0 || costs[i] + remaining[i] < costs[best] + remaining[best])
      )
        best = i;
    });
    if (best < 0 || !Number.isFinite(costs[best])) break;
    if (best === 1) {
      const path: FloorPoint[] = [];
      for (let i = 1; i > 0; i = previous[i]) path.unshift(nodes[i]);
      return shortcut(a, path);
    }
    visited.add(best);
    nodes.forEach((p, i) => {
      if (visited.has(i)) return;
      const cost =
        costs[best] + Math.hypot(p.x - nodes[best].x, p.z - nodes[best].z);
      if (cost >= costs[i] || cost + remaining[i] >= costs[1]) return;
      if (
        best < 2 || i < 2
          ? !clearLine(nodes[best], p)
          : !visibility[best - 2][i - 2]
      )
        return;
      costs[i] = cost;
      previous[i] = best;
    });
  }
  return [];
}
/** Drop waypoints that a straight line can skip. */
function shortcut(a: FloorPoint, path: FloorPoint[]): FloorPoint[] {
  const out: FloorPoint[] = [];
  let from = a,
    i = 0;
  while (i < path.length) {
    let j = path.length - 1;
    while (j > i && !clearLine(from, path[j])) j--;
    out.push(path[j]);
    from = path[j];
    i = j + 1;
  }
  return out;
}
