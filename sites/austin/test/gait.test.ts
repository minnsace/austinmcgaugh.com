import assert from "node:assert/strict";
import test from "node:test";
import { footfall, strideLength, pileHeight } from "../src/scripts/gait.ts";

for (const running of [false, true]) {
  test(
    (running ? "Running" : "Walking") +
      " paws hold their ground through contact and lift on recovery",
    () => {
      const stride = strideLength(running);
      for (const side of [-1, 1])
        for (const rear of [true, false]) {
          let last = 0,
            grounded = false,
            planted = 0,
            peak = 0;
          for (let i = 0; i <= 500; i++) {
            const phase = i / 500;
            const { reach, height } = footfall(phase, rear, side, running);
            const z = phase * stride + reach;
            assert.ok(height >= 0);
            if (grounded && height === 0) {
              assert.ok(Math.abs(z - last) < 1e-8);
              planted++;
            }
            last = z;
            grounded = height === 0;
            peak = Math.max(peak, height);
          }
          assert.ok(planted >= (running ? 200 : 306));
          assert.ok(peak > 0.04);
        }
    },
  );
}
test("Paw clearance follows the rugs and drops away on elevated perches", () => {
  assert.equal(pileHeight({ x: 0.1, y: 0, z: 1 }), 0.013);
  assert.equal(pileHeight({ x: 0.1, y: 0, z: 2.8 }), 0);
  assert.equal(pileHeight({ x: 8.91, y: 0.61, z: -0.31 }), 0);
});
