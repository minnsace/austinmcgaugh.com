import { indexPicking } from "./picking";
import { twinSticks } from "./sticks";
import { directory, byId, rooms } from "../lib/directory";
import { environment } from "./climate";
import { print } from "./print";
import { batchShell } from "./batch";
import { workstation, profiler, keyboard as keyLegends } from "./displays";
import { pileHeight } from "./gait";
import { resident } from "./mia";
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  RepeatWrapping,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Group,
  HemisphereLight,
  Mesh,
  Object3D,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  SpotLight,
  Raycaster,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGPURenderer,
} from "three/webgpu";
import { color, mix, normalView, positionViewDirection } from "three/tsl";
import {
  BRICK_SPAN,
  masonryField,
  walnut,
  timber,
  hide,
  carpet,
  neon,
} from "./room-surfaces";
import {
  canStand,
  clearLine,
  roomAt,
  routeTo,
  prepareRoutes,
} from "./room-navigation";
import { buildApartment } from "./room-apartment";
import { buildExterior } from "./room-exterior";
import { loadModels } from "./room-models";
import type { ModelSet } from "./room-models";
import { EYE_HEIGHT, smoothstep } from "@digital-forge/runtime";
import type { QualityTier } from "@digital-forge/runtime";

export interface RoomOptions {
  canvas: HTMLCanvasElement;
  forceWebGL: boolean;
  tier: QualityTier;
  reducedMotion: boolean;
}

export interface RoomHandle {
  dispose(): void;
}

interface HotspotDef {
  id: string;
  focusPosition: [number, number, number];
  focusTarget: [number, number, number];
}

interface Stance {
  position: Vector3;
  yaw: number;
  pitch: number;
}

const CLICK_TRAVEL = 8; // px, same click-vs-drag threshold as the hub stage
const YAW_RATE = 0.0032; // stage drag-look rates
const PITCH_RATE = 0.0022;
const LOOK_PITCH_LIMIT = 1.25;
const FOCUS_MS = 1200;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function stanceFromTarget(position: Vector3, target: Vector3): Stance {
  const d = target.clone().sub(position).normalize();
  return {
    position: position.clone(),
    yaw: Math.atan2(-d.x, -d.z),
    pitch: Math.asin(clamp(d.y, -1, 1)),
  };
}

function cloneStance(stance: Stance): Stance {
  return {
    position: stance.position.clone(),
    yaw: stance.yaw,
    pitch: stance.pitch,
  };
}

const HOTSPOTS: Record<string, HotspotDef> = {
  bible: {
    id: "bible",
    focusPosition: [-1.45, 1.12, 0.25],
    focusTarget: [-2.32, 0.6, -0.032],
  },
  setup: {
    id: "desk",
    focusPosition: [-0.95, 1.45, -0.5],
    focusTarget: [-0.95, 1.0, -2.1],
  },
  cross: {
    id: "cross",
    focusPosition: [-0.95, 1.85, -0.68],
    focusTarget: [-0.95, 2.12, -2.37],
  },
  chair: {
    id: "chair",
    focusPosition: [-0.85, 1.35, -0.25],
    focusTarget: [-2.0, 0.7, -0.863],
  },
  cat: {
    id: "cat",
    focusPosition: [-1.2, 1.7, 3.29],
    focusTarget: [-2.27, 1.74, 3.29],
  },
  window: {
    id: "window",
    focusPosition: [-1.1, 1.6, -0.35],
    focusTarget: [-2.68, 1.55, -1.9],
  },
  // ---- v3 apartment hotspots ----
  counter: {
    id: "counter",
    focusPosition: [4.6, 1.7, -0.65],
    focusTarget: [4.7, 0.95, -2.1],
  },
  fridge: {
    id: "fridge",
    focusPosition: [3.22, 1.7, -0.75],
    focusTarget: [3.28, 1.42, -1.7],
  },
  bed: {
    id: "bed",
    focusPosition: [7.0, 1.7, 1.55],
    focusTarget: [9.45, 0.6, -0.65],
  },
  mirror: {
    id: "mirror",
    focusPosition: [6.15, 1.7, 5.25],
    focusTarget: [6.15, 1.6, 6.57],
  },
};

/** One named stance per room: where the room buttons and ?room-stance= land. */
const ROOM_STANCES: Record<
  string,
  { position: [number, number]; target: [number, number, number] }
> = {
  living: { position: [0, 3.65], target: [-0.45, 1.3, -1.6] },
  kitchen: { position: [3.25, 1.95], target: [5.4, 1.05, -1.4] },
  hall: { position: [3.4, 3.35], target: [7.8, 1.5, 3.36] },
  bedroom: { position: [6.95, 1.9], target: [9.3, 0.75, -0.64] },
  bathroom: { position: [6.05, 4.75], target: [6.9, 1.2, 6.6] },
};

