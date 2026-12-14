import {
  Box3,
  Matrix4,
  Ray,
  Vector3,
  type Group,
  type Mesh,
} from "three/webgpu";

// Meshopt stores nearby triangles together. Reject runs in local space,
// then use Three's exact triangle test (including sides and draw groups).
// The render geometry, vertex order and hotspot owner stay unchanged.
export function indexPicking(root: Group) {
  const point = new Vector3(),
    inverse = new Matrix4(),
    ray = new Ray();
  root.traverse((mesh: Mesh) => {
    if (
      !mesh.isMesh ||
      mesh.isInstancedMesh ||
      mesh.isSkinnedMesh ||
      mesh.userData.hotspotId === "cat" ||
      mesh.userData.noPick ||
      mesh.material.transparent
    )
      return;
    const geometry = mesh.geometry;
    const index = geometry.index;
    const position = geometry.attributes.position;
    const count = index?.count ?? position.count;
    if (
      count < 1500 ||
      geometry.drawRange.start ||
      geometry.drawRange.count !== Infinity
    )
      return;
    const stride = 64 * 3;
    const boxes: InstanceType<typeof Box3>[] = [];
    for (let i = 0; i < count; i += stride) {
      const box = new Box3();
      for (let j = i; j < Math.min(i + stride, count); j++)
        box.expandByPoint(
          point.fromBufferAttribute(position, index ? index.getX(j) : j),
        );
      boxes.push(box);
    }
    const cast = mesh.raycast;
    mesh.raycast = function (caster: any, hits: any[]) {
      ray
        .copy(caster.ray)
        .applyMatrix4(inverse.copy(mesh.matrixWorld).invert());
      if (geometry.boundingBox && !ray.intersectsBox(geometry.boundingBox))
        return;
      try {
        for (let i = 0; i < boxes.length; i++) {
          if (!ray.intersectsBox(boxes[i])) continue;
          geometry.setDrawRange(i * stride, stride);
          cast.call(mesh, caster, hits);
        }
      } finally {
        geometry.setDrawRange(0, Infinity);
      }
    };
  });
}
