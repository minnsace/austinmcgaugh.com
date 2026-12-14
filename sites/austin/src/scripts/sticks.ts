/** Each thumb owns one pointer, including when it crosses the midline. */
export function twinSticks(
  host: HTMLElement,
  start: () => void,
  tap: (x: number, y: number) => void,
  signal: AbortSignal,
) {
  function stick(id: string) {
    const pad = host.querySelector<HTMLElement>("#" + id)!;
    const ring = pad.querySelector<HTMLElement>(".ring")!;
    const thumb = ring.querySelector<HTMLElement>("span")!;
    const axis = { x: 0, y: 0 };
    let owner: number | null = null,
      x = 0,
      y = 0;
    let outside = false;
    function reset() {
      const pointer = owner;
      owner = null;
      if (pointer !== null && pad.hasPointerCapture(pointer))
        pad.releasePointerCapture(pointer);
      axis.x = axis.y = 0;
      ring.style.transform = thumb.style.transform = "";
      pad.classList.remove("active");
    }
    pad.onpointerdown = (e) => {
      if (owner !== null || e.pointerType !== "touch") return;
      e.preventDefault();
      start();
      pad.setPointerCapture(e.pointerId);
      owner = e.pointerId;
      const rect = ring.getBoundingClientRect();
      x = e.clientX;
      y = e.clientY;
      outside =
        Math.hypot(
          x - rect.left - rect.width / 2,
          y - rect.top - rect.height / 2,
        ) >
        rect.width / 2;
      ring.style.transform = `translate(${x - rect.left - rect.width / 2}px, ${y - rect.top - rect.height / 2}px)`;
      pad.classList.add("active");
    };
    pad.onpointermove = (e) => {
      if (e.pointerId !== owner) return;
      const dx = e.clientX - x,
        dy = e.clientY - y;
      const length = Math.hypot(dx, dy);
      if (length > 8) outside = false;
      // A 4 px dead zone leaves 36 px of proportional travel.
      const scale = Math.min(1, Math.max(0, length - 4) / 36) / (length || 1);
      axis.x = dx * scale;
      axis.y = dy * scale;
      thumb.style.transform = `translate(${axis.x * 34}px, ${axis.y * 34}px)`;
    };
    pad.onpointerup =
      pad.onpointercancel =
      pad.onlostpointercapture =
        (e) => {
          if (e.pointerId !== owner) return;
          reset();
          if (
            outside &&
            e.type === "pointerup" &&
            Math.hypot(e.clientX - x, e.clientY - y) <= 8
          )
            tap(x, y);
        };
    return { axis, reset };
  }
  const walk = stick("walk"),
    look = stick("look");
  let yaw = 0,
    pitch = 0;
  function stop() {
    walk.reset();
    look.reset();
    yaw = pitch = 0;
  }
  window.addEventListener("resize", stop, { signal });
  return {
    walk: walk.axis,
    stop,
    turn(dt: number) {
      const ease = 1 - Math.exp(-dt * 18);
      yaw += (-look.axis.x * 1.85 - yaw) * ease;
      pitch += (-look.axis.y * 1.16 - pitch) * ease;
      return { yaw: yaw * dt, pitch: pitch * dt };
    },
  };
}
