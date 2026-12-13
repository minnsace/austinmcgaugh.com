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
  browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const failures = [];
  async function fresh() {
    const page = await browser.newPage({
      viewport: { width: 1024, height: 640 },
    });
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
    await page.waitForSelector(".room-live canvas", { timeout: 60000 });
    await page.click("#begin");
    const backend = await page
      .locator("#room-stage")
      .getAttribute("data-renderer");
    assert.equal(assets.size, 17);
    if (mode === "late-failure") assert.equal(backend, "webgl2");
    assert.ok(["webgpu", "webgl2"].includes(backend));
    // Sample only the center of the scene. Hide all HUD elements to exclude
    // their pixels and reject a blank canvas even when controls are visible.
    await page.addStyleTag({
      content: "#room-stage>*:not(canvas){visibility:hidden!important}",
    });
    const frame = await page.locator("canvas").screenshot();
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
