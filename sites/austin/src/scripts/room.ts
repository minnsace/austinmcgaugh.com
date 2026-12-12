import { print } from "./print";
import { batchShell } from "./batch";
import { resident } from "./mia";
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BoxGeometry,
  BoxHelper,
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
import { brick, timber, hide, carpet, neon } from "./room-surfaces";
import { canStand, clearLine, roomAt, routeTo } from "./room-navigation";
import { buildApartment } from "./room-apartment";
import { buildExterior } from "./room-exterior";
import { loadModels } from "./room-models";
import type { ModelSet } from "./room-models";
import { EYE_HEIGHT, smoothstep } from "@digital-forge/runtime";
import type { QualityTier } from "@digital-forge/runtime";

/**
 * Night apartment (v3): the v2 loft is now the living room of a 12 m × 9 m
 * eighth-floor apartment with a kitchen, hall, bedroom and bathroom
 * (room-apartment.ts), looking out through two windows onto a real city
 * (room-exterior.ts).
 *
 * Texture GPU budget (RGBA8 + mipmaps, every canvas counted at upload, no
 * external textures; dev builds expose the measured total as
 * data-texture-mib): high 43.4 MiB < 48, standard 17.0 MiB < 18, quest
 * 11.5 MiB < 12; quiet allocates none. Canvas caps 1024 / 512 / 384 px;
 * tiling wall, tile, stone and floor-roughness canvases 512 / 256 / 128 px;
 * glass droplet maps 512 / 256 / 128 px. DPR 1.75 / 1.25 / 1.
 *
 * Lights: hard cap 9 for the whole apartment, asserted at start-up — the
 * hemisphere fill, four living-room practicals (desk, floor lamp, window,
 * neon), one each for the kitchen pendant, bedroom lamp and bathroom
 * vanity, and the bedroom window's cool fill (v4, Stage 2: the far half of
 * the bedroom reads as dim rather than void). No shadow maps, render targets, full-screen bloom or reflection
 * buffers; glow is baked into emissive cards and additive light-pool decals,
 * contact shadows and wall-base AO are decals, so the WebGL2 fallback has
 * the same grade without a postprocessing pass.
 *
 * Tone mapping: ACES Filmic, exposure 1.0 (v2 was AgX at 1.32).
 *
 * Exterior per tier (high / standard / quest): building layers 3 / 3 / 3
 * (one merged draw each), rain sheets per window 3 / 2 / 1, glass streaks
 * living 56 / 32 / 16 and bedroom 14 / 8 / 5 (one instanced draw per window).
 * Quiet never starts the renderer, so it has no rain at all.
 * All three classes come from three/webgpu; never mix the legacy bundle.
 */

export interface RoomCardElements {
  root: HTMLElement;
  title: HTMLElement;
  line: HTMLElement;
  link: HTMLAnchorElement;
  close: HTMLButtonElement;
}

export interface RoomOptions {
  canvas: HTMLCanvasElement;
  tier: QualityTier;
  reducedMotion: boolean;
  card: RoomCardElements;
  backButton: HTMLButtonElement;
}

export interface RoomHandle {
  dispose(): void;
}

