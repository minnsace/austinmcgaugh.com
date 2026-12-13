import type { Weather, lighting } from "./kc";
import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Group,
  InstancedMesh,
  Mesh,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
} from "three/webgpu";

/**
 * Stage 2: the world outside the glass, shared by every window.
 *
 * - Real exterior geometry: three layers of building volumes whose fronts
 *   stand 8 m, 18 m and 35 m from the glass, with emissive lit-window
 *   textures. Each layer is merged into one mesh (one draw call per layer).
 *   A wet street sits 24 m below, with gloss faked by additive reflection
 *   streaks. Head movement produces true parallax because it is geometry.
 * - Rain beyond the glass: scrolling additive rain sheets, densest nearest
 *   the window. Sheet count by tier: high 3, standard 2, quest 1.
 * - Water on the glass: a canvas micro-droplet texture drives the pane's
 *   opacity (map alpha) and roughness (roughnessMap); a few dozen instanced
 *   streaks gather, run down leaving a trail, and respawn. No per-droplet
 *   physics, one draw call per window.
 *
 * Coordinates: metres, x east, z south. The living-room glazing faces west
 * (plane x = -2.665); the bedroom window faces north (plane z = -3.17).
 */

type Mat = any;
type Painter = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
export interface ExteriorKit {
  scene: Group;
  tier: string;
  reducedMotion: boolean;
  disposables: { dispose(): void }[];
  std(color: number, extra?: Record<string, unknown>): Mat;
  basic(extra: Record<string, unknown>): Mat;
  canvasTexture(draw: Painter, w?: number, h?: number): any;
  glowMap: any;
}
/** A window opening: `axis` is the wall's facing; u runs along the wall. */
export interface WindowSpec {
  facing: "west" | "north";
  /** The glass plane: x for west, z for north. */
  plane: number;
  u0: number;
  u1: number;
  y0: number;
  y1: number;
  /** Positions along u of vertical mullions, so streaks avoid them. */
  mullions: number[];
  streaks: number;
}

/** The apartment is on the eighth floor: the street is 24 m below its floor. */
export const STREET_Y = -24;
/** Distance from the glass to the front face of each building layer. */
export const LAYER_DISTANCES = [8, 18, 35] as const;

