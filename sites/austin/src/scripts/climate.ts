import { DirectionalLight, Color, FogExp2 } from "three/webgpu";
import { clock, lighting, neutral, nws, states, times } from "./kc";
import type { Weather, State } from "./kc";

export function environment(
  scene: any,
  renderer: any,
  exterior: any,
  apartment: any,
  clockMap: any,
  host: HTMLElement,
  signal: AbortSignal,
) {
  const chip = document.getElementById("weather")!;
  const key = "kc.observation.1";
  let weather: Weather = neutral,
    live = false,
    now = Date.now(),
    preview = 0,
    forced = false;
  let next = 0,
    twilight = 0,
    details = "",
    audio: AudioContext | undefined,
    gain: GainNode | undefined;
  const sound = document.getElementById("sound") as HTMLInputElement;
  sound.onchange = () => {
    if (!sound.checked) {
      void audio?.suspend();
      return;
    }
    if (audio) {
      void audio.resume();
      return;
    }
    audio = new AudioContext();
    const buf = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate);
    const a = buf.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    const noise = audio.createBufferSource(),
      filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1100;
    gain = audio.createGain();
    gain.gain.value = 0;
    noise.buffer = buf;
    noise.loop = true;
    noise.connect(filter).connect(gain).connect(audio.destination);
    noise.start();
    next = 0;
  };
  try {
    const saved = JSON.parse(sessionStorage.getItem("apartment") || "null")
      ?.weather?.conditions;
    const local = JSON.parse(localStorage.getItem(key) || "null");
    for (const w of [saved, local])
      if (
        w &&
        states.includes(w.state) &&
        Number.isFinite(w.at) &&
        w.at >= weather.at &&
        Array.isArray(w.alerts)
      )
        weather = w;
  } catch {}
  const refresh = async () => {
    try {
      const fresh = await nws(signal);
      if (signal.aborted || forced) return;
      live = true;
      weather = fresh;
      next = 0;
      try {
        localStorage.setItem(key, JSON.stringify(weather));
      } catch {}
    } catch {
      live = false;
      next = 0;
    }
  };
  const hemi = scene.children.find((o: any) => o.isHemisphereLight);
  const lamps = scene.children
    .filter((o: any) => o.isPointLight || o.isSpotLight)
    .map((o: any) => ({
      o,
      v: o.intensity,
      window: o.userData.glazing,
    }));
  const pools = scene.children.filter((o: any) => o.userData.daylight);
  const light = new DirectionalLight(0xffe1bb, 0);
  scene.add(light, light.target);
  light.target.position.set(2.6, 0, 1.2);
  scene.fog = new FogExp2(0x66758a, 0.008);
  const alerts = () =>
    weather.alerts
      .filter((a) => a.expires > now)
      .map((a) => a.text)
      .join("\n");
  function update(t: number) {
    if (t < next) return twilight;
    next = t + 15000;
    now = preview || Date.now();
    const l = lighting(now, weather),
      d = times(now);
    twilight = l.twilight;
    const sky = new Color(0x32466b)
      .lerp(new Color(0xa4cde9), l.day)
      .lerp(new Color(0xa6a8b2), weather.cloud * 0.57)
      .lerp(new Color(0xe69a6b), l.warm);
    scene.fog.color.copy(sky);
    scene.fog.density = l.fog;
    hemi.color
      .set(0xcad8ff)
      .lerp(new Color(0xffecce), l.day * 0.45 + l.warm * 0.45);
    hemi.intensity = l.ambient;
    renderer.toneMappingExposure = l.exposure;
    const throughGlass = new Color(0x9ec5ff)
      .lerp(new Color(0xe5f5ff), l.day)
      .lerp(new Color(0xffb081), l.warm);
    for (const pool of pools) {
      pool.material.color.copy(throughGlass);
      pool.material.opacity =
        pool.userData.daylight * (0.32 + l.day * 0.7 + l.warm * 0.32);
    }
    for (const { o, v, window } of lamps) {
      if (window) o.color.copy(throughGlass);
      // Keep interior circuits on in the windowless passage and bath.
      o.intensity =
        v *
        (window
          ? 1 + l.day * (2.08 - weather.cloud)
          : o.position.x > 3 && o.position.z > 2.52
            ? 1
            : 0.54 + 0.46 * l.lamp);
    }
    const az = l.azimuth,
      cos = Math.cos(l.elevation);
    light.position
      .set(
        25 * Math.sin(az) * cos,
        25 * Math.sin(l.elevation),
        -25 * Math.cos(az) * cos,
      )
      .add(light.target.position);
    light.color.set(0xfff1dd).lerp(new Color(0xffaa69), l.warm);
    light.intensity = l.direct * 1.08;
    exterior.conditions(l, weather);
    const age = Math.max(0, Math.floor((now - weather.at) / 60000));
    const stamp = weather.at ? clock(weather.at) : "unavailable";
    const source = forced
      ? "Review preview"
      : !weather.at
        ? "Sun only"
        : live
          ? weather.source
          : weather.source + " · cached " + age + " min ago";
    const temp = weather.temp == null ? "" : " · " + weather.temp + "°F",
      time = clock(now),
      condition = weather.state + temp;
    const warning = alerts();
    chip.textContent =
      "KC · " + time + " · " + weather.state + (warning ? " · Alert" : "");
    details = [
      time + " · " + condition,
      source + " · Updated " + stamp,
      "Sunrise " + clock(d.rise) + " · Sunset " + clock(d.set),
      warning ? "NWS · " + warning : "",
    ]
      .filter(Boolean)
      .join("\n");
    const c = clockMap.image.getContext("2d");
    c.fillStyle = "#111b22";
    c.fillRect(0, 0, 512, 288);
    for (const [i, line] of [
      "KANSAS CITY",
      time,
      condition,
      source,
      "Updated " + stamp,
    ].entries()) {
      c.fillStyle = i === 0 ? "#ffc38c" : "#eef5f6";
      c.font =
        (i === 1 ? 66 : i === 2 ? 35 : 24) + "px Instrument Sans, sans-serif";
      c.fillText(line, 22, [43, 119, 172, 222, 260][i], 465);
    }
    clockMap.needsUpdate = true;
    apartment.display(time, condition, warning);
    if (gain && audio)
      gain.gain.setTargetAtTime(
        l.wet * 0.068 + Math.min(0.022, weather.wind * 0.001),
        audio.currentTime,
        0.5,
      );
    if (import.meta.env.DEV) {
      host.dataset.sky = weather.state;
      host.dataset.source = source;
      host.dataset.kc = time;
    }
    return twilight;
  }
  if (import.meta.env.DEV) {
    const q = new URLSearchParams(location.search);
    const test = (state: State, ms: number) => {
      if (!states.includes(state)) return;
      preview = ms;
      forced = true;
      weather = {
        ...neutral,
        state,
        cloud: state === "clear" ? 0 : state === "partly cloudy" ? 0.36 : 0.88,
      };
      next = 0;
    };
    if (q.has("weather"))
      test(
        q.get("weather") as State,
        Date.parse(q.get("time") || "") || Date.now(),
      );
    host.addEventListener(
      "climate",
      ((e: CustomEvent) => test(e.detail.state, e.detail.ms)) as EventListener,
      { signal },
    );
  }
  if (!forced) void refresh();
  const timer = setInterval(() => {
    if (!forced) void refresh();
  }, 20 * 60000);
  signal.addEventListener("abort", () => {
    clearInterval(timer);
    void audio?.close();
  });
  update(0);
  return {
    update,
    details: () => details,
    alerts,
    snapshot: () => ({ conditions: weather, now }),
  };
}
