import {
  AdditiveBlending,
  BoxGeometry,
  ConeGeometry,
  TorusGeometry,
  Group,
  Mesh,
  Object3D,
  PointLight,
  RepeatWrapping,
} from "three/webgpu";
import { DOOR_HEIGHT, DOORWAYS, ROOMS, WALL_HEIGHT } from "./room-navigation";
import { BRICK_SPAN, plaster, tile, stone, rope } from "./room-surfaces";

/**
 * The v3 rooms around the v2 living room: kitchen, hall, bedroom, bathroom,
 * and Mia's cat tree on the living-room window wall. Placement follows
 * docs/room-v3/DESIGN-RESEARCH.md (command positions, stove/sink apart,
 * one mirror, clear sight lines). Coordinates are metres, x east, z south.
 *
 * Light origins match the fixtures in lamps, bed and finishes.
 */

type Mat = any;
type Painter = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
export interface Kit {
  scene: Group;
  tier: string;
  disposables: { dispose(): void }[];
  std(color: number, extra?: Record<string, unknown>): Mat;
  basic(extra: Record<string, unknown>): Mat;
  box(
    parent: Group,
    w: number,
    h: number,
    d: number,
    m: Mat,
    x: number,
    y: number,
    z: number,
  ): Mesh;
  cyl(
    parent: Group,
    rTop: number,
    rBottom: number,
    h: number,
    m: Mat,
    x: number,
    y: number,
    z: number,
    segments?: number,
  ): Mesh;
  ball(parent: Group, r: number, m: Mat, x: number, y: number, z: number): Mesh;
  plane(
    parent: Group,
    w: number,
    h: number,
    m: Mat,
    x: number,
    y: number,
    z: number,
  ): Mesh;
  canvasTexture(draw: Painter, w?: number, h?: number): any;
  register(root: Group, id: string): void;
  light(
    color: number,
    intensity: number,
    distance: number,
    x: number,
    y: number,
    z: number,
  ): PointLight;
  brickMat: Mat;
  woodMat: Mat;
  metal: Mat;
  leather: Mat;
  warmGlow: Mat;
  glowMap: any;
  rugMap: any;
  masonry: any;
  walnutMap: any;
  woodMap: any;
  /** v4 modeled sets that loaded (room-models.ts); a missing set keeps its v3 build. */
  models: Partial<Record<string, Group>>;
}

export interface ApartmentHandle {
  /** Meshes a tap may walk onto. */
  floors: Mesh[];
  /** The bedroom window opening, for the shared exterior (Stage 2). */
  bedroomWindow: { x0: number; x1: number; y0: number; y1: number; z: number };
  /** Mia's group, so her hotspot can be raycast and framed. */
  mia: Group;
  display(time: string, condition: string, warning: string): void;
  update(now: number): void;
  mountDetail(name: string, model: Group): void;
}

/** Move a loaded model's meshes whose names start with `prefix` into `group`
 *  (world transform kept), so each piece joins the group carrying its hotspot. */
function adoptFrom(
  model: Group | undefined,
  group: Group,
  prefix: string,
  noPick = false,
) {
  if (!model) return;
  const found: Mesh[] = [];
  model.traverse((o: Object3D) => {
    if ((o as Mesh).isMesh && o.name.startsWith(prefix)) found.push(o as Mesh);
  });
  for (const o of found) {
    if (noPick) o.userData.noPick = true;
    if (group.userData.hotspotId)
      o.userData.hotspotId = group.userData.hotspotId;
    group.attach(o);
  }
}

