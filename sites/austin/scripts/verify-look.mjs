import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = process.argv[2];
if (!base) throw Error("Pass the HTTP origin of an Astro production preview");
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--ignore-gpu-blocklist"],
});
try {
  for (const mode of ["late-failure", "preferred"]) {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    p.setDefaultTimeout(60000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    if (mode === "late-failure")
      await p.addInitScript(() => {
        GPUCanvasContext.prototype.configure = () => {
          throw Error("Simulated GPU loss");
        };
      });
    const state = () =>
      p.evaluate(() => {
        window.dispatchEvent(
          new PageTransitionEvent("pagehide", { persisted: true }),
        );
        const { yaw, pitch } = JSON.parse(sessionStorage.apartment);
        return {
          yaw,
          pitch,
          locked:
            document.pointerLockElement ===
            document.querySelector("#room-canvas"),
          cursor: getComputedStyle(document.querySelector("#room-canvas"))
            .cursor,
        };
      });
    async function exercise(label, action) {
      await action();
      await p.waitForFunction(
        () =>
          document.pointerLockElement ===
            document.getElementById("room-canvas") &&
          getComputedStyle(document.pointerLockElement).cursor === "none",
        null,
        { timeout: 5500 },
      );
      const a = await state();
      assert.equal(a.cursor, "none");
      await p.mouse.move(519, 318);
      await p.mouse.move(993, 420, { steps: 6 });
      await p.waitForTimeout(200);
      const b = await state();
      assert.ok(b.locked);
      assert.ok(
        Math.abs(a.yaw - b.yaw) > 0.025 || Math.abs(a.pitch - b.pitch) > 0.025,
      );
      await p.keyboard.press("Escape");
      await p.waitForFunction(() => !document.pointerLockElement);
      await p.locator("#mouse-look").waitFor();
      assert.notEqual((await state()).cursor, "none");
      console.log(
        "PASS",
        mode,
        label,
        "canvas locked, hidden cursor, mouse-look, Esc released",
      );
      await p.waitForTimeout(1300);
    }
    const canvas = () =>
      p.locator("#room-canvas").click({ position: { x: 640, y: 360 } });
    await p.goto(base + "/");
    await p.click("#enter");
    await p.waitForSelector("#panel[open]");
    await exercise("Enter → Explore", () => p.click("#begin:visible"));
    if (mode === "late-failure")
      assert.equal(
        await p.locator("#room-stage").getAttribute("data-renderer"),
        "webgl2",
      );
    await exercise("canvas re-lock", canvas);
    await p.reload();
    await p.waitForSelector(".room-live");
    await exercise("restored auto-entry", canvas);
    await p.click("#map");
    await p.click("[data-id=desk]");
    await p.click("#panel .close");
    await exercise("index → desk → centre hotspot", canvas);
    await p.goto(base + "/?space=2#bed");
    await p.waitForSelector("#panel[open]");
    await p.click("#panel .close");
    await exercise("bed deep link → canvas", canvas);
    await exercise("explicit look control", () => p.click("#mouse-look"));
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await browser.close();
}