const POSTERS = [
  "deadlight-tavern",
  "daily-verse",
  "after-vespers",
  "absolution",
  "narrowgate",
  "mossback",
].map((slug, i) => {
  const id = "poster-" + slug,
    x = 0.5 + 0.8 * (i % 3),
    y = i < 3 ? 2.02 : 1.08;
  const def: HotspotDef & { title: string } = {
    id,
    title: byId.get(id)!.title,
    focusPosition: [x, 1.7, -0.8],
    focusTarget: [x, y, -2.37],
  };
  return {
    def,
    status: [
      "Released",
      "Daily puzzle",
      "In development",
      "In development",
      "In development",
      "Playable demo",
    ][i],
  };
});
export async function startRoom(
  host: HTMLElement,
  options: RoomOptions,
): Promise<RoomHandle> {
  const cleanup: Array<() => void> = [];
  const dispose = () => {
    for (const f of cleanup.splice(0).reverse())
      try {
        f();
      } catch (e) {
        console.warn("Room cleanup", e);
      }
  };
  try {
    await initialize(host, options, cleanup);
    return { dispose };
  } catch (e) {
    dispose();
    throw e;
  }
}
async function initialize(
  host: HTMLElement,
  options: RoomOptions,
  cleanup: Array<() => void>,
) {
  const { canvas } = options;
  let reducedMotion = options.reducedMotion;
  // Bundle one small licensed script face; wait before baking the neon atlas.
  const scriptFace = new FontFace(
    "Room Script",
    "url(/fonts/dancing-script.ttf)",
  );
  try {
    await scriptFace.load();
    document.fonts.add(scriptFace);
  } catch {
    /* system cursive remains usable offline */
  }

  // Renderer creation is isolated here: WebGPU if the browser has it,
  // the renderer's own WebGL2 fallback if it does not.
  const renderer = new WebGPURenderer({
    canvas,
    forceWebGL: options.forceWebGL,
    antialias: true,
    powerPreference: "high-performance",
  });
  // v2 shipped AgX at exposure 1.32. v3 uses ACES Filmic: deeper blacks and
  // a filmic shoulder on the practicals, matching the references' contrast.
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = SRGBColorSpace;
  cleanup.push(
    () => document.fonts.delete(scriptFace),
    () => renderer.dispose(),
  );
  await renderer.init();
  host.dataset.renderer = renderer.backend.isWebGPUBackend
    ? "webgpu"
    : "webgl2";
  renderer.setPixelRatio(
    Math.min(
      window.devicePixelRatio || 1,
      options.tier === "high" ? 1.75 : options.tier === "quest" ? 1 : 1.25,
    ),
  );

  // v4 modeled sets: fetch in parallel with the procedural build below.
  const shell: ModelSet[] = [
    "sofa",
    "desk",
    "cattree",
    "mia",
    "lounge",
    "finishes",
    "bookshelf",
    "living",
    "lamps",
    "frames",
    "rugs",
    "plants",
    "door",
  ];
  const details: ModelSet[] = ["kitchen", "bed", "wardrobe", "bath"];
  const total = shell.length + details.length;
  const progress = document.getElementById("progress")!;
  const stream = document.getElementById("stream")!;
  const anisotropy = options.tier === "high" ? 8 : 4;
  let loaded = 0;
  host.dataset.models = "0";
  progress.textContent = "Loading the living room…";
  const modelsReady = loadModels(shell, options.tier, anisotropy, () => {
    progress.textContent =
      "Loading the living room · " + ++loaded + " / " + shell.length;
  });

  prepareRoutes();
  const scene = new Scene();
  scene.background = new Color(0x030711);

  // Far plane reaches the 35 m building layer and the sky dome beyond it.
  const camera = new PerspectiveCamera(68, 1, 0.05, 220);

  // Lighting first: separate warm practical pools and cool window/screen spill.
  // Ceiling, fixture and daylight samples are world-fixed. The count below
  // includes the sky pair and the sources built in room-apartment.ts.
  scene.add(new HemisphereLight(0xc6d7ff, 0x997362, 0.49));
  const light = (
    color: number,
    intensity: number,
    distance: number,
    x: number,
    y: number,
    z: number,
  ) => {
    const lamp = new PointLight(color, intensity, distance, 2);
    lamp.position.set(x, y, z);
    scene.add(lamp);
    return lamp;
  };
  // The bulb's opening is 354 mm above the desktop. Cache the static
  // occlusion of the baked desk, cables, keyboard, mug and peripherals.
  const task = new SpotLight(0xffc082, 1.23, 1.46, 1.13, 0.6, 2);
  task.position.set(-1.43, 1.11, -2.01);
  task.target.position.set(-1.394, 0.811, -1.852);
  task.castShadow = true;
  task.shadow.mapSize.setScalar(options.tier === "high" ? 768 : 384);
  task.shadow.camera.near = 0.025;
  task.shadow.normalBias = 0.0012;
  task.shadow.bias = -0.00035;
  task.shadow.autoUpdate = false;
  task.shadow.needsUpdate = true;
  renderer.shadowMap.enabled = true;
  scene.add(task, task.target);
  // Cool display light on the mat, and the monitor's bias strip on brick.
  light(0x86caff, 0.56, 1.41, -0.96, 1.073, -2.035);
  light(0x79afe9, 0.48, 1.42, -0.88, 1.19, -2.288);
  light(0xffbc72, 8.8, 5.0, 1.7, 1.65, 2.35); // floor lamp / leather / Mia
  light(0xffdcb9, 2.32, 2.94, -1.043, 2.001, 3.912);
  light(0xc4dcff, 5.1, 3.8, -1.49, 1.98, 2.27).userData.glazing = true;
  light(0x9ec5ff, 4.35, 3.85, -2.31, 1.86, -0.79).userData.glazing = true;
  for (const [x, y, z] of [
    [-0.7, 2.67, 1.7],
    [1, 2.79, 0.5],
  ])
    light(0xffce9c, 3.97, 4.36, x, y, z);
  for (const x of [-1.193, 1.3]) light(0xffd5a7, 3.31, 3.9, x, 2.72, -1.757);
  // Two short-range emitters approximate the two halves of the pink tube.
  for (const x of [-0.48, 0.48]) light(0xff388e, 2.4, 2.62, x, 2.676, -2.1);

  // ---- Build helpers ----
  const disposables: { dispose(): void }[] = [];
  const std = (color: number, extra: Record<string, unknown> = {}) => {
    const material = new MeshStandardMaterial({
      color,
      roughness: 0.92,
      metalness: 0.0,
      ...extra,
    });
    disposables.push(material);
    return material;
  };
  const basic = (extra: Record<string, unknown>) => {
    const material = new MeshBasicMaterial(extra);
    disposables.push(material);
    return material;
  };
  const box = (
    parent: Group,
    w: number,
    h: number,
    d: number,
    material: MeshStandardMaterial | MeshBasicMaterial,
    x: number,
    y: number,
    z: number,
  ) => {
    const rounded = material.userData.upholstery === true;
    const geometry = new BoxGeometry(
      w,
      h,
      d,
      rounded ? 6 : 1,
      rounded ? 6 : 1,
      rounded ? 6 : 1,
    );
    if (rounded) {
      const radius = Math.min(0.075, w / 3, h / 3, d / 3),
        positions = geometry.attributes.position;
      for (let i = 0; i < positions.count; i++) {
        const p = new Vector3().fromBufferAttribute(positions, i);
        const inner = new Vector3(
          clamp(p.x, -w / 2 + radius, w / 2 - radius),
          clamp(p.y, -h / 2 + radius, h / 2 - radius),
          clamp(p.z, -d / 2 + radius, d / 2 - radius),
        );
        p.sub(inner).normalize().multiplyScalar(radius).add(inner);
        positions.setXYZ(i, p.x, p.y, p.z);
      }
      geometry.computeVertexNormals();
    }
    disposables.push(geometry);
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const cyl = (
    parent: Group,
    rTop: number,
    rBottom: number,
    h: number,
    material: MeshStandardMaterial | MeshBasicMaterial,
    x: number,
    y: number,
    z: number,
    segments = 20,
  ) => {
    const geometry = new CylinderGeometry(rTop, rBottom, h, segments);
    disposables.push(geometry);
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const ball = (
    parent: Group,
    r: number,
    material: MeshStandardMaterial | MeshBasicMaterial,
    x: number,
    y: number,
    z: number,
  ) => {
    const geometry = new SphereGeometry(r, 20, 14);
    disposables.push(geometry);
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const plane = (
    parent: Group,
    w: number,
    h: number,
    material: MeshStandardMaterial | MeshBasicMaterial,
    x: number,
    y: number,
    z: number,
  ) => {
    const geometry = new PlaneGeometry(w, h);
    disposables.push(geometry);
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  // Measured, not estimated: RGBA8 bytes of every canvas uploaded, + 1/3 for mips.
  let textureBytes = 0;
  const canvasTexture = (
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    w = 256,
    h = 340,
  ) => {
    const el = document.createElement("canvas");
    const cap =
      options.tier === "high"
        ? w > 1024
          ? 2048
          : 1024
        : options.tier === "quest"
          ? 384
          : w > 1024
            ? 1024
            : 512;
    const scale = Math.min(1, cap / Math.max(w, h));
    el.width = Math.round(w * scale);
    el.height = Math.round(h * scale);
    textureBytes += (el.width * el.height * 4 * 4) / 3;
    const ctx = el.getContext("2d", { willReadFrequently: true });
    if (ctx) {
      ctx.scale(scale, scale);
      draw(ctx, w, h);
    }
    const texture = new CanvasTexture(el);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = options.tier === "high" ? 4 : 2;
    disposables.push(texture);
    return texture;
  };

  const { brick, height: brickDepth } = masonryField();
  const masonry = canvasTexture(brick, 2048, 1024);
  const relief = canvasTexture(brickDepth, 2048, 1024);
  relief.colorSpace = "";
  const walnutMap = canvasTexture(walnut, 2048, 768);
  for (const map of [relief, walnutMap, masonry])
    map.wrapS = map.wrapT = RepeatWrapping;
  const panelMat = std(0xc08e67, {
    map: walnutMap,
    bumpMap: walnutMap,
    bumpScale: 0.004,
    roughness: 0.47,
  });
  const woodMap = canvasTexture(timber, 1024, 1024);
  const leatherMap = canvasTexture(hide, 512, 512);
  const rugMap = canvasTexture(carpet, 768, 1024);
  const brickMat = std(0xf8ede5, {
    map: masonry,
    bumpMap: relief,
    bumpScale: 0.012,
    roughnessMap: relief,
    roughness: 1,
  });
  // Floor roughness varies with the grain: worn boards shine, seams don't.
  const woodRoughness = canvasTexture(
    (ctx, w, h) => {
      timber(ctx, w, h);
      const pixels = ctx.getImageData(
        0,
        0,
        ctx.canvas.width,
        ctx.canvas.height,
      );
      for (let i = 0; i < pixels.data.length; i += 4) {
        const v = 120 + Math.round((255 - pixels.data[i] * 2.2) * 0.45);
        pixels.data[i] =
          pixels.data[i + 1] =
          pixels.data[i + 2] =
            clamp(v, 70, 240);
      }
      ctx.putImageData(pixels, 0, 0);
    },
    options.tier === "high" ? 512 : options.tier === "quest" ? 128 : 256,
    options.tier === "high" ? 512 : options.tier === "quest" ? 128 : 256,
  );
  woodRoughness.colorSpace = "";
  const woodMat = std(0xf1ddd1, {
    map: woodMap,
    bumpMap: woodMap,
    bumpScale: 0.025,
    roughnessMap: woodRoughness,
    roughness: 1,
  });
  const metal = std(0x171c23, { metalness: 0.72, roughness: 0.4 });
  const roomGroup = new Group();
  scene.add(roomGroup);
  const floor = plane(roomGroup, 5.4, 6.6, woodMat, 0, 0, 0.9);
  floor.rotation.x = -Math.PI / 2;
  function projectWall(o: Mesh, side: number, span = BRICK_SPAN) {
    const { position, uv } = o.geometry.attributes;
    for (let i = 0; i < uv.count; i++) {
      const u =
        (o.position.x === 0 ? o.position.x : o.position.z) +
        position.getX(i) * side;
      uv.setXY(i, (u + 3.5) / span, (o.position.y + position.getY(i)) / 3.3);
    }
  }
  projectWall(plane(roomGroup, 5.4, 3.3, brickMat, 0, 1.65, -2.4), 1);
  // The east wall is built by room-apartment.ts, with the kitchen and hall
  // doorways cut through it.
  const frontWall = plane(roomGroup, 5.4, 3.3, brickMat, 0, 1.65, 4.2);
  frontWall.rotation.y = Math.PI;
  projectWall(frontWall, -1);
  // Window wall: brick only around the glazing opening (z -2.1…3.7,
  // y 0.51…3.17), so the real exterior shows through the glass.
  for (const [w, h, y, z] of [
    [6.6, 0.51, 0.255, 0.9],
    [6.6, 0.13, 3.235, 0.9],
    [0.3, 2.66, 1.84, -2.25],
    [0.5, 2.66, 1.84, 3.95],
  ]) {
    const strip = plane(
      roomGroup,
      w,
      h,
      y < 0.51 ? panelMat : brickMat,
      -2.7,
      y,
      z,
    );
    projectWall(strip, -1, y < 0.51 ? 6.6 : BRICK_SPAN);
    strip.rotation.y = Math.PI / 2;
  }
  const ceiling = plane(roomGroup, 5.4, 6.6, std(0x504b50), 0, 3.3, 0.9);
  ceiling.rotation.x = Math.PI / 2;
  for (const z of [-2.25, 0, 2.25, 4.05])
    box(roomGroup, 5.4, 0.13, 0.13, metal, 0, 3.17, z);
  // The twin conduits and their brackets are in the finish carpentry.

  // ---- Hotspot registry ----
  const defs = new Map<string, HotspotDef>();

  const register = (root: Group, def: HotspotDef) => {
    root.traverse((child: any) => {
      child.userData.hotspotId = def.id;
    });
    defs.set(def.id, def);
  };

  // Almost the entire left wall is wet glazing onto an emissive city.
  const windowGroup = new Group();
  scene.add(windowGroup);
  // The glass, droplets and city are real geometry (room-exterior.ts). This
  // hidden opaque proxy keeps the whole glazing clickable as the window hotspot.
  const pane = plane(
    windowGroup,
    5.8,
    2.65,
    basic({ color: 0x000000 }),
    -2.67,
    1.84,
    0.8,
  );
  pane.rotation.y = Math.PI / 2;
  pane.visible = false;
  const frameMat = metal;
  for (const y of [0.5, 1.65, 3.18])
    box(windowGroup, 0.08, 0.055, 5.9, frameMat, -2.62, y, 0.8);
  for (const z of [-2.13, -0.66, 0.8, 2.26, 3.73])
    box(windowGroup, 0.084, 2.75, 0.055, frameMat, -2.62, 1.84, z);
  box(windowGroup, 0.23, 0.09, 5.95, panelMat, -2.57, 0.48, 0.8);
  register(windowGroup, HOTSPOTS.window);

  for (const z of [-2.38, 4.18])
    box(roomGroup, 5.39, 0.063, 0.046, metal, 0, 3.268, z);
  for (const x of [-2.68, 2.68])
    box(roomGroup, 0.044, 0.057, 6.508, metal, x, 3.27, 0.9);
  const models = await modelsReady;
  // Reserve attachment points so the rest of the apartment can be walked
  // immediately, with the final transforms and collision footprints.
  for (const name of details) models.sets[name] = new Group();
  host.dataset.models = String(loaded);
  progress.textContent = "Preparing lights and surfaces…";
  // Generate grain in metres on the bevelled solid wood
  // pieces. The articulated props and baked upholstery keep their own UVs.
  models.sets.finishes?.updateMatrixWorld(true);
  models.sets.finishes?.traverse((o: any) => {
    if (!o.isMesh || !["oiled", "oak"].includes(o.material.name)) return;
    const { position, normal } = o.geometry.attributes;
    const uv = new BufferAttribute(new Float32Array(position.count * 2), 2);
    const p = new Vector3(),
      n = new Vector3();
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld);
      n.fromBufferAttribute(normal, i).transformDirection(o.matrixWorld);
      const u = Math.abs(n.x) > 0.6 ? p.z : p.x;
      uv.setXY(i, u / 4.6, (Math.abs(n.y) > 0.6 ? p.z : p.y) / 2.31);
    }
    o.geometry.setAttribute("uv", uv);
    Object.assign(o.material, {
      map: walnutMap,
      bumpMap: walnutMap,
      bumpScale: 0.003,
    });
  });
  textureBytes += models.textureBytes;
  /** Move a loaded set's meshes named `prefix…` into `group` (world transform kept). */
  const adoptModel = (set: ModelSet, group: Group, prefix: string) => {
    const model = models.sets[set];
    if (!model) return false;
    const found: Mesh[] = [];
    model.traverse((o: Object3D) => {
      if ((o as Mesh).isMesh && o.name.startsWith(prefix))
        found.push(o as Mesh);
    });
    for (const o of found) group.attach(o);
    return true;
  };
  const livingModel = !!models.sets.living;

  // Front door on the south wall, so the reverse view is a complete room: the
  // modeled v4 door (four panels, steel frame, brass lever), or the v3 slab.
  if (models.sets.door) roomGroup.add(models.sets.door);
  else {
    box(roomGroup, 1.05, 2.3, 0.06, std(0x25252a), 0.55, 1.15, 4.15);
    box(roomGroup, 0.06, 2.4, 0.1, metal, -0.03, 1.2, 4.1);
    box(roomGroup, 0.06, 2.4, 0.1, metal, 1.13, 1.2, 4.1);
    ball(roomGroup, 0.035, std(0xa78958, { metalness: 0.8 }), 0.95, 1.1, 4.08);
  }

  // Glowing model parts (v4 Stage 2). The Edison and pendant bulbs get a hot
  // core that falls off to amber glass at the rim (by facing ratio), rather
  // than a flat white disc; the PC's lit interior is toned down so it reads
  // cyan through the side glass instead of clipping to white.
  const bulbGlow = new MeshBasicNodeMaterial();
  bulbGlow.colorNode = mix(
    color(0x5a2608),
    color(0xffd9a0).mul(1.15),
    normalView.dot(positionViewDirection).clamp(0, 1).pow(4.5),
  );
  disposables.push(bulbGlow);
  for (const set of Object.values(models.sets))
    set?.traverse((o: any) => {
      if (!o.isMesh) return;
      const name: string = o.material?.name ?? "";
      if (name.startsWith("bulb_glow")) o.material = bulbGlow;
      else if (name.startsWith("pc_glow")) o.material.emissiveIntensity = 0.7;
    });

  // ---- Gaming setup on the back wall ----
  // v4: the modeled desk set (desk, monitors, keyboard, speakers, headset, task
  // lamp, PC with a lit interior, desk chair). The code-side screen planes and
  // the v3 primitive build (if the model could not load) are added below.
  const setupGroup = new Group();
  scene.add(setupGroup);
  const deskModel = models.sets.desk;
  if (deskModel) {
    setupGroup.add(deskModel);
    deskModel.traverse((o: any) => {
      if (o.name === "desk" && o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
  }
  // Primitive pieces only build when the modeled set is absent.
  const v3Setup = deskModel ? new Group() : setupGroup;
  const deskWood = woodMat;
  box(v3Setup, 1.7, 0.05, 0.72, deskWood, -0.95, 0.745, -2.0);
  box(v3Setup, 0.05, 0.72, 0.66, deskWood, -1.76, 0.36, -2.0);
  box(v3Setup, 0.05, 0.72, 0.66, deskWood, -0.14, 0.36, -2.0);
  const darkPlastic = std(0x1d1f26);
  box(v3Setup, 0.64, 0.4, 0.03, darkPlastic, -1.0, 1.13, -2.22);
  const screenTexture = canvasTexture(workstation, 1024, 576);
  plane(
    setupGroup,
    0.598,
    0.337,
    basic({ map: screenTexture, toneMapped: false }),
    -1,
    1.13,
    -2.207,
  );
  const labels = plane(
    setupGroup,
    0.3048,
    0.1143,
    basic({
      map: canvasTexture(keyLegends, 768, 288),
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    }),
    -1.015,
    0.7983,
    -1.839,
  );
  labels.rotation.x = -Math.PI / 2;
  box(v3Setup, 0.05, 0.16, 0.05, darkPlastic, -1.0, 0.85, -2.22);
  box(v3Setup, 0.24, 0.02, 0.16, darkPlastic, -1.0, 0.78, -2.2);
  box(v3Setup, 0.46, 0.02, 0.16, std(0x2a2d34), -1.0, 0.78, -1.88);
  box(v3Setup, 0.09, 0.025, 0.13, std(0x2a2d34), -0.62, 0.782, -1.88);
  // PC tower on the floor, glow strip on its front edge
  box(v3Setup, 0.24, 0.52, 0.48, darkPlastic, 0.22, 0.26, -2.05);
  box(v3Setup, 0.02, 0.4, 0.02, basic({ color: 0x67e8f9 }), 0.115, 0.26, -1.84);
  // Desk lamp
  const lampMetal = std(0x33302c);
  cyl(v3Setup, 0.07, 0.08, 0.025, lampMetal, -1.62, 0.782, -2.12);
  const lampArm = cyl(
    v3Setup,
    0.012,
    0.012,
    0.42,
    lampMetal,
    -1.57,
    0.98,
    -2.1,
  );
  lampArm.rotation.z = 0.45;
  const lampHead = ball(
    v3Setup,
    0.055,
    basic({ color: 0xffd9a0 }),
    -1.47,
    1.16,
    -2.06,
  );
  lampHead.scale.set(1, 0.8, 1);
  // Headset on a stand
  cyl(v3Setup, 0.012, 0.03, 0.24, lampMetal, -1.38, 0.89, -2.14);
  register(setupGroup, HOTSPOTS.setup);

  // ---- Poster wall: six framed titles on the back wall ----
  for (const poster of POSTERS) {
    const group = new Group();
    scene.add(group);
    const [fx, fy] = [poster.def.focusTarget[0], poster.def.focusTarget[1]];
    // v4 frames set (added once, below); the v3 frame box otherwise.
    if (!models.sets.frames)
      box(group, 0.66, 0.86, 0.035, std(0x3a2c20), fx, fy, -2.382);
    const texture = canvasTexture(
      (ctx, w, h) =>
        print(
          ctx,
          w,
          h,
          POSTERS.indexOf(poster),
          poster.def.title,
          poster.status,
        ),
      480,
      640,
    );
    const art = std(0xffffff, {
      map: texture,
      emissiveMap: texture,
      emissive: 0x888888,
      emissiveIntensity: 0.46,
    });
    plane(group, 0.58, 0.78, art, fx, fy, -2.355);
    register(group, poster.def);
  }

  // ---- The cross, above the desk ----
  const crossGroup = new Group();
  scene.add(crossGroup);
  const crossWood = std(0xc99458, { map: woodMap, roughness: 0.8 });
  box(crossGroup, 0.055, 0.52, 0.028, crossWood, -0.95, 2.12, -2.375);
  box(crossGroup, 0.32, 0.055, 0.028, crossWood, -0.95, 2.22, -2.375);
  register(crossGroup, HOTSPOTS.cross);

  // ---- Reading corner: armchair, side table, the Bible ----
  const chairGroup = new Group();
  chairGroup.position.set(-2.0, 0, -0.863);
  chairGroup.rotation.y = 1.065;
  scene.add(chairGroup);
  const leather = std(0xffffff, {
    map: leatherMap,
    bumpMap: leatherMap,
    bumpScale: 0.012,
    roughness: 0.63,
  });
  leather.userData.upholstery = true;
  const cushion = leather;
  if (!livingModel) {
    // v3 armchair
    box(chairGroup, 0.68, 0.16, 0.62, leather, 0, 0.42, 0);
    box(chairGroup, 0.6, 0.07, 0.54, cushion, 0, 0.53, 0.02);
    const chairBack = box(
      chairGroup,
      0.68,
      0.62,
      0.14,
      leather,
      0,
      0.78,
      -0.26,
    );
    chairBack.rotation.x = -0.1;
    box(chairGroup, 0.12, 0.24, 0.55, leather, -0.34, 0.6, 0);
    box(chairGroup, 0.12, 0.24, 0.55, leather, 0.34, 0.6, 0);
    for (const [lx, lz] of [
      [-0.28, -0.24],
      [0.28, -0.24],
      [-0.28, 0.24],
      [0.28, 0.24],
    ] as const) {
      box(chairGroup, 0.06, 0.34, 0.06, std(0x4a3520), lx, 0.17, lz);
    }
  }
  adoptModel("living", chairGroup, "living_chair");
  register(chairGroup, HOTSPOTS.chair);

  const tableGroup = new Group();
  scene.add(tableGroup);
  const tableWood = std(0x5e4128);
  if (!livingModel) {
    // v3 side table and cup
    cyl(tableGroup, 0.234, 0.234, 0.035, tableWood, -2.32, 0.56, -0.032);
    cyl(tableGroup, 0.03, 0.03, 0.54, tableWood, -2.32, 0.28, -0.032);
    cyl(tableGroup, 0.16, 0.18, 0.025, tableWood, -2.32, 0.015, -0.032);
    cyl(tableGroup, 0.035, 0.03, 0.07, std(0xb8b0a4), -2.16, 0.615, -0.118);
  }

  const bibleGroup = new Group();
  bibleGroup.position.set(-2.363, 0.578, -0.018);
  bibleGroup.rotation.y = 0.4;
  scene.add(bibleGroup);
  if (!livingModel) {
    // v3 Bible
    box(bibleGroup, 0.17, 0.045, 0.24, std(0x5e2620), 0, 0.022, 0);
    box(bibleGroup, 0.155, 0.036, 0.225, std(0xe8dcc0), 0.006, 0.024, 0);
    box(bibleGroup, 0.03, 0.004, 0.1, std(0xb03030), 0, 0.048, 0.15);
  }
  adoptModel("living", bibleGroup, "living_bible");
  register(bibleGroup, HOTSPOTS.bible);

  if (models.sets.frames) scene.add(models.sets.frames);
  // ---- Rug and Mia ----
  const rugGroup = new Group();
  scene.add(rugGroup);
  // v4 rugs: modeled bodies (thickness, bound edge, fringe) under the code-side
  // pattern planes, which lift to sit on top. All stay walkable for click-to-walk.
  const rugTop = models.sets.rugs ? 0.013 : 0.006;
  if (models.sets.rugs) {
    models.sets.rugs.traverse(
      (o: Object3D) => (o.userData.walkableFloor = true),
    );
    rugGroup.add(models.sets.rugs);
  }
  const rugOuter = plane(
    rugGroup,
    3.2,
    3.1,
    std(0xffffff, { map: rugMap }),
    0.45,
    rugTop,
    0.85,
  );
  rugOuter.rotation.x = -Math.PI / 2;
  rugOuter.userData.walkableFloor = true;

  // Mia moved to her cat tree by the window wall (room-apartment.ts).

  // ---- Dressing: bookshelf, plant, dumbbells, Minnsace shelf plaque ----
  const shelfGroup = new Group();
  scene.add(shelfGroup);
  const shelfWood = std(0x5e4128);
  const bookColors = [
    0x7a3b2e, 0x2e4a6e, 0x51683c, 0x8a6d3b, 0x5e3a5e, 0x74522f,
  ];
  // v4: the modeled walnut bookshelf (books, vase, frame, boxes); v3 otherwise.
  if (models.sets.bookshelf) shelfGroup.add(models.sets.bookshelf);
  else {
    box(shelfGroup, 0.03, 1.8, 0.94, shelfWood, -2.56, 0.9, 1.35);
    [0.25, 0.75, 1.25, 1.72].forEach((shelfY, shelfIndex) => {
      box(shelfGroup, 0.26, 0.035, 0.9, shelfWood, -2.42, shelfY, 1.35);
      if (shelfIndex < 3) {
        for (let i = 0; i < 10; i++) {
          const h = 0.22 + ((i * 37 + shelfIndex * 13) % 10) / 100;
          box(
            shelfGroup,
            0.15,
            h,
            0.045,
            std(bookColors[(i + shelfIndex * 2) % bookColors.length]),
            -2.42,
            shelfY + 0.018 + h / 2,
            0.95 + i * 0.08,
          );
        }
      }
    });
  }

  const plantGroup = new Group();
  scene.add(plantGroup);
  cyl(plantGroup, 0.11, 0.14, 0.26, std(0x9a5a38), -2.32, 0.13, 0.62);
  const leaf = std(0x4a6e3a);
  ball(plantGroup, 0.16, leaf, -2.32, 0.48, 0.62);
  ball(plantGroup, 0.12, leaf, -2.2, 0.6, 0.55);
  ball(plantGroup, 0.11, leaf, -2.44, 0.58, 0.7);

  const dumbbellGroup = new Group();
  scene.add(dumbbellGroup);
  const iron = std(0x2c2e33);
  if (!livingModel) {
    // v3 dumbbells
    for (const dz of [-0.12, 0.12]) {
      const handle = cyl(
        dumbbellGroup,
        0.016,
        0.016,
        0.15,
        iron,
        2.42,
        0.045,
        2.38 + dz,
      );
      handle.rotation.z = Math.PI / 2;
      const plateA = cyl(
        dumbbellGroup,
        0.075,
        0.075,
        0.03,
        iron,
        2.35,
        0.045,
        2.38 + dz,
      );
      plateA.rotation.z = Math.PI / 2;
      const plateB = cyl(
        dumbbellGroup,
        0.075,
        0.075,
        0.03,
        iron,
        2.49,
        0.045,
        2.38 + dz,
      );
      plateB.rotation.z = Math.PI / 2;
    }
  }

  const plaqueGroup = new Group();
  scene.add(plaqueGroup);
  box(plaqueGroup, 0.7, 0.03, 0.18, shelfWood, -1.95, 1.78, -2.3);
  const plaqueTexture = canvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = "#221a12";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#c9a227";
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = "#c9a227";
      ctx.textAlign = "center";
      ctx.font = "600 74px Georgia, 'Times New Roman', serif";
      ctx.fillText("M", w / 2, h / 2 + 6);
      ctx.font = "600 19px Georgia, 'Times New Roman', serif";
      ctx.fillText("MINNSACE", w / 2, h / 2 + 44);
    },
    256,
    176,
  );
  plane(
    plaqueGroup,
    0.36,
    0.25,
    std(0xffffff, { map: plaqueTexture }),
    -1.95,
    2.0,
    -2.375,
  );

  // ---- Lived-in lounge: worn leather, a cluttered table, practical lamps ----
  const lounge = new Group();
  scene.add(lounge);
  // Sofa runs along the right wall, facing the glass: the modeled v4 set, or
  // the v3 primitive build if the model could not load.
  if (models.sets.sofa) lounge.add(models.sets.sofa);
  else {
    // Sofa runs along the right wall, facing the glass.
    box(lounge, 0.94, 0.23, 2.35, leather, 2.16, 0.31, 0.85);
    box(lounge, 0.17, 0.64, 2.35, leather, 2.56, 0.68, 0.85);
    for (const z of [-0.27, 1.97]) {
      const arm = ball(lounge, 0.18, leather, 2.13, 0.63, z);
      arm.scale.set(2.7, 1, 1);
      box(lounge, 0.88, 0.31, 0.17, leather, 2.15, 0.47, z);
    }
    for (const z of [0.12, 0.85, 1.58]) {
      const seat = box(lounge, 0.73, 0.14, 0.69, leather, 2.08, 0.49, z);
      seat.rotation.z = -0.025;
      const back = box(lounge, 0.19, 0.46, 0.69, leather, 2.4, 0.77, z);
      back.rotation.z = 0.13;
      // Fine piping and button tufts give the silhouette upholstery detail.
      box(lounge, 0.012, 0.018, 0.64, std(0x936b4e), 1.72, 0.52, z);
      ball(lounge, 0.018, metal, 2.29, 0.8, z);
    }
    const pillow = box(
      lounge,
      0.2,
      0.38,
      0.38,
      std(0x294954, { map: leatherMap }),
      2.24,
      0.77,
      1.53,
    );
    pillow.rotation.x = 0.22;
  }
  if (!livingModel) {
    const table = new Group();
    table.position.z = -0.55;
    lounge.add(table);
    // v3 coffee table and clutter
    box(table, 0.98, 0.055, 1.03, woodMat, 0.72, 0.42, 1.4);
    for (const x of [0.3, 1.13])
      for (const z of [0.97, 1.83])
        box(table, 0.035, 0.4, 0.035, metal, x, 0.2, z);
    box(table, 0.76, 0.025, 0.81, woodMat, 0.72, 0.12, 1.4);
    for (let i = 0; i < 5; i++) {
      const book = box(
        table,
        0.29,
        0.035,
        0.21,
        std(bookColors[i]),
        0.68,
        0.16 + i * 0.035,
        1.35,
      );
      book.rotation.y = i * 0.13;
    }
    const magazine = box(
      table,
      0.32,
      0.012,
      0.24,
      std(0xc3ac84),
      0.85,
      0.46,
      1.63,
    );
    magazine.rotation.y = 0.25;
    box(table, 0.26, 0.018, 0.18, std(0x344f5b), 0.47, 0.46, 1.3);
    cyl(table, 0.045, 0.04, 0.09, std(0xd8cbb1), 0.92, 0.5, 1.12);
    cyl(table, 0.036, 0.036, 0.002, std(0x28120b), 0.92, 0.546, 1.12);
    const mugHandleGeo = new TorusGeometry(0.029, 0.007, 6, 12);
    disposables.push(mugHandleGeo);
    const mugHandle = new Mesh(mugHandleGeo, std(0xd8cbb1));
    mugHandle.position.set(0.97, 0.51, 1.12);
    table.add(mugHandle);
    box(table, 0.07, 0.018, 0.19, metal, 0.48, 0.46, 1.68);
  }
  // v4: side table, cup, coffee table and its clutter, and the dumbbells.
  adoptModel("living", lounge, "living_main");
  // Floor lamp, desk shade and three suspended Edison bulbs; only two real practical lights.
  const lampsModel = models.sets.lamps;
  if (lampsModel) lounge.add(lampsModel); // v4: floor lamp, Edison and kitchen pendants
  if (!lampsModel) {
    cyl(lounge, 0.19, 0.2, 0.035, metal, 1.7, 0.02, 2.35);
    cyl(lounge, 0.015, 0.015, 1.67, metal, 1.7, 0.85, 2.35);
  }
  const warmGlow = std(0xffd49a, {
    emissive: 0xffae4f,
    emissiveIntensity: 2.3,
    roughness: 0.8,
  });
  if (!lampsModel) cyl(lounge, 0.14, 0.29, 0.32, warmGlow, 1.7, 1.77, 2.35);
  cyl(
    v3Setup,
    0.08,
    0.14,
    0.13,
    std(0x8a704d, { emissive: 0xffa451, emissiveIntensity: 0.32 }),
    -1.47,
    1.23,
    -2.06,
  );
  for (const [x, z, drop] of lampsModel
    ? []
    : [
        [-0.7, 1.7, 0.5],
        [0.15, 2.45, 0.75],
        [1.0, 0.5, 0.38],
      ]) {
    cyl(lounge, 0.009, 0.009, drop, metal, x, 3.3 - drop / 2, z);
    cyl(lounge, 0.035, 0.035, 0.08, metal, x, 3.26 - drop, z);
    const bulb = ball(lounge, 0.065, warmGlow, x, 3.16 - drop, z);
    bulb.scale.y = 1.35;
  }
  // Soft baked light pools and contact shadows: no shadow-map cost on phones.
  const glowMap = canvasTexture(
    (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, "rgba(255,255,255,.75)");
      g.addColorStop(0.25, "rgba(255,255,255,.3)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    },
    128,
    128,
  );
  const pool = (
    x: number,
    z: number,
    w: number,
    h: number,
    color: number,
    opacity: number,
  ) => {
    const p = plane(
      lounge,
      w,
      h,
      basic({
        map: glowMap,
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
      x,
      0.016,
      z,
    );
    p.rotation.x = -Math.PI / 2;
  };
  pool(-1.35, -1.5, 2.1, 1.6, 0xff953d, 0.15);
  pool(1.65, 2.25, 2, 2, 0xffb763, 0.2);
  pool(0, -1.6, 2, 1.3, 0xf0328e, 0.08);
  // The PC's cyan interior spills onto the floor beside its glass side panel.
  if (deskModel) pool(-0.12, -1.86, 0.75, 0.85, 0x5fd8ea, 0.27);
  for (const [x, z, w, h] of [
    [2.1, 0.85, 1.35, 2.7],
    [0.72, 0.85, 1.3, 1.5],
    [-2, -0.863, 1.25, 1.15],
  ]) {
    const p = plane(
      lounge,
      w,
      h,
      basic({
        map: glowMap,
        color: 0x000000,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      }),
      x,
      0.018,
      z,
    );
    p.rotation.x = -Math.PI / 2;
  }
  const neonMap = canvasTexture(neon, 1024, 256);
  plane(
    lounge,
    2.24,
    0.46,
    std(0xffffff, {
      map: neonMap,
      emissiveMap: neonMap,
      emissive: 0xffffff,
      emissiveIntensity: 0.86,
      transparent: true,
      depthWrite: false,
    }),
    0,
    2.676,
    -2.318,
  );
  // Wall display, a second desk monitor, keyboard keys, speakers and a real headset arc.
  const display = plane(
    lounge,
    1.28,
    0.74,
    basic({ map: screenTexture, color: 0x65e4de }),
    2.65,
    2.05,
    0.85,
  );
  display.rotation.y = -Math.PI / 2;
  box(lounge, 0.035, 0.82, 1.36, metal, 2.67, 2.05, 0.85);
  box(v3Setup, 0.37, 0.46, 0.03, metal, -0.38, 1.11, -2.18);
  plane(
    setupGroup,
    0.299,
    0.53,
    basic({ map: canvasTexture(profiler, 576, 1024), toneMapped: false }),
    -0.47,
    1.11,
    -2.161,
  );
  for (let row = 0; row < 4; row++)
    for (let k = 0; k < 13; k++)
      box(
        v3Setup,
        0.026,
        0.008,
        0.024,
        std(0x4b5360, {
          emissive: row % 2 ? 0x217078 : 0x702654,
          emissiveIntensity: 0.25,
        }),
        -1.2 + k * 0.033,
        0.795,
        -1.94 + row * 0.035,
      );
  const bandGeo = new TorusGeometry(0.082, 0.012, 8, 20, Math.PI);
  disposables.push(bandGeo);
  const band = new Mesh(bandGeo, metal);
  band.position.set(-1.38, 1.1, -2.1);
  v3Setup.add(band);
  for (const x of [-1.46, -1.3])
    box(v3Setup, 0.035, 0.075, 0.055, leather, x, 1.07, -2.1);
  for (const x of [-1.68, -0.03]) {
    box(v3Setup, 0.1, 0.18, 0.1, metal, x, 0.87, -2.22);
    const cone = ball(v3Setup, 0.032, std(0x6c7980), x, 0.88, -2.16);
    cone.scale.z = 0.2;
  }
  // Pinned papers between the larger project posters: a pencil sketch sheet,
  // a handwritten notes page, and a level-map doodle. Each paper has its own
  // texture; an earlier shared texture (a grid of framed triangles) read as
  // an image-placeholder icon and was replaced.
  const scribble = (
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    len: number,
    rnd: () => number,
  ) => {
    // One "word" of handwriting: a short wavy stroke with uneven humps.
    c.beginPath();
    c.moveTo(x, y);
    const humps = Math.max(2, Math.round(len / 7));
    for (let i = 1; i <= humps; i++)
      c.quadraticCurveTo(
        x + (len * (i - 0.5)) / humps,
        y - 3 - rnd() * 3,
        x + (len * i) / humps,
        y - (i % 2 ? 1 : 0),
      );
    c.stroke();
  };
  const paperBase = (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = "#d9cfb6";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(90,80,60,0.35)";
    c.lineWidth = 2;
    c.strokeRect(3, 3, w - 6, h - 6);
  };
  const seeded = (start: number) => {
    let s = start;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  };
  const sketchSheet = canvasTexture(
    (c, w, h) => {
      paperBase(c, w, h);
      const rnd = seeded(11);
      c.strokeStyle = "#55524c";
      c.lineWidth = 2;
      // Helmet study, top left: dome, brim, cross slit; stroked twice with a
      // slight offset for a sketchy hand.
      for (const o of [0, 1.6]) {
        c.globalAlpha = o ? 0.45 : 0.9;
        c.beginPath();
        c.arc(62 + o, 88, 32, Math.PI, 0);
        c.stroke();
        c.beginPath();
        c.moveTo(26 + o, 88);
        c.lineTo(98 + o, 88);
        c.moveTo(34 + o, 88);
        c.lineTo(34 + o, 118);
        c.moveTo(90 + o, 88);
        c.lineTo(90 + o, 118);
        c.moveTo(62 + o, 92);
        c.lineTo(62 + o, 112);
        c.moveTo(50 + o, 99);
        c.lineTo(74 + o, 99);
        c.stroke();
      }
      c.globalAlpha = 0.9;
      // Sword study, top right: diagonal blade, guard, pommel.
      c.beginPath();
      c.moveTo(204, 30);
      c.lineTo(160, 92);
      c.moveTo(168, 82);
      c.lineTo(188, 100);
      c.moveTo(176, 96);
      c.lineTo(186, 108);
      c.stroke();
      c.beginPath();
      c.arc(190, 112, 5, 0, Math.PI * 2);
      c.stroke();
      // Shield study, bottom left, cross inside.
      c.beginPath();
      c.moveTo(34, 152);
      c.lineTo(94, 152);
      c.lineTo(94, 192);
      c.quadraticCurveTo(94, 216, 64, 228);
      c.quadraticCurveTo(34, 216, 34, 192);
      c.closePath();
      c.stroke();
      c.beginPath();
      c.moveTo(64, 162);
      c.lineTo(64, 208);
      c.moveTo(46, 178);
      c.lineTo(82, 178);
      c.stroke();
      // Archway study, bottom right.
      c.beginPath();
      c.moveTo(150, 226);
      c.lineTo(150, 178);
      c.arc(182, 178, 32, Math.PI, 0);
      c.lineTo(214, 226);
      c.moveTo(162, 226);
      c.lineTo(162, 184);
      c.arc(182, 184, 20, Math.PI, 0);
      c.lineTo(202, 226);
      c.stroke();
      // Caption scribbles under the studies.
      c.strokeStyle = "#6b675e";
      c.lineWidth = 1.6;
      scribble(c, 34, 138, 52, rnd);
      scribble(c, 152, 138, 46, rnd);
      scribble(c, 40, 242, 48, rnd);
      scribble(c, 156, 242, 44, rnd);
    },
    256,
    256,
  );
  const notesPage = canvasTexture(
    (c, w, h) => {
      paperBase(c, w, h);
      const rnd = seeded(29);
      // Ruled lines and a margin.
      c.strokeStyle = "rgba(120,132,140,0.55)";
      c.lineWidth = 1;
      for (let y = 62; y < h - 12; y += 24) {
        c.beginPath();
        c.moveTo(10, y);
        c.lineTo(w - 10, y);
        c.stroke();
      }
      c.strokeStyle = "rgba(176,106,90,0.7)";
      c.beginPath();
      c.moveTo(30, 8);
      c.lineTo(30, h - 8);
      c.stroke();
      // Heading: taller scribbles plus an underline.
      c.strokeStyle = "#3c4148";
      c.lineWidth = 2.2;
      scribble(c, 40, 34, 62, rnd);
      scribble(c, 110, 34, 44, rnd);
      c.beginPath();
      c.moveTo(38, 42);
      c.lineTo(158, 42);
      c.stroke();
      // Body handwriting on the ruled lines; one line crossed out, one
      // phrase circled.
      c.lineWidth = 1.7;
      const rows = [56, 80, 104, 128, 152, 176, 200, 224];
      rows.forEach((y, ri) => {
        let x = ri % 3 === 2 ? 58 : 40;
        while (x < w - 46) {
          const len = 18 + rnd() * 30;
          scribble(c, x, y, len, rnd);
          x += len + 9;
        }
        if (ri === 3) {
          c.beginPath();
          c.moveTo(38, y - 2);
          c.lineTo(w - 30, y - 3);
          c.stroke();
        }
        if (ri === 5) {
          c.beginPath();
          c.ellipse(86, y - 3, 34, 10, -0.04, 0, Math.PI * 2);
          c.stroke();
        }
      });
    },
    256,
    256,
  );
  const mapDoodle = canvasTexture(
    (c, w, h) => {
      paperBase(c, w, h);
      const rnd = seeded(47);
      c.strokeStyle = "#55524c";
      c.lineWidth = 2;
      c.strokeRect(16, 16, w - 32, h - 32);
      // Rooms of a little dungeon, joined by corridors.
      const rooms: [number, number, number, number][] = [
        [30, 96, 52, 44],
        [104, 60, 60, 40],
        [104, 140, 44, 52],
        [176, 104, 56, 62],
        [52, 176, 40, 44],
      ];
      for (const [x, y, rw, rh] of rooms) c.strokeRect(x, y, rw, rh);
      c.beginPath();
      c.moveTo(82, 118);
      c.lineTo(104, 118);
      c.moveTo(134, 100);
      c.lineTo(134, 140);
      c.moveTo(148, 166);
      c.lineTo(176, 140);
      c.moveTo(82, 190);
      c.lineTo(104, 182);
      c.stroke();
      // Dashed path winding through.
      c.setLineDash([5, 5]);
      c.beginPath();
      c.moveTo(24, 226);
      c.quadraticCurveTo(90, 200, 120, 166);
      c.quadraticCurveTo(150, 130, 200, 120);
      c.stroke();
      c.setLineDash([]);
      // The X, in rust red.
      c.strokeStyle = "#8a3b2e";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(192, 118);
      c.lineTo(216, 142);
      c.moveTo(216, 118);
      c.lineTo(192, 142);
      c.stroke();
      // River along the bottom, forest blobs, compass.
      c.strokeStyle = "#5a6e7a";
      c.lineWidth = 1.8;
      for (const o of [0, 6]) {
        c.beginPath();
        c.moveTo(20, 236 + o - 6);
        for (let x = 20; x <= 236; x += 18)
          c.quadraticCurveTo(x + 9, 224 + o, x + 18, 232 + o - 4);
        c.stroke();
      }
      c.strokeStyle = "#5d6b52";
      for (let i = 0; i < 9; i++) {
        c.beginPath();
        c.arc(36 + rnd() * 60, 34 + rnd() * 26, 4 + rnd() * 3, 0, Math.PI * 2);
        c.stroke();
      }
      c.strokeStyle = "#55524c";
      c.beginPath();
      c.arc(216, 40, 13, 0, Math.PI * 2);
      c.moveTo(216, 52);
      c.lineTo(216, 30);
      c.moveTo(210, 38);
      c.lineTo(216, 29);
      c.lineTo(222, 38);
      c.stroke();
    },
    256,
    256,
  );
  const paperTextures = [sketchSheet, notesPage, mapDoodle];
  [
    [-1.92, 2.64, 0.5, 0.34],
    [-0.35, 1.8, 0.26, 0.33],
    [-2.38, 2.22, 0.34, 0.4],
  ].forEach(([x, y, w, h], i) => {
    const paper = plane(
      lounge,
      w,
      h,
      std(0xffffff, { map: paperTextures[i % paperTextures.length] }),
      x,
      y,
      -2.345,
    );
    paper.rotation.z = x * 0.04;
    ball(lounge, 0.011, std(0xa68051), x, y + h / 2 - 0.02, -2.33);
  });
  // Leaf silhouettes, stems and a trailing pothos at the window, rather than green spheres.
  // v4: the modeled plants set (fig, pothos, snake plant, rubber plant, basil)
  // replaces every v3 plant; the primitives below build only without it.
  const plantsModel = models.sets.plants;
  plantGroup.children
    .slice(plantsModel ? 0 : 1)
    .forEach((child: Group) => plantGroup.remove(child));
  if (plantsModel) plantGroup.add(plantsModel);
  for (let i = 0; i < (plantsModel ? 0 : 18); i++) {
    const a = i * 2.4,
      y = 0.35 + (i % 6) * 0.095;
    const stem = cyl(
      plantGroup,
      0.004,
      0.004,
      0.35,
      leaf,
      -2.32,
      y - 0.08,
      0.62,
      5,
    );
    stem.rotation.z = Math.sin(a) * 0.45;
    const l = ball(
      plantGroup,
      0.075,
      leaf,
      -2.32 + Math.cos(a) * 0.17,
      y,
      0.62 + Math.sin(a) * 0.17,
    );
    l.scale.set(0.35, 1.6, 0.6);
    l.rotation.z = a;
  }
  // Hanging pothos moved north over the Bible table in v3, clearing the
  // window light that now catches Mia on her cat tree.
  if (!plantsModel)
    cyl(lounge, 0.14, 0.1, 0.19, std(0x9b5d3b), -2.42, 2.86, 0.0);
  for (let vine = 0; vine < (plantsModel ? 0 : 5); vine++)
    for (let i = 0; i < 13; i++) {
      const z = 0.0 + Math.sin(i * 0.6 + vine) * 0.14,
        x = -2.41 + vine * 0.055,
        y = 2.8 - i * 0.09;
      const l = ball(lounge, 0.045, leaf, x, y, z);
      l.scale.set(0.5, 1.4, 1);
      l.rotation.z = i * 0.7;
      cyl(lounge, 0.003, 0.003, 0.11, leaf, x, y + 0.04, z, 5);
    }
  for (let i = 0; i < (models.sets.bookshelf ? 0 : 4); i++)
    box(
      shelfGroup,
      0.22,
      0.15,
      0.19,
      std(i % 2 ? 0x706350 : 0x263a47),
      -2.4,
      1.82 + i * 0.015,
      1.0 + i * 0.23,
    );

  // ---- v3: kitchen, hall, bedroom, bathroom and Mia's cat tree ----
  const apartment = buildApartment({
    scene,
    tier: options.tier,
    disposables,
    std,
    basic,
    box,
    cyl,
    ball,
    plane,
    canvasTexture,
    register: (root, id) => register(root, HOTSPOTS[id]),
    light,
    brickMat,
    woodMat,
    metal,
    leather,
    warmGlow,
    glowMap,
    rugMap,
    masonry,
    walnutMap,
    woodMap,
    models: models.sets,
  });

  const fixture = (
    name: string,
    id: string,
    _label: string,
    from: number[],
    at: number[],
  ) => {
    const g = new Group();
    scene.add(g);
    const item = name && models.sets.finishes?.getObjectByName(name);
    if (item) g.attach(item);
    register(g, {
      id,
      focusPosition: from as [number, number, number],
      focusTarget: at as [number, number, number],
    });
    return g;
  };
  const games = fixture(
    "GameRack",
    "games-shelf",
    "Games shelf",
    [1.35, 1.7, -0.68],
    [1.3, 0.51, -2.19],
  );
  const artBoard = fixture(
    "LetheFrame",
    "poster-lethecary",
    "The Lethecary",
    [-1.45, 1.7, 2.4],
    [-1.65, 1.76, 4.12],
  );
  const clockFrame = fixture(
    "Thermostat",
    "clock",
    "Kansas City",
    [-0.62, 1.7, 3.28],
    [-0.62, 1.5, 4.1],
  );
  const note = fixture(
    "Note",
    "contact",
    "Contact",
    [3.26, 1.7, -0.65],
    [3.27, 1.06, -1.68],
  );
  const shelf = fixture(
    "",
    "bookshelf",
    "Bookshelf",
    [-1.17, 1.7, 1.37],
    [-2.35, 1.21, 1.36],
  );
  shelf.add(shelfGroup);
  register(shelf, defs.get("bookshelf")!);
  const door = fixture(
    "",
    "door",
    "Front door",
    [0.53, 1.7, 2.73],
    [0.53, 1.45, 4.11],
  );
  if (models.sets.door) {
    door.add(models.sets.door);
    register(door, defs.get("door")!);
  }
  if (models.sets.finishes) scene.add(models.sets.finishes);
  const covers = [
    POSTERS[0],
    { def: { title: "The Lethecary" }, status: "In development" },
    ...POSTERS.slice(2),
  ];
  covers.forEach((p, i) => {
    const tex = canvasTexture(
      (c, w, h) => print(c, w, h, [0, 6, 2, 3, 4, 5][i], p.def.title, p.status),
      i === 1 ? 480 : 240,
      i === 1 ? 640 : 320,
    );
    const m = std(0xffffff, { map: tex, emissiveMap: tex, emissive: 0x777777 });
    if (i === 1)
      plane(artBoard, 0.545, 0.763, m, -1.65, 1.76, 4.136).rotation.y = Math.PI;
    plane(games, 0.147, 0.209, m, 0.48 + i * 0.336, 0.494, -2.191);
  });
  const clockMap = canvasTexture(() => {}, 512, 288);
  plane(
    clockFrame,
    0.43,
    0.247,
    basic({ map: clockMap }),
    -0.62,
    1.5,
    4.099,
  ).rotation.y = Math.PI;
  const noteTex = canvasTexture(
    (c, w, h) => {
      c.fillStyle = "#eeddb6";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#222532";
      c.font = "italic 34px Georgia";
      c.fillText("Write to me", 26, 123);
    },
    256,
    192,
  );
  plane(note, 0.202, 0.15, std(0xffffff, { map: noteTex }), 3.27, 1.07, -1.678);
  for (const id of ["games-shelf", "poster-lethecary", "clock", "contact"]) {
    const group = (
      {
        "games-shelf": games,
        "poster-lethecary": artBoard,
        clock: clockFrame,
        contact: note,
      } as Record<string, Group>
    )[id];
    register(group, defs.get(id)!);
  }
  batchShell(scene, disposables);
  indexPicking(scene);
  const mia = resident(apartment.mia, models.sets.lounge, host);
  const contactShadow = plane(
    scene,
    0.51,
    0.64,
    basic({
      map: glowMap,
      color: 0x000000,
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
    }),
    0,
    0.016,
    0,
  );
  contactShadow.rotation.x = -Math.PI / 2;
  // Small contact pools follow each paw independently and soften on lift.
  const contacts = mia.paws.map((paw) => {
    const pool = plane(
      apartment.mia,
      0.124,
      0.158,
      basic({
        map: glowMap,
        color: 0x000000,
        transparent: true,
        depthWrite: false,
      }),
      0,
      0.002,
      0,
    );
    pool.rotation.x = -Math.PI / 2;
    pool.userData.noPick = true;
    return { paw, pool };
  });
  // ---- Stage 2: exterior, rain, and water on the glass ----
  const streakCount = (high: number, standard: number, quest: number) =>
    options.tier === "high"
      ? high
      : options.tier === "quest"
        ? quest
        : standard;
  const exterior = buildExterior(
    {
      scene,
      tier: options.tier,
      reducedMotion,
      disposables,
      std,
      basic,
      canvasTexture,
      glowMap,
    },
    [
      {
        facing: "west",
        plane: -2.665,
        u0: -2.1,
        u1: 3.7,
        y0: 0.51,
        y1: 3.17,
        mullions: [-2.13, -0.66, 0.8, 2.26, 3.73],
        streaks: streakCount(56, 32, 16),
      },
      {
        facing: "north",
        plane: apartment.bedroomWindow.z - 0.07,
        u0: apartment.bedroomWindow.x0,
        u1: apartment.bedroomWindow.x1,
        y0: apartment.bedroomWindow.y0,
        y1: apartment.bedroomWindow.y1,
        mullions: [
          (apartment.bedroomWindow.x0 + apartment.bedroomWindow.x1) / 2,
        ],
        streaks: streakCount(14, 8, 5),
      },
    ],
  );

  // ---- Window cyan cast on the floor (v4 Stage 2, REFERENCE-PASS.md) ----
  // An additive spill laid on the floor in front of each window: brightest at
  // the glass, gone within ~2 m, broken into bands by the mullion shadows and
  // faintly streaked by the rain on the glass. One draw per window.
  const windowSpill = (
    u0: number,
    u1: number,
    mullions: number[],
    depth: number,
    opacity: number,
    place: (mesh: Mesh) => void,
  ) => {
    const span = u1 - u0;
    const map = canvasTexture(
      (c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, "rgba(255,255,255,1)");
        g.addColorStop(0.35, "rgba(255,255,255,.55)");
        g.addColorStop(0.7, "rgba(255,255,255,.16)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        c.globalCompositeOperation = "destination-out";
        // Mullion shadows: narrow at the glass, widening and softening into the room.
        for (const m of mullions) {
          const y = ((m - u0) / span) * h;
          for (let i = 0; i < 6; i++) {
            const half = (0.012 + i * 0.012) * (h / span);
            c.fillStyle = `rgba(0,0,0,${0.16 - i * 0.02})`;
            c.beginPath();
            c.moveTo(0, y - half * 0.4);
            c.lineTo(w, y - half);
            c.lineTo(w, y + half);
            c.lineTo(0, y + half * 0.4);
            c.fill();
          }
        }
        // Rain-streak shadows: faint lines running away from the glass.
        let seed = 7;
        const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 70; i++) {
          c.fillStyle = `rgba(0,0,0,${0.05 + rand() * 0.08})`;
          c.fillRect(
            rand() * w * 0.2,
            rand() * h,
            w * (0.4 + rand() * 0.6),
            1 + rand() * 1.5,
          );
        }
      },
      128,
      Math.min(1024, Math.round(span * 120)),
    );
    const mesh = new Mesh(
      new PlaneGeometry(depth, span),
      basic({
        map,
        color: 0x5ec2ff,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    disposables.push(mesh.geometry);
    mesh.rotation.x = -Math.PI / 2;
    mesh.renderOrder = 1;
    mesh.userData.daylight = opacity;
    place(mesh);
    scene.add(mesh);
  };
  // Living room: glazing along the west wall (z -2.1…3.7), spill toward +x.
  windowSpill(-2.1, 3.7, [-2.13, -0.66, 0.8, 2.26, 3.73], 2.1, 0.3, (m) =>
    m.position.set(-2.64 + 1.05, 0.014, 0.8),
  );
  // Bedroom: the north window, spill toward +z (the bed and the wardrobe front).
  {
    const bw = apartment.bedroomWindow;
    windowSpill(
      bw.x0 - 0.15,
      bw.x1 + 0.15,
      [(bw.x0 + bw.x1) / 2],
      2.2,
      0.26,
      (m) => {
        m.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
        m.position.set((bw.x0 + bw.x1) / 2, 0.016, bw.z + 0.02 + 1.1);
      },
    );
  }

  // ---- First-person camera and collision-aware stance glides ----
  const roomStance = (name: string) => {
    const r = ROOM_STANCES[name];
    return stanceFromTarget(
      new Vector3(r.position[0], EYE_HEIGHT, r.position[1]),
      new Vector3(...r.target),
    );
  };
  const doorway = roomStance("living");
  const current = cloneStance(doorway);
  let animFrom = cloneStance(doorway),
    animTo = cloneStance(doorway);
  let path: Vector3[] = [],
    pathLength = 0,
    animStart = -1,
    duration = FOCUS_MS;
  let lookYawTarget = 0,
    lookPitchTarget = 0,
    lookYaw = 0,
    lookPitch = 0;
  const keys = new Set<string>();
  const velocity = new Vector3();
  const listeners = new AbortController();
  const signal = listeners.signal;
  cleanup.push(() => listeners.abort());
  const cancelGlide = () => {
    animStart = -1;
    current.yaw += lookYaw;
    current.pitch = clamp(
      current.pitch + lookPitch,
      -LOOK_PITCH_LIMIT,
      LOOK_PITCH_LIMIT,
    );
    lookYaw = lookYawTarget = lookPitch = lookPitchTarget = 0;
  };
  // On longer walks, face down the corridor before turning toward the
  // destination. A fixed end-to-end interpolation can face a blank wall.
  const ahead = new Vector3();
  const alongPath = (distance: number, out: Vector3) => {
    for (let i = 1; i < path.length; i++) {
      const length = path[i].distanceTo(path[i - 1]);
      if (distance <= length || i === path.length - 1) {
        return out.lerpVectors(
          path[i - 1],
          path[i],
          length ? Math.min(1, distance / length) : 1,
        );
      }
      distance -= length;
    }
    return out.copy(current.position);
  };
  const turn = (a: number, b: number) =>
    Math.atan2(Math.sin(b - a), Math.cos(b - a));
  let landingYaw: number | undefined;
  const flyTo = (stance: Stance, straightOnly = false) => {
    landingYaw = undefined;
    const destination = stance.position.clone();
    destination.y = EYE_HEIGHT;
    const route = straightOnly
      ? clearLine(current.position, destination)
        ? [destination]
        : []
      : routeTo(current.position, destination);
    if (!route.length) {
      host.dataset.walk = "blocked";
      return false;
    }
    cancelGlide();
    velocity.set(0, 0, 0);
    animFrom = cloneStance(current);
    animTo = { ...stance, position: destination };
    // Always take the shortest yaw turn, including across +/- pi.
    animTo.yaw =
      current.yaw +
      Math.atan2(
        Math.sin(stance.yaw - current.yaw),
        Math.cos(stance.yaw - current.yaw),
      );
    path = [
      current.position.clone(),
      ...route.map((p) => new Vector3(p.x, EYE_HEIGHT, p.z)),
    ];
    pathLength = path
      .slice(1)
      .reduce((sum, p, i) => sum + p.distanceTo(path[i]), 0);
    duration =
      Math.max(FOCUS_MS, (pathLength / 1.65) * 1000) +
      (pathLength > 2 ? 1150 : 0);
    animStart = performance.now();
    host.dataset.walk = "moving";
    return true;
  };
  const climate = environment(
    scene,
    renderer,
    exterior,
    apartment,
    clockMap,
    host,
    signal,
  );
  const get = (id: string) => document.getElementById(id)!;
  const panel = get("panel") as HTMLDialogElement,
    index = get("index") as HTMLDialogElement;
  const content = get("content"),
    pins = get("pins"),
    prompt = get("prompt");
  const comfort = get("comfort") as HTMLInputElement;
  comfort.checked = reducedMotion;
  comfort.onchange = () => (reducedMotion = comfort.checked);
  const blocked = () => panel.open || index.open || host.hidden;
  const seen = new Set<string>();
  let focused = "",
    target = "",
    pointer = false,
    drag = false,
    showAll = false,
    keyboard = true;
  const coarse = matchMedia("(pointer:coarse)");
  const sticks = twinSticks(
    host,
    () => {
      cancelGlide();
      keyboard = pointer = drag = false;
    },
    tap,
    signal,
  );
  let downX = 0,
    downY = 0,
    clientX = 0,
    clientY = 0;
  const ray = new Raycaster(),
    ndc = new Vector2();
  const rays = (x: number, y: number) => {
    ndc.set((x / host.clientWidth) * 2 - 1, 1 - (y / host.clientHeight) * 2);
    ray.setFromCamera(ndc, camera);
    return ray
      .intersectObjects(scene.children, true)
      .find(({ object: o }: any) => {
        if (!o.isMesh || o.userData.noPick || o.material?.transparent)
          return false;
        if (o === pane) return true;
        for (let p = o; p; p = p.parent) if (!p.visible) return false;
        return true;
      });
  };
  const markers = directory.map((item) => {
    const def = defs.get(item.id);
    if (!def) throw Error("Missing hotspot " + item.id);
    const pin = document.createElement("i");
    pin.dataset.pin = item.id;
    pins.append(pin);
    return {
      item,
      def,
      pin,
      p: new Vector3(...def.focusTarget),
      x: 0,
      y: 0,
      visible: false,
    };
  });
  const mark = () => {
    for (const { item, pin } of markers) {
      const visited = seen.has(item.id);
      pin.classList.toggle("seen", visited);
      const button = index.querySelector<HTMLButtonElement>(
        '[data-id="' + item.id + '"]',
      )!;
      button.querySelector("span")!.textContent = visited ? "✓" : "→";
      button.setAttribute("aria-label", item.label + (visited ? ", seen" : ""));
    }
  };
  const hit = (x: number, y: number) => {
    const close = markers
      .filter(
        (m) =>
          m.visible &&
          Math.hypot(m.x - x, m.y - y) < (coarse.matches ? 22 : 12),
      )
      .sort(
        (a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y),
      )[0];
    if (close) return close.item.id;
    return rays(x, y)?.object.userData.hotspotId || "";
  };
  function save() {
    if (leaving) return;
    try {
      sessionStorage.setItem(
        "apartment",
        JSON.stringify({
          schema: 2,
          xyz: current.position.toArray(),
          yaw: current.yaw + lookYaw,
          pitch: current.pitch + lookPitch,
          focused,
          seen: [...seen],
          mia: mia.snapshot(),
          comfort: comfort.checked,
          weather: climate.snapshot(),
          hash: location.hash,
        }),
      );
    } catch {}
  }
  let leaving = false;
  const panelExtras = () => {
    const forecast = content.querySelector(".forecast"),
      alerts = content.querySelector(".alerts");
    if (forecast) forecast.textContent = climate.details();
    if (alerts) alerts.textContent = climate.alerts();
  };
  const stop = () => {
    keys.clear();
    sticks.stop();
    velocity.setScalar(0);
    drag = false;
  };
  // Pointer capture only keeps drag events on a target. Pointer lock
  // provides unbounded relative deltas and must start in a user gesture.
  const locked = () => document.pointerLockElement === canvas;
  const unlock = () => {
    if (locked()) document.exitPointerLock();
  };
  // Both restored and fresh sessions bind here, after the final renderer
  // has claimed its canvas. Never reuse a listener from a failed attempt.
  const lookButton = get("mouse-look");
  host.dataset.look =
    typeof canvas.requestPointerLock === "function" ? "free" : "drag";
  const requestLook = () => {
    if (blocked() || locked() || !canvas.requestPointerLock) return;
    canvas.focus({ preventScroll: true });
    host.dataset.look = "arming";
    try {
      const request = canvas.requestPointerLock();
      request?.catch(() => {
        if (!locked()) host.dataset.look = "drag";
      });
    } catch {
      host.dataset.look = "drag";
    }
  };
  if (!canvas.requestPointerLock) lookButton.setAttribute("disabled", "");
  lookButton.onclick = requestLook;
  document.addEventListener(
    "pointerlockchange",
    () => {
      stop();
      pointer = false;
      keyboard = true;
      canvas.style.cursor = locked() ? "none" : "grab";
      if (locked()) {
        if (blocked()) return unlock();
        cancelGlide();
        host.dataset.look = "locked";
      } else host.dataset.look = "free";
    },
    { signal },
  );
  document.addEventListener(
    "pointerlockerror",
    () => {
      if (!locked()) host.dataset.look = "drag";
    },
    { signal },
  );
  document.addEventListener(
    "mousemove",
    (e) => {
      if (!locked() || blocked()) return;
      if (!e.movementX && !e.movementY) return;
      cancelGlide();
      current.yaw -= e.movementX * 0.0025;
      current.pitch = clamp(
        current.pitch - e.movementY * 0.0025,
        -LOOK_PITCH_LIMIT,
        LOOK_PITCH_LIMIT,
      );
    },
    { signal },
  );
  cleanup.push(unlock);
  function close() {
    if (panel.open) panel.close();
    if (index.open) index.close();
    content.replaceChildren();
    focused = "";
    stop();
    canvas.focus({ preventScroll: true });
    save();
  }
  function open(id: string) {
    if (!byId.has(id)) return;
    unlock();
    stop();
    cancelGlide();
    if (index.open) index.close();
    seen.add(id);
    mark();
    focused = id;
    target = "";
    prompt.hidden = true;
    content.replaceChildren(
      ...Array.from(get("item-" + id).childNodes, (node) =>
        node.cloneNode(true),
      ),
    );
    content.querySelector("h2")!.id = "title";
    const widget = content.querySelector(".widget");
    if (widget) {
      const iframe = document.createElement("iframe");
      iframe.title = "Deadlight Tavern on Steam · actions open a new tab";
      iframe.src = "https://store.steampowered.com/widget/2071710/";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      widget.append(iframe);
    }
    get("copy").textContent = "Copy link";
    if (id === "door") {
      const begin = content.querySelector<HTMLButtonElement>("[data-begin]")!;
      if (coarse.matches) {
        content.querySelector("p")!.textContent =
          "Slide your left thumb to walk and your right thumb to look around. Tap an object to open it, or use the index to jump to a room.";
      }
      begin.id = "begin";
      begin.onclick = (e) => {
        close();
        teleport(roomStance("living"));
        const type = (e as PointerEvent).pointerType;
        if (
          type === "mouse" ||
          (!type && e.detail > 0 && matchMedia("(pointer:fine)").matches)
        )
          requestLook();
        save();
      };
    }
    panelExtras();
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    (id === "door"
      ? get("begin")
      : panel.querySelector<HTMLElement>(".close")!
    ).focus();
    save();
  }
  function teleport(s: Stance) {
    cancelGlide();
    stop();
    current.position.copy(s.position);
    current.yaw = s.yaw;
    current.pitch = s.pitch;
  }
  function focus(id: string) {
    const def = defs.get(id);
    if (!def) return;
    let pos = new Vector3(
        def.focusPosition[0],
        EYE_HEIGHT,
        def.focusPosition[2],
      ),
      at = new Vector3(...def.focusTarget);
    if (id === "cat") {
      at = apartment.mia.position.clone();
      at.y += 0.107;
      pos = at.clone().add(new Vector3(0.83, 0, 0.14));
      pos.y = EYE_HEIGHT;
      if (!canStand(pos) || mia.blocks(pos)) {
        for (let i = 0; i < 16; i++) {
          pos.set(
            at.x + 1.05 * Math.cos(i * 0.393),
            EYE_HEIGHT,
            at.z + 1.05 * Math.sin(i * 0.393),
          );
          if (canStand(pos) && !mia.blocks(pos) && roomAt(at) === roomAt(pos))
            break;
        }
      }
    }
    if (canStand(pos) && !mia.blocks(pos)) teleport(stanceFromTarget(pos, at));
    open(id);
  }
  function showIndex() {
    unlock();
    if (panel.open) close();
    else stop();
    cancelGlide();
    index.showModal();
  }
  get("map").onclick = showIndex;
  get("current").onclick = () => open("door");
  get("weather").onclick = () => open("clock");
  get("touch").onclick = () => {
    showAll = !showAll;
    pins.classList.toggle("all", showAll);
    get("touch").setAttribute("aria-pressed", String(showAll));
    canvas.focus();
  };
  get("leave").onclick = () => {
    leaving = true;
    try {
      sessionStorage.removeItem("apartment");
    } catch {}
    location.replace("/");
    if (location.pathname === "/" && !location.hash) location.reload();
  };
  get("copy").onclick = async () => {
    const url = location.origin + "/#" + focused;
    try {
      await navigator.clipboard.writeText(url);
      get("copy").textContent = "Link copied";
    } catch {
      get("copy").textContent = url;
    }
  };
  prompt.onclick = () => open(target);
  for (const d of [panel, index]) {
    d.querySelector<HTMLElement>(".close")!.onclick = close;
    d.addEventListener(
      "cancel",
      (e) => {
        e.preventDefault();
        close();
      },
      { signal },
    );
    d.onclick = (e) => {
      if (e.target === d) {
        const r = d.getBoundingClientRect();
        if (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        )
          close();
      }
    };
  }
  content.addEventListener(
    "click",
    (e) => {
      if ((e.target as HTMLElement).closest("a")) save();
    },
    { signal },
  );
  index
    .querySelectorAll<HTMLButtonElement>("[data-id]")
    .forEach((b) => (b.onclick = () => focus(b.dataset.id!)));
  index.querySelectorAll<HTMLButtonElement>("[data-room]").forEach(
    (b) =>
      (b.onclick = () => {
        close();
        const s = roomStance(b.dataset.room!);
        if (!flyTo(s)) teleport(s);
      }),
  );
  window.addEventListener("pagehide", save, { signal });
  window.addEventListener(
    "blur",
    () => {
      unlock();
      stop();
      save();
    },
    { signal },
  );
  window.addEventListener("hashchange", () => focus(location.hash.slice(1)), {
    signal,
  });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) {
        stop();
        save();
      }
    },
    { signal },
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.code === "KeyM" || (e.code === "Tab" && !blocked())) {
        e.preventDefault();
        if (!e.repeat) index.open ? close() : showIndex();
        return;
      }
      if (blocked()) return;
      keyboard = true;
      if (e.code === "Escape") {
        unlock();
        cancelGlide();
        return;
      }
      if ((e.target as HTMLElement)?.closest("button,a,input")) return;
      if (["KeyE", "Enter", "Space"].includes(e.code) && target) {
        e.preventDefault();
        open(target);
        return;
      }
      if (
        [
          "KeyW",
          "KeyA",
          "KeyS",
          "KeyD",
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
        ].includes(e.code)
      ) {
        e.preventDefault();
        cancelGlide();
        keys.add(e.code);
      }
    },
    { signal },
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), { signal });
  // Touch activation happens on pointerup. Suppress the compatibility
  // click so it cannot follow a link in a panel that just opened.
  for (const surface of [canvas, get("sticks")])
    surface.addEventListener("touchend", (e) => e.preventDefault(), {
      passive: false,
      signal,
    });
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || blocked()) return;
    if (locked()) {
      const id = hit(host.clientWidth / 2, host.clientHeight / 2);
      if (id) open(id);
      return;
    }
    // The first primary press belongs to look, even over a hotspot.
    // Request synchronously, before pointer capture or hit testing.
    if (
      e.pointerType === "mouse" &&
      !e.altKey &&
      host.dataset.look !== "drag" &&
      typeof canvas.requestPointerLock === "function"
    ) {
      requestLook();
      return;
    }
    drag = true;
    canvas.focus();
    keyboard = false;
    canvas.setPointerCapture(e.pointerId);
    clientX = downX = e.clientX;
    clientY = downY = e.clientY;
  };
  canvas.onpointermove = (e) => {
    if (locked()) return;
    keyboard = false;
    pointer = true;
    if (drag) {
      cancelGlide();
      current.yaw -= (e.clientX - clientX) * YAW_RATE;
      current.pitch = clamp(
        current.pitch - (e.clientY - clientY) * PITCH_RATE,
        -LOOK_PITCH_LIMIT,
        LOOK_PITCH_LIMIT,
      );
    }
    clientX = e.clientX;
    clientY = e.clientY;
  };
  canvas.onpointerup = (e) => {
    if (!drag) return;
    drag = false;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > CLICK_TRAVEL) return;
    tap(e.clientX, e.clientY);
  };
  function tap(x: number, y: number) {
    if (blocked()) return;
    const id = hit(x, y);
    if (id) {
      open(id);
      return;
    }
    const p = rays(x, y)?.point;
    if (p && p.y < 0.09 && canStand(p) && !mia.blocks(p))
      flyTo({ ...current, position: p });
  }
  canvas.onpointercancel = () => (drag = false);
  canvas.onpointerleave = () => (pointer = false);
  let lastPick = -1,
    lastRoom = "",
    lastX = -1,
    lastY = -1;
  const screenPoint = new Vector3();
  function cues(now: number) {
    const room = roomAt(camera.position) ?? "hall";
    if (lastRoom !== room) {
      lastRoom = room;
      get("current").textContent = rooms[room];
      index
        .querySelectorAll<HTMLButtonElement>("[data-room]")
        .forEach((b) => b.classList.toggle("here", room === b.dataset.room));
    }
    const w = host.clientWidth,
      h = host.clientHeight;
    const modal = blocked();
    if (pins.hidden !== modal) pins.hidden = modal;
    if (modal) {
      if (!prompt.hidden) prompt.hidden = true;
      return;
    }
    for (const m of markers) {
      if (m.item.id === "cat") m.p.copy(apartment.mia.position).y += 0.114;
      screenPoint.copy(m.p).project(camera);
      m.x = ((screenPoint.x + 1) * w) / 2;
      m.y = ((1 - screenPoint.y) * h) / 2;
      m.visible =
        m.item.room === room &&
        screenPoint.z < 1 &&
        screenPoint.z > 0 &&
        m.x > 8 &&
        m.x < w - 8 &&
        m.y > 74 &&
        m.y < h - 14;
      if (m.pin.hidden === m.visible) m.pin.hidden = !m.visible;
      if (m.visible)
        m.pin.style.transform = "translate(" + m.x + "px," + m.y + "px)";
    }
    if (now - lastPick > 115 || clientX !== lastX || clientY !== lastY) {
      lastX = clientX;
      lastY = clientY;
      lastPick = now;
      const mouse = !locked() && !keyboard && pointer && !drag;
      const id = hit(mouse ? clientX : w / 2, mouse ? clientY : h / 2);
      const match = markers.find((m) => m.item.id === id);
      target =
        match && match.p.distanceTo(camera.position) < (mouse ? 5 : 2.9)
          ? id
          : "";
      for (const m of markers)
        m.pin.classList.toggle("hot", m.item.id === target);
      canvas.style.cursor = locked()
        ? "none"
        : drag
          ? "grabbing"
          : mouse && id && host.dataset.look === "drag"
            ? "pointer"
            : "grab";
      if (prompt.hidden === !!target) prompt.hidden = !target;
      if (target) {
        const label =
          (keyboard && !coarse.matches ? "E  ·  " : "") +
          byId.get(target)!.label;
        if (prompt.textContent !== label) prompt.textContent = label;
      }
    }
  }
  const resize = () => {
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 78 : 68;
    camera.updateProjectionMatrix();
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  cleanup.push(() => observer.disconnect());
  host.dataset.quality = options.tier;
  let saved: any;
  try {
    saved = JSON.parse(sessionStorage.getItem("apartment") ?? "null");
  } catch {}
  if (
    saved &&
    (saved.schema !== 2 ||
      !Array.isArray(saved.xyz) ||
      saved.xyz.length !== 3 ||
      !saved.xyz.every(Number.isFinite) ||
      !Number.isFinite(saved.pitch) ||
      !Number.isFinite(saved.yaw) ||
      !Array.isArray(saved.seen))
  )
    saved = null;
  const deep = location.hash.slice(1);
  let auditing = false;
  if (import.meta.env.DEV) {
    const jump = new URLSearchParams(location.search).get("room-stance");
    if (jump) {
      auditing = true;
      if (ROOM_STANCES[jump]) teleport(roomStance(jump));
      else {
        const [x, z, yaw, pitch] = jump.split(",").map(Number);
        if ([x, z, yaw, pitch].every(Number.isFinite))
          teleport({ position: new Vector3(x, EYE_HEIGHT, z), yaw, pitch });
      }
    }
    host.addEventListener(
      "room-test-focus",
      ((e: CustomEvent) => focus(e.detail)) as EventListener,
      { signal },
    );
    host.addEventListener(
      "view",
      ((e: CustomEvent) => {
        const [x, y, z, tx, ty, tz, fov] = e.detail;
        teleport(
          stanceFromTarget(new Vector3(x, y, z), new Vector3(tx, ty, tz)),
        );
        camera.fov = fov || 68;
        camera.updateProjectionMatrix();
      }) as EventListener,
      { signal },
    );
  }
  if (saved && !auditing) {
    saved.seen?.forEach((id: string) => seen.add(id));
    mia.restore(saved.mia);
    comfort.checked = reducedMotion = saved.comfort ?? reducedMotion;
  }
  mark();

  let visible = true;
  const intersection = new IntersectionObserver(
    (entries) => (visible = entries[0].isIntersecting),
  );
  intersection.observe(canvas);
  cleanup.push(() => intersection.disconnect());
  let awakeSeconds = 0,
    thermal = false;
  let last = performance.now(),
    sampleStart = last,
    frames = 0;
  let lightCount = 0;
  scene.traverse((o: any) => {
    if (o.isLight) lightCount++;
  });
  if (lightCount > 30) throw new Error(`Light budget exceeded: ${lightCount}`);
  cleanup.push(
    () => {
      scene.traverse((o: any) => {
        if (!o.isMesh) return;
        o.geometry.dispose();
        for (const m of [o.material].flat()) {
          for (const tex of Object.values(m) as any[])
            if (tex?.isTexture) tex.dispose();
          m.dispose();
        }
      });
      for (const item of disposables) item.dispose();
    },
    () => renderer.setAnimationLoop(null),
  );
  // Keep the front door up through the first frame and shader preparation.
  camera.position.copy(current.position);
  camera.rotation.set(current.pitch, current.yaw, 0, "YXZ");
  camera.updateMatrixWorld();
  climate.update(performance.now());
  // Compile and upload even the surfaces behind the entry camera. Otherwise
  // the first turn into the hall can block on a new pipeline or texture.
  function includeOffscreen(root: Group) {
    const restore: Mesh[] = [];
    root.traverseVisible((o: Mesh) => {
      if (o.isMesh && o.frustumCulled) {
        restore.push(o);
        o.frustumCulled = false;
      }
    });
    return () => {
      for (const o of restore) o.frustumCulled = true;
    };
  }
  const restoreCulling = includeOffscreen(scene);
  await renderer.compileAsync(scene, camera);
  renderer.render(scene, camera);
  restoreCulling();
  // A modal reaches the top layer even over a hidden loading stage.
  // Expose entry actions only once this canvas has rendered successfully.
  if (!auditing) {
    if (saved && saved.hash === location.hash) {
      teleport({
        position: new Vector3(saved.xyz[0], EYE_HEIGHT, saved.xyz[2]),
        yaw: saved.yaw,
        pitch: saved.pitch,
      });
      if (byId.has(saved.focused)) open(saved.focused);
    } else if (byId.has(deep)) focus(deep);
    else focus("door");
  }
  // Start the next requests only after the first interactive frame. One
  // decode at a time bounds upload work and avoids a burst of bitmap resizes.
  async function furnish() {
    stream.hidden = false;
    for (const name of details) {
      stream.textContent = "Loading furnishings · " + loaded + " / " + total;
      await new Promise(requestAnimationFrame);
      if (signal.aborted) return;
      const detail = await loadModels([name], options.tier, anisotropy);
      const model = detail.sets[name];
      if (!model || signal.aborted) continue;
      indexPicking(model);
      const restore = includeOffscreen(model);
      apartment.mountDetail(name, model);
      // Wait until the animation loop has submitted a frame with this set.
      await new Promise(requestAnimationFrame);
      restore();
      if (signal.aborted) return;
      textureBytes += detail.textureBytes;
      host.dataset.models = String(++loaded);
    }
    if (loaded === total) stream.hidden = true;
    else
      stream.textContent =
        "Some furnishings couldn’t load · " + loaded + " / " + total;
  }
  void furnish().catch((error) => {
    console.warn("Room detail unavailable", error);
    stream.textContent = "Some furnishings couldn’t load.";
  });
  last = sampleStart = performance.now();
  renderer.setAnimationLoop(() => {
    const now = performance.now(),
      dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (document.hidden || host.hidden || !visible) return;
    awakeSeconds += dt;
    if (!thermal && options.tier !== "high" && awakeSeconds > 360) {
      thermal = true;
      renderer.setPixelRatio(Math.min(1, window.devicePixelRatio));
      resize();
    }
    if (animStart >= 0) {
      const t = reducedMotion ? 1 : Math.min(1, (now - animStart) / duration);
      const longWalk = pathLength > 2 && !reducedMotion;
      const travel = longWalk
        ? clamp((duration * t - 300) / (duration - 1150), 0, 1)
        : t;
      const e = smoothstep(travel);
      alongPath(pathLength * e, current.position);
      if (longWalk && travel < 1) {
        alongPath(pathLength * e + 0.87, ahead).sub(current.position);
        if (ahead.lengthSq() > 0.002) {
          const delta = turn(current.yaw, Math.atan2(-ahead.x, -ahead.z));
          current.yaw += clamp(
            delta * (1 - Math.exp(-dt * 7)),
            -dt * 2.85,
            dt * 2.85,
          );
        }
        current.pitch = lerp(
          animFrom.pitch,
          -0.1,
          smoothstep(Math.min(1, (t * duration) / 700)),
        );
      } else if (longWalk) {
        landingYaw ??= current.yaw;
        const amount = smoothstep(clamp(1 - (duration * (1 - t)) / 850, 0, 1));
        current.yaw = landingYaw + turn(landingYaw, animTo.yaw) * amount;
        current.pitch = lerp(-0.1, animTo.pitch, amount);
      } else {
        current.yaw = lerp(animFrom.yaw, animTo.yaw, e);
        current.pitch = lerp(animFrom.pitch, animTo.pitch, e);
      }
      if (t >= 1) {
        animStart = -1;
        host.dataset.walk = "arrived";
      }
    } else {
      const turnBy = sticks.turn(dt);
      current.yaw +=
        turnBy.yaw +
        dt *
          1.48 *
          (Number(keys.has("ArrowLeft")) - Number(keys.has("ArrowRight")));
      current.pitch = clamp(
        current.pitch +
          turnBy.pitch +
          dt *
            1.2 *
            (Number(keys.has("ArrowUp")) - Number(keys.has("ArrowDown"))),
        -1.25,
        1.25,
      );
      let forward =
        Number(keys.has("KeyW")) - Number(keys.has("KeyS")) - sticks.walk.y;
      let side =
        Number(keys.has("KeyD")) - Number(keys.has("KeyA")) + sticks.walk.x;
      const length = Math.hypot(side, forward);
      if (length > 1) {
        forward /= length;
        side /= length;
      }
      const yaw = current.yaw + lookYaw,
        speed = 1.65,
        ease = 1 - Math.exp(-dt * (length ? 18 : 32));
      velocity.x +=
        ((side * Math.cos(yaw) - forward * Math.sin(yaw)) * speed -
          velocity.x) *
        ease;
      velocity.z +=
        ((-forward * Math.cos(yaw) - side * Math.sin(yaw)) * speed -
          velocity.z) *
        ease;
      const next = current.position.clone();
      next.x += velocity.x * dt;
      if (canStand(next) && !mia.blocks(next)) current.position.x = next.x;
      else velocity.x = 0;
      next.copy(current.position);
      next.z += velocity.z * dt;
      if (canStand(next) && !mia.blocks(next)) current.position.z = next.z;
      else velocity.z = 0;
    }
    const ease = 1 - Math.exp(-dt * 14);
    lookYaw += (lookYawTarget - lookYaw) * ease;
    lookPitch += (lookPitchTarget - lookPitch) * ease;
    camera.position.copy(current.position);
    camera.rotation.set(
      current.pitch + lookPitch,
      current.yaw + lookYaw,
      0,
      "YXZ",
    );
    camera.updateMatrixWorld();
    mia.update(dt, camera.position, climate.update(now), thermal);
    if (panel.open && now - lastPick > 1000) {
      panelExtras();
      lastPick = now;
    }
    contactShadow.position.copy(apartment.mia.position);
    const surface = pileHeight(apartment.mia.position);
    contactShadow.position.y += surface + 0.003;
    for (const { paw, pool } of contacts) {
      const { x, y, z } = paw.position;
      pool.position.set(x, 0.0018 + surface, z);
      pool.material.opacity =
        0.96 * clamp(1 - (y - 0.017 - surface) / 0.052, 0, 1);
      pool.visible = !mia.airborne() && pool.material.opacity > 0.01;
    }
    contactShadow.visible = !mia.airborne();
    cues(now);
    apartment.update(now);
    exterior.update(dt);
    renderer.render(scene, camera);
    if (import.meta.env.DEV) {
      frames++;
      if (now - sampleStart > 2000) {
        host.dataset.fps = ((frames * 1000) / (now - sampleStart)).toFixed(1);
        sampleStart = now;
        frames = 0;
      }
      host.dataset.position = current.position
        .toArray()
        .map((n: number) => n.toFixed(3))
        .join(",");
      host.dataset.yaw = (current.yaw + lookYaw).toFixed(3);
      host.dataset.lights = String(lightCount);
      host.dataset.textureMib = (textureBytes / 1048576).toFixed(1);
      host.dataset.toneMapping =
        renderer.toneMapping === ACESFilmicToneMapping
          ? `aces-filmic@${renderer.toneMappingExposure}`
          : String(renderer.toneMapping);
      host.dataset.room = roomAt(current.position) ?? "";
    }
  });
}