export function buildApartment(k: Kit): ApartmentHandle {
  const { scene } = k;
  const root = new Group();
  scene.add(root);
  const floors: Mesh[] = [];

  // ---- Shared surfaces -----------------------------------------------------
  // Tiling surfaces repeat at room scale, so lower tiers take smaller canvases.
  const S = k.tier === "high" ? 512 : k.tier === "quest" ? 128 : 256;
  k.masonry.wrapS = k.masonry.wrapT = RepeatWrapping;
  k.woodMap.wrapS = k.woodMap.wrapT = RepeatWrapping;
  const plasterMap = k.canvasTexture(plaster, S, S);
  plasterMap.wrapS = plasterMap.wrapT = RepeatWrapping;
  const tileMap = k.canvasTexture(tile, 1536, 1056);
  tileMap.wrapS = tileMap.wrapT = RepeatWrapping;
  const tileRough = k.canvasTexture(
    (c, w, h) => {
      tile(c, w, h);
      const px = c.getImageData(0, 0, c.canvas.width, c.canvas.height);
      // Grout lines (dark) are rough, glazed faces are glossy.
      for (let i = 0; i < px.data.length; i += 4) {
        const v = px.data[i] < 182 ? 235 : 92 + (px.data[i + 1] - 207);
        px.data[i] = px.data[i + 1] = px.data[i + 2] = v;
      }
      c.putImageData(px, 0, 0);
    },
    1536,
    1056,
  );
  tileRough.colorSpace = "";
  tileRough.wrapS = tileRough.wrapT = RepeatWrapping;
  const stoneMap = k.canvasTexture(stone, S, S);
  stoneMap.wrapS = stoneMap.wrapT = RepeatWrapping;
  const stoneRough = k.canvasTexture(
    (c, w, h) => {
      stone(c, w, h);
      const px = c.getImageData(0, 0, c.canvas.width, c.canvas.height);
      for (let i = 0; i < px.data.length; i += 4) {
        const v = 70 + Math.round(px.data[i] * 0.55);
        px.data[i] = px.data[i + 1] = px.data[i + 2] = v;
      }
      c.putImageData(px, 0, 0);
    },
    S,
    S,
  );
  stoneRough.colorSpace = "";
  stoneRough.wrapS = stoneRough.wrapT = RepeatWrapping;

  const kitchenPlaster = k.std(0xc4aca1, { map: plasterMap, roughness: 0.94 });
  const hallPlaster = k.std(0xb8b1ac, { map: plasterMap, roughness: 0.95 });
  const bedPlaster = k.std(0xb8ada9, { map: plasterMap, roughness: 0.96 });
  const tileWall = k.std(0xb6c7c3, {
    map: tileMap,
    bumpMap: tileMap,
    bumpScale: 0.003,
    roughnessMap: tileRough,
    roughness: 1,
    metalness: 0.05,
  });
  const floorTileMap = tileMap.clone();
  floorTileMap.repeat.set(3.9 / 4.8, 2.28 / 3.3);
  floorTileMap.needsUpdate = true;
  k.disposables.push(floorTileMap);
  const floorTileRough = tileRough.clone();
  floorTileRough.repeat.copy(floorTileMap.repeat);
  floorTileRough.needsUpdate = true;
  k.disposables.push(floorTileRough);
  const tileFloor = k.std(0x637079, {
    map: floorTileMap,
    roughnessMap: floorTileRough,
    roughness: 1,
  });
  const counterStone = k.std(0x6b6966, {
    map: stoneMap,
    roughnessMap: stoneRough,
    roughness: 1,
  });
  const cabinet = k.std(0x1c1f24, { roughness: 0.62 });
  const darkWood = k.std(0x805d44, { map: k.walnutMap, roughness: 0.72 });
  const steel = k.std(0x9aa0a6, { metalness: 0.78, roughness: 0.34 });
  const blackGlass = k.std(0x07090c, { metalness: 0.3, roughness: 0.12 });
  const ceramic = k.std(0xd9d6cf, { roughness: 0.32 });
  const ceiling = k.std(0x625b59, { map: plasterMap, roughness: 0.94 });

  /** Box with per-face materials and UVs scaled so brick/plaster/wood tile at world scale. */
  const wall = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    y0: number,
    y1: number,
    faces: Mat[],
  ) => {
    const w = x1 - x0,
      d = z1 - z0,
      h = y1 - y0;
    const geometry = new BoxGeometry(w, h, d);
    const { uv, position, normal } = geometry.attributes;
    // Project the actual wall, including the lintels. A doorway must never
    // restart a course. Keep different scales on opposite partition faces.
    for (let i = 0; i < uv.count; i++) {
      const mat = faces[Math.floor(i / 4)];
      const span =
        mat === k.brickMat ? BRICK_SPAN : mat === tileWall ? 4.8 : 2.3;
      const x = position.getX(i) + (x0 + x1) / 2,
        z = position.getZ(i) + (z0 + z1) / 2;
      const u = normal.getX(i) ? z : x;
      const v = normal.getY(i) ? z : position.getY(i) + (y0 + y1) / 2;
      uv.setXY(i, (u + 3.5) / span, v / WALL_HEIGHT);
    }
    k.disposables.push(geometry);
    const mesh = new Mesh(geometry, faces);
    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    root.add(mesh);
    return mesh;
  };
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z.
  const faces = (o: {
    px?: Mat;
    nx?: Mat;
    pz?: Mat;
    nz?: Mat;
    other?: Mat;
  }) => {
    const other = o.other ?? ceiling;
    return [
      o.px ?? other,
      o.nx ?? other,
      other,
      other,
      o.pz ?? other,
      o.nz ?? other,
    ];
  };
  /** A wall run along x (constant z band) with door/window gaps. */
  const runX = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    gaps: [number, number, number?, number?][],
    f: Mat[],
  ) => {
    let x = x0;
    for (const [g0, g1, sill = 0, head = DOOR_HEIGHT] of [...gaps].sort(
      (a, b) => a[0] - b[0],
    )) {
      if (g0 > x) wall(x, g0, z0, z1, 0, WALL_HEIGHT, f);
      wall(g0, g1, z0, z1, head, WALL_HEIGHT, f);
      if (sill > 0) wall(g0, g1, z0, z1, 0, sill, f);
      x = g1;
    }
    if (x < x1) wall(x, x1, z0, z1, 0, WALL_HEIGHT, f);
  };
  /** A wall run along z (constant x band) with door gaps. */
  const runZ = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    gaps: [number, number][],
    f: Mat[],
  ) => {
    let z = z0;
    for (const [g0, g1] of [...gaps].sort((a, b) => a[0] - b[0])) {
      if (g0 > z) wall(x0, x1, z, g0, 0, WALL_HEIGHT, f);
      wall(x0, x1, g0, g1, DOOR_HEIGHT, WALL_HEIGHT, f);
      z = g1;
    }
    if (z < z1) wall(x0, x1, z, z1, 0, WALL_HEIGHT, f);
  };
  const doorGap = (i: number): [number, number] => {
    const d = DOORWAYS[i];
    return d.axis === "x" ? [d.minZ, d.maxZ] : [d.minX, d.maxX];
  };

  // ---- Shell: walls, floors, ceiling ---------------------------------------
  const { kitchen, bedroom, hall } = ROOMS;
  // Living room east wall, brick on the living side: two open frames.
  runZ(
    2.7,
    2.82,
    -2.4,
    4.32,
    [doorGap(0), doorGap(1)],
    faces({ nx: k.brickMat, px: kitchenPlaster }),
  );
  // North façade: brick behind the kitchen counter run, bedroom window.
  const bedroomWindow = { x0: 8.02, x1: 9.52, y0: 0.9, y1: 2.6, z: -3.1 };
  runX(2.82, 6.3, -2.52, -2.4, [], faces({ pz: k.brickMat }));
  runX(
    6.3,
    10.47,
    -3.22,
    -3.1,
    [[bedroomWindow.x0, bedroomWindow.x1, bedroomWindow.y0, bedroomWindow.y1]],
    faces({ pz: bedPlaster }),
  );
  // Kitchen / bedroom party wall.
  runZ(6.3, 6.42, -3.1, 2.4, [], faces({ nx: kitchenPlaster, px: bedPlaster }));
  // Kitchen + bedroom south wall onto the hall.
  runX(
    2.82,
    6.42,
    2.4,
    2.52,
    [doorGap(2)],
    faces({ nz: kitchenPlaster, pz: hallPlaster }),
  );
  // Single continuous partition with separate finishes on its two faces.
  runX(
    6.42,
    10.47,
    2.4,
    2.52,
    [doorGap(3)],
    faces({ nz: bedPlaster, pz: hallPlaster }),
  );
  // Bedroom east exterior wall.
  runZ(10.35, 10.47, -3.1, 2.4, [], faces({ nx: bedPlaster }));
  // Hall end wall and the hall/bathroom wall.
  runZ(7.8, 7.92, 2.52, 4.2, [], faces({ nx: hallPlaster }));
  runX(
    2.82,
    9.42,
    4.2,
    4.32,
    [doorGap(4)],
    faces({ nz: hallPlaster, pz: tileWall }),
  );
  // Bathroom shell, tiled inside.
  runZ(5.28, 5.4, 4.32, 6.72, [], faces({ px: tileWall }));
  runZ(9.3, 9.42, 2.52, 6.72, [], faces({ nx: tileWall }));
  runX(5.28, 9.42, 6.6, 6.72, [], faces({ nz: tileWall }));

  // Floors: one wood plane through kitchen, hall and bedroom; tile in the bath.
  const woodFloor = k.plane(
    root,
    7.65,
    7.42,
    k.std(0xffffff, {
      map: k.woodMap.clone(),
      bumpMap: k.woodMap,
      bumpScale: 0.025,
      roughness: 0.67,
    }),
    6.525,
    0,
    0.61,
  );
  woodFloor.material.map.repeat.set(7.65 / 5.4, 7.42 / 6.6);
  woodFloor.material.bumpMap = woodFloor.material.map;
  woodFloor.material.map.needsUpdate = true;
  k.disposables.push(woodFloor.material.map);
  woodFloor.rotation.x = -Math.PI / 2;
  woodFloor.userData.walkableFloor = true;
  floors.push(woodFloor);
  const bathFloor = k.plane(root, 3.9, 2.28, tileFloor, 7.35, 0.002, 5.46);
  bathFloor.rotation.x = -Math.PI / 2;
  bathFloor.userData.walkableFloor = true;
  floors.push(bathFloor);
  const ceil = k.plane(root, 7.77, 9.82, ceiling, 6.585, WALL_HEIGHT, 1.81);
  ceil.rotation.x = Math.PI / 2;
  // Narrow shadow reveals at the wall/ceiling junctions.
  for (const r of [kitchen, hall, bedroom, ROOMS.bathroom]) {
    const cx = (r.minX + r.maxX) / 2,
      cz = (r.minZ + r.maxZ) / 2;
    for (const sign of [-1, 1]) {
      k.box(
        root,
        r.maxX - r.minX,
        0.048,
        0.034,
        k.metal,
        cx,
        WALL_HEIGHT - 0.023,
        cz + sign * ((r.maxZ - r.minZ) / 2 - 0.016),
      );
      k.box(
        root,
        0.035,
        0.046,
        r.maxZ - r.minZ - 0.068,
        k.metal,
        cx + sign * ((r.maxX - r.minX) / 2 - 0.016),
        WALL_HEIGHT - 0.022,
        cz,
      );
    }
  }
  // Door frames: black steel jambs make every open frame read as a doorway.
  for (const d of DOORWAYS) {
    const cx = (d.minX + d.maxX) / 2,
      cz = (d.minZ + d.maxZ) / 2;
    if (d.axis === "x") {
      for (const z of [d.minZ, d.maxZ])
        k.box(root, 0.16, DOOR_HEIGHT, 0.05, k.metal, cx, DOOR_HEIGHT / 2, z);
      k.box(
        root,
        0.16,
        0.05,
        d.maxZ - d.minZ + 0.05,
        k.metal,
        cx,
        DOOR_HEIGHT,
        cz,
      );
    } else {
      for (const x of [d.minX, d.maxX])
        k.box(root, 0.05, DOOR_HEIGHT, 0.16, k.metal, x, DOOR_HEIGHT / 2, cz);
      k.box(
        root,
        d.maxX - d.minX + 0.05,
        0.05,
        0.16,
        k.metal,
        cx,
        DOOR_HEIGHT,
        cz,
      );
    }
  }

  // Additive light pools and dark contact decals on floors and counters.
  const decal = (
    parent: Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    color: number,
    opacity: number,
    additive = true,
  ) => {
    const p = k.plane(
      parent,
      w,
      h,
      k.basic({
        map: k.glowMap,
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        ...(additive ? { blending: AdditiveBlending } : {}),
      }),
      x,
      y,
      z,
    );
    p.rotation.x = -Math.PI / 2;
    return p;
  };

  // ---- Kitchen ---------------------------------------------------------------
  const kitchenGroup = new Group();
  root.add(kitchenGroup);
  // v4: the modeled kitchen arrives as one baked atlas split into kitchen_fridge,
  // kitchen_counter, kitchen_stove and kitchen_bar, plus small unbaked hooks; each
  // piece moves into the group that carries its hotspot. Without it, the v3
  // primitives below build instead. Herbs, pendants, the fridge screen and the
  // glow decals stay code-side either way.
  // The shell owns the targets, including the fridge display and mirror.
  // When a split model arrives, attach its pieces to those same targets.
  const parts = new Map<Group, Array<(loaded: Group) => void>>();
  function bind(model: Group, group: Group, prefix: string, noPick = false) {
    if (!parts.has(model)) parts.set(model, []);
    parts
      .get(model)!
      .push((loaded) => adoptFrom(loaded, group, prefix, noPick));
  }
  const kitchenModel = k.models.kitchen;
  const adopt = (group: Group, prefix: string, noPick = false) =>
    bind(kitchenModel, group, prefix, noPick);
  // Fridge at the west end of the north run, beside the wide doorway.
  const fridgeGroup = new Group();
  root.add(fridgeGroup);
  if (!kitchenModel) {
    // v3 fridge body, door line and handles
    k.box(fridgeGroup, 0.74, 1.95, 0.68, steel, 3.23, 0.975, -2.04);
    k.box(fridgeGroup, 0.72, 0.012, 0.01, blackGlass, 3.23, 1.24, -1.699);
    for (const [y, hh] of [
      [1.6, 0.5],
      [0.78, 0.6],
    ] as const)
      k.box(fridgeGroup, 0.025, hh, 0.04, k.metal, 2.93, y, -1.68);
  }
  const fridgeScreenMap = k.canvasTexture(
    (c, w, h) => {
      c.fillStyle = "#06121a";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#3fd7e8";
      c.lineWidth = 3;
      c.strokeRect(6, 6, w - 12, h - 12);
      c.fillStyle = "#bff6ff";
      c.font = "600 30px system-ui, sans-serif";

      c.font = "15px system-ui, sans-serif";
      c.fillStyle = "#7fe3f0";

      c.fillStyle = "#ffd59a";
      c.fillText("NOTES", 18, 108);
      c.fillStyle = "#d6eef2";
      for (const [i, line] of [
        "milk, coffee",
        "Mia: vet Tue",
        "ship the build",
      ].entries())
        c.fillText("· " + line, 18, 134 + i * 24);
      c.fillStyle = "#3fd7e8";
      c.fillRect(18, h - 34, (w - 36) * 0.62, 8);
      c.fillStyle = "#16343d";
      c.fillRect(18 + (w - 36) * 0.62, h - 34, (w - 36) * 0.38, 8);
    },
    200,
    260,
  );
  k.plane(
    fridgeGroup,
    0.24,
    0.31,
    k.basic({ map: fridgeScreenMap, color: 0xd8f6ff }),
    3.28,
    1.45,
    -1.698,
  );
  adopt(fridgeGroup, "kitchen_fridge");
  k.register(fridgeGroup, "fridge");

  const counterGroup = new Group();
  root.add(counterGroup);
  if (!kitchenModel) {
    // v3 north run, sink, tap, mug, kettle, board
    // North run: base cabinets, stone top, sink, wall cabinets, LED strip.
    k.box(counterGroup, 2.66, 0.84, 0.6, cabinet, 4.96, 0.47, -2.1);
    k.box(counterGroup, 2.66, 0.08, 0.56, k.std(0x0c0d10), 4.96, 0.04, -2.13);
    for (let i = 0; i < 4; i++) {
      const x = 3.95 + i * 0.66;
      k.box(
        counterGroup,
        0.006,
        0.72,
        0.01,
        k.std(0x0b0c0f),
        x + 0.33,
        0.5,
        -1.795,
      );
      k.box(counterGroup, 0.22, 0.018, 0.025, steel, x, 0.8, -1.785);
    }
    k.box(counterGroup, 2.68, 0.04, 0.64, counterStone, 4.96, 0.9, -2.08);
    // Sink: brushed steel basin set into the stone, tap and a mug beside it.
    k.box(
      counterGroup,
      0.56,
      0.006,
      0.4,
      k.std(0x2a2f35, { metalness: 0.8, roughness: 0.3 }),
      4.45,
      0.922,
      -2.06,
    );
    k.box(
      counterGroup,
      0.5,
      0.006,
      0.34,
      k.std(0x0d1013, { metalness: 0.6, roughness: 0.2 }),
      4.45,
      0.925,
      -2.06,
    );
    k.cyl(counterGroup, 0.016, 0.02, 0.32, steel, 4.45, 1.08, -2.3);
    const spout = k.cyl(
      counterGroup,
      0.012,
      0.012,
      0.2,
      steel,
      4.45,
      1.23,
      -2.21,
    );
    spout.rotation.x = Math.PI / 2;
    const mugMat = k.std(0xc9bda6, { roughness: 0.45 });
    k.cyl(counterGroup, 0.04, 0.036, 0.09, mugMat, 4.86, 0.965, -1.94);
    k.cyl(
      counterGroup,
      0.033,
      0.033,
      0.002,
      k.std(0x24110b),
      4.86,
      1.009,
      -1.94,
    );
    const mugHandleGeo = new TorusGeometry(0.026, 0.006, 6, 12);
    k.disposables.push(mugHandleGeo);
    const mugHandle = new Mesh(mugHandleGeo, mugMat);
    mugHandle.position.set(4.905, 0.965, -1.94);
    counterGroup.add(mugHandle);
    // Kettle in the corner, cutting board and herbs (wood element) at the west end.
    k.cyl(counterGroup, 0.065, 0.085, 0.19, steel, 5.95, 1.015, -2.12);
    k.ball(counterGroup, 0.018, k.metal, 5.95, 1.12, -2.12);
    const kettleSpout = k.cyl(
      counterGroup,
      0.012,
      0.022,
      0.12,
      steel,
      5.88,
      1.05,
      -2.04,
    );
    kettleSpout.rotation.x = 0.9;
    const kettleHandleGeo = new TorusGeometry(0.06, 0.01, 6, 14, Math.PI);
    k.disposables.push(kettleHandleGeo);
    const kettleHandle = new Mesh(kettleHandleGeo, k.metal);
    kettleHandle.position.set(5.95, 1.11, -2.12);
    counterGroup.add(kettleHandle);
    const board = k.box(
      counterGroup,
      0.42,
      0.022,
      0.28,
      darkWood,
      5.15,
      0.931,
      -2.05,
    );
    board.rotation.y = 0.12;
  }
  const terracotta = k.std(0x9b5d3b, { roughness: 0.85 });
  const herb = k.std(0x4f7a3c);
  for (const [i, x] of (k.models.plants ? [] : [3.82, 3.98, 4.12]).entries()) {
    k.cyl(counterGroup, 0.05, 0.04, 0.09, terracotta, x, 0.965, -2.22);
    for (let j = 0; j < 4; j++) {
      const leaf = k.ball(
        counterGroup,
        0.03,
        herb,
        x + Math.cos(j * 1.7 + i) * 0.03,
        1.04 + j * 0.012,
        -2.22 + Math.sin(j * 1.7 + i) * 0.03,
      );
      leaf.scale.set(0.7, 1.2, 0.7);
    }
  }
  if (!kitchenModel) {
    // v3 wall cabinets and strip
    // Wall cabinets and under-cabinet light strip (emissive task light).
    k.box(counterGroup, 2.66, 0.72, 0.34, cabinet, 4.96, 1.83, -2.23);
    for (let i = 0; i < 4; i++)
      k.box(
        counterGroup,
        0.2,
        0.016,
        0.02,
        steel,
        3.95 + i * 0.66,
        1.52,
        -2.055,
      );
    const strip = k.box(
      counterGroup,
      2.6,
      0.012,
      0.03,
      k.basic({ color: 0xffd6a0 }),
      4.96,
      1.462,
      -2.1,
    );
    strip.userData.noPick = true;
  }
  adopt(counterGroup, "kitchen_counter");
  adopt(counterGroup, "kitchen_strip", true);
  k.register(counterGroup, "counter");
  // Recess the source beneath the carcass, 25 mm out from the plinth.
  const kick = k.basic({ color: 0xffcf99 });
  k.box(root, 2.06, 0.006, 0.014, kick, 4.69, 0.096, -1.875);
  k.box(root, 0.014, 0.006, 2.38, kick, 5.775, 0.096, -0.53);
  decal(root, 4.69, 0.015, -1.76, 2.65, 0.58, 0xffb568, 0.095);
  decal(root, 5.68, 0.015, -0.53, 0.58, 2.7, 0xffb568, 0.085);
  if (!kitchenModel) {
    // v3 east run, hob, oven, towel, hood
    // East run: stove in command position (cook faces both kitchen openings).
    k.box(kitchenGroup, 0.6, 0.84, 2.46, cabinet, 6.0, 0.47, -0.53);
    k.box(kitchenGroup, 0.56, 0.08, 2.46, k.std(0x0c0d10), 6.03, 0.04, -0.53);
    k.box(kitchenGroup, 0.64, 0.04, 2.48, counterStone, 5.98, 0.9, -0.53);
    k.box(kitchenGroup, 0.6, 0.012, 0.62, blackGlass, 5.98, 0.926, -0.45);
    const burnerGeo = new TorusGeometry(0.075, 0.006, 6, 24);
    k.disposables.push(burnerGeo);
    const burnerOff = k.std(0x2a2d33, { metalness: 0.5, roughness: 0.4 });
    const burnerOn = k.std(0x3a120c, {
      emissive: 0xff4a1c,
      emissiveIntensity: 0.9,
    });
    for (const [dx, dz, on] of [
      [-0.14, -0.17, false],
      [0.14, -0.17, false],
      [-0.14, 0.15, true],
      [0.14, 0.15, false],
    ] as const) {
      const ring = new Mesh(burnerGeo, on ? burnerOn : burnerOff);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(5.98 + dx, 0.934, -0.45 + dz);
      kitchenGroup.add(ring);
    }
    k.box(kitchenGroup, 0.012, 0.5, 0.58, blackGlass, 5.694, 0.46, -0.45);
    const ovenBar = k.cyl(
      kitchenGroup,
      0.012,
      0.012,
      0.5,
      steel,
      5.67,
      0.74,
      -0.45,
    );
    ovenBar.rotation.x = Math.PI / 2;
    // Dish towel over the oven bar (earth tone, textile contrast).
    k.box(
      kitchenGroup,
      0.012,
      0.26,
      0.18,
      k.std(0x8a5a3a, { roughness: 1 }),
      5.662,
      0.62,
      -0.32,
    );
    // Hood and steel flue over the stove.
    k.box(kitchenGroup, 0.5, 0.14, 0.7, steel, 6.05, 1.95, -0.45);
    k.box(kitchenGroup, 0.28, 1.25, 0.3, steel, 6.16, 2.67, -0.45);
    k.box(
      kitchenGroup,
      0.4,
      0.008,
      0.6,
      k.basic({ color: 0xffe1b8 }),
      6.04,
      1.876,
      -0.45,
    );
  }
  decal(kitchenGroup, 5.98, 0.932, -0.45, 0.9, 0.9, 0xffc07a, 0.2);
  const stoveWash = k.plane(
    kitchenGroup,
    1.4,
    1.4,
    k.basic({
      map: k.glowMap,
      color: 0xffa95a,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
    6.29,
    1.45,
    -0.45,
  );
  if (!kitchenModel) {
    // v3 open shelf
    // Open shelf on the east wall north of the hood: jars and plates.
    k.box(kitchenGroup, 0.24, 0.03, 0.9, darkWood, 6.18, 1.62, -1.45);
    for (const [i, z] of [-1.78, -1.62, -1.46].entries()) {
      k.cyl(
        kitchenGroup,
        0.045,
        0.045,
        0.14 + i * 0.03,
        k.std(0x9fb3b0, {
          transparent: true,
          opacity: 0.55,
          roughness: 0.1,
        }),
        6.18,
        1.71 + i * 0.015,
        z,
      );
      k.cyl(
        kitchenGroup,
        0.047,
        0.047,
        0.02,
        darkWood,
        6.18,
        1.79 + i * 0.03,
        z,
      );
    }
    for (const z of [-1.2, -1.14]) {
      const plate = k.cyl(
        kitchenGroup,
        0.13,
        0.13,
        0.015,
        ceramic,
        6.24,
        1.76,
        z,
        24,
      );
      plate.rotation.z = Math.PI / 2 - 0.12;
    }
  }
  stoveWash.rotation.y = -Math.PI / 2;
  adopt(kitchenGroup, "kitchen_stove");
  adopt(kitchenGroup, "hob_ring", true);
  adopt(kitchenGroup, "hood_light", true);
  adopt(kitchenGroup, "jar_glass", true);
  // Breakfast counter, two stools, two pendants.
  const barGroup = new Group();
  root.add(barGroup);
  if (!kitchenModel) {
    // v3 counter, stools, fruit bowl
    k.box(barGroup, 1.2, 0.98, 0.3, darkWood, 4.25, 0.49, 0.46);
    k.box(barGroup, 1.3, 0.05, 0.62, counterStone, 4.25, 1.005, 0.61);
    for (const x of [3.97, 4.53]) {
      k.cyl(barGroup, 0.17, 0.17, 0.055, k.leather, x, 0.75, 1.29);
      k.cyl(barGroup, 0.022, 0.03, 0.72, k.metal, x, 0.37, 1.29);
      k.cyl(barGroup, 0.15, 0.17, 0.02, k.metal, x, 0.01, 1.29);
      const footrest = new Mesh(new TorusGeometry(0.13, 0.008, 6, 20), k.metal);
      k.disposables.push(footrest.geometry);
      footrest.rotation.x = Math.PI / 2;
      footrest.position.set(x, 0.3, 1.29);
      barGroup.add(footrest);
    }
    // Fruit bowl: wood bowl, a few fruits.
    k.cyl(barGroup, 0.13, 0.075, 0.07, darkWood, 4.62, 1.065, 0.6);
    for (const [dx, dz, c] of [
      [-0.04, 0.02, 0xd9822b],
      [0.05, -0.03, 0x9b2a22],
      [0.0, -0.05, 0x7a9a3a],
      [0.03, 0.06, 0xd9822b],
    ] as const)
      k.ball(
        barGroup,
        0.042,
        k.std(c, { roughness: 0.5 }),
        4.62 + dx,
        1.12,
        0.6 + dz,
      );
  }
  const shade = new ConeGeometry(0.16, 0.2, 20, 1, true);
  k.disposables.push(shade);
  // Pendants: the v4 lamps set (room.ts) when it loaded, else v3.
  for (const x of k.models.lamps ? [] : [3.97, 4.53]) {
    k.cyl(barGroup, 0.006, 0.006, 1.2, k.metal, x, 2.7, 0.61);
    const s = new Mesh(
      shade,
      k.std(0x14171b, { metalness: 0.7, roughness: 0.35, side: 2 }),
    );
    s.position.set(x, 2.02, 0.61);
    barGroup.add(s);
    const bulb = k.ball(barGroup, 0.055, k.warmGlow, x, 1.92, 0.61);
    bulb.scale.y = 1.3;
  }
  adopt(barGroup, "kitchen_bar");
  decal(barGroup, 4.25, 1.032, 0.61, 1.5, 0.9, 0xffb867, 0.3);
  decal(root, 4.25, 0.012, 0.9, 2.6, 2.4, 0xffa95a, 0.12);
  for (const x of [3.97, 4.53]) k.light(0xffbf81, 4.6, 3.8, x, 1.99, 0.61);
  k.light(0xffdba0, 1.17, 2.42, 4.95, 1.323, -2.081);
  for (const x of [3.47, 5.27, 7.05])
    k.light(0xffdaa4, 7.4, 4.13, x, 2.737, 3.36);
  k.light(0xffcd8c, 4.15, 3.08, 0.55, 2.389, 3.726);
  k.light(0xffbd75, 0.74, 1.57, 7.536, 2.064, 3.36);
  // A runner in front of the sink run.
  const rugTop = k.models.rugs ? 0.013 : 0.006; // v4 rug bodies lift the pattern planes
  const runner = k.plane(
    root,
    2.0,
    0.7,
    k.std(0x6a4a58, { map: k.rugMap }),
    4.9,
    rugTop,
    -1.3,
  );
  runner.rotation.x = -Math.PI / 2;
  runner.userData.walkableFloor = true;
  floors.push(runner);

  // ---- Hall -----------------------------------------------------------------
  const hallRunner = k.plane(
    root,
    4.4,
    0.78,
    k.std(0xe1b996, { map: k.rugMap }),
    5.25,
    rugTop,
    3.36,
  );
  hallRunner.rotation.x = -Math.PI / 2;
  hallRunner.userData.walkableFloor = true;
  floors.push(hallRunner);
  // Focal print and sconce on the hall end wall.
  const hallPrintMap = k.canvasTexture(printPainter(3), 256, 320);
  if (!k.models.frames)
    k.box(root, 0.03, 0.74, 0.58, k.std(0x2a2018), 7.785, 1.55, 3.36);
  const hallPrint = k.plane(
    root,
    0.5,
    0.66,
    k.std(0xffffff, { map: hallPrintMap }),
    7.768,
    1.55,
    3.36,
  );
  hallPrint.rotation.y = -Math.PI / 2;
  k.box(root, 0.06, 0.05, 0.22, k.metal, 7.77, 2.12, 3.36);
  k.box(
    root,
    0.02,
    0.025,
    0.18,
    k.basic({ color: 0xffd9a8 }),
    7.745,
    2.1,
    3.36,
  );
  const sconceWash = k.plane(
    root,
    1.2,
    1.2,
    k.basic({
      map: k.glowMap,
      color: 0xffa95a,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
    7.77,
    1.9,
    3.36,
  );
  sconceWash.rotation.y = -Math.PI / 2;
  decal(root, 7.2, 0.016, 3.36, 1.6, 1.4, 0xffa95a, 0.12);
  decal(root, 3.4, 0.012, 3.36, 1.4, 1.4, 0xffa95a, 0.06);

  // ---- Bedroom: lamplight only ----------------------------------------------
  const bedGroup = new Group();
  root.add(bedGroup);
  bedGroup.position.set(1.05, 0, -0.35);
  // v4: the modeled bed set (frame, bedding, nightstands, lamp); v3 build otherwise.
  if (k.models.bed) bedGroup.add(k.models.bed);
  else {
    const bedFrame = darkWood;
    // Headboard on the solid east wall: command position, door seen diagonally.
    const headboard = k.box(
      bedGroup,
      0.08,
      1.05,
      1.86,
      k.std(0x2f2522, { map: k.woodMap, roughness: 0.6 }),
      9.25,
      0.62,
      -0.29,
    );
    headboard.userData.headboard = true;
    k.box(bedGroup, 2.02, 0.2, 1.76, bedFrame, 8.2, 0.2, -0.29);
    for (const [x, z] of [
      [7.24, -1.1],
      [7.24, 0.52],
      [9.16, -1.1],
      [9.16, 0.52],
    ] as const)
      k.box(bedGroup, 0.07, 0.1, 0.07, bedFrame, x, 0.05, z);
    const bedding = k.std(0x1d2531, { roughness: 1 });
    bedding.userData.upholstery = true;
    k.box(
      bedGroup,
      1.96,
      0.2,
      1.62,
      k.std(0x2c3138, { roughness: 1 }),
      8.2,
      0.4,
      -0.29,
    );
    k.box(bedGroup, 1.46, 0.09, 1.7, bedding, 7.95, 0.52, -0.29);
    const pillowMat = k.std(0x565c66, { roughness: 1 });
    pillowMat.userData.upholstery = true;
    for (const z of [-0.66, 0.08]) {
      const pillow = k.box(
        bedGroup,
        0.36,
        0.13,
        0.62,
        pillowMat,
        8.92,
        0.58,
        z,
      );
      pillow.rotation.z = 0.16;
    }
    // Folded throw across the foot (warm earth tone against the dark bedding).
    const throwMat = k.std(0x5e2e1c, { roughness: 1 });
    throwMat.userData.upholstery = true;
    k.box(bedGroup, 0.42, 0.06, 1.72, throwMat, 7.55, 0.6, -0.29);
    // Nightstands; one warm lamp on the door side.
    for (const z of [-1.43, 0.85]) {
      k.box(bedGroup, 0.44, 0.52, 0.42, darkWood, 9.03, 0.26, z);
      k.box(bedGroup, 0.006, 0.006, 0.36, k.std(0x0d0a08), 8.808, 0.4, z);
      k.box(bedGroup, 0.012, 0.02, 0.08, steel, 8.805, 0.36, z);
    }
    k.box(bedGroup, 0.22, 0.04, 0.16, k.std(0x2e4a6e), 9.02, 0.54, -1.43);
    k.cyl(
      bedGroup,
      0.06,
      0.08,
      0.2,
      k.std(0xb07a4f, { roughness: 0.4 }),
      9.05,
      0.62,
      0.85,
    );
    k.cyl(
      bedGroup,
      0.1,
      0.15,
      0.2,
      k.std(0xffd09a, {
        emissive: 0xffa24c,
        emissiveIntensity: 0.95,
        roughness: 0.9,
      }),
      9.05,
      0.82,
      0.85,
    );
  }
  k.register(bedGroup, "bed");
  k.light(0xffad65, 3.14, 3.25, 10.1, 0.92, 0.5);
  k.light(0xffcc98, 8.1, 4.7, 8.385, 2.95, 1.32);
  k.light(0xffdeac, 1.46, 2.45, 6.715, 1.53, 0.839);
  k.light(0xffc88a, 1.83, 2.48, 10.026, 2.65, -0.64);
  k.light(0x9ec5ff, 5.21, 3.83, 8.37, 1.9, -2.42).userData.glazing = true;
  decal(root, 9.75, 0.015, 0.25, 2.2, 2.0, 0xff9a48, 0.16);
  // Wardrobe on the north wall beside the window.
  // v4: the modeled walnut wardrobe (plinth, shadow-gap doors, pulls); v3 otherwise.
  if (k.models.wardrobe) {
    k.models.wardrobe.position.z -= 0.7;
    root.add(k.models.wardrobe);
  } else {
    const wardrobeMat = k.std(0x3a2a1e, { map: k.woodMap, roughness: 0.7 });
    k.box(root, 0.88, 2.1, 0.58, wardrobeMat, 6.87, 1.05, -2.8);
    k.box(root, 0.006, 1.96, 0.01, k.std(0x0d0a08), 6.87, 1.08, -2.505);
    for (const x of [6.82, 6.92])
      k.box(root, 0.018, 0.22, 0.025, steel, x, 1.1, -2.495);
  }
  // Rug under the foot of the bed.
  const bedRug = k.plane(
    root,
    2.6,
    1.9,
    k.std(0xaca2bf, { map: k.rugMap }),
    8.8,
    rugTop,
    -0.64,
  );
  bedRug.rotation.x = -Math.PI / 2;
  bedRug.userData.walkableFloor = true;
  floors.push(bedRug);
  // Framed print above the bed.
  const bedPrintMap = k.canvasTexture(printPainter(1), 384, 256);
  if (!k.models.frames)
    k.box(root, 0.03, 0.62, 0.92, k.std(0x1a1512), 10.335, 1.72, -0.64);
  const bedPrint = k.plane(
    root,
    0.84,
    0.54,
    k.std(0xffffff, { map: bedPrintMap }),
    10.287,
    1.72,
    -0.64,
  );
  bedPrint.rotation.y = -Math.PI / 2;
  // Plant in the window corner.
  if (!k.models.plants)
    k.cyl(root, 0.15, 0.12, 0.32, terracotta, 10.12, 0.16, -2.87);
  const leaf = k.std(0x41663a);
  for (let i = 0; i < (k.models.plants ? 0 : 16); i++) {
    const a = i * 2.39,
      y = 0.45 + (i % 6) * 0.1;
    const l = k.ball(
      root,
      0.085,
      leaf,
      10.12 + Math.cos(a) * 0.17,
      y,
      -2.87 + Math.sin(a) * 0.17,
    );
    l.scale.set(0.35, 1.6, 0.6);
    l.rotation.z = a;
  }
  // Window: steel frame and wood sill; the glass and exterior come from Stage 2.
  const bw = bedroomWindow;
  for (const x of [bw.x0, (bw.x0 + bw.x1) / 2, bw.x1])
    k.box(
      root,
      0.05,
      bw.y1 - bw.y0,
      0.07,
      k.metal,
      x,
      (bw.y0 + bw.y1) / 2,
      bw.z - 0.02,
    );
  for (const y of [bw.y0, bw.y1])
    k.box(
      root,
      bw.x1 - bw.x0 + 0.05,
      0.05,
      0.07,
      k.metal,
      (bw.x0 + bw.x1) / 2,
      y,
      bw.z - 0.02,
    );
  k.box(
    root,
    bw.x1 - bw.x0 + 0.16,
    0.04,
    0.2,
    darkWood,
    (bw.x0 + bw.x1) / 2,
    bw.y0 - 0.02,
    bw.z + 0.08,
  );
  decal(root, 8.77, 0.012, -2.4, 2.4, 1.8, 0x4ab1ed, 0.16);
  const windowWash = k.plane(
    root,
    2.2,
    2.2,
    k.basic({
      map: k.glowMap,
      color: 0x4a8fd0,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
    6.44,
    1.3,
    -1.2,
  );
  windowWash.rotation.y = Math.PI / 2;

  // ---- Bathroom --------------------------------------------------------------
  // v4: the modeled bath set (vanity, tub with tiled apron, screen, toilet, towel
  // rail, mat) as bath_main, the mirror frame as bath_mirror, and the screen glass
  // hook. The water plane, mirror glass and UI overlay, LED strips and the plant
  // stay code-side; the v3 primitives build only if the model could not load.
  const bathModel = k.models.bath;
  // Tub along the south wall's east end, glass screen at the shower end.
  const tubX = 8.33,
    tubZ = 6.21;
  if (!bathModel) {
    // v3 tub shell
    k.box(root, 1.86, 0.54, 0.06, ceramic, tubX, 0.27, 5.86);
    k.box(root, 1.86, 0.54, 0.06, ceramic, tubX, 0.27, 6.56);
    k.box(root, 0.06, 0.54, 0.76, ceramic, 7.43, 0.27, tubZ);
    k.box(root, 0.06, 0.54, 0.76, ceramic, 9.23, 0.27, tubZ);
    k.box(root, 1.74, 0.36, 0.64, ceramic, tubX, 0.18, tubZ);
  }
  const water = k.plane(
    root,
    1.74,
    0.64,
    k.std(0x2a4a58, { roughness: 0.05, metalness: 0.2, emissive: 0x06161c }),
    tubX,
    0.43,
    tubZ,
  );
  water.rotation.x = -Math.PI / 2;
  if (!bathModel) {
    // v3 screen and shower
    const screen = k.plane(
      root,
      0.86,
      1.42,
      k.std(0xbfe8ff, {
        transparent: true,
        opacity: 0.16,
        roughness: 0.04,
        metalness: 0.1,
        depthWrite: false,
      }),
      8.8,
      1.25,
      5.85,
    );
    screen.userData.noPick = true;
    k.box(root, 0.88, 0.02, 0.02, steel, 8.8, 1.96, 5.85);
    k.box(root, 0.02, 1.42, 0.02, steel, 8.37, 1.25, 5.85);
    k.cyl(root, 0.012, 0.012, 0.36, steel, 9.24, 1.9, 6.2).rotation.x =
      Math.PI / 2;
    k.cyl(root, 0.07, 0.05, 0.03, steel, 9.24, 2.05, 6.05);
  }
  if (!bathModel) {
    // v3 mat, towel, toilet, vanity
    // Wood bath mat (wood balancing water) and a towel rail on the hall wall.
    for (let i = 0; i < 6; i++)
      k.box(root, 0.6, 0.02, 0.05, darkWood, 7.95, 0.012, 5.48 + i * 0.075);
    const rail = k.cyl(root, 0.012, 0.012, 0.66, steel, 8.0, 1.15, 4.37);
    rail.rotation.z = Math.PI / 2;
    const towel = k.std(0x9a7458, { roughness: 1 });
    k.box(root, 0.5, 0.56, 0.03, towel, 8.0, 0.88, 4.4);
    k.box(root, 0.5, 0.18, 0.03, towel, 8.0, 1.07, 4.36);
    // Toilet on the far east wall, out of the door's line of sight.
    k.box(root, 0.2, 0.38, 0.46, ceramic, 9.19, 0.6, 4.76);
    k.cyl(root, 0.2, 0.16, 0.4, ceramic, 8.92, 0.2, 4.76);
    k.cyl(root, 0.21, 0.21, 0.025, ceramic, 8.92, 0.415, 4.76);
    // Vanity: wood cabinet, stone top, ceramic basin.
    k.box(root, 0.86, 0.7, 0.48, darkWood, 6.15, 0.47, 6.34);
    k.box(root, 0.9, 0.035, 0.52, counterStone, 6.15, 0.84, 6.33);
    k.cyl(root, 0.2, 0.15, 0.1, ceramic, 6.15, 0.9, 6.3);
    k.cyl(
      root,
      0.17,
      0.17,
      0.004,
      k.std(0x0d1013, { roughness: 0.2 }),
      6.15,
      0.952,
      6.3,
    );
    k.cyl(root, 0.012, 0.016, 0.22, steel, 6.15, 0.97, 6.52);
    // Two items on the vanity, kept clear otherwise.
    k.cyl(
      root,
      0.03,
      0.03,
      0.16,
      k.std(0x2f5a52, { roughness: 0.3 }),
      6.48,
      0.94,
      6.45,
    );
    k.cyl(root, 0.035, 0.035, 0.08, k.std(0xcfc7b8), 5.84, 0.9, 6.46);
  }
  // Plant on the floor by the vanity.
  if (!k.models.plants)
    k.cyl(root, 0.11, 0.09, 0.24, terracotta, 5.58, 0.12, 6.42);
  for (let i = 0; i < (k.models.plants ? 0 : 10); i++) {
    const a = i * 2.39;
    const l = k.ball(
      root,
      0.06,
      leaf,
      5.58 + Math.cos(a) * 0.1,
      0.34 + (i % 4) * 0.07,
      6.42 + Math.sin(a) * 0.1,
    );
    l.scale.set(0.35, 1.6, 0.6);
    l.rotation.z = a;
  }
  // The mirror: the apartment's one mirror, with a glowing UI overlay.
  const mirrorGroup = new Group();
  root.add(mirrorGroup);
  if (!bathModel)
    k.box(mirrorGroup, 0.78, 0.96, 0.025, k.metal, 6.15, 1.62, 6.588);
  bind(bathModel, mirrorGroup, "bath_mirror");
  k.plane(
    mirrorGroup,
    0.72,
    0.9,
    // Satin cover glass. Keep the reflected vanity bar off the numerals.
    k.std(0x0b1116, { metalness: 0.31, roughness: 0.61 }),
    6.15,
    1.62,
    6.574,
  ).rotation.y = Math.PI;
  const mirrorUi = k.canvasTexture(mirrorPainter, 512, 640); // capped per tier
  const ui = k.plane(
    mirrorGroup,
    0.72,
    0.9,
    k.basic({
      map: mirrorUi,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
    6.15,
    1.62,
    6.571,
  );
  ui.rotation.y = Math.PI;
  ui.userData.noPick = true;
  k.register(mirrorGroup, "mirror");
  bind(bathModel, root, "bath_main");
  bind(bathModel, root, "bath_glass", true);
  // Cyan LED strips: under the mirror and along the ceiling cove.
  const cyan = k.basic({ color: 0x46e6ff });
  k.box(root, 0.7, 0.01, 0.015, cyan, 6.15, 1.155, 6.585);
  k.box(root, 3.85, 0.02, 0.02, cyan, 7.35, 3.22, 6.585);
  // Under-vanity strip: below the wall-hung v4 cabinet, or at the v3 plinth.
  k.box(root, 0.86, 0.012, 0.012, cyan, 6.15, bathModel ? 0.41 : 0.11, 6.1);
  const cove = k.plane(
    root,
    3.9,
    0.7,
    k.basic({
      map: k.glowMap,
      color: 0x46e6ff,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
    7.35,
    3.0,
    6.59,
  );
  cove.rotation.y = Math.PI;
  decal(root, 6.15, 0.012, 5.9, 1.4, 0.8, 0x46e6ff, 0.12);
  k.light(0xffe4c6, 4.57, 3.46, 6.15, 2.169, 6.034);
  k.light(0xfff0df, 10.64, 4.32, 8.25, 2.79, 5.47);

  // ---- Mia's cat tree (living room, by the window wall) ----------------------
  const tree = new Group();
  tree.position.set(-2.32, 0, 3.29);
  root.add(tree);
  // v4: the modeled tree (sisal posts, cubby, platforms, fleece bed on a perch
  // raised to 1.50 m); the v3 build if it could not load.
  if (k.models.cattree) root.add(k.models.cattree);
  else {
    const sisalMap = k.canvasTexture(rope, 128, 256);
    sisalMap.wrapS = sisalMap.wrapT = RepeatWrapping;
    sisalMap.repeat.set(1, 6);
    const sisal = k.std(0xc7a978, { map: sisalMap, roughness: 1 });
    const treeCarpet = k.std(0x4b4a52, { roughness: 1 });
    k.box(tree, 0.66, 0.04, 0.66, treeCarpet, 0, 0.02, 0);
    k.cyl(tree, 0.055, 0.055, 1.34, sisal, -0.12, 0.71, -0.04, 16); // main post to the perch
    k.cyl(tree, 0.045, 0.045, 0.5, sisal, 0.15, 0.29, 0.17, 14);
    // Enclosed cubby with a dark round entrance facing the room.
    k.box(tree, 0.42, 0.34, 0.38, treeCarpet, 0.08, 0.21, -0.12);
    const hole = k.cyl(
      tree,
      0.1,
      0.1,
      0.01,
      k.std(0x050507),
      0.293,
      0.22,
      -0.12,
      20,
    );
    hole.rotation.z = Math.PI / 2;
    // Two lower platforms.
    k.box(tree, 0.42, 0.035, 0.38, treeCarpet, 0.1, 0.56, 0.16);
    k.box(tree, 0.4, 0.035, 0.4, treeCarpet, -0.06, 0.98, -0.12);
    k.cyl(tree, 0.04, 0.04, 0.42, sisal, 0.05, 0.77, -0.16, 12);
    // Top perch with a pale cushion, so Mia reads against the dark.
    k.cyl(tree, 0.24, 0.24, 0.035, treeCarpet, -0.05, 1.395, 0, 28);
    const cushionMat = k.std(0xd9ccb2, { roughness: 1 });
    k.cyl(tree, 0.205, 0.215, 0.06, cushionMat, -0.05, 1.44, 0, 28);
  }
  const mia = new Group();
  root.add(mia);
  if (k.models.lounge) root.add(k.models.lounge);
  if (k.models.mia) mia.add(k.models.mia);
  k.register(mia, "cat");
  decal(root, -2.3, 0.012, 3.29, 0.95, 0.95, 0x000000, 0.55, false);

  // Contact shadows under the new furniture.
  for (const [x, z, w, h] of [
    [4.25, 0.75, 1.8, 1.3],
    [4.96, -1.85, 3.0, 0.6],
    [5.85, -0.53, 0.6, 2.7],
    [3.23, -1.75, 0.95, 0.5],
    [9.25, -0.64, 2.4, 2.1],
    [6.87, -2.48, 1.1, 0.45],
    [8.36, -2.76, 2.15, 0.74],
    [8.96, 2.01, 2.23, 0.8],
    [8.33, 5.8, 2.1, 0.5],
    [6.15, 6.06, 1.0, 0.4],
  ] as const)
    decal(root, x, 0.017, z, w, h, 0x000000, 0.55, false);

  // Ambient occlusion along every wall base: a dark gradient up the wall and
  // across the floor edge, skipped where a doorway opens the wall.
  const aoMap = k.canvasTexture(
    (c, w, h) => {
      const g = c.createLinearGradient(0, h, 0, 0);
      g.addColorStop(0, "rgba(0,0,0,1)");
      g.addColorStop(0.35, "rgba(0,0,0,.45)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    },
    8,
    64,
  );
  const aoWall = k.basic({
    map: aoMap,
    color: 0x000000,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const aoFloor = k.basic({
    map: aoMap,
    color: 0x000000,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  // One walnut profile, cut around open frames and the entry casing.
  const skirting = k.std(0x68412c, { roughness: 0.54 });
  const bead = k.std(0x986743, { roughness: 0.48 });
  const allRooms = Object.values(ROOMS);
  for (const r of allRooms) {
    const sides: {
      a: number;
      b: number;
      fixed: number;
      along: "x" | "z";
      inward: 1 | -1;
    }[] = [
      { a: r.minX, b: r.maxX, fixed: r.minZ, along: "x", inward: 1 },
      { a: r.minX, b: r.maxX, fixed: r.maxZ, along: "x", inward: -1 },
      { a: r.minZ, b: r.maxZ, fixed: r.minX, along: "z", inward: 1 },
      { a: r.minZ, b: r.maxZ, fixed: r.maxX, along: "z", inward: -1 },
    ];
    for (const side of sides) {
      // Spans of this side not covered by a doorway.
      const cuts = DOORWAYS.filter((d) =>
        side.along === "x"
          ? d.axis === "z" &&
            side.fixed >= d.minZ - 0.01 &&
            side.fixed <= d.maxZ + 0.01
          : d.axis === "x" &&
            side.fixed >= d.minX - 0.01 &&
            side.fixed <= d.maxX + 0.01,
      ).map(
        (d) =>
          (side.along === "x" ? [d.minX, d.maxX] : [d.minZ, d.maxZ]) as [
            number,
            number,
          ],
      );
      const south = side.along === "x" && side.fixed === r.maxZ;
      if (r === ROOMS.living && south) cuts.push([-0.139, 1.239]);
      let from = side.a;
      for (const [c0, c1] of [
        ...cuts.sort((p, q) => p[0] - q[0]),
        [side.b, side.b] as [number, number],
      ]) {
        const to = Math.min(c0, side.b);
        if (to - from > 0.05) {
          const len = to - from,
            mid = (from + to) / 2;
          const alongX = side.along === "x";
          const lining = r === hall && south ? 0.061 : 0;
          const trim = (
            depth: number,
            height: number,
            y: number,
            mat: typeof bead,
          ) => {
            const fixed = side.fixed + side.inward * (lining + depth / 2);
            const run = len - (alongX ? 0 : depth * 2);
            if (run > 0)
              k.box(
                root,
                alongX ? run : depth,
                height,
                alongX ? depth : run,
                mat,
                alongX ? mid : fixed,
                y,
                alongX ? fixed : mid,
              );
          };
          trim(0.022, 0.11, 0.055, skirting);
          trim(0.027, 0.012, 0.116, bead);
          const wallStrip = k.plane(root, len, 0.32, aoWall, 0, 0.16, 0);
          const floorStrip = k.plane(root, len, 0.3, aoFloor, 0, 0.004, 0);
          const off = 0.006 * side.inward;
          if (side.along === "x") {
            wallStrip.position.set(mid, 0.16, side.fixed + off);
            wallStrip.rotation.y = side.inward > 0 ? 0 : Math.PI;
            floorStrip.position.set(
              mid,
              0.004,
              side.fixed + side.inward * 0.15,
            );
            floorStrip.rotation.set(
              -Math.PI / 2,
              0,
              side.inward > 0 ? Math.PI : 0,
            );
          } else {
            wallStrip.position.set(side.fixed + off, 0.16, mid);
            wallStrip.rotation.y = side.inward > 0 ? Math.PI / 2 : -Math.PI / 2;
            floorStrip.position.set(
              side.fixed + side.inward * 0.15,
              0.004,
              mid,
            );
            floorStrip.rotation.set(
              -Math.PI / 2,
              0,
              side.inward > 0 ? -Math.PI / 2 : Math.PI / 2,
            );
          }
        }
        from = Math.max(from, c1);
      }
    }
  }

  return {
    floors,
    bedroomWindow,
    mia,
    display(time, condition, warning) {
      const c = fridgeScreenMap.image.getContext("2d");
      c.fillStyle = "#06121a";
      c.fillRect(12, 10, fridgeScreenMap.image.width - 24, 78);
      c.fillStyle = "#cbefff";
      c.font = "600 26px Instrument Sans";
      c.fillText(time, 18, 46, 170);
      c.font = "16px Instrument Sans";
      c.fillText(condition, 18, 73, 176);
      if (warning) {
        c.fillStyle = "#842f10";
        c.fillRect(10, 90, 190, 160);
        c.fillStyle = "white";
        for (let i = 0; i < 7; i++)
          c.fillText(warning.slice(i * 21, i * 21 + 21), 15, 111 + i * 20, 170);
      }
      fridgeScreenMap.needsUpdate = true;
      const m = mirrorUi.image.getContext("2d");
      m.clearRect(35, 35, 440, 122);
      m.fillStyle = "#bfefff";
      m.font = "54px Instrument Sans";
      m.fillText(time, 48, 99);
      m.font = "22px Instrument Sans";
      m.fillText(condition, 49, 141);
      mirrorUi.needsUpdate = true;
    },
    mountDetail(name, model) {
      const target = k.models[name]!;
      const bindings = parts.get(target);
      if (bindings) {
        for (const attach of bindings) attach(model);
      } else {
        if (target.userData.hotspotId)
          model.traverse(
            (o: Object3D) => (o.userData.hotspotId = target.userData.hotspotId),
          );
        target.add(model);
      }
    },
    update() {},
  };
}

/** Original abstract prints for the bedroom and hall: quiet night landscapes. */
function printPainter(seed: number): Painter {
  return (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, seed === 1 ? "#1b2433" : "#2b2230");
    g.addColorStop(1, seed === 1 ? "#4a3a33" : "#5c3b2b");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = seed === 1 ? "#d9b27a" : "#e7c08a";
    c.beginPath();
    c.arc(w * (seed === 1 ? 0.72 : 0.3), h * 0.3, h * 0.09, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < 4; i++) {
      c.fillStyle = ["#161c26", "#1f2630", "#283039", "#11151c"][i];
      c.beginPath();
      c.moveTo(0, h);
      const base = h * (0.55 + i * 0.1);
      for (let x = 0; x <= w; x += w / 8)
        c.lineTo(
          x,
          base - Math.abs(Math.sin(x * 0.02 + i * 2 + seed)) * h * 0.16,
        );
      c.lineTo(w, h);
      c.fill();
    }
    c.strokeStyle = "rgba(240,225,200,.85)";
    c.lineWidth = Math.max(6, w * 0.035);
    c.strokeRect(0, 0, w, h);
  };
}

/** The mirror's glowing UI: time, weather, and today's Daily Verse. */
const mirrorPainter: Painter = (c, w, h) => {
  c.clearRect(0, 0, w, h);
  const cyan = "#5ff0ff";
  c.strokeStyle = "rgba(95,240,255,.55)";
  c.lineWidth = 3;
  c.strokeRect(22, 22, w - 44, h - 44);
  c.fillStyle = cyan;
  c.font = "300 64px system-ui, sans-serif";

  c.font = "22px system-ui, sans-serif";
  c.fillStyle = "rgba(160,240,255,.85)";

  c.fillRect(48, 168, w - 96, 2);
  c.fillStyle = "#ffd59a";
  c.font = "600 22px system-ui, sans-serif";
  c.fillText("DAILY VERSE", 48, 214);
  c.fillStyle = "#eafcff";
  c.font = "italic 30px Georgia, 'Times New Roman', serif";
  const verse = [
    "“Thy word is a lamp",
    "unto my feet, and a",
    "light unto my path.”",
  ];
  verse.forEach((line, i) => c.fillText(line, 48, 266 + i * 42));
  c.font = "20px system-ui, sans-serif";
  c.fillStyle = "rgba(160,240,255,.85)";
  c.fillText("Psalm 119:105 (KJV)", 48, 410);
  // Status row along the bottom.
  for (let i = 0; i < 4; i++) {
    c.fillStyle = i === 0 ? cyan : "rgba(95,240,255,.3)";
    c.fillRect(48 + i * 34, h - 84, 22, 22);
  }
  c.fillStyle = "rgba(160,240,255,.7)";
  c.font = "18px system-ui, sans-serif";
  c.fillText("Daily Verse · open the app", 200, h - 66);
};
