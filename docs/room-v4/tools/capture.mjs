// Matched local comparison. Use an Astro development server on port 4322 or above.
// node capture.mjs <baseUrl> <outDir> --perf [--mobile] [--only=a,b] [--webgl]
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const [base, outDir, ...flags] = process.argv.slice(2);
const perf = flags.includes("--perf");
const mobile = flags.includes("--mobile");
const webgl = flags.includes("--webgl"); // hide navigator.gpu: exercises the WebGL2 fallback
if (!["127.0.0.1", "localhost"].includes(new URL(base).hostname))
  throw Error("Local audit only");
const only = (flags.find((f) => f.startsWith("--only=")) ?? "")
  .slice(7)
  .split(",")
  .filter(Boolean);
const tierFlag = (flags.find((f) => f.startsWith("--tier=")) ?? "").slice(7);
fs.mkdirSync(outDir, { recursive: true });

const EYE = 1.7;
const stance = (px, pz, tx, ty, tz) => {
  const d = [tx - px, ty - EYE, tz - pz];
  const n = Math.hypot(...d);
  return [px, pz, Math.atan2(-d[0] / n, -d[2] / n), Math.asin(d[1] / n)];
};
// Fixed §7 viewpoints (positions in metres, x east, z south).
export const VIEWS = {
  "01-entry": { s: stance(0, 3.65, -0.45, 1.3, -1.6), liveButton: "living" },
  "02-living-brick": { s: stance(0.3, 2.3, 0.1, 1.55, -2.4) },
  "03-desk": { s: stance(-0.95, -0.5, -0.95, 1.0, -2.1) },
  "04-kitchen": {
    s: stance(3.25, 1.95, 5.4, 1.05, -1.4),
    liveButton: "kitchen",
  },
  "05-bedroom": {
    s: stance(6.95, 1.9, 8.7, 0.75, -0.6),
    liveButton: "bedroom",
  },
  "06-bath-mirror": { s: stance(6.15, 5.25, 6.15, 1.6, 6.57), focus: "mirror" },
  "07-mia": { s: stance(-1.2, 3.29, -2.27, 1.655, 3.29) },
  "08-bedroom-far": { s: stance(7.15, 2.15, 8.9, 1.0, -2.2) },
  "09-bookshelf": { s: stance(-0.95, 1.75, -2.42, 1.0, 1.3) },
  "10-bath-wide": { s: stance(5.75, 4.6, 8.3, 0.7, 6.2) },
};

