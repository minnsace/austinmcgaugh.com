import { type Mesh, BufferAttribute, Vector3 } from "three/webgpu";
// A welded hip-to-toe surface follows a quadratic B-spline through the
// articulated chain. Stations share vertices across the bends. Derive
// the weights from bind height, independent of glTF vertex ordering.
export function bindLeg(mesh: Mesh) {
  // The loader caches primitives with identical accessors. Give each
  // leg its own buffers before replacing the shared bind attributes.
  mesh.geometry = mesh.geometry.clone();
  mesh.updateWorldMatrix(true, false);
  const g = mesh.geometry,
    bind = g.getAttribute("position");
  const rings = Array.from({ length: 40 }, () => new Vector3());
  const vertices = Array.from({ length: bind.count }, (_, i) => {
    const p = new Vector3()
      .fromBufferAttribute(bind, i)
      .applyMatrix4(mesh.matrixWorld);
    return { i, ring: Math.round(39 * (1 - p.y / 0.3)), x: p.x, z: p.z };
  });
  const out = new BufferAttribute(new Float32Array(bind.count * 3), 3);
  g.setAttribute("position", out);
  g.setAttribute(
    "normal",
    new BufferAttribute(new Float32Array(bind.count * 3), 3),
  );
  mesh.position.setScalar(0);
  mesh.quaternion.identity();
  mesh.scale.setScalar(1);
  mesh.frustumCulled = false;
  const normals = rings.map(() => new Vector3());
  const last = Array.from({ length: 5 }, () => new Vector3(Infinity, 0, 0));
  const toe = new Vector3(),
    ball = new Vector3();
  return (
    hip: Vector3,
    knee: Vector3,
    hock: Vector3,
    heel: Vector3,
    ankle: Vector3,
  ) => {
    // While she's settled only her eyes, chest and tail need to animate.
    // Skip uploads and normal calculation for sub-0.01 mm changes.
    const pose = [hip, knee, hock, heel, ankle];
    if (pose.every((p, i) => p.distanceToSquared(last[i]) < 1e-10)) return;
    pose.forEach((p, i) => last[i].copy(p));
    ball.copy(ankle);
    toe.copy(ball);
    toe.z += 0.038;
    toe.y -= 0.006;
    const joints = [hip, hip, knee, hock, heel, ball, toe, toe];
    // More loops through the shoulder and hock than the toes.
    const stations = [0, 4, 14, 24, 29, 34, 39];
    for (let j = 0; j < 6; j++) {
      for (let i = stations[j]; i <= stations[j + 1]; i++) {
        const t = (i - stations[j]) / (stations[j + 1] - stations[j]);
        rings[i]
          .copy(joints[j])
          .multiplyScalar(0.5 * (1 - t) ** 2)
          .addScaledVector(joints[j + 1], 0.5 + t - t * t)
          .addScaledVector(joints[j + 2], 0.5 * t * t);
      }
    }
    for (let i = 0; i < 40; i++) {
      const a = rings[Math.max(0, i - 1)],
        b = rings[Math.min(39, i + 1)];
      normals[i].set(0, b.z - a.z, a.y - b.y).normalize();
    }
    for (const { i, ring, x, z } of vertices) {
      const c = rings[ring],
        n = normals[ring];
      out.setXYZ(
        i,
        c.x + x,
        Math.max(ankle.y - 0.017, c.y + n.y * z),
        c.z + n.z * z,
      );
    }
    out.needsUpdate = true;
    g.computeVertexNormals();
    g.boundingSphere = null;
  };
}