interface HotspotDef {
  id: string;
  title: string;
  line: string;
  href: string;
  linkLabel: string;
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

/**
 * Hotspot copy. The Bible, Daily Verse, and After Vespers links point at
 * /projects/ until those project pages land on main (they exist only on
 * the seo/phase-1 branch); retarget them together with the fallback list
 * in home3d.astro.
 */
const HOTSPOTS: Record<string, HotspotDef> = {
  bible: {
    id: "bible",
    title: "My Bible",
    line: "Where the day starts — morning prayer, then code.",
    href: "/projects/",
    linkLabel: "Browse the projects",
    focusPosition: [-1.45, 1.12, 0.25],
    focusTarget: [-2.32, 0.6, -0.5],
  },
  setup: {
    id: "setup",
    title: "The gaming setup",
    line: "Where the work happens. BeThere Immersive by day, Minnsace by night.",
    href: "/projects/",
    linkLabel: "See the projects",
    focusPosition: [-0.95, 1.45, -0.5],
    focusTarget: [-0.95, 1.0, -2.1],
  },
  cross: {
    id: "cross",
    title: "The cross",
    line: "The center of the room, and of everything else in it.",
    href: "/about/",
    linkLabel: "About Austin",
    focusPosition: [-0.95, 1.85, -1.0],
    focusTarget: [-0.95, 2.12, -2.37],
  },
  chair: {
    id: "chair",
    title: "The reading chair",
    line: "Most mornings start here, not at the desk.",
    href: "/about/",
    linkLabel: "About Austin",
    focusPosition: [-0.85, 1.35, -0.25],
    focusTarget: [-2.0, 0.7, -1.3],
  },
  cat: {
    id: "cat",
    title: "Mia",
    line: "Five years old, top of the cat tree, runs the place anyway.",
    href: "/about/",
    linkLabel: "About Austin",
    // Mia sits on the top perch with her head at eye level (~1.65 m).
    focusPosition: [-1.2, 1.7, 3.29],
    focusTarget: [-2.27, 1.74, 3.29],
  },
  window: {
    id: "window",
    title: "The window",
    line: "Rain on the glass. The city stays awake while the journal gets written.",
    href: "/journal/",
    linkLabel: "Read the journal",
    focusPosition: [-1.1, 1.6, -0.35],
    focusTarget: [-2.68, 1.55, -1.9],
  },
  // ---- v3 apartment hotspots ----
  counter: {
    id: "counter",
    title: "The kitchen counter",
    line: "Coffee first. Then whatever is on the workbench this week.",
    href: "/workshop/",
    linkLabel: "Open the workshop",
    focusPosition: [4.6, 1.7, -0.65],
    focusTarget: [4.7, 0.95, -2.1],
  },
  fridge: {
    id: "fridge",
    title: "The fridge screen",
    line: "Grocery list, Mia's vet day, and room for a note from you.",
    href: "/contact/",
    linkLabel: "Leave a note",
    focusPosition: [3.22, 1.7, -0.75],
    focusTarget: [3.28, 1.42, -1.7],
  },
  bed: {
    id: "bed",
    title: "The bed",
    line: "Lamplight, rain on the glass, and the day written down before sleep.",
    href: "/journal/",
    linkLabel: "Read the journal",
    focusPosition: [7.0, 1.7, 1.55],
    focusTarget: [8.4, 0.6, -0.3],
  },
  mirror: {
    id: "mirror",
    title: "Daily Verse, on the mirror",
    line: "One verse every morning before anything else gets a say. The app does the same for anyone.",
    href: "/projects/",
    linkLabel: "See Daily Verse",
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
  bedroom: { position: [6.95, 1.9], target: [8.7, 0.75, -0.6] },
  bathroom: { position: [6.05, 4.75], target: [6.9, 1.2, 6.6] },
};

function posterDef(
  id: string,
  title: string,
  line: string,
  href: string,
  linkLabel: string,
  x: number,
  y: number,
): HotspotDef {
  return {
    id,
    title,
    line,
    href,
    linkLabel,
    focusPosition: [x, y + 0.32, -0.8],
    focusTarget: [x, y, -2.37],
  };
}

const POSTERS: { def: HotspotDef; bg: string; status: string }[] = [
  {
    def: posterDef(
      "poster-deadlight-tavern",
      "Deadlight Tavern",
      "Published. A free-to-play tavern on Steam, and the first Minnsace release.",
      "/projects/deadlight-tavern/",
      "Open the project",
      0.5,
      2.02,
    ),
    bg: "#6e2a24",
    status: "Published · Steam",
  },
  {
    def: posterDef(
      "poster-daily-verse",
      "Daily Verse",
      "Published. Bible puzzles for iOS and Android — one verse, one puzzle, every day.",
      "/projects/",
      "See all projects",
      1.3,
      2.02,
    ),
    bg: "#2c4a73",
    status: "Published · Mobile",
  },
  {
    def: posterDef(
      "poster-after-vespers",
      "After Vespers",
      "In the works. A short, quiet game about the hour after evening prayer.",
      "/projects/",
      "See all projects",
      2.1,
      2.02,
    ),
    bg: "#453659",
    status: "In the works",
  },
  {
    def: posterDef(
      "poster-absolution",
      "ABSOLUTION",
      "In the works in the Forge — an exorcist, a vampire, and a town held hostage by its dead.",
      "/projects/",
      "See all projects",
      0.5,
      1.08,
    ),
    bg: "#26262e",
    status: "In the works · Forge",
  },
  {
    def: posterDef(
      "poster-narrowgate",
      "NARROWGATE",
      "In the works. The big one — a full game built in the Forge.",
      "/projects/",
      "See all projects",
      1.3,
      1.08,
    ),
    bg: "#2c4a3a",
    status: "In the works · Forge",
  },
  {
    def: posterDef(
      "poster-mossback",
      "Mossback",
      "The Forge benchmark that became a playable demo on itch.io.",
      "/projects/",
      "See all projects",
      2.1,
      1.08,
    ),
    bg: "#4c5e2a",
    status: "Playable · itch.io",
  },
];

export async function startRoom(
  host: HTMLElement,
  options: RoomOptions,
): Promise<RoomHandle> {
  const { canvas, card, backButton } = options;
  const reducedMotion = options.reducedMotion;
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
    antialias: true,
    powerPreference: "high-performance",
  });
  // v2 shipped AgX at exposure 1.32. v3 uses ACES Filmic: deeper blacks and
  // a filmic shoulder on the practicals, matching the references' contrast.
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = SRGBColorSpace;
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
  const MODEL_SETS: ModelSet[] = ["sofa", "bed", "desk", "kitchen", "cattree", "mia", "lounge", "finishes", "bookshelf", "bath", "living", "wardrobe", "lamps", "frames", "rugs", "plants", "door"];
  const modelsReady = loadModels(
    MODEL_SETS,
    options.tier,
    options.tier === "high" ? 8 : 4,
  );

