"""Minimal GLB writer (glTF 2.0) for the v4 sets, stdlib only.

Why this exists: the Blender 5.3 install on the bench lost its on-disk
addons_core/io_scene_gltf2 package and site-packages (numpy) mid-session, so
the bundled exporter cannot import. This writer covers exactly what the room
needs: triangulated meshes with split normals and one UV set, world transforms
baked into vertices (sets are modeled in apartment coordinates), PBR
materials (base colour, ORM, normal textures, factors, emissive, alpha,
KHR_materials_sheen) and PNG images. gltf-transform validates, resizes and
compresses the result afterwards.
"""
from __future__ import annotations

import json
import os
import struct
import tempfile

import bpy


def _principled(mat):
    if not mat or not mat.use_nodes:
        return None
    return next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)


def _sock(node, name):
    return next(s for s in node.inputs if s.identifier == name or s.name == name)


def _image_into(sock):
    """Follow links back from a socket to an Image Texture node's image, if any."""
    seen = 0
    while sock is not None and sock.links and seen < 6:
        n = sock.links[0].from_node
        if n.type == "TEX_IMAGE":
            return n.image
        sock = next((s for s in n.inputs if s.links), None)
        seen += 1
    return None


class _Writer:
    def __init__(self):
        self.bin = bytearray()
        self.gl = {"asset": {"version": "2.0", "generator": "austinmcgaugh v4 glb.py"},
                   "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [],
                   "materials": [], "accessors": [], "bufferViews": [], "buffers": [],
                   "images": [], "textures": [], "samplers": [{"magFilter": 9729, "minFilter": 9987,
                                                               "wrapS": 10497, "wrapT": 10497}]}
        self.mat_index: dict[str, int] = {}
        self.img_index: dict[str, int] = {}
        self.used_ext: set[str] = set()

    def view(self, data: bytes, target=None) -> int:
        while len(self.bin) % 4:
            self.bin.append(0)
        off = len(self.bin)
        self.bin += data
        bv = {"buffer": 0, "byteOffset": off, "byteLength": len(data)}
        if target:
            bv["target"] = target
        self.gl["bufferViews"].append(bv)
        return len(self.gl["bufferViews"]) - 1

    def accessor(self, data: bytes, ctype, count, typ, target, mn=None, mx=None) -> int:
        a = {"bufferView": self.view(data, target), "componentType": ctype, "count": count, "type": typ}
        if mn is not None:
            a["min"], a["max"] = mn, mx
        self.gl["accessors"].append(a)
        return len(self.gl["accessors"]) - 1

    def image(self, img) -> int:
        if img.name in self.img_index:
            return self.img_index[img.name]
        tmp = os.path.join(tempfile.gettempdir(), f"v4glb_{abs(hash(img.name))}.png")
        prev = (img.filepath_raw, img.file_format)
        img.filepath_raw = tmp
        img.file_format = "PNG"
        img.save()
        img.filepath_raw, img.file_format = prev[0], prev[1]
        with open(tmp, "rb") as f:
            data = f.read()
        os.remove(tmp)
        self.gl["images"].append({"name": img.name, "mimeType": "image/png", "bufferView": self.view(data)})
        self.gl["textures"].append({"sampler": 0, "source": len(self.gl["images"]) - 1})
        self.img_index[img.name] = len(self.gl["textures"]) - 1
        return self.img_index[img.name]

    def material(self, mat) -> int:
        key = mat.name if mat else "__default"
        if key in self.mat_index:
            return self.mat_index[key]
        m = {"name": key, "pbrMetallicRoughness": {}}
        if mat is not None and mat.get("double_sided"):
            m["doubleSided"] = True
        b = _principled(mat)
        pbr = m["pbrMetallicRoughness"]
        if b is not None:
            bc = _sock(b, "Base Color")
            img = _image_into(bc)
            if img:
                pbr["baseColorTexture"] = {"index": self.image(img)}
            else:
                pbr["baseColorFactor"] = list(bc.default_value[:3]) + [float(_sock(b, "Alpha").default_value)]
            rimg = _image_into(_sock(b, "Roughness"))
            if rimg:
                pbr["metallicRoughnessTexture"] = {"index": self.image(rimg)}
                pbr["roughnessFactor"] = 1.0
                pbr["metallicFactor"] = 1.0
            else:
                pbr["roughnessFactor"] = float(_sock(b, "Roughness").default_value)
                pbr["metallicFactor"] = float(_sock(b, "Metallic").default_value)
            nimg = _image_into(_sock(b, "Normal"))
            if nimg:
                m["normalTexture"] = {"index": self.image(nimg)}
            es = float(_sock(b, "Emission Strength").default_value)
            if es > 0:
                ec = list(_sock(b, "Emission Color").default_value[:3])
                if es > 1:
                    m["extensions"] = {"KHR_materials_emissive_strength": {"emissiveStrength": es}}
                    self.used_ext.add("KHR_materials_emissive_strength")
                    m["emissiveFactor"] = ec
                else:
                    m["emissiveFactor"] = [c * es for c in ec]
            alpha = float(_sock(b, "Alpha").default_value)
            if alpha < 0.999:
                m["alphaMode"] = "BLEND"
            sheen = float(_sock(b, "Sheen Weight").default_value)
            if sheen > 0:
                m.setdefault("extensions", {})["KHR_materials_sheen"] = {
                    "sheenColorFactor": [sheen * 0.8] * 3,
                    "sheenRoughnessFactor": float(_sock(b, "Sheen Roughness").default_value)}
                self.used_ext.add("KHR_materials_sheen")
        self.gl["materials"].append(m)
        self.mat_index[key] = len(self.gl["materials"]) - 1
        return self.mat_index[key]

    def mesh(self, ob):
        dg = bpy.context.evaluated_depsgraph_get()
        ev = ob.evaluated_get(dg)
        me = ev.to_mesh()
        me.calc_loop_triangles()
        mw = ob.matrix_world
        nm = mw.to_3x3().inverted_safe().transposed()
        uvl = me.uv_layers.active.data if me.uv_layers.active else None
        cn = me.corner_normals
        prims: dict[int, dict] = {}
        for tri in me.loop_triangles:
            p = prims.setdefault(tri.material_index, {"map": {}, "pos": [], "nrm": [], "uv": [], "idx": []})
            for li in tri.loops:
                v = me.vertices[me.loops[li].vertex_index].co
                w = mw @ v
                n = (nm @ cn[li].vector).normalized()
                uv = uvl[li].uv if uvl else (0.0, 0.0)
                key = (round(w.x, 6), round(w.y, 6), round(w.z, 6), round(n.x, 4), round(n.y, 4),
                       round(n.z, 4), round(uv[0], 6), round(uv[1], 6))
                i = p["map"].get(key)
                if i is None:
                    i = len(p["pos"]) // 3
                    p["map"][key] = i
                    # Blender Z-up -> glTF Y-up: (x, y, z) -> (x, z, -y)
                    p["pos"] += (w.x, w.z, -w.y)
                    p["nrm"] += (n.x, n.z, -n.y)
                    p["uv"] += (uv[0], 1.0 - uv[1])
                p["idx"].append(i)
        primitives = []
        for mi, p in prims.items():
            n = len(p["pos"]) // 3
            xs, ys, zs = p["pos"][0::3], p["pos"][1::3], p["pos"][2::3]
            attrs = {
                "POSITION": self.accessor(struct.pack(f"<{len(p['pos'])}f", *p["pos"]), 5126, n, "VEC3", 34962,
                                          [min(xs), min(ys), min(zs)], [max(xs), max(ys), max(zs)]),
                "NORMAL": self.accessor(struct.pack(f"<{len(p['nrm'])}f", *p["nrm"]), 5126, n, "VEC3", 34962),
            }
            if uvl:
                attrs["TEXCOORD_0"] = self.accessor(struct.pack(f"<{len(p['uv'])}f", *p["uv"]), 5126, n, "VEC2", 34962)
            idx = self.accessor(struct.pack(f"<{len(p['idx'])}I", *p["idx"]), 5125, len(p["idx"]), "SCALAR", 34963)
            mat = ob.material_slots[mi].material if mi < len(ob.material_slots) else None
            primitives.append({"attributes": attrs, "indices": idx, "material": self.material(mat)})
        ev.to_mesh_clear()
        self.gl["meshes"].append({"name": ob.name, "primitives": primitives})
        self.gl["nodes"].append({"name": ob.name, "mesh": len(self.gl["meshes"]) - 1})
        self.gl["scenes"][0]["nodes"].append(len(self.gl["nodes"]) - 1)

    def write(self, path):
        while len(self.bin) % 4:
            self.bin.append(0)
        self.gl["buffers"] = [{"byteLength": len(self.bin)}]
        if self.used_ext:
            self.gl["extensionsUsed"] = sorted(self.used_ext)
        for k in ("images", "textures"):
            if not self.gl[k]:
                del self.gl[k]
        if "textures" not in self.gl:
            del self.gl["samplers"]
        js = json.dumps(self.gl, separators=(",", ":")).encode()
        js += b" " * ((4 - len(js) % 4) % 4)
        with open(path, "wb") as f:
            f.write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(self.bin)))
            f.write(struct.pack("<II", len(js), 0x4E4F534A))
            f.write(js)
            f.write(struct.pack("<II", len(self.bin), 0x004E4942))
            f.write(self.bin)


def export(objs, path):
    w = _Writer()
    for ob in objs:
        if ob.type == "MESH":
            w.mesh(ob)
    w.write(path)
    return path, os.path.getsize(path)
