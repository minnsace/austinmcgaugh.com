import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
const base = process.argv[2],
  out = path.resolve(process.argv[3]);
fs.mkdirSync(out, { recursive: true });
if (!["localhost", "127.0.0.1"].includes(new URL(base).hostname))
  throw Error("Local audit only");
const b = await chromium.launch({
  channel: "chrome",
  args: ["--ignore-gpu-blocklist"],
});
const wait = (t) => new Promise((r) => setTimeout(r, t));
const errors = [];
function watch(p) {
  p.on("pageerror", (e) => {
    if (errors.length < 12) {
      errors.push(e.message);
      console.log(e.message);
    }
  });
  p.on("response", (r) => {
    if (r.url().startsWith(base) && r.status() >= 400)
      console.log("local HTTP", r.status(), r.url());
  });
  p.setDefaultTimeout(16000);
}
const shot = (p, name) =>
  p.screenshot({ path: out + "/" + name + ".png", timeout: 16000 });
const event = (p, name, data) =>
  p.evaluate(
    ([name, detail]) =>
      document
        .querySelector("#room-stage")
        .dispatchEvent(new CustomEvent(name, { detail })),
    [name, data],
  );
const view = (p, ...args) => event(p, "view", args);
const stats = (p) =>
  p.locator("#room-stage").evaluate((h) => ({ ...h.dataset }));
