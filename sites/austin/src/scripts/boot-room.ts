import { isPhone } from "@digital-forge/ui";
import { mobileTier } from "@digital-forge/runtime";
import { byId } from "../lib/directory";
const el = (id: string) => document.getElementById(id)!;
export function bootRoom() {
  const landing = el("landing"),
    host = el("room-stage"),
    enter = el("enter") as HTMLButtonElement,
    progress = el("progress");
  const pref = matchMedia("(prefers-reduced-motion: reduce)");
  const phone = () =>
    isPhone(
      matchMedia("(pointer:coarse)").matches,
      screen.width,
      screen.height,
    );
  let starting = false,
    ready = false,
    returning = false;
  try {
    returning = !!sessionStorage.getItem("apartment");
  } catch {}
  const canRender =
    !!(navigator as any).gpu ||
    !!document.createElement("canvas").getContext("webgl2");
  const pristine = host.cloneNode(true) as HTMLElement;
  let failed = false;
  function resetStage() {
    host
      .querySelectorAll<HTMLDialogElement>("dialog[open]")
      .forEach((d) => d.close());
    const copy = pristine.cloneNode(true) as HTMLElement;
    host.replaceChildren(...Array.from(copy.childNodes));
    delete host.dataset.renderer;
    host.classList.remove("room-live");
  }
  const deep = byId.has(location.hash.slice(1));
  function refresh() {
    landing.hidden = ready;
    host.hidden = !starting;
    enter.hidden = !canRender;
    if (!canRender)
      progress.textContent =
        "3D is unavailable here. Explore the building directory below.";
    if (canRender && (deep || returning) && !starting && !failed) void launch();
  }
  async function launch() {
    if (starting || !canRender) return;
    if (failed) resetStage();
    failed = false;
    starting = true;
    enter.disabled = true;
    progress.textContent = "Opening my cyber space…";
    host.hidden = false;
    host.style.visibility = "hidden";
    try {
      const { startRoom } = await import("./room");
      const attempt = (forceWebGL: boolean) =>
        startRoom(host, {
          canvas: el("room-canvas") as HTMLCanvasElement,
          tier: mobileTier(matchMedia("(pointer:coarse)").matches, phone()),
          reducedMotion: pref.matches,
          forceWebGL,
        });
      const native = !!(navigator as any).gpu;
      const handle = await attempt(!native).catch(async (error) => {
        if (!native || host.dataset.renderer === "webgl2") throw error;
        // A WebGPU context is permanently bound to its canvas, even if
        // configure() rejected it. Start the second renderer on fresh DOM.
        console.warn("WebGPU startup failed. Retrying with WebGL2.", error);
        resetStage();
        return attempt(true);
      });
      progress.textContent = "";
      window.addEventListener("pagehide", (e) => {
        if (!e.persisted) handle.dispose();
      });
      ready = true;
      host.classList.add("room-live");
      host.style.visibility = "";
      refresh();
      if (!host.querySelector("dialog[open]")) el("room-canvas").focus();
    } catch (e) {
      console.error(e);
      host.hidden = true;
      progress.textContent =
        "My cyber space couldn’t load. The building directory is open below.";
      starting = false;
      failed = true;
      enter.disabled = false;
      enter.hidden = false;
      enter.textContent = "Try again";
    }
  }
  enter.onclick = () => void launch();
  if (import.meta.env.DEV && location.search.includes("room-stance"))
    returning = true;
  refresh();
}
