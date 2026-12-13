import { strict as assert } from "node:assert";
import test from "node:test";
import { smoothstep, mobileTier } from "../src/index.ts";
test("Camera ease clamps and stays monotone", () => {
  assert.equal(smoothstep(-1), 0);
  assert.equal(smoothstep(2), 1);
  for (let i = 0; i < 100; i++)
    assert.ok(smoothstep(i / 100) < smoothstep((i + 1) / 100));
});
test("Small touch devices use the lower render budget", () => {
  assert.equal(mobileTier(true, true), "standard");
  assert.equal(mobileTier(false, false), "high");
});