function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function buildExterior(k: ExteriorKit, windows: WindowSpec[]) {
  const root = new Group();
  k.scene.add(root);
  const high = k.tier === "high",
    quest = k.tier === "quest";
  const size = (h: number, s: number, q: number) => (high ? h : quest ? q : s);

  // ---- Sky: a dark dome with sodium-and-neon light pollution at the horizon.
  const skyMap = k.canvasTexture(
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      // Low cloud lit from below by the city: brightest just above the
      // horizon, so every roofline reads as a silhouette against it.
      g.addColorStop(0, "#03050b");
      g.addColorStop(0.3, "#0d1628");
      g.addColorStop(0.42, "#2a3656");
      g.addColorStop(0.48, "#5a4a68");
      g.addColorStop(0.51, "#3c3652");
      g.addColorStop(0.58, "#151b2b");
      g.addColorStop(1, "#040609");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    },
    16,
    256,
  );
  const skyGeo = new SphereGeometry(150, 24, 16);
  k.disposables.push(skyGeo);
  const sky = new Mesh(
    skyGeo,
    k.basic({ map: skyMap, side: BackSide, depthWrite: false }),
  );
  sky.position.y = 0; // horizon glow sits at eye level
  sky.renderOrder = -10;
  root.add(sky);

  // ---- Buildings ---------------------------------------------------------
  const CELL_W = 1.6,
    CELL_H = 3.2,
    CELLS = 8;
  const windowMap = k.canvasTexture(
    (c, w, h) => {
      const r = random(4242);
      c.fillStyle = "#151b26";
      c.fillRect(0, 0, w, h);
      const cw = w / CELLS,
        ch = h / CELLS;
      for (let row = 0; row < CELLS; row++)
        for (let col = 0; col < CELLS; col++) {
          const x = col * cw,
            y = row * ch;
          // Concrete spandrels with weathering, so facades read as surfaces.
          const v = 20 + Math.round(r() * 12);
          c.fillStyle = `rgb(${v},${v + 4},${v + 12})`;
          c.fillRect(x, y, cw, ch);
          c.fillStyle = "rgba(0,0,0,.35)";
          c.fillRect(x, y + ch * 0.8, cw, ch * 0.06); // floor slab shadow
          const lit = r();
          const ww = cw * 0.58,
            wh = ch * 0.46,
            wx = x + cw * 0.21,
            wy = y + ch * 0.24;
          if (lit > 0.5) {
            const kind = r();
            const top =
              kind < 0.55 ? "#e9b36e" : kind < 0.8 ? "#f2d6a2" : "#7fb6e6";
            const bottom =
              kind < 0.55 ? "#8f4f22" : kind < 0.8 ? "#b08350" : "#27507f";
            const g = c.createLinearGradient(0, wy, 0, wy + wh);
            g.addColorStop(0, top);
            g.addColorStop(1, bottom);
            c.fillStyle = g;
            c.globalAlpha = 0.55 + r() * 0.45;
            c.fillRect(wx, wy, ww, wh);
            c.globalAlpha = 1;
            if (r() > 0.6) {
              // Curtains, blinds or a silhouette break the rectangle.
              c.fillStyle = "rgba(12,10,14,.6)";
              const side = r() > 0.5;
              c.fillRect(side ? wx : wx + ww * 0.55, wy, ww * 0.45, wh);
            }
          } else {
            // Dark glass catching a little sky.
            const g = c.createLinearGradient(0, wy, 0, wy + wh);
            g.addColorStop(0, "#1d2638");
            g.addColorStop(1, "#0b0f18");
            c.fillStyle = g;
            c.fillRect(wx, wy, ww, wh);
          }
          // Aluminum jambs, transoms, deep sills and the reflection of
          // adjacent towers break up the flat grid of illuminated panes.
          c.fillStyle = "rgba(6,9,20,.76)";
          c.fillRect(wx + ww * 0.49, wy, 1, wh);
          c.fillRect(wx, wy + wh * 0.26, ww, 1);
          c.fillRect(wx - 1, wy + wh, ww + 2, 2);
          c.fillStyle = "rgba(153,202,239,.18)";
          c.fillRect(wx - 1, wy, 1, wh);
          c.fillRect(x + 1, y, 2, ch);
          c.fillRect(x, y + ch * 0.86, cw, 1);
          if (x > 0 && Math.round(x / cw) % 5 === 1) {
            c.fillStyle = lit > 0.42 ? "#76c7dd" : "#325679";
            c.fillRect(x + 1, y, 1, ch);
          }
        }
      // Column 0..2px stays facade: roof faces sample it.
      c.fillStyle = "#11161f";
      c.fillRect(0, 0, 2, h);
    },
    size(512, 256, 256),
    size(512, 256, 256),
  );
  windowMap.wrapS = windowMap.wrapT = RepeatWrapping;

  interface Block {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
  }
  const blocks: Block[][] = [[], [], []];
  // West of the living-room glazing (plane x = -2.7) and north of the
  // bedroom window (plane z = -3.1). Gaps between near blocks (side
  // streets) let the middle and far layers show through.
  const rand = random(1979);
  const row = (
    layer: number,
    facing: "west" | "north",
    from: number,
    to: number,
    hMin: number,
    hMax: number,
  ) => {
    const front = LAYER_DISTANCES[layer];
    let u = from;
    while (u < to) {
      const w = 4 + rand() * (layer === 2 ? 14 : 8);
      const d = 8 + rand() * 10;
      const h = hMin + rand() * (hMax - hMin);
      const gap =
        layer === 0 ? (rand() > 0.55 ? 3 + rand() * 4 : 0.6) : rand() * 2;
      const cu = u + w / 2;
      if (facing === "west")
        blocks[layer].push({ x: -2.7 - front - d / 2, z: cu, w: d, d: w, h });
      else blocks[layer].push({ x: cu, z: -3.1 - front - d / 2, w, d, h });
      u += w + gap;
    }
  };
  // Near roofs mostly sit below the eighth-floor eye line, so the middle
  // layer and the far towers read above them: three depths, three parallax rates.
  row(0, "west", -14, 26, 8, 26);
  row(1, "west", -30, 40, 16, 40);
  row(2, "west", -70, 75, 26, 78);
  row(0, "north", 1, 22, 8, 26);
  row(1, "north", -8, 34, 16, 40);
  row(2, "north", -30, 70, 26, 78);

  // Aerial perspective: the deeper the layer, the more it takes the haze colour.
  const tint = [0xffffff, 0xb4bfd6, 0x8f9cbc];
  const facades: Mat[] = [];
  blocks.forEach((layer, i) => {
    const geometry = mergeBlocks(layer, CELL_W * CELLS, CELL_H * CELLS, rand);
    k.disposables.push(geometry);
    const mesh = new Mesh(
      geometry,
      k.basic({ map: windowMap, color: tint[i] }),
    );
    facades.push(mesh.material);
    mesh.userData.exterior = true;
    root.add(mesh);
  });

  // Rooftop aviation lights on the tallest blocks, and vertical neon signs.
  const red = k.basic({ color: 0xff3b30 });
  const beaconGeo = new BoxGeometry(0.4, 0.4, 0.4);
  k.disposables.push(beaconGeo);
  for (const b of blocks.flat().filter((b) => b.h > 48)) {
    const m = new Mesh(beaconGeo, red);
    m.position.set(b.x, STREET_Y + b.h + 0.3, b.z);
    root.add(m);
  }
  const signMap = k.canvasTexture(
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const sign = (x: number, color: string, text: string) => {
        c.shadowColor = color;
        c.shadowBlur = 18;
        c.strokeStyle = color;
        c.lineWidth = 5;
        c.strokeRect(x + 8, 10, w / 2 - 16, h - 20);
        c.fillStyle = color;
        c.font = `700 ${Math.round(w * 0.2)}px system-ui, sans-serif`;
        c.textAlign = "center";
        [...text].forEach((ch, i) =>
          c.fillText(ch, x + w / 4, 70 + (i * (h - 90)) / text.length),
        );
      };
      sign(0, "#ff4fb3", "HOTEL");
      sign(w / 2, "#46e6ff", "NOODLE");
    },
    128,
    512,
  );
  const signGeo = new PlaneGeometry(1.4, 5.6);
  k.disposables.push(signGeo);
  const signMats = [0, 0.5].map((offset) => {
    const map = signMap.clone();
    map.repeat.set(0.5, 1);
    map.offset.set(offset, 0);
    map.needsUpdate = true;
    k.disposables.push(map);
    return k.basic({
      map,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
  });
  blocks[0].forEach((b, i) => {
    if (i % 2) return;
    const s = new Mesh(signGeo, signMats[i % 2]);
    const west = b.x < -2.7 && b.z > -10;
    // Hang the sign on the face that looks back toward the apartment.
    if (west) {
      s.position.set(
        b.x + b.w / 2 + 0.25,
        STREET_Y + 6 + (i % 4),
        b.z - b.d / 4,
      );
      s.rotation.y = Math.PI / 2;
    } else {
      s.position.set(
        b.x - b.w / 4,
        STREET_Y + 6 + (i % 4),
        b.z + b.d / 2 + 0.25,
      );
    }
    root.add(s);
  });

  // ---- Street: dark wet asphalt; gloss faked with reflection streaks.
  const streetMap = k.canvasTexture(
    (c, w, h) => {
      const r = random(77);
      c.fillStyle = "#06080c";
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 600; i++) {
        c.fillStyle = r() > 0.5 ? "rgba(40,48,60,.25)" : "rgba(0,0,0,.35)";
        c.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 4);
      }
      // Lane dashes.
      c.fillStyle = "rgba(200,190,150,.35)";
      for (let y = 0; y < h; y += h / 6) c.fillRect(w * 0.5 - 2, y, 4, h / 14);
    },
    size(256, 128, 128),
    size(256, 128, 128),
  );
  streetMap.wrapS = streetMap.wrapT = RepeatWrapping;
  streetMap.repeat.set(30, 30);
  const street = new Mesh(
    new PlaneGeometry(240, 240),
    k.basic({ map: streetMap, color: 0x8899aa }),
  );
  k.disposables.push(street.geometry);
  street.rotation.x = -Math.PI / 2;
  street.position.set(0, STREET_Y, 0);
  root.add(street);
  // Street lamps along both streets, with long reflections toward the viewer.
  const lampMat = k.basic({ color: 0xffc27a });
  const lampGeo = new BoxGeometry(0.35, 0.18, 0.35);
  const poleGeo = new BoxGeometry(0.12, 6, 0.12);
  k.disposables.push(lampGeo, poleGeo);
  const pole = k.basic({ color: 0x0b0d12 });
  const streak = (
    x: number,
    z: number,
    along: "x" | "z",
    color: number,
    len: number,
    o: number,
  ) => {
    const p = new Mesh(
      new PlaneGeometry(along === "x" ? len : 0.9, along === "x" ? 0.9 : len),
      k.basic({
        map: k.glowMap,
        color,
        transparent: true,
        opacity: o,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    k.disposables.push(p.geometry);
    p.rotation.x = -Math.PI / 2;
    p.position.set(x, STREET_Y + 0.02, z);
    root.add(p);
  };
  for (let z = -18; z <= 24; z += 7) {
    for (const x of [-4.2, -9.8]) {
      const l = new Mesh(lampGeo, lampMat);
      l.position.set(x, STREET_Y + 6, z);
      const p = new Mesh(poleGeo, pole);
      p.position.set(x, STREET_Y + 3, z);
      root.add(l, p);
      streak(x + 2.5, z, "x", 0xffb466, 6, 0.55);
    }
  }
  for (let x = 2; x <= 24; x += 7) {
    for (const z of [-3.9, -9.5]) {
      const l = new Mesh(lampGeo, lampMat);
      l.position.set(x, STREET_Y + 6, z);
      const p = new Mesh(poleGeo, pole);
      p.position.set(x, STREET_Y + 3, z);
      root.add(l, p);
      streak(x, z + 2.5, "z", 0xffb466, 6, 0.55);
    }
  }
  // Neon and window reflections pooling on the wet street.
  const neonR = random(5);
  for (let i = 0; i < 22; i++) {
    const west = i % 2 === 0;
    const c = [0xff4fb3, 0x46e6ff, 0xffcf8a][i % 3];
    if (west)
      streak(
        -7 - neonR() * 3,
        -12 + neonR() * 32,
        "x",
        c,
        4 + neonR() * 4,
        0.25 + neonR() * 0.2,
      );
    else
      streak(
        neonR() * 22,
        -6 - neonR() * 3,
        "z",
        c,
        4 + neonR() * 4,
        0.25 + neonR() * 0.2,
      );
  }

  // ---- Rain beyond the glass ------------------------------------------------
  const sheets = k.tier === "quiet" ? 0 : high ? 3 : quest ? 1 : 2;
  const rainMap = k.canvasTexture(
    (c, w, h) => {
      const r = random(311);
      c.clearRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        const x = r() * w,
          y = r() * h,
          len = 14 + r() * 30;
        const g = c.createLinearGradient(x, y, x, y + len);
        g.addColorStop(0, "rgba(200,225,255,0)");
        g.addColorStop(1, `rgba(200,225,255,${0.25 + r() * 0.45})`);
        c.strokeStyle = g;
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x - len * 0.04, y + len);
        c.stroke();
      }
    },
    size(256, 128, 128),
    size(512, 256, 256),
  );
  rainMap.wrapS = rainMap.wrapT = RepeatWrapping;
  const rainSheets: { map: any; sheet: any; base: number; speed: number }[] =
    [];
  const panes: any[] = [],
    trails: any[] = [],
    veils: any[] = [];
  let snow = false,
    wind = 0;
  const flakes = k.canvasTexture(
    (c, w, h) => {
      const r = random(135);
      for (let i = 0; i < 215; i++) {
        c.fillStyle = "rgba(238,245,255," + (0.36 + r() * 0.6) + ")";
        c.beginPath();
        c.arc(r() * w, r() * h, 0.6 + r() * 2.1, 0, Math.PI * 2);
        c.fill();
      }
    },
    512,
    512,
  );
  const frost = k.canvasTexture(
    (c, w, h) => {
      const r = random(46);
      for (let x = 0; x < w; x++) {
        const depth = (0.036 + 0.018 * Math.sin(x * 0.05) + 0.008 * r()) * h;
        const g = c.createLinearGradient(0, h - depth * 4, 0, h);
        g.addColorStop(0, "#c6dae300");
        g.addColorStop(0.75, "#c6dae35e");
        g.addColorStop(0.81, "#dce8efda");
        g.addColorStop(1, "#f3ffff");
        c.fillStyle = g;
        c.fillRect(x, 0, 1, h);
      }
      for (let i = 0; i < 4800; i++) {
        c.fillStyle = "#ffffff30";
        c.fillRect(r() * w, h - r() ** 3 * h, 1, 1 + r() * 4);
      }
    },
    512,
    256,
  );
  const rainLayers = [
    { offset: 0.9, opacity: 0.34, density: 1.3, speed: 1.6 },
    { offset: 2.6, opacity: 0.24, density: 0.95, speed: 1.25 },
    { offset: 5.5, opacity: 0.16, density: 0.7, speed: 1.0 },
  ].slice(0, sheets);
  for (const win of windows)
    for (const layer of rainLayers) {
      const width = win.facing === "west" ? 30 : 16,
        height = 40;
      const map = rainMap.clone();
      map.repeat.set((width / 3) * layer.density, (height / 6) * layer.density);
      map.needsUpdate = true;
      k.disposables.push(map);
      const sheet = new Mesh(
        new PlaneGeometry(width, height),
        k.basic({
          map,
          color: 0x9fc3e0,
          transparent: true,
          opacity: layer.opacity,
          depthWrite: false,
          blending: AdditiveBlending,
        }),
      );
      k.disposables.push(sheet.geometry);
      const mid = (win.u0 + win.u1) / 2;
      if (win.facing === "west") {
        sheet.position.set(
          win.plane - layer.offset,
          STREET_Y + height / 2 + 2,
          mid,
        );
        sheet.rotation.y = Math.PI / 2;
      } else
        sheet.position.set(
          mid,
          STREET_Y + height / 2 + 2,
          win.plane - layer.offset,
        );
      root.add(sheet);
      rainSheets.push({
        map,
        sheet,
        base: layer.opacity,
        speed: layer.speed * (0.9 + rainSheets.length * 0.07),
      });
    }

  // ---- Water on the glass ----------------------------------------------------
  const D = size(512, 256, 128);
  const drops: { x: number; y: number; r: number }[] = [];
  const dropR = random(808);
  for (let i = 0; i < (D * D) / 700; i++)
    drops.push({ x: dropR(), y: dropR(), r: 0.6 + dropR() ** 3 * 5.5 });
  // Colour + alpha: a faint film, darker droplet rims and a bright refracted
  // crescent at the bottom of each drop (the city lights seen through it).
  const dropletMap = k.canvasTexture(
    (c, w, h) => {
      c.fillStyle = "rgba(150,175,195,0.05)";
      c.fillRect(0, 0, w, h);
      const s = w / 512;
      for (const d of drops) {
        const x = d.x * w,
          y = d.y * h,
          r = Math.max(0.8, d.r * s * 2);
        c.fillStyle = "rgba(10,16,24,0.28)";
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
        const g = c.createRadialGradient(
          x,
          y + r * 0.35,
          0,
          x,
          y + r * 0.35,
          r,
        );
        g.addColorStop(0, "rgba(190,220,245,0.6)");
        g.addColorStop(0.6, "rgba(120,160,200,0.22)");
        g.addColorStop(1, "rgba(120,160,200,0)");
        c.fillStyle = g;
        c.beginPath();
        c.arc(x, y, r * 0.85, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "rgba(255,255,255,0.7)";
        c.fillRect(
          x - r * 0.4,
          y - r * 0.45,
          Math.max(1, r * 0.3),
          Math.max(1, r * 0.3),
        );
      }
    },
    D,
    D,
  );
  // Roughness: the film is rough (diffuse haze), droplets are mirror-smooth.
  const dropletRough = k.canvasTexture(
    (c, w, h) => {
      c.fillStyle = "#c8c8c8";
      c.fillRect(0, 0, w, h);
      const s = w / 512;
      c.fillStyle = "#3a3a3a";
      for (const d of drops) {
        c.beginPath();
        c.arc(d.x * w, d.y * h, Math.max(0.8, d.r * s * 2), 0, Math.PI * 2);
        c.fill();
      }
    },
    D,
    D,
  );
  dropletRough.colorSpace = "";
  for (const t of [dropletMap, dropletRough])
    t.wrapS = t.wrapT = RepeatWrapping;

  const streakMap = k.canvasTexture(
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      // Trail: thin, fading upward, with a few beads left behind.
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "rgba(180,215,245,0)");
      g.addColorStop(0.6, "rgba(180,215,245,.45)");
      g.addColorStop(1, "rgba(210,235,255,.75)");
      c.fillStyle = g;
      c.fillRect(w * 0.34, 0, w * 0.32, h - w * 0.5);
      // Bright edge on one side of the trail: the wet track catches the light.
      c.fillStyle = "rgba(235,245,255,.35)";
      c.fillRect(w * 0.34, h * 0.3, w * 0.07, h * 0.7 - w * 0.5);
      for (let i = 0; i < 4; i++) {
        c.fillStyle = "rgba(200,230,255,.5)";
        c.beginPath();
        c.arc(w * 0.5, h * (0.2 + i * 0.17), w * 0.14, 0, Math.PI * 2);
        c.fill();
      }
      // Head: a fat drop with a dark rim and a bright refracted core.
      const y = h - w * 0.5;
      c.fillStyle = "rgba(10,16,24,.55)";
      c.beginPath();
      c.arc(w / 2, y, w * 0.48, 0, Math.PI * 2);
      c.fill();
      const hg = c.createRadialGradient(
        w / 2,
        y + w * 0.12,
        0,
        w / 2,
        y + w * 0.12,
        w * 0.45,
      );
      hg.addColorStop(0, "rgba(220,240,255,.95)");
      hg.addColorStop(1, "rgba(140,180,220,0)");
      c.fillStyle = hg;
      c.beginPath();
      c.arc(w / 2, y, w * 0.42, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#ffffff";
      c.fillRect(w * 0.32, y - w * 0.24, w * 0.14, w * 0.14);
    },
    32,
    256,
  );

  const updaters: ((dt: number) => void)[] = [];
  for (const win of windows) {
    const w = win.u1 - win.u0,
      h = win.y1 - win.y0;
    const glassMat = k.std(0x9fb6c6, {
      map: dropletMap.clone(),
      roughnessMap: dropletRough.clone(),
      roughness: 1,
      metalness: 0,
      transparent: true,
      depthWrite: false,
      emissive: 0x2a3d52,
      emissiveIntensity: 0.3,
    });
    glassMat.emissiveMap = glassMat.map;
    for (const t of [glassMat.map, glassMat.roughnessMap]) {
      // Droplets are millimetres across: tile the canvas every 0.6 m of glass.
      t.repeat.set(w / 0.6, h / 0.6);
      t.needsUpdate = true;
      k.disposables.push(t);
    }
    const glass = new Mesh(new PlaneGeometry(w, h), glassMat);
    k.disposables.push(glass.geometry);
    glass.userData.glass = true;
    const midU = (win.u0 + win.u1) / 2,
      midY = (win.y0 + win.y1) / 2;
    if (win.facing === "west") {
      glass.position.set(win.plane, midY, midU);
      glass.rotation.y = Math.PI / 2;
    } else glass.position.set(midU, midY, win.plane);
    root.add(glass);
    panes.push(glass);
    const veil = new Mesh(
      glass.geometry,
      k.basic({ map: frost, transparent: true, depthWrite: false }),
    );
    veil.position.copy(glass.position);
    veil.rotation.copy(glass.rotation);
    veil.renderOrder = 2;
    root.add(veil);
    veils.push(veil);

    // Running streaks: instanced quads on the inside face of the glass.
    const count = win.streaks;
    const quad = new PlaneGeometry(1, 1);
    quad.translate(0, 0.5, 0); // origin at the drop head, trail upward
    if (win.facing === "west") quad.rotateY(Math.PI / 2);
    k.disposables.push(quad);
    const streaks = new InstancedMesh(
      quad,
      k.basic({
        map: streakMap,
        color: 0xd6ecff,
        transparent: true,
        depthWrite: false,
      }),
      count,
    );
    streaks.frustumCulled = false;
    root.add(streaks);
    trails.push(streaks);
    const sr = random(win.facing === "west" ? 91 : 92);
    const clearOfMullions = (u: number) =>
      win.mullions.every((m) => Math.abs(u - m) > 0.05);
    const spawn = (s: Streak, anywhere: boolean) => {
      do s.u = win.u0 + 0.04 + sr() * (w - 0.08);
      while (!clearOfMullions(s.u));
      s.y = anywhere
        ? win.y0 + 0.1 + sr() * (h - 0.1)
        : win.y0 + h * (0.35 + sr() * 0.62);
      s.gather = 0.4 + sr() * 5;
      s.v = 0;
      s.top = s.y;
      s.maxTrail = 0.18 + sr() * 0.55;
      s.size = 0.007 + sr() * 0.006;
      s.stall = 0;
    };
    interface Streak {
      u: number;
      y: number;
      v: number;
      top: number;
      gather: number;
      maxTrail: number;
      size: number;
      stall: number;
    }
    const state: Streak[] = Array.from({ length: count }, () => {
      const s = {} as Streak;
      spawn(s, true);
      // Some start mid-run so the first frame already shows trails.
      if (sr() > 0.5) {
        s.gather = 0;
        s.top = Math.min(win.y1 - 0.02, s.y + sr() * s.maxTrail);
      }
      return s;
    });
    const dummy = new Object3D();
    const write = () => {
      state.forEach((s, i) => {
        const trail = Math.max(0.02, Math.min(s.maxTrail, s.top - s.y));
        const grow = s.gather > 0 ? 1 : 1.25;
        if (win.facing === "west")
          dummy.position.set(win.plane + 0.004, s.y, s.u);
        else dummy.position.set(s.u, s.y, win.plane + 0.004);
        // Width in the plane of the glass; the quad's own x axis maps there.
        dummy.scale.set(
          s.size * 3.2 * grow,
          trail + s.size * 2,
          s.size * 3.2 * grow,
        );
        dummy.updateMatrix();
        streaks.setMatrixAt(i, dummy.matrix);
      });
      streaks.instanceMatrix.needsUpdate = true;
    };
    write();
    updaters.push((dt) => {
      if (k.reducedMotion) return;
      for (const s of state) {
        if (s.gather > 0) {
          // Gathering: the drop swells while it collects neighbours.
          s.gather -= dt;
          s.size = Math.min(0.016, s.size + dt * 0.0006);
          continue;
        }
        if (s.stall > 0) {
          s.stall -= dt;
          s.v *= 0.5;
        } else {
          s.v = Math.min(0.42, s.v + dt * (0.25 + s.size * 20));
          if (sr() < dt * 0.35) s.stall = 0.08 + sr() * 0.5;
        }
        s.y -= s.v * dt;
        s.u += (sr() - 0.5) * dt * 0.01;
        // The trail follows the head, thinning from the top once it is long.
        if (s.top - s.y > s.maxTrail) s.top -= s.v * dt;
        if (s.y < win.y0 + 0.02) spawn(s, false);
      }
      write();
    });
  }

  return {
    root,
    conditions(light: ReturnType<typeof lighting>, w: Weather) {
      const wet = Math.min(1, light.wet + w.water * 0.035);
      snow = w.state === "snow";
      wind = w.wind;
      const c = skyMap.image.getContext("2d"),
        width = skyMap.image.width,
        height = skyMap.image.height;
      const g = c.createLinearGradient(0, 0, 0, height);
      g.addColorStop(0, light.day > 0.35 ? "#4178ad" : "#04071a");
      g.addColorStop(
        0.43,
        light.warm > 0.39
          ? "#ee9661"
          : light.day > 0.35
            ? "#adcee6"
            : "#364669",
      );
      g.addColorStop(0.52, light.warm > 0.39 ? "#bc5867" : "#727283");
      g.addColorStop(1, "#121622");
      c.fillStyle = g;
      c.fillRect(0, 0, width, height);
      c.fillStyle = "rgba(147,151,160," + w.cloud * 0.65 + ")";
      c.fillRect(0, 0, width, height);
      facades.forEach((mat, i) => {
        mat.color.set(tint[i]).multiplyScalar(0.89 + light.day * 0.48);
        mat.fog = true;
      });
      skyMap.needsUpdate = true;
      sky.material.fog = false;
      for (const r of rainSheets) {
        r.sheet.visible = wet > 0.02;
        r.sheet.material.opacity = r.base * wet * (snow ? 2.5 : 1.22);
        const source = snow ? flakes.source : rainMap.source;
        if (r.map.source !== source) {
          r.map.source = source;
          r.map.needsUpdate = true;
        }
      }
      for (const p of panes) {
        p.material.opacity = snow
          ? 0.27
          : wet || (w.state === "fog" ? 0.62 : 0.025);
      }
      for (const p of trails) p.visible = !snow && wet > 0.15;
      for (const v of veils) {
        v.visible =
          snow || w.state === "fog" || (w.temp !== null && w.temp < 33);
        v.material.opacity = snow ? 0.94 : 0.28;
      }
    },
    update(dt: number) {
      if (!k.reducedMotion)
        for (const r of rainSheets) {
          r.map.offset.y += r.speed * dt * (snow ? 0.068 : 0.9);
          r.map.offset.x += wind * dt * 0.012;
        }
      for (const u of updaters) u(dt);
    },
  };
}

