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
const H = {
  bible: [[-1.45, 0.25], [-2.32, 0.6, -0.5]],
  setup: [[-0.95, -0.5], [-0.95, 1.0, -2.1]],
  cross: [[-0.95, -1.0], [-0.95, 2.12, -2.37]],
  chair: [[-0.85, -0.25], [-2.0, 0.7, -1.3]],
  cat: [[-1.2, 3.29], [-2.27, 1.655, 3.29]],
  window: [[-1.1, -0.35], [-2.68, 1.55, -1.9]],
  counter: [[4.6, -0.65], [4.7, 0.95, -2.1]],
  fridge: [[3.22, -0.75], [3.28, 1.42, -1.7]],
  bed: [[7.0, 1.55], [8.4, 0.6, -0.3]],
  mirror: [[6.15, 5.25], [6.15, 1.6, 6.57]],
  "daily-verse poster": [[1.3, -0.8], [1.3, 2.02, -2.37]],
};
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
for (const [id, [[px, pz], t]] of Object.entries(H)) {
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
  console.log(id.padEnd(20), JSON.stringify(r));
  await page.close();
}
await browser.close();
