import {
  AgXToneMapping,
  AmbientLight,
  BoxGeometry,
  BoxHelper,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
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
import { EYE_HEIGHT, smoothstep } from "@digital-forge/runtime";
import type { QualityTier } from "@digital-forge/runtime";

/**
 * The room scene for /home3d/. Greybox: primitive geometry, flat colors,
 * warm evening light, and a hotspot on every object that stands for a
 * page. All three.js classes come from "three/webgpu" — never mix it with
 * the plain "three" module, the two bundles each inline their own core.
 * WebGPURenderer falls back to a WebGL2 backend on its own when WebGPU
 * is unavailable; which backend actually ran is recorded on the host
 * element as data-renderer="webgpu" | "webgl2".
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
const LOOK_YAW_LIMIT = 0.9; // narrowed from the stage's 2.35 for a room
const LOOK_PITCH_LIMIT = 0.35; // narrowed from the stage's 0.42
const FOCUS_MS = 1200;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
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
  return { position: stance.position.clone(), yaw: stance.yaw, pitch: stance.pitch };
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
    line: "Five years old, asleep on the job, runs the place anyway.",
    href: "/about/",
    linkLabel: "About Austin",
    focusPosition: [0.45, 1.0, 1.55],
    focusTarget: [0.45, 0.1, 0.3],
  },
  window: {
    id: "window",
    title: "The window",
    line: "Evening light. Where the journal gets written.",
    href: "/journal/",
    linkLabel: "Read the journal",
    focusPosition: [-1.1, 1.6, -0.35],
    focusTarget: [-2.68, 1.7, -0.35],
  },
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

export async function startRoom(host: HTMLElement, options: RoomOptions): Promise<RoomHandle> {
  const { canvas, card, backButton } = options;
  const reducedMotion = options.reducedMotion;

  // Renderer creation is isolated here: WebGPU if the browser has it,
  // the renderer's own WebGL2 fallback if it does not.
  const renderer = new WebGPURenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = SRGBColorSpace;
  await renderer.init();
  host.dataset.renderer = renderer.backend.isWebGPUBackend ? "webgpu" : "webgl2";
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, options.tier === "high" ? 2 : 1.5));

  const scene = new Scene();
  scene.background = new Color(0x191009);

  const camera = new PerspectiveCamera(50, 1, 0.05, 80);

  // ---- Lights: warm evening grade ----
  scene.add(new HemisphereLight(0xffe2b8, 0x54402a, 0.55));
  scene.add(new AmbientLight(0x604a33, 0.5));
  const evening = new DirectionalLight(0xffb36b, 2.4);
  evening.position.set(-2.3, 2.1, -0.35);
  evening.target.position.set(1.6, 0.2, 0.6);
  scene.add(evening, evening.target);
  const lampLight = new PointLight(0xffd9a0, 14, 7, 2);
  lampLight.position.set(-1.48, 1.14, -2.0);
  scene.add(lampLight);

  // ---- Build helpers ----
  const disposables: { dispose(): void }[] = [];
  const std = (color: number, extra: Record<string, unknown> = {}) => {
    const material = new MeshStandardMaterial({ color, roughness: 0.92, metalness: 0.0, ...extra });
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
    const geometry = new BoxGeometry(w, h, d);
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
  const canvasTexture = (draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, w = 256, h = 340) => {
    const el = document.createElement("canvas");
    el.width = w;
    el.height = h;
    const ctx = el.getContext("2d");
    if (ctx) draw(ctx, w, h);
    const texture = new CanvasTexture(el);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    disposables.push(texture);
    return texture;
  };

  // ---- Room shell: floor, back wall, left wall (dollhouse corner) ----
  const roomGroup = new Group();
  scene.add(roomGroup);
  const floor = plane(roomGroup, 5.4, 4.8, std(0x7a5636), 0, 0, 0);
  floor.rotation.x = -Math.PI / 2;
  plane(roomGroup, 5.4, 3.0, std(0xcdb69a), 0, 1.5, -2.4);
  const leftWall = plane(roomGroup, 4.8, 3.0, std(0xc2a988), -2.7, 1.5, 0);
  leftWall.rotation.y = Math.PI / 2;

  // ---- Hotspot registry ----
  const defs = new Map<string, HotspotDef>();
  const rootsById = new Map<string, Group>();
  const pickables: Group[] = [];
  const helpers = new Map<string, BoxHelper>();
  const register = (root: Group, def: HotspotDef) => {
    root.traverse((child: any) => {
      child.userData.hotspotId = def.id;
    });
    defs.set(def.id, def);
    rootsById.set(def.id, root);
    pickables.push(root);
    const helper = new BoxHelper(root, 0xffb36b);
    helper.visible = false;
    scene.add(helper);
    helpers.set(def.id, helper);
  };

  // ---- Window in the left wall, with the evening outside ----
  const windowGroup = new Group();
  scene.add(windowGroup);
  const windowTexture = canvasTexture((ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, "#ffd9a0");
    gradient.addColorStop(0.55, "#ff9a5c");
    gradient.addColorStop(1, "#7a4a6b");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#fff3cf";
    ctx.beginPath();
    ctx.arc(w * 0.68, h * 0.62, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(46, 26, 44, 0.85)";
    ctx.fillRect(0, h * 0.8, w, h * 0.2);
    ctx.fillRect(0, h * 0.72, w * 0.3, h * 0.1);
    ctx.fillRect(w * 0.55, h * 0.75, w * 0.45, h * 0.07);
  }, 256, 256);
  const pane = plane(windowGroup, 1.5, 1.35, basic({ map: windowTexture }), -2.68, 1.75, -0.35);
  pane.rotation.y = Math.PI / 2;
  const frameMat = std(0x4a3520);
  box(windowGroup, 0.05, 0.07, 1.62, frameMat, -2.67, 2.46, -0.35);
  box(windowGroup, 0.09, 0.06, 1.66, frameMat, -2.66, 1.04, -0.35);
  box(windowGroup, 0.05, 1.42, 0.07, frameMat, -2.67, 1.75, -1.13);
  box(windowGroup, 0.05, 1.42, 0.07, frameMat, -2.67, 1.75, 0.43);
  box(windowGroup, 0.04, 1.35, 0.045, frameMat, -2.675, 1.75, -0.35);
  register(windowGroup, HOTSPOTS.window);

  // ---- Gaming setup on the back wall ----
  const setupGroup = new Group();
  scene.add(setupGroup);
  const deskWood = std(0x8a6742);
  box(setupGroup, 1.7, 0.05, 0.72, deskWood, -0.95, 0.745, -2.0);
  box(setupGroup, 0.05, 0.72, 0.66, deskWood, -1.76, 0.36, -2.0);
  box(setupGroup, 0.05, 0.72, 0.66, deskWood, -0.14, 0.36, -2.0);
  const darkPlastic = std(0x1d1f26);
  box(setupGroup, 0.64, 0.4, 0.03, darkPlastic, -1.0, 1.13, -2.22);
  const screenTexture = canvasTexture((ctx, w, h) => {
    ctx.fillStyle = "#0d1420";
    ctx.fillRect(0, 0, w, h);
    const lineColors = ["#7ee0a3", "#9fd8ff", "#e8b4ff", "#ffd9a0", "#5b7a99"];
    for (let i = 0; i < 15; i++) {
      ctx.fillStyle = lineColors[i % lineColors.length];
      const indent = (i % 4) * 16;
      const width = 60 + ((i * 53) % 150);
      ctx.fillRect(18 + indent, 20 + i * 20, width, 7);
    }
  }, 320, 200);
  plane(setupGroup, 0.6, 0.36, basic({ map: screenTexture }), -1.0, 1.13, -2.2);
  box(setupGroup, 0.05, 0.16, 0.05, darkPlastic, -1.0, 0.85, -2.22);
  box(setupGroup, 0.24, 0.02, 0.16, darkPlastic, -1.0, 0.78, -2.2);
  box(setupGroup, 0.46, 0.02, 0.16, std(0x2a2d34), -1.0, 0.78, -1.88);
  box(setupGroup, 0.09, 0.025, 0.13, std(0x2a2d34), -0.62, 0.782, -1.88);
  // PC tower on the floor, glow strip on its front edge
  box(setupGroup, 0.24, 0.52, 0.48, darkPlastic, 0.22, 0.26, -2.05);
  box(setupGroup, 0.02, 0.4, 0.02, basic({ color: 0x67e8f9 }), 0.115, 0.26, -1.84);
  // Desk lamp
  const lampMetal = std(0x33302c);
  cyl(setupGroup, 0.07, 0.08, 0.025, lampMetal, -1.62, 0.782, -2.12);
  const lampArm = cyl(setupGroup, 0.012, 0.012, 0.42, lampMetal, -1.57, 0.98, -2.1);
  lampArm.rotation.z = 0.45;
  const lampHead = ball(setupGroup, 0.055, basic({ color: 0xffd9a0 }), -1.47, 1.16, -2.06);
  lampHead.scale.set(1, 0.8, 1);
  // Headset on a stand
  cyl(setupGroup, 0.012, 0.03, 0.24, lampMetal, -1.38, 0.89, -2.14);
  box(setupGroup, 0.17, 0.19, 0.08, std(0x23252c), -1.38, 1.05, -2.14);
  register(setupGroup, HOTSPOTS.setup);

  // ---- Poster wall: six framed titles on the back wall ----
  for (const poster of POSTERS) {
    const group = new Group();
    scene.add(group);
    const [fx, fy] = [poster.def.focusTarget[0], poster.def.focusTarget[1]];
    box(group, 0.66, 0.86, 0.035, std(0x3a2c20), fx, fy, -2.382);
    const texture = canvasTexture((ctx, w, h) => {
      ctx.fillStyle = poster.bg;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(255, 240, 214, 0.9)";
      ctx.lineWidth = 5;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.fillStyle = "#fff0d6";
      ctx.textAlign = "center";
      ctx.font = "600 27px Georgia, 'Times New Roman', serif";
      const words = poster.def.title.toUpperCase().split(" ");
      const lines: string[] = [];
      let current = "";
      for (const word of words) {
        const next = current ? `${current} ${word}` : word;
        if (ctx.measureText(next).width > w - 56 && current) {
          lines.push(current);
          current = word;
        } else {
          current = next;
        }
      }
      if (current) lines.push(current);
      lines.forEach((line, i) => ctx.fillText(line, w / 2, 128 + i * 34));
      ctx.font = "15px Georgia, 'Times New Roman', serif";
      ctx.fillStyle = "rgba(255, 240, 214, 0.85)";
      ctx.fillText(poster.status, w / 2, h - 52);
      ctx.font = "13px Georgia, 'Times New Roman', serif";
      ctx.fillText("MINNSACE", w / 2, h - 28);
    });
    plane(group, 0.58, 0.78, std(0xffffff, { map: texture }), fx, fy, -2.36);
    register(group, poster.def);
  }

  // ---- The cross, above the desk ----
  const crossGroup = new Group();
  scene.add(crossGroup);
  const crossWood = std(0x6e4a2c);
  box(crossGroup, 0.055, 0.52, 0.028, crossWood, -0.95, 2.12, -2.375);
  box(crossGroup, 0.32, 0.055, 0.028, crossWood, -0.95, 2.22, -2.375);
  register(crossGroup, HOTSPOTS.cross);

  // ---- Reading corner: armchair, side table, the Bible ----
  const chairGroup = new Group();
  chairGroup.position.set(-2.0, 0, -1.3);
  chairGroup.rotation.y = 0.6;
  scene.add(chairGroup);
  const leather = std(0x845c38);
  const cushion = std(0x9a7046);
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
  register(chairGroup, HOTSPOTS.chair);

  const tableGroup = new Group();
  scene.add(tableGroup);
  const tableWood = std(0x5e4128);
  cyl(tableGroup, 0.27, 0.27, 0.035, tableWood, -2.32, 0.56, -0.5);
  cyl(tableGroup, 0.03, 0.03, 0.54, tableWood, -2.32, 0.28, -0.5);
  cyl(tableGroup, 0.16, 0.18, 0.025, tableWood, -2.32, 0.015, -0.5);
  cyl(tableGroup, 0.035, 0.03, 0.07, std(0xb8b0a4), -2.1, 0.615, -0.64);

  const bibleGroup = new Group();
  bibleGroup.position.set(-2.34, 0.578, -0.46);
  bibleGroup.rotation.y = 0.4;
  scene.add(bibleGroup);
  box(bibleGroup, 0.17, 0.045, 0.24, std(0x5e2620), 0, 0.022, 0);
  box(bibleGroup, 0.155, 0.036, 0.225, std(0xe8dcc0), 0.006, 0.024, 0);
  box(bibleGroup, 0.03, 0.004, 0.1, std(0xb03030), 0, 0.048, 0.15);
  register(bibleGroup, HOTSPOTS.bible);

  // ---- Rug and Mia ----
  const rugGroup = new Group();
  scene.add(rugGroup);
  const rugOuter = plane(rugGroup, 2.3, 1.7, std(0x77352d), 0.25, 0.006, 0.15);
  rugOuter.rotation.x = -Math.PI / 2;
  const rugInner = plane(rugGroup, 2.0, 1.4, std(0x8a4438), 0.25, 0.009, 0.15);
  rugInner.rotation.x = -Math.PI / 2;

  const catGroup = new Group();
  catGroup.position.set(0.45, 0.01, 0.3);
  catGroup.rotation.y = -0.5;
  scene.add(catGroup);
  const catFur = std(0x3c3a42);
  const catBody = ball(catGroup, 0.085, catFur, 0, 0.05, 0);
  catBody.scale.set(1.5, 0.62, 1.05);
  ball(catGroup, 0.052, catFur, 0.1, 0.045, 0.035);
  const earGeo = new ConeGeometry(0.016, 0.032, 8);
  disposables.push(earGeo);
  const earA = new Mesh(earGeo, catFur);
  earA.position.set(0.085, 0.095, 0.015);
  catGroup.add(earA);
  const earB = new Mesh(earGeo, catFur);
  earB.position.set(0.115, 0.095, 0.055);
  catGroup.add(earB);
  const tailGeo = new TorusGeometry(0.075, 0.014, 8, 18, Math.PI * 0.95);
  disposables.push(tailGeo);
  const tail = new Mesh(tailGeo, catFur);
  tail.rotation.x = -Math.PI / 2;
  tail.position.set(-0.02, 0.018, 0.01);
  catGroup.add(tail);
  register(catGroup, HOTSPOTS.cat);

  // ---- Dressing: bookshelf, plant, dumbbells, Minnsace shelf plaque ----
  const shelfGroup = new Group();
  scene.add(shelfGroup);
  const shelfWood = std(0x5e4128);
  box(shelfGroup, 0.03, 1.8, 0.94, shelfWood, -2.56, 0.9, 1.35);
  const bookColors = [0x7a3b2e, 0x2e4a6e, 0x51683c, 0x8a6d3b, 0x5e3a5e, 0x74522f];
  [0.25, 0.75, 1.25, 1.72].forEach((shelfY, shelfIndex) => {
    box(shelfGroup, 0.26, 0.035, 0.9, shelfWood, -2.42, shelfY, 1.35);
    if (shelfIndex < 3) {
      for (let i = 0; i < 6; i++) {
        const h = 0.22 + ((i * 37 + shelfIndex * 13) % 10) / 100;
        box(
          shelfGroup,
          0.15,
          h,
          0.045,
          std(bookColors[(i + shelfIndex * 2) % bookColors.length]),
          -2.42,
          shelfY + 0.018 + h / 2,
          0.99 + i * 0.115,
        );
      }
    }
  });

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
  for (const dz of [-0.12, 0.12]) {
    const handle = cyl(dumbbellGroup, 0.016, 0.016, 0.15, iron, 2.42, 0.045, 0.75 + dz);
    handle.rotation.z = Math.PI / 2;
    const plateA = cyl(dumbbellGroup, 0.075, 0.075, 0.03, iron, 2.35, 0.045, 0.75 + dz);
    plateA.rotation.z = Math.PI / 2;
    const plateB = cyl(dumbbellGroup, 0.075, 0.075, 0.03, iron, 2.49, 0.045, 0.75 + dz);
    plateB.rotation.z = Math.PI / 2;
  }

  const plaqueGroup = new Group();
  scene.add(plaqueGroup);
  box(plaqueGroup, 0.7, 0.03, 0.18, shelfWood, -1.95, 1.78, -2.3);
  const plaqueTexture = canvasTexture((ctx, w, h) => {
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
  }, 256, 176);
  plane(plaqueGroup, 0.36, 0.25, std(0xffffff, { map: plaqueTexture }), -1.95, 2.0, -2.375);

  // ---- Camera: doorway stance, drag-look, click-to-focus ----
  const doorway = stanceFromTarget(new Vector3(0.55, EYE_HEIGHT, 2.2), new Vector3(-0.3, 1.25, -2.4));
  let current = cloneStance(doorway);
  let animFrom = cloneStance(doorway);
  let animTo = cloneStance(doorway);
  let animStart = -1;
  const focusMs = reducedMotion ? 0 : FOCUS_MS;

  let lookYawTarget = 0;
  let lookPitchTarget = 0;
  let lookYaw = 0;
  let lookPitch = 0;
  let interacted = false;

  let hoveredId: string | null = null;
  let focusedId: string | null = null;

  const lifted = new Map<MeshStandardMaterial, { hex: number; intensity: number }>();
  const applyLift = (root: Group) => {
    root.traverse((child: any) => {
      const mesh = child as Mesh;
      if (!mesh.isMesh) return;
      const material = mesh.material as MeshStandardMaterial;
      if (!material || !("emissive" in material) || material.map) return;
      if (!lifted.has(material)) {
        lifted.set(material, { hex: material.emissive.getHex(), intensity: material.emissiveIntensity });
      }
      material.emissive.setHex(0xff9a3d);
      material.emissiveIntensity = 0.28;
    });
  };
  /** Show exactly one hotspot's outline + emissive lift, or none. */
  const setHighlight = (id: string | null) => {
    for (const [key, helper] of helpers) helper.visible = key === id;
    for (const [material, original] of lifted) {
      material.emissive.setHex(original.hex);
      material.emissiveIntensity = original.intensity;
    }
    lifted.clear();
    if (!id) return;
    const root = rootsById.get(id);
    if (root) applyLift(root);
  };

  const refreshCard = () => {
    const id = hoveredId ?? focusedId;
    backButton.hidden = focusedId === null;
    if (!id) {
      card.root.hidden = true;
      return;
    }
    const def = defs.get(id);
    if (!def) {
      card.root.hidden = true;
      return;
    }
    card.title.textContent = def.title;
    card.line.textContent = def.line;
    card.link.href = def.href;
    card.link.textContent = def.linkLabel;
    card.root.hidden = false;
  };

  const flyTo = (stance: Stance) => {
    animFrom = cloneStance(current);
    animTo = cloneStance(stance);
    animStart = performance.now();
    lookYawTarget = 0;
    lookPitchTarget = 0;
  };

  const setFocus = (id: string | null) => {
    focusedId = id;
    setHighlight(id ?? hoveredId);
    if (id) {
      const def = defs.get(id)!;
      flyTo(
        stanceFromTarget(
          new Vector3(...def.focusPosition),
          new Vector3(...def.focusTarget),
        ),
      );
    } else {
      flyTo(doorway);
    }
    refreshCard();
  };

  card.close.addEventListener("click", () => {
    hoveredId = null;
    setFocus(null);
  });
  backButton.addEventListener("click", () => setFocus(null));
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && focusedId) setFocus(null);
  };
  window.addEventListener("keydown", onKeyDown);

  // ---- Pointer handling, mirroring the hub stage ----
  const raycaster = new Raycaster();
  const pointerNdc = new Vector2();
  let pointerOnCanvas = false;
  let pointerIsMouse = false;
  let dragging = false;
  let dragId = -1;
  let dragX = 0;
  let dragY = 0;
  let dragDistance = 0;

  const updatePointer = (event: PointerEvent) => {
    const bounds = canvas.getBoundingClientRect();
    pointerNdc.x = ((event.clientX - bounds.left) / Math.max(1, bounds.width)) * 2 - 1;
    pointerNdc.y = -(((event.clientY - bounds.top) / Math.max(1, bounds.height)) * 2 - 1);
  };
  const pick = (): string | null => {
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(pickables, true);
    for (const hit of hits) {
      const id = hit.object.userData.hotspotId as string | undefined;
      if (id) return id;
    }
    return null;
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    interacted = true;
    dragging = true;
    dragId = event.pointerId;
    dragX = event.clientX;
    dragY = event.clientY;
    dragDistance = 0;
    updatePointer(event);
    canvas.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent) => {
    updatePointer(event);
    pointerOnCanvas = true;
    pointerIsMouse = event.pointerType === "mouse";
    if (!dragging || event.pointerId !== dragId) return;
    const dx = event.clientX - dragX;
    const dy = event.clientY - dragY;
    dragX = event.clientX;
    dragY = event.clientY;
    dragDistance += Math.abs(dx) + Math.abs(dy);
    lookYawTarget = clamp(lookYawTarget - dx * YAW_RATE, -LOOK_YAW_LIMIT, LOOK_YAW_LIMIT);
    lookPitchTarget = clamp(lookPitchTarget + dy * PITCH_RATE, -LOOK_PITCH_LIMIT, LOOK_PITCH_LIMIT);
  };
  const onPointerUp = (event: PointerEvent) => {
    if (event.pointerId !== dragId) return;
    dragging = false;
    dragId = -1;
    if (dragDistance >= CLICK_TRAVEL) return;
    updatePointer(event);
    const id = pick();
    if (id) {
      setFocus(id);
    } else if (focusedId) {
      setFocus(null);
    }
  };
  const onPointerLeave = () => {
    pointerOnCanvas = false;
    if (hoveredId) {
      hoveredId = null;
      setHighlight(focusedId);
      refreshCard();
    }
  };
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  canvas.addEventListener("pointerleave", onPointerLeave);

  // ---- Resize ----
  const resize = () => {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(host);

  // ---- Loop ----
  let last = performance.now();
  renderer.setAnimationLoop(() => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (animStart >= 0) {
      const t = focusMs <= 0 ? 1 : Math.min(1, (now - animStart) / focusMs);
      const e = smoothstep(t);
      current.position.lerpVectors(animFrom.position, animTo.position, e);
      current.yaw = lerp(animFrom.yaw, animTo.yaw, e);
      current.pitch = lerp(animFrom.pitch, animTo.pitch, e);
      if (t >= 1) animStart = -1;
    }

    const ease = 1 - Math.exp(-dt * 10);
    lookYaw += (lookYawTarget - lookYaw) * ease;
    lookPitch += (lookPitchTarget - lookPitch) * ease;

    let swayYaw = 0;
    let swayPitch = 0;
    if (!interacted && !reducedMotion && !focusedId) {
      swayYaw = Math.sin(now * ((Math.PI * 2) / 20000)) * 0.05;
      swayPitch = Math.sin(now * ((Math.PI * 2) / 26000)) * 0.012;
    }

    camera.position.copy(current.position);
    camera.rotation.order = "YXZ";
    camera.rotation.set(current.pitch + lookPitch + swayPitch, current.yaw + lookYaw + swayYaw, 0);

    if (pointerOnCanvas && pointerIsMouse && !dragging) {
      const id = pick();
      if (id !== hoveredId) {
        hoveredId = id;
        canvas.style.cursor = id ? "pointer" : "grab";
        setHighlight(hoveredId ?? focusedId);
        refreshCard();
      }
    }

    renderer.render(scene, camera);
  });

  return {
    dispose() {
      observer.disconnect();
      renderer.setAnimationLoop(null);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("keydown", onKeyDown);
      for (const helper of helpers.values()) {
        helper.geometry.dispose();
        (helper.material as MeshBasicMaterial).dispose();
      }
      for (const item of disposables) item.dispose();
      renderer.dispose();
    },
  };
}