/**
 * Merge building boxes into one geometry. UVs are scaled so every facade
 * shows window cells at a constant real-world size, each block offset by a
 * random whole number of cells; roof and floor faces sample the facade-only
 * column at u = 0.
 */
function mergeBlocks(
  blocks: { x: number; z: number; w: number; d: number; h: number }[],
  tileW: number,
  tileH: number,
  rand: () => number,
) {
  const positions: number[] = [],
    normals: number[] = [],
    uvs: number[] = [],
    indices: number[] = [];
  for (const b of blocks) {
    const box = new BoxGeometry(b.w, b.h, b.d);
    box.translate(b.x, STREET_Y + b.h / 2, b.z);
    const p = box.attributes.position,
      n = box.attributes.normal,
      uv = box.attributes.uv;
    const base = positions.length / 3;
    const ou = Math.floor(rand() * 8) / 8,
      ov = Math.floor(rand() * 8) / 8;
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i), p.getY(i), p.getZ(i));
      const ny = n.getY(i);
      normals.push(n.getX(i), ny, n.getZ(i));
      if (Math.abs(ny) > 0.5) uvs.push(0.001, 0.5);
      else {
        const span = Math.abs(n.getX(i)) > 0.5 ? b.d : b.w;
        uvs.push(
          ou + (uv.getX(i) * span) / tileW,
          ov + (uv.getY(i) * b.h) / tileH,
        );
      }
    }
    const idx = box.index;
    for (let i = 0; i < idx.count; i++) indices.push(base + idx.getX(i));
    box.dispose();
  }
  const g = new BufferGeometry();
  g.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(positions), 3),
  );
  g.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  g.setIndex(new BufferAttribute(new Uint32Array(indices), 1));
  g.computeBoundingSphere();
  return g;
}
