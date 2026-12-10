import {
  readForgeChoice,
  resolveQuality,
  shouldStartForge,
} from "@digital-forge/runtime";
import type { QualityTier } from "@digital-forge/runtime";

/**
 * Boot for the /home3d/ room page. Mirrors boot-forge.ts: probe first,
 * resolve a quality tier with the runtime's three-free helpers, and only
 * then lazy-import the heavy scene module after first paint. If anything
 * says quiet — reduced motion, Save-Data, a stored quiet choice, no
 * WebGL2 — the page keeps its poster and link list and no canvas starts.
 *
 * The probe asks for WebGL2 specifically: the room's WebGPU renderer
 * falls back to a WebGL2 backend, so WebGL2 is the floor either way.
 */
export function bootRoom() {
  const host = document.getElementById("room-stage");
  const canvas = document.getElementById(
    "room-canvas",
  ) as HTMLCanvasElement | null;
  const cardRoot = document.getElementById("room-card");
  const cardTitle = document.getElementById("room-card-title");
  const cardLine = document.getElementById("room-card-line");
  const cardLink = document.getElementById(
    "room-card-link",
  ) as HTMLAnchorElement | null;
  const cardClose = document.getElementById(
    "room-card-close",
  ) as HTMLButtonElement | null;
  const backButton = document.getElementById(
    "room-back",
  ) as HTMLButtonElement | null;
  if (
    !host ||
    !canvas ||
    !cardRoot ||
    !cardTitle ||
    !cardLine ||
    !cardLink ||
    !cardClose ||
    !backButton
  )
    return;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const saveData =
    (navigator as Navigator & { connection?: NetworkInformation }).connection
      ?.saveData === true;
  const webgl = probeWebGL2();
  const desktop =
    window.matchMedia("(min-width: 900px) and (pointer: fine)").matches ||
    (window.matchMedia("(min-width: 1200px)").matches &&
      !window.matchMedia("(pointer: coarse)").matches);

  let choice: "quiet" | "full" | null = null;
  try {
    choice = readForgeChoice(localStorage);
  } catch {
    choice = null;
  }

  if (!shouldStartForge({ choice, reducedMotion, saveData, webgl })) {
    host.dataset.quality = "quiet";
    return;
  }
  let tier: QualityTier = resolveQuality({
    reducedMotion,
    saveData,
    webgl,
    desktop,
  });
  if (import.meta.env.DEV) {
    const requested = new URLSearchParams(location.search).get("room-tier");
    if (
      requested === "standard" ||
      requested === "high" ||
      requested === "quest" ||
      requested === "quiet"
    )
      tier = requested;
  }
  if (tier === "quiet") {
    host.dataset.quality = "quiet";
    return;
  }

  let started = false;
  const start = async () => {
    if (started) return;
    started = true;
    try {
      const room = await import("./room");
      await room.startRoom(host, {
        canvas,
        tier,
        reducedMotion,
        card: {
          root: cardRoot,
          title: cardTitle,
          line: cardLine,
          link: cardLink,
          close: cardClose,
        },
        backButton,
      });
      host.dataset.quality = tier;
      host.classList.add("room-live");
    } catch (error) {
      console.error(error);
      host.dataset.quality = "quiet";
    }
  };

  const requestIdle = (
    window as Window & {
      requestIdleCallback?: (
        cb: () => void,
        options?: { timeout: number },
      ) => void;
    }
  ).requestIdleCallback;
  if (requestIdle) requestIdle(() => void start(), { timeout: 1500 });
  else
    window.addEventListener(
      "load",
      () => window.setTimeout(() => void start(), 200),
      { once: true },
    );
}

interface NetworkInformation {
  saveData?: boolean;
}

function probeWebGL2(): boolean {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2");
    return Boolean(gl && gl.getParameter(gl.VERSION));
  } catch {
    return false;
  }
}