  const scene = new Scene();
  scene.background = new Color(0x030711);

  // Far plane reaches the 35 m building layer and the sky dome beyond it.
  const camera = new PerspectiveCamera(68, 1, 0.05, 220);

  // Lighting first: separate warm practical pools and cool window/screen spill.
  // Apartment light budget, hard cap 9: this hemisphere + four living-room
  // practicals here + kitchen pendant, bedroom lamp, bathroom vanity light and
  // bedroom window fill (added in room-apartment.ts). Every other glow is
  // emissive or a decal. The v4 reference pass (docs/room-v4/REFERENCE-PASS.md)
  // sets the balance: warm 2700–3000K practicals are the key wherever a person
  // sits; each window throws a cool cast that falls off within about 2 m of
  // the glass, so the hand-off to warm happens mid-room.
  // Ambient pulled down from v2's 0.22: the practicals carry each room.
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
  light(0xffb566, 6.5, 3.7, -1.45, 1.55, -1.95); // desk / plain wooden cross
  light(0xffbc72, 15, 5.0, 1.7, 1.65, 2.35); // floor lamp / leather / Mia
  light(0xc2dbff, 5.5, 3.2, -1.95, 1.95, 2.45); // window
  light(0xff369d, 7, 3.6, 0.7, 2.65, -2.05); // sign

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
      options.tier === "high" ? 1024 : options.tier === "quest" ? 384 : 512;
    const scale = Math.min(1, cap / Math.max(w, h));
    el.width = Math.round(w * scale);
    el.height = Math.round(h * scale);
    textureBytes += (el.width * el.height * 4 * 4) / 3;
    const ctx = el.getContext("2d");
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

