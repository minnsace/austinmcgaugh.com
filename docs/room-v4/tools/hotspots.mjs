// Hotspot pick probe: stand at each hotspot's focus position, aim at its target,
// hover the canvas centre with a mouse and read which card the room shows.
import { chromium } from "playwright";
const base = process.argv[2];
const EYE = 1.7;
const stance = (px, pz, tx, ty, tz) => {
  const d = [tx - px, ty - EYE, tz - pz];
  const n = Math.hypot(...d);
  return [px, pz, Math.atan2(-d[0] / n, -d[2] / n), Math.asin(d[1] / n)];
};
// All 16 v3 hotspots: [focus position (x, z)], [target (x, y, z)], expected link (AUDIT.md).
const H = {
  bible: [[-1.45, 0.25], [-2.32, 0.6, -0.5], "/projects/"],
  setup: [[-0.95, -0.5], [-0.95, 1.0, -2.1], "/projects/"],
  cross: [[-0.95, -1.0], [-0.95, 2.12, -2.37], "/about/"],
  chair: [[-0.85, -0.25], [-2.0, 0.7, -1.3], "/about/"],
  cat: [[-1.2, 3.29], [-2.27, 1.655, 3.29], "/about/"],
  window: [[-1.1, -0.35], [-2.68, 1.55, -1.9], "/journal/"],
  counter: [[4.6, -0.65], [4.7, 0.95, -2.1], "/workshop/"],
  fridge: [[3.22, -0.75], [3.28, 1.42, -1.7], "/contact/"],
  bed: [[7.0, 1.55], [8.4, 0.6, -0.3], "/journal/"],
  mirror: [[6.15, 5.25], [6.15, 1.6, 6.57], "/projects/"],
  "poster: Deadlight Tavern": [[0.5, -0.8], [0.5, 2.02, -2.37], "/projects/deadlight-tavern/"],
  "poster: Daily Verse": [[1.3, -0.8], [1.3, 2.02, -2.37], "/projects/"],
  "poster: After Vespers": [[2.1, -0.8], [2.1, 2.02, -2.37], "/projects/"],
  "poster: ABSOLUTION": [[0.5, -0.8], [0.5, 1.08, -2.37], "/projects/"],
  "poster: NARROWGATE": [[1.3, -0.8], [1.3, 1.08, -2.37], "/projects/"],
  "poster: Mossback": [[2.1, -0.8], [2.1, 1.08, -2.37], "/projects/"],
};
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
let pass = 0;
for (const [id, [[px, pz], t, want]] of Object.entries(H)) {
  const page = await ctx.newPage();
  const q = new URLSearchParams({ "room-stance": stance(px, pz, ...t).map((n) => n.toFixed(4)).join(","), "room-tier": "high" });
  await page.goto(`${base}/home3d/?${q}`);
  await page.waitForSelector("#room-stage.room-live", { timeout: 90000 });
  await page.waitForTimeout(1500);
  await page.mouse.move(960, 560);
  await page.mouse.move(960, 540, { steps: 4 });
  await page.waitForTimeout(600);
  const r = await page.evaluate(() => ({
    title: document.querySelector("#room-card:not([hidden]) h2, #room-card:not([hidden]) [id$=title]")?.textContent ?? null,
    href: document.querySelector("#room-card:not([hidden]) a")?.getAttribute("href") ?? null,
    cursor: document.getElementById("room-canvas").style.cursor,
  }));
  const ok = r.title !== null && r.href === want;
  if (ok) pass++;
  console.log((ok ? "PASS " : "FAIL ") + id.padEnd(26), JSON.stringify(r), "want", want);
  await page.close();
}
console.log(`${pass}/${Object.keys(H).length} hotspots open their own card with the expected link`);
await browser.close();