const live = async (p, url) => {
  await p.goto(base + url, { waitUntil: "domcontentloaded" });
  await p.waitForSelector(".room-live");
  await wait(1900);
};
const video = async (name, run) => {
  const size = { width: 1280, height: 720 };
  const c = await b.newContext({
    viewport: size,
    recordVideo: { dir: out + "/raw", size },
  });
  const p = await c.newPage();
  watch(p);
  try {
    await run(p);
  } finally {
    const track = p.video();
    await c.close();
    await track.saveAs(out + "/" + name + ".webm");
    await track.delete();
  }
};
const report = [];
function log(...m) {
  console.log(...m);
  report.push(m);
}
async function gate(name, f) {
  try {
    await f();
    log("PASS", name);
  } catch (e) {
    log("FAIL", name, e.message.slice(0, 420));
    process.exitCode = 1;
  }
}
try {
  await gate("No JavaScript or GPU", async () => {
    const c = await b.newContext({ javaScriptEnabled: false });
    const p = await c.newPage();
    watch(p);
    for (const slug of ["", "about/", "games/", "work/", "contact/"]) {
      await p.goto(base + "/" + slug);
      assert.equal(await p.locator("h1").count(), 1);
      assert.ok(await p.locator("nav.directory a").first().isVisible());
      if (slug) assert.ok((await p.locator("article").count()) > 0);
      await shot(p, slug.split("/")[0] || "entry");
    }
    await c.close();
  });
  await gate("WebGL disabled", async () => {
    const p = await b.newPage();
    watch(p);
    await p.addInitScript(() => {
      Object.defineProperty(navigator, "gpu", { value: undefined });
      let get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.startsWith("webgl") ? null : get.call(this, type, ...args);
      };
    });
    await p.goto(base + "/");
    await p.waitForSelector("#progress:not(:empty)");
    await shot(p, "disabled");
    for (const slug of ["about", "games", "work", "contact"]) {
      await p
        .locator('nav a[href="/' + slug + '/"]')
        .first()
        .click();
      assert.ok(await p.locator("article").count());
      assert.ok(await p.locator('a[href="/resume.pdf"]').count());
    }
    assert.equal(await p.locator("canvas").count(), 0);
    await p.close();
  });
  await gate("Keyboard", async () => {
    const c = await b.newContext({
      viewport: { width: 1366, height: 768 },
      recordVideo: { dir: out + "/raw", size: { width: 1366, height: 768 } },
    });
    const p = await c.newPage();
    watch(p);
    const k = p.keyboard;
    try {
      await p.goto(base + "/");
      await p.waitForSelector("#enter");
      await k.press("Tab");
      assert.equal(await p.evaluate(() => document.activeElement.id), "enter");
      await k.press("Enter");
      await p.waitForSelector("#begin");
      await wait(1450);
      await k.press("Enter");
      for (const [key, t] of [
        ["a", 440],
        ["w", 2470],
        ["ArrowDown", 315],
      ]) {
        await k.down(key);
        await wait(t);
        await k.up(key);
      }
      await wait(500);
      await shot(p, "keyboard-desk");
      log("approach", await stats(p), await p.locator("#prompt").innerText());
      await k.press("e");
      await wait(400);
      assert.equal(
        await p.locator("#content h2").textContent({ timeout: 1500 }),
        "At the desk",
      );
      for (let i = 0; i < 6; i++) {
        if (
          await p.evaluate(() =>
            document.activeElement.href?.includes("github.com"),
          )
        )
          break;
        await k.press("Tab");
      }
      assert.ok(
        await p.evaluate(() =>
          document.activeElement.href?.includes("github.com"),
        ),
      );
      await shot(p, "keyboard-outbound");
      await k.press("Escape");
      await k.press("Tab");
      await p.waitForSelector("#index[open]");
      await shot(p, "index");
      await wait(700);
    } finally {
      const v = p.video();
      await c.close();
      await v.saveAs(out + "/keyboard.webm");
      await v.delete();
    }
  });
  await gate("Every object", async () => {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    watch(p);
    await live(p, "/#desk");
    const ids = await p
      .locator("button[data-id]")
      .evaluateAll((a) => a.map((x) => x.dataset.id));
    assert.equal(ids.length, 22);
    let failures = [];
    await p.keyboard.press("Escape");
    await p.click("#touch");
    await shot(p, "touch");
    await p.click("#touch");
    for (const id of ids) {
      await p.click("#map");
      await p.click('[data-id="' + id + '"]');
      await wait(250);
      const expected = await p.locator("#item-" + id + " h2").textContent();
      assert.equal(await p.locator("#title").textContent(), expected);
      if (await p.locator("#content summary").count()) {
        await p.click("#content summary");
        assert.ok(await p.locator("#content details").evaluate((d) => d.open));
        await p.click("#content summary");
      }
      if (id === "games-shelf" || id === "poster-deadlight-tavern") {
        await wait(1500);
        log(
          "widget",
          id,
          p
            .frames()
            .map((f) => f.url())
            .slice(1, 3),
        );
        await shot(p, id);
      }
      if (id === "cat" || id === "clock") await shot(p, id);
      await p.click("#copy");
      await wait(110);
      const copied = await p.locator("#copy").innerText();
      assert.ok(copied === "Link copied" || copied.endsWith("/#" + id));
      await p.keyboard.press("Escape");
      await wait(220);
      const rect = await p.locator('[data-pin="' + id + '"]').boundingBox();
      if (!rect) {
        log("invisible pin", id);
        failures.push(id);
        continue;
      }
      await p.mouse.click(rect.x + rect.width / 2, rect.y + rect.height / 2);
      await wait(90);
      const actual = await p.locator("#content h2").allTextContents();
      log("pin", id, actual);
      if (actual[0] !== expected) failures.push(id);
      await p.keyboard.press("Escape");
      if (id.startsWith("poster-")) {
        for (const dx of [-70, 70]) {
          await wait(150);
          await p.mouse.click(
            rect.x + rect.width / 2 + dx,
            rect.y + rect.height / 2,
          );
          await wait(145);
          const actual = await p.locator("#content h2").allTextContents();
          log("surface", id, dx, actual);
          if (actual[0] !== expected) failures.push(id + " " + dx);
          await p.keyboard.press("Escape");
        }
      }
    }
    await p.click("#current");
    await p.click("#begin");
    await wait(500);
    await p.click("#weather");
    await p.click("#panel .close");
    await p.keyboard.press("m");
    await p.click("#index .close");
    await p.click("#map");
    await p.click('[data-id="desk"]');
    await p.reload({ waitUntil: "domcontentloaded" });
    await p.waitForSelector("#title");
    assert.equal(await p.locator("#title").textContent(), "At the desk");
    await p.keyboard.press("Escape");
    await p.click("#map");
    assert.equal(
      await p.locator('#index button[aria-label$=", seen"]').count(),
      ids.length,
    );
    await p.click("#comfort");
    await p.click("#sound");
    await p.click("#sound");
    await p.click("#leave");
    await p.waitForSelector("#enter");
    await p.close();
    assert.deepEqual(failures, []);
  });
  await gate("Phone portrait, landscape and opt-in", async () => {
    for (const rotate of [true, false]) {
      const c = await b.newContext({
        viewport: { width: 390, height: 844 },
        screen: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        reducedMotion: "reduce",
      });
      const p = await c.newPage();
      watch(p);
      let models = 0;
      p.on("request", (r) => {
        if (r.url().includes(".glb")) models++;
      });
      await p.goto(base + "/");
      await p.waitForSelector("#rotate");
      await wait(800);
      assert.equal(models, 0);
      await shot(p, "portrait");
      if (rotate)
        await p.screenshot({
          path: out + "/portrait-directory.png",
          fullPage: true,
        });
      if (rotate) {
        await p.setViewportSize({ width: 844, height: 390 });
        await p.click("#enter");
      } else {
        log(
          "portrait before",
          await p.evaluate(() => [
            screen.width,
            screen.height,
            innerWidth,
            innerHeight,
            document
              .querySelector("#portrait")
              .getBoundingClientRect()
              .toJSON(),
          ]),
        );
        await p.tap("#portrait");
      }
      await p.waitForSelector("#begin");
      await wait(1300);
      await p.tap("#begin");
      await wait(500);
      await shot(p, rotate ? "landscape" : "portrait-play");
      assert.equal(models, 17);
      if (rotate) {
        await p.setViewportSize({ width: 390, height: 844 });
        await p.waitForSelector("#rotate");
        await p.setViewportSize({ width: 844, height: 390 });
        await p.waitForSelector("#stick");
        await p.tap("#map");
        await p.tap('[data-id="desk"]');
        await p.waitForSelector("#title");
        await p.tap("#copy");
      }
      log(
        "gate",
        await p.evaluate(() =>
          Object.entries(localStorage).filter(([k]) => k.startsWith("door.")),
        ),
      );
      await c.close();
    }
  });
  await gate("WebGL2 + offline fallback", async () => {
    const p = await b.newPage();
    watch(p);
    await p.addInitScript(() =>
      Object.defineProperty(navigator, "gpu", { value: undefined }),
    );
    await p.route("https://api.weather.gov/**", (r) => r.abort());
    await live(p, "/#clock");
    assert.match(await p.locator("#content .forecast").innerText(), /Sun only/);
    assert.equal((await stats(p)).renderer, "webgl2");
    await shot(p, "webgl2");
    await p.evaluate(() =>
      localStorage.setItem(
        "kc.observation.1",
        JSON.stringify({
          state: "fog",
          at: Date.now() - 1200000,
          cloud: 0.8,
          wind: 2,
          visibility: 950,
          temp: 41,
          water: 0,
          alerts: [],
          source: "NWS observation",
        }),
      ),
    );
    await p.reload({ waitUntil: "domcontentloaded" });
    await p.waitForSelector("#title");
    await wait(950);
    assert.match(
      await p.locator("#content .forecast").innerText(),
      /cached 20 min ago/,
    );
    await shot(p, "cached");
    await p.close();
  });
  await gate("Phone fallback and left counter", async () => {
    const c = await b.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const p = await c.newPage();
    watch(p);
    await p.goto(base + "/");
    await p.waitForSelector("#rotate");
    await p.waitForSelector("#rescue", { timeout: 12000 });
    await shot(p, "rescue");
    await p.locator('nav a[href="/games/"]').first().click();
    const left = await p.evaluate(() =>
      localStorage.getItem("door.count.left"),
    );
    log("left", left);
    assert.equal(left, "1");
    await c.close();
  });
  await gate("Console", async () => assert.deepEqual(errors, []));
} finally {
  fs.writeFileSync(out + "/checks.json", JSON.stringify(report, null, 2));
  await b.close();
}