const init = () => {
  const st = (window.__gpu = {
    draws: 0,
    tris: 0,
    frameDraws: [],
    frameTris: [],
    tex: new Map(),
    adapter: null,
  });
  const BPP = {
    r8unorm: 1,
    rg8unorm: 2,
    rgba8unorm: 4,
    "rgba8unorm-srgb": 4,
    bgra8unorm: 4,
    "bgra8unorm-srgb": 4,
    rgba16float: 8,
    rgba32float: 16,
    r32float: 4,
    rg16float: 4,
    r16float: 2,
    depth24plus: 4,
    "depth24plus-stencil8": 4,
    depth32float: 4,
    "depth32float-stencil8": 5,
    depth16unorm: 2,
    rgb10a2unorm: 4,
    rg11b10ufloat: 4,
  };
  if (!window.GPURenderPassEncoder) return;
  const P = GPURenderPassEncoder.prototype;
  const wrapDraw = (name, tri) => {
    const o = P[name];
    P[name] = function (...a) {
      st.draws++;
      st.tris += tri(a);
      return o.apply(this, a);
    };
  };
  wrapDraw("draw", (a) => Math.floor((a[0] || 0) / 3) * (a[1] ?? 1));
  wrapDraw("drawIndexed", (a) => Math.floor((a[0] || 0) / 3) * (a[1] ?? 1));
  wrapDraw("drawIndirect", () => 0);
  wrapDraw("drawIndexedIndirect", () => 0);
  const ct = GPUDevice.prototype.createTexture;
  GPUDevice.prototype.createTexture = function (d) {
    const t = ct.call(this, d);
    const sz = d.size;
    const w = sz.width ?? sz[0],
      h = sz.height ?? sz[1] ?? 1,
      l = sz.depthOrArrayLayers ?? sz[2] ?? 1;
    let bytes = 0;
    const fmt = d.format;
    const bpp =
      BPP[fmt] ??
      (fmt.startsWith("bc") || fmt.startsWith("etc2") || fmt.startsWith("astc")
        ? 1
        : 4);
    for (let m = 0; m < (d.mipLevelCount ?? 1); m++)
      bytes += Math.max(1, w >> m) * Math.max(1, h >> m) * l * bpp;
    st.tex.set(t, bytes * (d.sampleCount ?? 1));
    return t;
  };
  const de = GPUTexture.prototype.destroy;
  GPUTexture.prototype.destroy = function () {
    st.tex.delete(this);
    return de.call(this);
  };
  const tick = () => {
    st.frameDraws.push(st.draws);
    st.frameTris.push(st.tris);
    st.draws = 0;
    st.tris = 0;
    if (st.frameDraws.length > 600) {
      st.frameDraws.shift();
      st.frameTris.shift();
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: perf
    ? [
        "--disable-gpu-vsync",
        "--disable-frame-rate-limit",
        "--ignore-gpu-blocklist",
      ]
    : ["--ignore-gpu-blocklist"],
});
const ctx = await browser.newContext(
  mobile
    ? {
        viewport: { width: 844, height: 390 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
        userAgent:
          "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36",
      }
    : { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 },
);
await ctx.addInitScript(init);
const results = {};
for (const [name, v] of Object.entries(VIEWS)) {
  if (only.length && !only.includes(name)) continue;

  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  if (webgl)
    await page.addInitScript(() =>
      Object.defineProperty(Navigator.prototype, "gpu", {
        get: () => undefined,
      }),
    );
  if (mobile) {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }
  const q = new URLSearchParams();
  {
    q.set("weather", "rain");
    q.set("time", "2026-12-13T03:00:00Z");
    q.set("room-stance", v.s.map((n) => n.toFixed(4)).join(","));
    if (tierFlag) q.set("room-tier", tierFlag);
  }
  await page.goto(`${base}/?${q}`, { waitUntil: "load" });
  await page.waitForSelector("#room-stage.room-live", { timeout: 24000 });
  if (v.focus) {
    await page.evaluate(
      (id) =>
        document
          .getElementById("room-stage")
          .dispatchEvent(new CustomEvent("room-test-focus", { detail: id })),
      v.focus,
    );
    await page.waitForTimeout(2500);
  }
  // Clear any hover a stray OS cursor over the headed window may have caused.
  await page.evaluate(() =>
    document
      .getElementById("room-canvas")
      .dispatchEvent(new PointerEvent("pointerleave")),
  );
  await page.waitForTimeout(perf ? 6000 : 3500);
  const shot = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: shot });
  const data = await page.evaluate(async (doPerf) => {
    const host = document.getElementById("room-stage");
    const out = { dataset: { ...host.dataset } };
    if (doPerf) {
      const ts = [];
      await new Promise((res) => {
        const t0 = performance.now();
        const f = (t) => {
          ts.push(t);
          if (t - t0 < 6000) requestAnimationFrame(f);
          else res();
        };
        requestAnimationFrame(f);
      });
      const dts = ts
        .slice(1)
        .map((t, i) => t - ts[i])
        .sort((a, b) => a - b);
      const mean = dts.reduce((a, b) => a + b, 0) / dts.length;
      out.fps = +(1000 / mean).toFixed(1);
      out.frameMsMedian = +dts[Math.floor(dts.length / 2)].toFixed(2);
      out.frameMsP95 = +dts[Math.floor(dts.length * 0.95)].toFixed(2);
      out.frames = dts.length;
    }
    const g = window.__gpu;
    if (g && g.frameDraws.length) {
      const fd = g.frameDraws.slice(-60).filter((n) => n > 0),
        ft = g.frameTris.slice(-60).filter((n) => n > 0);
      out.drawCalls = fd.length ? Math.max(...fd) : null;
      out.trianglesDrawn = ft.length ? Math.max(...ft) : null;
      let b = 0;
      for (const v of g.tex.values()) b += v;
      out.gpuTextureMiB = +(b / 1048576).toFixed(1);
    }
    out.canvas = [
      document.getElementById("room-canvas").width,
      document.getElementById("room-canvas").height,
    ];
    return out;
  }, perf);
  data.errors = errors.slice(0, 4);
  if (data.errors.length) process.exitCode = 1;
  if (!mobile && name === "01-entry")
    console.log(
      await page.evaluate(async () => {
        let a = await navigator.gpu?.requestAdapter();
        return [a?.info?.vendor, a?.info?.architecture, navigator.userAgent];
      }),
    );
  results[name] = data;
  console.log(name, JSON.stringify(data));
  await page.close();
}
fs.writeFileSync(
  path.join(
    outDir,
    webgl
      ? "observations-webgl.json"
      : mobile
        ? "observations-mobile.json"
        : perf
          ? "observations-perf.json"
          : "observations.json",
  ),
  JSON.stringify(
    { base, mobile, perf, tier: tierFlag || "auto", results },
    null,
    2,
  ),
);
await browser.close();
