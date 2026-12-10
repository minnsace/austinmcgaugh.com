/** Floor-space collision, shared by keyboard walking and stance glides. Metres. */
export interface FloorPoint {
  x: number;
  z: number;
}
export const PLAYER_RADIUS = 0.19;
export const ROOM_BOUNDS = { minX: -2.7, maxX: 2.7, minZ: -2.4, maxZ: 4.2 };
// Conservative footprints include rotated chair arms, lamp bases and sleeping Mia.
export const FURNITURE = [
  { minX: -1.85, maxX: 0.36, minZ: -2.4, maxZ: -1.62 }, // desk / PC
  { minX: -2.52, maxX: -1.48, minZ: -1.82, maxZ: -0.8 }, // chair
  { minX: -2.6, maxX: -2.04, minZ: -0.78, maxZ: -0.22 }, // Bible table
  { minX: 1.65, maxX: 2.65, minZ: -0.35, maxZ: 2.05 }, // sofa
  { minX: 0.25, maxX: 1.2, minZ: 0.9, maxZ: 1.9 }, // coffee table
  { minX: -2.65, maxX: -2.2, minZ: 0.85, maxZ: 1.88 }, // bookshelf
  { minX: -2.5, maxX: -2.12, minZ: 0.43, maxZ: 0.81 }, // plant
  { minX: 0.23, maxX: 0.67, minZ: 0.12, maxZ: 0.48 }, // cat
  { minX: 2.22, maxX: 2.62, minZ: 2.65, maxZ: 3.12 }, // dumbbells
  { minX: 1.5, maxX: 1.9, minZ: 2.15, maxZ: 2.55 }, // floor lamp
];
export function canStand(p: FloorPoint): boolean {
  const r = PLAYER_RADIUS;
  if (
    p.x < ROOM_BOUNDS.minX + r ||
    p.x > ROOM_BOUNDS.maxX - r ||
    p.z < ROOM_BOUNDS.minZ + r ||
    p.z > ROOM_BOUNDS.maxZ - r
  )
    return false;
  return !FURNITURE.some(
    (b) =>
      p.x > b.minX - r &&
      p.x < b.maxX + r &&
      p.z > b.minZ - r &&
      p.z < b.maxZ + r,
  );
}
export function clearLine(a: FloorPoint, b: FloorPoint): boolean {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.04);
  for (let i = 0; i <= steps; i++) {
    const t = steps ? i / steps : 0;
    if (!canStand({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }))
      return false;
  }
  return true;
}
/** A small visibility graph gives glides collision-free corners, then shortcuts them. */
export function routeTo(a: FloorPoint, b: FloorPoint): FloorPoint[] {
  if (!canStand(a) || !canStand(b)) return [];
  if (clearLine(a, b)) return [b];
  const margin = PLAYER_RADIUS + 0.045;
  const nodes = [
    a,
    b,
    ...FURNITURE.flatMap((r) => [
      { x: r.minX - margin, z: r.minZ - margin },
      { x: r.maxX + margin, z: r.minZ - margin },
      { x: r.minX - margin, z: r.maxZ + margin },
      { x: r.maxX + margin, z: r.maxZ + margin },
    ]).filter(canStand),
  ];
  const costs = nodes.map(() => Infinity),
    previous = nodes.map(() => -1),
    visited = new Set<number>();
  costs[0] = 0;
  while (visited.size < nodes.length) {
    let best = -1;
    nodes.forEach((_, i) => {
      if (!visited.has(i) && (best < 0 || costs[i] < costs[best])) best = i;
    });
    if (best < 0 || !Number.isFinite(costs[best])) break;
    if (best === 1) {
      const path: FloorPoint[] = [];
      for (let i = 1; i > 0; i = previous[i]) path.unshift(nodes[i]);
      return path;
    }
    visited.add(best);
    nodes.forEach((p, i) => {
      if (visited.has(i) || !clearLine(nodes[best], p)) return;
      const cost =
        costs[best] + Math.hypot(p.x - nodes[best].x, p.z - nodes[best].z);
      if (cost < costs[i]) {
        costs[i] = cost;
        previous[i] = best;
      }
    });
  }
  return [];
}
