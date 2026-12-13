import test from "node:test";
import assert from "node:assert/strict";
import { BufferGeometry, BufferAttribute, Mesh, Vector3 } from "three/webgpu";
import { bindLeg } from "../src/scripts/mia-leg.ts";

test("mirrored legs sharing glTF bind geometry keep independent skins and grounded toes", () => {
  const shared = new BufferGeometry();
  const xyz = [];
  for (let i = 0; i < 40; i++)
    for (const x of [-0.01, 0.01]) xyz.push(x, 0.3 * (1 - i / 39), 0);
  shared.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(xyz), 3),
  );
  shared.setIndex([0, 1, 2, 2, 1, 3]);
  const left = new Mesh(shared),
    right = new Mesh(shared);
  const l = bindLeg(left),
    r = bindLeg(right);
  function pose(deform: ReturnType<typeof bindLeg>, x: number, z: number) {
    deform(
      new Vector3(x, 0.24, 0),
      new Vector3(x, 0.155, -0.03),
      new Vector3(x, 0.062, 0.01),
      new Vector3(x, 0.032, z - 0.015),
      new Vector3(x, 0.017, z),
    );
  }
  pose(l, -0.04, 0);
  pose(r, 0.04, 0.025);
  assert.notEqual(left.geometry, right.geometry);
  const a = left.geometry.getAttribute("position"),
    b = right.geometry.getAttribute("position");
  assert.ok(a.getX(79) < 0 && b.getX(79) > 0);
  assert.ok(Math.abs(a.getY(79) - 0.011) < 1e-6);
  const contact = a.getZ(79);
  pose(r, 0.04, 0.052);
  assert.equal(a.getZ(79), contact);
  assert.ok(b.getZ(79) > contact + 0.05);
});
