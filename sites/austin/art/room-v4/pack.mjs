// Run on the medium Meshopt + WebP output of optimize.sh, before publishing.
// Preserve accessor bytes and the existing desktop GPU texture dimensions.
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import assert from "node:assert/strict";
import { basename } from "node:path";

for (const file of process.argv.slice(2)) {
  if (["mia.glb", "cattree.glb", "lounge.glb"].includes(basename(file)))
    continue;
  const b = await readFile(file);
  const end = 20 + b.readUInt32LE(12);
  const gl = JSON.parse(b.subarray(20, end));
  if (gl.asset.extras?.roomPacked) continue;
  const bin = b.subarray(end + 8);
  const chunks = [];
  let size = 0;
  const resize = new Map();
  for (const m of gl.materials) {
    for (const [t, scale] of [
      [m.normalTexture, 9 / 16],
      [m.pbrMetallicRoughness?.metallicRoughnessTexture, 1 / 2],
    ]) {
      if (!t) continue;
      const image =
        gl.images[gl.textures[t.index].extensions.EXT_texture_webp.source];
      resize.set(image.bufferView, scale);
    }
  }
  if (!resize.size) continue;
  for (const [i, view] of gl.bufferViews.entries()) {
    const ext = view.extensions?.EXT_meshopt_compression;
    const v = ext ?? view;
    assert.equal(v.buffer, 0);
    const start = v.byteOffset ?? 0;
    let bytes = bin.subarray(start, start + v.byteLength);
    if (resize.has(i)) {
      const scale = resize.get(i);
      const source = sharp(bytes);
      const { width, height } = await source.metadata();
      bytes = await source
        .resize(width * scale, height * scale)
        .webp({ quality: 95, effort: 6 })
        .toBuffer();
    }
    v.byteOffset = size;
    v.byteLength = bytes.length;
    chunks.push(bytes, Buffer.alloc(-bytes.length & 3));
    size += (bytes.length + 3) & ~3;
  }
  gl.buffers[0].byteLength = size;
  gl.asset.extras = { ...gl.asset.extras, roomPacked: true };
  const json = Buffer.from(JSON.stringify(gl));
  const padding = Buffer.alloc(-json.length & 3, 32);
  const header = Buffer.from(b.subarray(0, 20)),
    block = Buffer.from(b.subarray(end, end + 8));
  header.writeUInt32LE(28 + json.length + padding.length + size, 8);
  header.writeUInt32LE(json.length + padding.length, 12);
  block.writeUInt32LE(size);
  const output = Buffer.concat([header, json, padding, block, ...chunks]);
  console.log(basename(file), b.length, output.length);
  await writeFile(file, output);
}
