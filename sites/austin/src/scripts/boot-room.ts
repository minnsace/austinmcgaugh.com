import { isPhone } from "@digital-forge/ui";
import { mobileTier } from "@digital-forge/runtime";
import { byId } from "../lib/directory";
const el = (id: string) => document.getElementById(id)!;
export function bootRoom() {
  const landing = el("landing"),
    host = el("room-stage"),
    enter = el("enter") as HTMLButtonElement,
    rotate = el("rotate"),
    pocket = el("pocket"),
    progress = el("progress");
  const pref = matchMedia("(prefers-reduced-motion: reduce)");
  const portrait = matchMedia("(orientation: portrait)");
  const phone = () =>
    isPhone(
      matchMedia("(pointer:coarse)").matches,
      screen.width,
      screen.height,
    );
  let opt = false,
    shown = false,
    starting = false,
    ready = false,
    timer = 0,
    returning = false;
  const record = (key: string) => {
    try {
      const k = "door.count." + key;
      localStorage.setItem(
        k,
        String((Number(localStorage.getItem(k)) || 0) + 1),
      );
    } catch {}
  };
  try {
    opt = sessionStorage.getItem("portrait") === "yes";
    returning = !!sessionStorage.getItem("apartment");
  } catch {}
  const canRender = !!document.createElement("canvas").getContext("webgl2");
  const deep = byId.has(location.hash.slice(1));
  const gate = () => phone() && portrait.matches && !opt;
  function refresh() {
    const locked = gate();
    if (locked && !shown) {
      shown = true;
      record("shown");
      timer = window.setTimeout(() => (el("rescue").hidden = false), 9000);
    } else if (!locked && shown) {
      shown = false;
      clearTimeout(timer);
      el("rescue").hidden = true;
      record(opt ? "portrait" : "rotated");
    }
    rotate.hidden = !locked;
    pocket.hidden = !locked;
    landing.hidden = ready && !locked;
    host.hidden = !starting || locked;
    enter.hidden = locked || !canRender;
    if (!canRender)
      progress.textContent =
        "3D is unavailable here. Explore the building directory below.";
    if (!locked && canRender && (deep || returning) && !starting)
      void launch(false);
  }
  async function launch(gesture: boolean) {
    if (starting || gate() || !canRender) return;
    starting = true;
    enter.disabled = true;
    if (gesture && /Android/.test(navigator.userAgent) && phone() && !opt) {
      document.documentElement
        .requestFullscreen?.()
        .then(() => (screen.orientation as any).lock?.("landscape"))
        .catch(() => {});
    }
    progress.textContent = "Opening the apartment…";
    host.hidden = false;
    host.style.visibility = "hidden";
    try {
      const { startRoom } = await import("./room");
      const handle = await startRoom(host, {
        canvas: el("room-canvas") as HTMLCanvasElement,
        tier: mobileTier(matchMedia("(pointer:coarse)").matches, phone()),
        reducedMotion: pref.matches,
      });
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
        "The room couldn’t load. The building directory is open below.";
      enter.hidden = true;
    }
  }
  enter.onclick = () => void launch(true);
  el("portrait").onclick = () => {
    opt = true;
    try {
      sessionStorage.setItem("portrait", "yes");
    } catch {}
    refresh();
    void launch(false);
  };
  window.addEventListener("pagehide", () => {
    if (shown) record("left");
  });
  window.addEventListener("resize", refresh);
  portrait.addEventListener("change", refresh);
  screen.orientation?.addEventListener("change", refresh);
  if (import.meta.env.DEV && location.search.includes("room-stance"))
    returning = true;
  refresh();
}
