import { chromium } from "playwright-core";
import sharp from "sharp";
import { createServer } from "node:http";
import { existsSync, createReadStream, statSync } from "node:fs";
import { sep, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { once } from "node:events";
import assert from "node:assert/strict";
const dist = fileURLToPath(new URL("../dist", import.meta.url));
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".glb": "model/gltf-binary",
};
const server = createServer((req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  const f = resolve(
    dist,
    "." +
      decodeURIComponent(pathname) +
      (pathname.endsWith("/") ? "index.html" : ""),
  );
  if (!f.startsWith(dist + sep) || !existsSync(f) || !statSync(f).isFile()) {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader(
    "Content-Type",
    types[extname(f)] || "application/octet-stream",
  );
  createReadStream(f).pipe(res);
});
let browser;
try {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = server.address().port;
  assert(port >= 4322);
  const base = "http://127.0.0.1:" + port;
  try {
    browser = await chromium.launch({
      channel: "chrome",
      args: ["--enable-unsafe-swiftshader"],
    });
  } catch {
    // No system Chrome (a clean CI runner before its install step, or a
    // machine with only the Playwright-downloaded Chromium): fall back to
    // the default Chromium build instead of dying at launch.
    browser = await chromium.launch({
      args: ["--enable-unsafe-swiftshader"],
    });
  }
  const failures = [];
  async function fresh() {
    const page = await browser.newPage({
      viewport: { width: 1024, height: 640 },
    });
    // Every page operation in this check queues behind the main thread,
    // which the software renderer saturates: measured under SwiftShader
    // on a 1.5-shared-CPU sandbox, even a plain attribute read and a
    // hit-test evaluate exceeded Playwright's 30 s default while the
    // room rendered. One shared 300 s budget for page operations keeps
    // slow environments from failing steps that are not themselves
    // slow; the assertions each step performs are unchanged.
    page.setDefaultTimeout(300000);
    page.on("pageerror", (e) => failures.push(e.message));
    page.on("response", (r) => {
      if (r.url().startsWith(base) && r.status() >= 400)
        failures.push(r.status() + " " + r.url());
    });
    page.on("console", (m) => {
      if (m.type() === "error") failures.push(m.text());
    });
    // Keep CI independent of third-party weather and commerce.
    await page.route("**/*", (r) =>
      r.request().url().startsWith(base)
        ? r.continue()
        : r.fulfill({
            status: 200,
            headers: { "access-control-allow-origin": "*" },
            body: "{}",
          }),
    );
    return page;
  }
  for (const mode of ["preferred", "late-failure"]) {
    const page = await fresh();
    const assets = new Set();
    page.on("response", (r) => {
      if (r.ok() && r.url().includes(".glb"))
        assets.add(new URL(r.url()).pathname);
    });
    if (mode === "late-failure")
      await page.addInitScript(() => {
        if (window.GPUCanvasContext)
          GPUCanvasContext.prototype.configure = () => {
            throw Error("Synthetic canvas configuration failure");
          };
        else Object.defineProperty(navigator, "gpu", { value: undefined });
      });
    await page.goto(base + "/");
    await page.locator("#enter").click();
    // First load is CPU-bound under the software renderer: thirteen
    // meshopt decodes plus shader compilation before the room goes
    // live. Measured under SwiftShader on a 1.5-shared-CPU sandbox, the
    // room went live in 44-77 s across runs — straddling the old 60 s
    // cap. 300 s is about 4x the worst of those measurements; the wait
    // still bounds a genuine hang, it just stops failing slow loads.
    await page.waitForSelector(".room-live canvas", { timeout: 300000 });
    await page.waitForSelector("#panel[open]", { timeout: 60000 });
    // Prove the button is what a visitor's pointer would hit — the top
    // element at its own centre — then force the click. A normal click's
    // frame-stability check starves in CI, where the software renderer
    // saturates the main thread and animation frames crawl; the hit test
    // above keeps the reachability evidence the stability check gave.
    const begin = page.locator("#begin");
    assert.equal(await begin.count(), 1);
    const hit = await begin.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return (
        document.elementFromPoint(
          r.left + r.width / 2,
          r.top + r.height / 2,
        ) === el
      );
    });
    assert.ok(hit, "Explore button is covered by another element");
    // The button's handler only closes the panel and moves the camera —
    // it schedules no navigation — but the click's default wait for
    // scheduled navigations to settle starves under the same saturated
    // renderer as the stability check above, so skip that wait. The
    // assertions below (backend, model counts, rendered frame) verify
    // the entered room the click produces.
    await begin.click({ force: true, noWaitAfter: true });
    const backend = await page
      .locator("#room-stage")
      .getAttribute("data-renderer");
    // Round 5 split loading into a shell (the 13 sets in room.ts, loaded
    // before the room goes live) and a streamed detail pass (4 sets, one
    // at a time between animation frames). The shell is the interactive
    // contract and is already in place when the room goes live; this
    // asserts it, with a budget sized for the saturated renderer as
    // above. The count only grows, so compare numerically — an
    // exact-match selector could be streamed past before this wait
    // starts.
    await page.waitForFunction(
      () =>
        Number(document.getElementById("room-stage")?.dataset.models ?? 0) >=
        13,
      null,
      { timeout: 300000 },
    );
    // The stream's pace is set by the frame rate: each detail waits for a
    // frame, decodes, mounts, then waits for a frame that shows it, all
    // while the software renderer saturates the CPU. Measured under
    // SwiftShader on a 1.5-shared-CPU sandbox, the four details took
    // 257-280 s from room-live to the full 17 across four runs — steady
    // increments of roughly one a minute, no stalls and no load
    // failures. One run under heavy shared-CPU load took about 600 s
    // just to show 17 in the DOM. The 900 s budget is about 3.2x the
    // worst clean measurement: a slow stream passes, a genuinely
    // stalled one still fails. The wait polls on a one-second timer
    // rather than animation frames — under the saturated renderer the
    // frame-driven selector wait raced the deadline even with the
    // attribute already at 17.
    await page.waitForFunction(
      () =>
        Number(document.getElementById("room-stage")?.dataset.models ?? 0) >=
        17,
      null,
      { timeout: 900000, polling: 1000 },
    );
    assert.equal(assets.size, 17);
    if (mode === "late-failure") assert.equal(backend, "webgl2");
    assert.ok(["webgpu", "webgl2"].includes(backend));
    // Sample only the center of the scene. Hide all HUD elements to exclude
    // their pixels and reject a blank canvas even when controls are visible.
    await page.addStyleTag({
      content: "#room-stage>*:not(canvas){visibility:hidden!important}",
    });
    // Capture the composited frame over CDP instead of locator.screenshot:
    // the locator waits for a fresh stable frame, which starves in CI when
    // the software renderer saturates the main thread. The pixel assertions
    // below still reject a blank or unlit frame, so the evidence is the
    // same; only the capture mechanism is load-proof.
    await page.waitForTimeout(2000);
    const cdp = await page.context().newCDPSession(page);
    const shot = await cdp.send("Page.captureScreenshot", {
      format: "png",
      fromSurface: true,
    });
    const frame = Buffer.from(shot.data, "base64");
    const { data } = await sharp(frame)
      .extract({ left: 160, top: 124, width: 704, height: 392 })
      .resize(80, 48)
      .greyscale()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const spread = Math.max(...data) - Math.min(...data),
      lit = data.filter((n) => n > 20).length;
    assert.ok(spread > 40 && lit > 180, "Room not rendered: " + [spread, lit]);
    console.log(
      "PASS production Enter",
      mode,
      backend,
      assets.size,
      "models",
      lit + "/3840 lit, range",
      spread,
    );
    await page.close();
  }
  if (process.argv.includes("--links")) {
    let visited = 0;
    for (const slug of ["about", "games", "work", "contact"]) {
      const p = await fresh();
      await p.goto(base + "/" + slug + "/");
      const ids = await p
        .locator("article a.into")
        .evaluateAll((links) => links.map((a) => a.hash.slice(1)));
      for (const id of ids) {
        await p.locator('article a[href="/?space=2#' + id + '"]').click();
        await p.waitForSelector(".room-live canvas", { timeout: 60000 });
        await p.waitForSelector("#title");
        const title = await p.locator("#title").innerText();
        assert.equal(
          await p.locator("#item-" + id + " h2").textContent(),
          title,
        );
        assert.equal(p.url(), base + "/?space=2#" + id);
        console.log("PASS /" + slug + "/ → /?space=2#" + id + " → " + title);
        visited++;
        await p.goto(base + "/" + slug + "/");
      }
      await p.close();
    }
    assert.equal(visited, 22);
  }
  assert.deepEqual(failures, []);
} finally {
  await browser?.close();
  server.closeAllConnections();
  server.close();
}
