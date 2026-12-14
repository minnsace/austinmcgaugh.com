import { BufferAttribute, BufferGeometry, Mesh } from "three/webgpu";
// Flatten the static envelope by material, splitting multi-material walls once.
// Keep interactive ownership, render order, animated meshes and glass separate.
export function batchShell(scene: any, dispose: any[]) {
  scene.updateMatrixWorld(true);
  const bins = new Map<string, any>();
  const remove: any[] = [];
  scene.traverseVisible((o: any) => {
    if (
      !o.isMesh ||
      o.isInstancedMesh ||
      o.userData.hotspotId === "cat" ||
      o.userData.noPick ||
      o.name ||
      o.userData.glass
    )
      return;
    const g = o.geometry;
    if (
      !g.attributes.uv ||
      !g.attributes.normal ||
      g.attributes.position.count > 400
    )
      return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (
      mats.some(
        (m: any) =>
          !m || (m.transparent && !m.map) || m.map?.offset?.lengthSq(),
      )
    )
      return;
    const parts =
      mats.length === 1
        ? [
            {
              start: 0,
              count: g.index?.count ?? g.attributes.position.count,
              materialIndex: 0,
            },
          ]
        : g.groups;
    const mesh = g.index ? g.toNonIndexed() : g.clone();
    mesh.applyMatrix4(o.matrixWorld);
    for (const part of parts) {
      const m = mats[part.materialIndex],
        key = [m.uuid, o.renderOrder, o.userData.hotspotId].join(":");
      if (!bins.has(key))
        bins.set(key, {
          m,
          order: o.renderOrder,
          hotspot: o.userData.hotspotId,
          position: [],
          normal: [],
          uv: [],
        });
      const b = bins.get(key);
      for (const a of ["position", "normal", "uv"]) {
        const attr = mesh.attributes[a],
          l = attr.itemSize;
        b[a].push(
          ...attr.array.subarray(part.start * l, (part.start + part.count) * l),
        );
      }
    }
    mesh.dispose();
    remove.push(o);
  });
  for (const o of remove) o.removeFromParent();
  for (const b of bins.values()) {
    const g = new BufferGeometry();
    for (const a of ["position", "normal", "uv"])
      g.setAttribute(
        a,
        new BufferAttribute(new Float32Array(b[a]), a === "uv" ? 2 : 3),
      );
    const m = new Mesh(g, b.m);
    m.renderOrder = b.order;
    if (b.hotspot) m.userData.hotspotId = b.hotspot;
    scene.add(m);
    dispose.push(g);
  }
}