  const masonry = canvasTexture(brick, 1024, 1024);
  const woodMap = canvasTexture(timber, 1024, 1024);
  const leatherMap = canvasTexture(hide, 512, 512);
  const rugMap = canvasTexture(carpet, 768, 1024);
  const brickRoughness = canvasTexture(
    (ctx, w, h) => {
      brick(ctx, w, h);
      const pixels = ctx.getImageData(
        0,
        0,
        ctx.canvas.width,
        ctx.canvas.height,
      );
      for (let i = 0; i < pixels.data.length; i += 4) {
        const roughness = 205 + Math.round(pixels.data[i] * 0.23);
        pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = roughness;
      }
      ctx.putImageData(pixels, 0, 0);
    },
    1024,
    1024,
  );
  brickRoughness.colorSpace = "";
  // A step deeper than v2 toward the references' mood.
  const brickMat = std(0xf0ddd1, {
    map: masonry,
    bumpMap: masonry,
    bumpScale: 0.035,
    roughnessMap: brickRoughness,
    roughness: 1,
  });
  // Floor roughness varies with the grain: worn boards shine, seams don't.
  const woodRoughness = canvasTexture(
    (ctx, w, h) => {
      timber(ctx, w, h);
      const pixels = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
      for (let i = 0; i < pixels.data.length; i += 4) {
        const v = 120 + Math.round((255 - pixels.data[i] * 2.2) * 0.45);
        pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = clamp(v, 70, 240);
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
  plane(roomGroup, 5.4, 3.3, brickMat, 0, 1.65, -2.4);
  // The east wall is built by room-apartment.ts, with the kitchen and hall
  // doorways cut through it.
  const frontWall = plane(roomGroup, 5.4, 3.3, brickMat, 0, 1.65, 4.2);
  frontWall.rotation.y = Math.PI;
  // Window wall: brick only around the glazing opening (z -2.1…3.7,
  // y 0.51…3.17), so the real exterior shows through the glass.
  for (const [w, h, y, z] of [
    [6.6, 0.51, 0.255, 0.9],
    [6.6, 0.13, 3.235, 0.9],
    [0.3, 2.66, 1.84, -2.25],
    [0.5, 2.66, 1.84, 3.95],
  ]) {
    const strip = plane(roomGroup, w, h, brickMat, -2.7, y, z);
    strip.rotation.y = Math.PI / 2;
  }
  const ceiling = plane(roomGroup, 5.4, 6.6, std(0x161a20), 0, 3.3, 0.9);
  ceiling.rotation.x = Math.PI / 2;
  for (const z of [-2.25, 0, 2.25, 4.05])
    box(roomGroup, 5.4, 0.13, 0.13, metal, 0, 3.17, z);
  box(roomGroup, 5.4, 0.12, 0.06, woodMat, 0, 0.06, -2.36);
  for (const [z0, z1] of [
    [-2.4, -2.2],
    [-0.6, 2.75],
    [3.95, 4.2],
  ])
    box(roomGroup, 0.06, 0.12, z1 - z0, woodMat, 2.67, 0.06, (z0 + z1) / 2);
  // Industrial conduit (the front door follows once the models load).
  for (const y of [2.99, 3.06]) {
    const pipe = cyl(roomGroup, 0.018, 0.018, 5.4, metal, 0, y, -2.29);
    pipe.rotation.z = Math.PI / 2;
  }

  // ---- Hotspot registry ----
  const defs = new Map<string, HotspotDef>();
  const helpers = new Map<string, BoxHelper>();
  const register = (root: Group, def: HotspotDef) => {
    root.traverse((child: any) => {
      child.userData.hotspotId = def.id;
    });
    defs.set(def.id, def);
    const helper = new BoxHelper(root, 0xffb36b);
    helper.visible = false;
    scene.add(helper);
    helpers.set(def.id, helper);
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
    box(windowGroup, 0.08, 2.75, 0.055, frameMat, -2.62, 1.84, z);
  box(windowGroup, 0.23, 0.09, 5.95, woodMat, -2.57, 0.48, 0.8);
  register(windowGroup, HOTSPOTS.window);

  const models = await modelsReady;
  textureBytes += models.textureBytes;
  /** Move a loaded set's meshes named `prefix…` into `group` (world transform kept). */
  const adoptModel = (set: ModelSet, group: Group, prefix: string) => {
    const model = models.sets[set];
    if (!model) return false;
    const found: Mesh[] = [];
    model.traverse((o: Object3D) => {
      if ((o as Mesh).isMesh && o.name.startsWith(prefix)) found.push(o as Mesh);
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
  if (deskModel) setupGroup.add(deskModel);
  // Primitive pieces only build when the modeled set is absent.
  const v3Setup = deskModel ? new Group() : setupGroup;
  const deskWood = woodMat;
  box(v3Setup, 1.7, 0.05, 0.72, deskWood, -0.95, 0.745, -2.0);
  box(v3Setup, 0.05, 0.72, 0.66, deskWood, -1.76, 0.36, -2.0);
  box(v3Setup, 0.05, 0.72, 0.66, deskWood, -0.14, 0.36, -2.0);
  const darkPlastic = std(0x1d1f26);
  box(v3Setup, 0.64, 0.4, 0.03, darkPlastic, -1.0, 1.13, -2.22);
  const screenTexture = canvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = "#0d1420";
      ctx.fillRect(0, 0, w, h);
      ctx.scale(w/640,h/400);
      ctx.fillStyle="#263142";ctx.fillRect(0,0,640,36);
      ctx.fillStyle="#dbb98c";ctx.font="15px monospace";ctx.fillText("MINNSACE     /     forge     /     render.py",22,24);
      const rows=["import pygame as pg","from math import sin, cos","","def draw_world(screen, camera):","    for point in world:","        x, y = camera.project(point)","        if screen.contains(x, y):","            draw_light(x, y)","","while running:","    scene.update(clock.tick(60))","    draw_world(screen, camera)","    pg.display.flip()"];
      ctx.font="18px monospace";
      rows.forEach((line,i)=>{ctx.fillStyle="#546984";ctx.fillText(String(i+1),16,68+i*24);ctx.fillStyle=["#abcdde","#c8ace2","#85dbbf","#f2cb98"][i%4];ctx.fillText(line,57,68+i*24)});
    },640,400,
  );
  plane(setupGroup, 0.6, 0.36, basic({ map: screenTexture }), -1.0, 1.13, -2.2);
  box(v3Setup, 0.05, 0.16, 0.05, darkPlastic, -1.0, 0.85, -2.22);
  box(v3Setup, 0.24, 0.02, 0.16, darkPlastic, -1.0, 0.78, -2.2);
  box(v3Setup, 0.46, 0.02, 0.16, std(0x2a2d34), -1.0, 0.78, -1.88);
  box(v3Setup, 0.09, 0.025, 0.13, std(0x2a2d34), -0.62, 0.782, -1.88);
  // PC tower on the floor, glow strip on its front edge
  box(v3Setup, 0.24, 0.52, 0.48, darkPlastic, 0.22, 0.26, -2.05);
  box(
    v3Setup,
    0.02,
    0.4,
    0.02,
    basic({ color: 0x67e8f9 }),
    0.115,
    0.26,
    -1.84,
  );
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
    if (!models.sets.frames) box(group, 0.66, 0.86, 0.035, std(0x3a2c20), fx, fy, -2.382);
    const texture=canvasTexture((ctx,w,h)=>print(ctx,w,h,POSTERS.indexOf(poster),poster.def.title,poster.status),480,640);
    const art=std(0xffffff,{map:texture,emissiveMap:texture,emissive:0x888888,emissiveIntensity:.46});
    plane(group,.58,.78,art,fx,fy,-2.355);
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
  chairGroup.position.set(-2.0, 0, -1.3);
  chairGroup.rotation.y = 0.6;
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
    const chairBack = box(chairGroup, 0.68, 0.62, 0.14, leather, 0, 0.78, -0.26);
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
    cyl(tableGroup, 0.27, 0.27, 0.035, tableWood, -2.32, 0.56, -0.5);
    cyl(tableGroup, 0.03, 0.03, 0.54, tableWood, -2.32, 0.28, -0.5);
    cyl(tableGroup, 0.16, 0.18, 0.025, tableWood, -2.32, 0.015, -0.5);
    cyl(tableGroup, 0.035, 0.03, 0.07, std(0xb8b0a4), -2.1, 0.615, -0.64);
  }

  const bibleGroup = new Group();
  bibleGroup.position.set(-2.34, 0.578, -0.46);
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
  const rugTop = models.sets.rugs ? 0.0115 : 0.006;
  if (models.sets.rugs) {
    models.sets.rugs.traverse((o: Object3D) => (o.userData.walkableFloor = true));
    rugGroup.add(models.sets.rugs);
  }
  const rugOuter = plane(
    rugGroup,
    3.2,
    3.1,
    std(0xffffff, { map: rugMap }),
    0.45,
    rugTop,
    1.0,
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
  // v3 coffee table and clutter
    box(lounge, 0.98, 0.055, 1.03, woodMat, 0.72, 0.42, 1.4);
    for (const x of [0.3, 1.13])
      for (const z of [0.97, 1.83])
        box(lounge, 0.035, 0.4, 0.035, metal, x, 0.2, z);
    box(lounge, 0.76, 0.025, 0.81, woodMat, 0.72, 0.12, 1.4);
    for (let i = 0; i < 5; i++) {
      const book = box(
        lounge,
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
      lounge,
      0.32,
      0.012,
      0.24,
      std(0xc3ac84),
      0.85,
      0.46,
      1.63,
    );
    magazine.rotation.y = 0.25;
    box(lounge, 0.26, 0.018, 0.18, std(0x344f5b), 0.47, 0.46, 1.3);
    cyl(lounge, 0.045, 0.04, 0.09, std(0xd8cbb1), 0.92, 0.5, 1.12);
    cyl(lounge, 0.036, 0.036, 0.002, std(0x28120b), 0.92, 0.546, 1.12);
    const mugHandleGeo = new TorusGeometry(0.029, 0.007, 6, 12);
    disposables.push(mugHandleGeo);
    const mugHandle = new Mesh(mugHandleGeo, std(0xd8cbb1));
    mugHandle.position.set(0.97, 0.51, 1.12);
    lounge.add(mugHandle);
    box(lounge, 0.07, 0.018, 0.19, metal, 0.48, 0.46, 1.68);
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
  for (const [x, z, drop] of lampsModel ? [] : [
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
      0.012,
      z,
    );
    p.rotation.x = -Math.PI / 2;
  };
  pool(-1.35, -1.5, 2.1, 1.6, 0xff953d, 0.15);
  pool(1.65, 2.25, 2, 2, 0xffb763, 0.2);
  pool(0.5, -1.6, 2, 1.3, 0xf0328e, 0.08);
  // The PC's cyan interior spills onto the floor beside its glass side panel.
  if (deskModel) pool(0.5, -2.0, 0.75, 0.85, 0x5fd8ea, 0.2);
  for (const [x, z, w, h] of [
    [2.1, 0.85, 1.35, 2.7],
    [0.72, 1.4, 1.3, 1.5],
    [-2, -1.3, 1.3, 1.2],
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
    2.7,
    0.66,
    std(0xffffff, {
      map: neonMap,
      emissiveMap: neonMap,
      emissive: 0xffffff,
      emissiveIntensity: 3,
      transparent: true,
      depthWrite: false,
    }),
    0.6,
    2.82,
    -2.34,
  );
  // Wall display, a second desk monitor, keyboard keys, speakers and a real headset arc.
  const display = plane(
    lounge,
    1.28,
    0.74,
    basic({ map: screenTexture, color: 0x65e4de }),
    2.65,
    2.05,
    0.7,
  );
  display.rotation.y = -Math.PI / 2;
  box(lounge, 0.035, 0.82, 1.36, metal, 2.67, 2.05, 0.7);
  box(v3Setup, 0.37, 0.46, 0.03, metal, -0.38, 1.11, -2.18);
  plane(
    setupGroup,
    0.33,
    0.42,
    basic({ map: screenTexture, color: 0x72bdde }),
    -0.38,
    1.11,
    -2.16,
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
  if (!plantsModel) cyl(lounge, 0.14, 0.1, 0.19, std(0x9b5d3b), -2.42, 2.86, 0.0);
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
    woodMap,
    models: models.sets,
  });

  const fixture=(name:string,id:string,label:string,from:number[],at:number[])=>{
    const g=new Group();scene.add(g);
    const item=name&&models.sets.finishes?.getObjectByName(name);
    if(item)g.attach(item);
    register(g,{id,title:label,line:"",href:"/",linkLabel:"",focusPosition:from as [number,number,number],focusTarget:at as [number,number,number]});
    return g;
  };
  const games=fixture("GameRack","games-shelf","Games shelf",[1.35,1.7,-.68],[1.30,.51,-2.19]);
  const artBoard=fixture("LetheFrame","poster-lethecary","The Lethecary",[-1.45,1.7,2.4],[-1.65,1.76,4.12]);
  const clockFrame=fixture("Thermostat","clock","Kansas City",[-.62,1.7,3.28],[-.62,1.5,4.1]);
  const note=fixture("Note","contact","Contact",[3.26,1.7,-.65],[3.27,1.06,-1.68]);
  const shelf=fixture("","bookshelf","Bookshelf",[-1.17,1.7,1.37],[-2.35,1.21,1.36]);
  shelf.add(shelfGroup);register(shelf,defs.get("bookshelf")!);
  const door=fixture("","door","Front door",[.53,1.7,2.73],[.53,1.45,4.11]);
  if(models.sets.door){door.add(models.sets.door);register(door,defs.get("door")!)}
  if(models.sets.finishes)scene.add(models.sets.finishes);
  const covers=[POSTERS[0],{def:{title:"The Lethecary"},status:"In development"},...POSTERS.slice(2)];
  covers.forEach((p,i)=>{
    const tex=canvasTexture((c,w,h)=>print(c,w,h,[0,6,2,3,4,5][i],p.def.title,p.status),i===1?480:240,i===1?640:320);
    const m=std(0xffffff,{map:tex,emissiveMap:tex,emissive:0x777777});
    if(i===1)plane(artBoard,.545,.763,m,-1.65,1.76,4.136).rotation.y=Math.PI;
    plane(games,.147,.209,m,.48+i*.336,.494,-2.191);
  });
  const clockMap=canvasTexture(()=>{},512,288);
  plane(clockFrame,.43,.247,basic({map:clockMap}),-.62,1.5,4.099).rotation.y=Math.PI;
  const noteTex=canvasTexture((c,w,h)=>{c.fillStyle="#eeddb6";c.fillRect(0,0,w,h);c.fillStyle="#222532";c.font="italic 34px Georgia";c.fillText("Write to me",26,123)},256,192);
  plane(note,.202,.15,std(0xffffff,{map:noteTex}),3.27,1.07,-1.678);
  for(const id of ["games-shelf","poster-lethecary","clock","contact"]){
    const group=({"games-shelf":games,"poster-lethecary":artBoard,clock:clockFrame,contact:note} as Record<string,Group>)[id];
    register(group,defs.get(id)!);
  }
  batchShell(scene,disposables);
  const mia=resident(apartment.mia,models.sets.lounge,host);
  // ---- Stage 2: exterior, rain, and water on the glass ----
  const streakCount = (high: number, standard: number, quest: number) =>
    options.tier === "high" ? high : options.tier === "quest" ? quest : standard;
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
        plane: -2.47,
        u0: apartment.bedroomWindow.x0,
        u1: apartment.bedroomWindow.x1,
        y0: apartment.bedroomWindow.y0,
        y1: apartment.bedroomWindow.y1,
        mullions: [(apartment.bedroomWindow.x0 + apartment.bedroomWindow.x1) / 2],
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
        const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        for (let i = 0; i < 70; i++) {
          c.fillStyle = `rgba(0,0,0,${0.05 + rand() * 0.08})`;
          c.fillRect(rand() * w * 0.2, rand() * h, w * (0.4 + rand() * 0.6), 1 + rand() * 1.5);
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
    windowSpill(bw.x0 - 0.15, bw.x1 + 0.15, [(bw.x0 + bw.x1) / 2], 2.2, 0.26, (m) => {
      m.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
      m.position.set((bw.x0 + bw.x1) / 2, 0.014, bw.z + 0.02 + 1.1);
    });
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
  let interacted = false,
    hoveredId: string | null = null,
    focusedId: string | null = null;
  const keys = new Set<string>();
  const velocity = new Vector3();
  const listeners = new AbortController();
  const signal = listeners.signal;
  const setHighlight = (id: string | null) => {
    for (const [key, helper] of helpers)
      helper.visible = key === id && id !== focusedId;
  };
  const refreshCard = () => {
    const def = defs.get(hoveredId ?? focusedId ?? "");
    backButton.hidden = !interacted;
    card.root.hidden = !def;
    if (!def) return;
    card.title.textContent = def.title;
    card.line.textContent = def.line;
    card.link.href = def.href;
    card.link.textContent = def.linkLabel;
  };
  const interact = () => {
    interacted = true;
    host.classList.add("room-interacted");
    backButton.hidden = false;
  };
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
  const flyTo = (stance: Stance, straightOnly = false) => {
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
    duration = Math.max(FOCUS_MS, (pathLength / 1.8) * 1000);
    animStart = performance.now();
    host.dataset.walk = "moving";
    return true;
  };
  const setFocus = (id: string | null) => {
    interact();
    const def = id ? defs.get(id) : null;
    const stance = def
      ? stanceFromTarget(
          new Vector3(def.focusPosition[0], EYE_HEIGHT, def.focusPosition[2]),
          new Vector3(...def.focusTarget),
        )
      : doorway;
    if (flyTo(stance)) {
      focusedId = id;
      hoveredId = null;
      setHighlight(id);
      refreshCard();
    }
  };
  card.close.addEventListener("click", () => setFocus(null), { signal });
  backButton.addEventListener("click", () => setFocus(null), { signal });
  // Room buttons glide to each room's named stance along the routed path.
  const goToRoom = (name: string) => {
    interact();
    if (!ROOM_STANCES[name]) return;
    if (flyTo(roomStance(name))) {
      focusedId = null;
      hoveredId = null;
      setHighlight(null);
      refreshCard();
    }
  };
  const roomNav = host.querySelector<HTMLElement>("[data-room-nav]");
  if (roomNav) roomNav.hidden = false;
  host.querySelectorAll<HTMLButtonElement>("[data-room-stance]").forEach((b) =>
    b.addEventListener("click", () => goToRoom(b.dataset.roomStance ?? ""), {
      signal,
    }),
  );
  const movementKeys = [
    "KeyW",
    "KeyA",
    "KeyS",
    "KeyD",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
  ];
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.code === "Escape") {
        keys.clear();
        setFocus(null);
        return;
      }
      if ((e.target as HTMLElement)?.closest("a,button,input,select,textarea"))
        return;
      if (movementKeys.includes(e.code)) {
        e.preventDefault();
        interact();
        if (animStart >= 0) cancelGlide();
        keys.add(e.code);
        focusedId = null;
      }
    },
    { signal },
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), { signal });
  const stopInput = () => {
    keys.clear();
    velocity.set(0, 0, 0);
  };
  window.addEventListener("blur", stopInput, { signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) stopInput();
    },
    { signal },
  );

  const raycaster = new Raycaster(),
    pointerNdc = new Vector2();
  let pointerOnCanvas = false,
    pointerIsMouse = false,
    dragging = false;
  let dragId = -1,
    dragX = 0,
    dragY = 0,
    dragDistance = 0,
    suppressUnlock = false;
  const locked = () => document.pointerLockElement === canvas;
  const updatePointer = (e: PointerEvent) => {
    if (locked()) {
      pointerNdc.set(0, 0);
      return;
    }
    const b = canvas.getBoundingClientRect();
    pointerNdc.set(
      ((e.clientX - b.left) / b.width) * 2 - 1,
      -(((e.clientY - b.top) / b.height) * 2 - 1),
    );
  };
  const visibleHit = (): { object: Mesh; point: Vector3 } | undefined => {
    raycaster.setFromCamera(pointerNdc, camera);
    // Test all visible geometry so a hidden poster cannot be selected through furniture.
    return raycaster
      .intersectObjects(scene.children, true)
      .find(
        (h: { object: Mesh }) =>
          h.object instanceof Mesh && !(h.object as Mesh).material.transparent,
      );
  };
  const pick = (): string | null => {
    return (
      (visibleHit()?.object.userData.hotspotId as string | undefined) ?? null
    );
  };
  const releaseForCard = () => {
    if (locked()) {
      suppressUnlock = true;
      document.exitPointerLock();
    }
  };
  document.addEventListener(
    "pointerlockchange",
    () => {
      host.classList.toggle("room-locked", locked());
      stopInput();
      if (!locked()) {
        if (suppressUnlock) suppressUnlock = false;
        else setFocus(null);
      }
    },
    { signal },
  );
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || dragging) return;
      interact();
      canvas.focus({ preventScroll: true });
      pointerIsMouse = e.pointerType === "mouse";
      dragging = true;
      dragId = e.pointerId;
      dragX = e.clientX;
      dragY = e.clientY;
      dragDistance = 0;
      updatePointer(e);
      if (!locked()) canvas.setPointerCapture(e.pointerId);
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      updatePointer(e);
      pointerOnCanvas = true;
      pointerIsMouse = e.pointerType === "mouse";
      if (!locked() && (!dragging || e.pointerId !== dragId)) return;
      const dx = locked() ? e.movementX : e.clientX - dragX,
        dy = locked() ? e.movementY : e.clientY - dragY;
      dragX = e.clientX;
      dragY = e.clientY;
      dragDistance += Math.abs(dx) + Math.abs(dy);
      if (animStart >= 0 && Math.abs(dx) + Math.abs(dy) > 0) cancelGlide();
      lookYawTarget -= dx * YAW_RATE;
      lookPitchTarget = clamp(
        lookPitchTarget - dy * PITCH_RATE,
        -LOOK_PITCH_LIMIT - current.pitch,
        LOOK_PITCH_LIMIT - current.pitch,
      );
    },
    { signal },
  );
  const cancelPointer = () => {
    dragging = false;
    dragId = -1;
    dragDistance = 0;
  };
  canvas.addEventListener(
    "pointerup",
    (e) => {
      if (e.pointerId !== dragId) return;
      dragging = false;
      dragId = -1;
      if (canvas.hasPointerCapture(e.pointerId))
        canvas.releasePointerCapture(e.pointerId);
      if (dragDistance >= CLICK_TRAVEL) return;
      updatePointer(e);
      const id = pick();
      if (id) {
        setFocus(id);
        releaseForCard();
        return;
      }
      if (e.pointerType === "mouse") {
        if (!locked())
          void canvas.requestPointerLock()?.catch(() => {
            host.dataset.pointerLock = "unavailable";
          });
        return;
      }
      const hit = visibleHit();
      if (
        hit &&
        (hit.object === floor || hit.object.userData.walkableFloor) &&
        flyTo({ ...current, position: hit.point.clone() }, true)
      ) {
        focusedId = null;
        hoveredId = null;
        setHighlight(null);
        refreshCard();
      }
    },
    { signal },
  );
  canvas.addEventListener("pointercancel", cancelPointer, { signal });
  canvas.addEventListener("lostpointercapture", cancelPointer, { signal });
  canvas.addEventListener(
    "pointerleave",
    () => {
      pointerOnCanvas = false;
      hoveredId = null;
      setHighlight(focusedId);
      refreshCard();
    },
    { signal },
  );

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
  // Development-only repeatable views and observations for browser QA. Stripped in builds.
  if (import.meta.env.DEV) {
    const query = new URLSearchParams(location.search);
    const view = query.get("room-view");
    if (view && defs.has(view)) setFocus(view);
    // Jump straight to a room stance, or an explicit "x,z,yaw,pitch", for QA.
    const jump = query.get("room-stance");
    if (jump && ROOM_STANCES[jump]) Object.assign(current, roomStance(jump));
    else if (jump) {
      const [x, z, yaw, pitch] = jump.split(",").map(Number);
      if ([x, z, yaw].every(Number.isFinite)) {
        current.position.set(x, EYE_HEIGHT, z);
        current.yaw = yaw;
        current.pitch = Number.isFinite(pitch) ? pitch : 0;
      }
    }
    if (jump) interact();
    host.addEventListener(
      "room-test-focus",
      ((e: CustomEvent<string | null>) => setFocus(e.detail)) as EventListener,
      { signal },
    );
  }
  let last = performance.now(),
    sampleStart = last,
    frames = 0;
  let lightCount = 0;
  scene.traverse((o: any) => {
    if (o.isLight) lightCount++;
  });
  if (lightCount > 9) throw new Error(`Light budget exceeded: ${lightCount}`);
  renderer.setAnimationLoop(() => {
    const now = performance.now(),
      dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (document.hidden) return;
    if (animStart >= 0) {
      const t = reducedMotion ? 1 : Math.min(1, (now - animStart) / duration),
        e = smoothstep(t);
      let distance = pathLength * e;
      for (let i = 1; i < path.length; i++) {
        const length = path[i].distanceTo(path[i - 1]);
        if (distance <= length || i === path.length - 1) {
          current.position.lerpVectors(
            path[i - 1],
            path[i],
            length ? Math.min(1, distance / length) : 1,
          );
          break;
        }
        distance -= length;
      }
      current.yaw = lerp(animFrom.yaw, animTo.yaw, e);
      current.pitch = lerp(animFrom.pitch, animTo.pitch, e);
      if (t >= 1) {
        animStart = -1;
        host.dataset.walk = "arrived";
      }
    } else {
      let forward =
        Number(keys.has("KeyW") || keys.has("ArrowUp")) -
        Number(keys.has("KeyS") || keys.has("ArrowDown"));
      let side =
        Number(keys.has("KeyD") || keys.has("ArrowRight")) -
        Number(keys.has("KeyA") || keys.has("ArrowLeft"));
      const length = Math.hypot(side, forward);
      if (length) {
        forward /= length;
        side /= length;
      }
      const yaw = current.yaw + lookYaw,
        speed = 1.65,
        ease = 1 - Math.exp(-dt * (length ? 9 : 13));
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
      if (canStand(next)) current.position.x = next.x;
      else velocity.x = 0;
      next.copy(current.position);
      next.z += velocity.z * dt;
      if (canStand(next)) current.position.z = next.z;
      else velocity.z = 0;
    }
    const ease = 1 - Math.exp(-dt * 14);
    lookYaw += (lookYawTarget - lookYaw) * ease;
    lookPitch += (lookPitchTarget - lookPitch) * ease;
    const sway = !interacted && !reducedMotion;
    camera.position.copy(current.position);
    camera.rotation.order = "YXZ";
    camera.rotation.set(
      current.pitch + lookPitch + (sway ? Math.sin(now * 0.00024) * 0.012 : 0),
      current.yaw + lookYaw + (sway ? Math.sin(now * 0.00031) * 0.035 : 0),
      0,
    );
    camera.updateMatrixWorld();
    if (locked() || (pointerOnCanvas && pointerIsMouse && !dragging)) {
      if (locked()) pointerNdc.set(0, 0);
      const id = pick();
      if (id !== hoveredId) {
        hoveredId = id;
        setHighlight(id ?? focusedId);
        refreshCard();
        canvas.style.cursor = id ? "pointer" : "grab";
      }
    }
    mia.update(dt,camera.position,0,false);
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
  return {
    dispose() {
      listeners.abort();
      observer.disconnect();
      renderer.setAnimationLoop(null);
      document.fonts.delete(scriptFace);
      if (locked()) document.exitPointerLock();
      for (const helper of helpers.values()) {
        helper.geometry.dispose();
        (helper.material as MeshBasicMaterial).dispose();
      }
      for (const item of disposables) item.dispose();
      renderer.dispose();
    },
  };
}
