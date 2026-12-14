// node sites/austin/scripts/verify-touch.mjs <production preview origin>
import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const base = process.argv[2];
if (!base) throw Error("Pass the HTTP origin of a production preview");
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--ignore-gpu-blocklist"],
});
try {
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    const cdp = await page.context().newCDPSession(page);
    const errors = [];
    page.on("popup", () => errors.push("Unexpected link activation"));
    page.on("pageerror", (e) => errors.push(e.message));
    let release;
    const waitForShell = new Promise((resolve) => (release = resolve));
    await page.route("https://api.weather.gov/**", (r) => r.abort());
    await page.route("**/kitchen.glb?*", async (r) => {
      await waitForShell;
      await r.continue();
    });
    const state = () =>
      page.evaluate(() => {
        window.dispatchEvent(
          new PageTransitionEvent("pagehide", { persisted: true }),
        );
        return JSON.parse(sessionStorage.apartment);
      });
    const touch = (type, ...touchPoints) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    await page.goto(base);
    await page.tap("#enter");
    await page.waitForSelector("#panel[open]");
    assert.equal(await page.locator("#begin").count(), 1);
    assert.ok(await page.locator("#walk .ring").isHidden());
    await page.tap("#begin");
    const stage = page.locator("#room-stage");
    assert.equal(await stage.getAttribute("data-models"), "13");
    assert.ok(await page.locator("#stream").isVisible());
    assert.ok(await page.locator("#walk .ring").isVisible());
    assert.ok(await page.locator("#look .ring").isVisible());
    const start = await state();
    const left = { x: 92, y: height - 82, id: 1 };
    const right = { x: width - 88, y: height - 90, id: 2 };
    await touch("touchStart", left, right);
    await touch(
      "touchMove",
      { ...left, y: left.y - 40 },
      { ...right, x: right.x - 12, y: right.y + 12 },
    );
    await page.waitForTimeout(480);
    assert.equal(await page.locator(".pad.active").count(), 2);
    await touch("touchCancel");
    const moved = await state();
    assert.ok(moved.xyz[2] < start.xyz[2] - 0.2);
    assert.ok(moved.yaw > start.yaw && moved.pitch < start.pitch);
    assert.equal(await page.locator(".pad.active").count(), 0);
    release();
    await page.waitForSelector('[data-models="17"]');
    await page.tap("#map");
    assert.ok(await page.locator("#walk .ring").isHidden());
    await page.tap('[data-id="desk"]');
    assert.equal((await state()).focused, "desk");
    await page.tap("#panel .close");
    await page.waitForSelector('[data-pin="desk"]');
    const pin = await page.locator('[data-pin="desk"]').boundingBox();
    await page.touchscreen.tap(pin.x + pin.width / 2, pin.y + pin.height / 2);
    await page.waitForSelector("#panel[open]");
    assert.equal((await state()).focused, "desk");
    assert.ok(await page.locator("#walk .ring").isHidden());
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      height,
      "interactive shell, concurrent touch, cancel, streamed models, index and panel",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
