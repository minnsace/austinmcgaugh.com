import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import type { Group } from "three/webgpu";

/**
 * Modeled furniture (v4): Blender-built sets shipped as meshopt + WebP GLBs
 * in /models/room/. Each set is modeled in apartment coordinates, so its
 * scene drops in at the origin. Sources and the build pipeline live in
 * sites/austin/art/room-v4/; budgets are in docs/room-v4/ASSET-MANIFEST.md.
 *
 * Textures ship at the high-tier size and are resized here, before the
 * first upload: standard halves them, quest quarters them and drops normal
 * maps. The returned byte count joins the room's measured texture total.
 *
 * GLTFLoader imports from "three"; at the pinned 0.181 both "three" and
 * "three/webgpu" re-export the same three.core.js classes, so the loaded
 * meshes and materials are the WebGPU renderer's own types.
 */

export type ModelSet =
  | "sofa"
  | "bed"
  | "desk"
  | "kitchen"
  | "cattree"
  | "mia"
  | "lounge"
  | "finishes"
  | "bookshelf"
  | "bath"
  | "lamps"
  | "plants"
  | "rugs"
  | "frames"
  | "living"
  | "wardrobe"
  | "door";

export interface LoadedModels {
  sets: Partial<Record<ModelSet, Group>>;
  textureBytes: number;
  triangles: number;
}

const TEXTURE_SLOTS = [
  "map",
  "normalMap",
  "roughnessMap",
  "metalnessMap",
  "emissiveMap",
  "aoMap",
] as const;

export async function loadModels(
  names: ModelSet[],
  tier: string,
  anisotropy: number,
  onLoaded?: (name: ModelSet) => void,
): Promise<LoadedModels> {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const scale = tier === "high" ? 1 : tier === "quest" ? 0.25 : 0.5;
  const result: LoadedModels = { sets: {}, textureBytes: 0, triangles: 0 };
  const seen = new Set<unknown>();

  const shrink = async (texture: any, slot: string, packed: boolean) => {
    // The packed roughness/metallic fields are low-frequency. Keep fine
    // color plates at full resolution on desktop.
    const ratio = packed
      ? scale
      : slot === "roughnessMap" || slot === "metalnessMap"
        ? scale * 0.5
        : slot === "normalMap"
          ? scale * 0.5625
          : scale;
    const image = texture.image as
      { width: number; height: number } | undefined;
    if (!image || ratio === 1) return;
    const w = Math.max(64, Math.round(image.width * ratio));
    const h = Math.max(64, Math.round(image.height * ratio));
    texture.image = await createImageBitmap(image as ImageBitmapSource, {
      resizeWidth: w,
      resizeHeight: h,
      resizeQuality: "high",
      premultiplyAlpha: "none",
      colorSpaceConversion: "none",
    });
    if (image instanceof ImageBitmap) image.close();
    texture.needsUpdate = true;
  };

  await Promise.all(
    names.map(async (name) => {
      try {
        // Model files are also available at their old stable paths on Pages.
        // Include a per-file fingerprint so an older rig cannot be paired with new code.
        const url =
          "/models/room/" +
          name +
          ".glb?v=" +
          import.meta.env.PUBLIC_ROOM_ASSETS[name];
        async function fetchSet(path: string) {
          const asset = await loader.loadAsync(path);
          if (name === "mia")
            for (const part of [
              "Head",
              "Torso",
              "Ruff",
              "Tip",
              "Tail",
              "EyeL",
              "EyeR",
              "EarL",
              "EarR",
              ...["ForeL", "ForeR", "HindL", "HindR"].map((l) => l + "Skin"),
            ]) {
              if (!asset.scene.getObjectByName(part))
                throw Error("Incompatible Mia model, missing " + part);
            }
          return asset;
        }
        const gltf = await fetchSet(url).catch((e) => {
          console.warn("Retrying model " + name, e);
          return fetchSet(url + "&retry=" + Date.now());
        });
        const jobs: Promise<void>[] = [];
        gltf.scene.traverse((child: any) => {
          if (!child.isMesh) return;
          const index = child.geometry.index;
          result.triangles +=
            (index ? index.count : child.geometry.attributes.position.count) /
            3;
          const material = child.material;
          if (tier === "quest" && material.normalMap) {
            material.normalMap.dispose();
            material.normalMap = null;
            material.needsUpdate = true;
          }
          for (const slot of TEXTURE_SLOTS) {
            const texture = material[slot];
            if (!texture || seen.has(texture)) continue;
            seen.add(texture);
            texture.anisotropy = anisotropy;
            jobs.push(
              shrink(
                texture,
                slot,
                !!gltf.parser.json.asset.extras?.roomPacked,
              ).then(() => {
                const img = texture.image as { width: number; height: number };
                result.textureBytes += (img.width * img.height * 4 * 4) / 3;
              }),
            );
          }
        });
        await Promise.all(jobs);
        gltf.scene.name = `model:${name}`;
        result.sets[name] = gltf.scene;
        onLoaded?.(name);
      } catch (error) {
        // The v3 primitive version of the piece stays in place.
        console.warn(`room model ${name} failed to load`, error);
      }
    }),
  );
  return result;
}
