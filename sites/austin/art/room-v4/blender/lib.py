"""Shared Blender helpers for the v4 apartment assets.

Run inside Blender 5.3 (the MCP bench). Every set script does:

    import sys, importlib; sys.path.insert(0, ART); import lib; importlib.reload(lib)

Coordinates: helpers take three.js apartment coordinates (x east, y up,
z south, metres) and place geometry at Blender (x, -z, y), so a GLB exported
with +Y up lands in the room at the origin with no transform.
"""
from __future__ import annotations

import math
import os

import bmesh
import bpy
from array import array
from mathutils import Matrix, Vector

ART = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ART, "..", "export")


# ---------------------------------------------------------------- scene ----
def work_scene(name: str = "v4_work") -> bpy.types.Scene:
    """A clean scene of our own; the user's other scenes are left alone."""
    sc = bpy.data.scenes.get(name)
    if sc is None:
        sc = bpy.data.scenes.new(name)
    bpy.context.window.scene = sc
    return sc


def clear_collection(name: str) -> bpy.types.Collection:
    sc = bpy.context.scene
    col = bpy.data.collections.get(name)
    if col is not None:
        for o in list(col.all_objects):
            bpy.data.objects.remove(o, do_unlink=True)
    else:
        col = bpy.data.collections.new(name)
    if col.name not in sc.collection.children:
        sc.collection.children.link(col)
    col.hide_render = False
    return col


def T(x: float, y: float, z: float) -> Vector:
    """three.js point -> Blender point."""
    return Vector((x, -z, y))


def link(obj, col):
    for c in obj.users_collection:
        c.objects.unlink(obj)
    col.objects.link(obj)
    return obj


# ------------------------------------------------------------ geometry ----
def _mesh_obj(name, bm, col):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    col.objects.link(ob)
    return ob


def rbox(col, name, w, h, d, at, bevel=0.004, segs=3, mat=None, rot_y=0.0):
    """Bevelled box: w along x, h along y (up), d along z, centred at three.js `at`."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    ob = _mesh_obj(name, bm, col)
    ob.location = T(*at)
    ob.rotation_euler = (0, 0, rot_y)
    if bevel > 0:
        m = ob.modifiers.new("bevel", "BEVEL")
        m.width = min(bevel, w / 2.05, h / 2.05, d / 2.05)
        m.segments = segs
        m.limit_method = "ANGLE"
        m.harden_normals = False
    shade_smooth(ob, 35)
    if mat:
        ob.data.materials.append(mat)
    return ob


def cyl(col, name, r_top, r_bot, h, at, segs=32, bevel=0.002, mat=None, axis="Y", caps=True):
    """Cylinder of height h along the three.js axis given ('X', 'Y' or 'Z')."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=caps, segments=segs, radius1=r_bot, radius2=r_top, depth=h)
    ob = _mesh_obj(name, bm, col)
    ob.location = T(*at)
    if axis == "X":
        ob.rotation_euler = (0, math.pi / 2, 0)
    elif axis == "Z":
        ob.rotation_euler = (math.pi / 2, 0, 0)
    if bevel > 0:
        m = ob.modifiers.new("bevel", "BEVEL")
        m.width = bevel
        m.segments = 2
        m.limit_method = "ANGLE"
    shade_smooth(ob, 40)
    if mat:
        ob.data.materials.append(mat)
    return ob


def lathe(col, name, profile, at, segs=32, mat=None, levels=1, caps=True, closed=False):
    """Surface of revolution about the vertical axis. profile: [(radius, height)] bottom to top."""
    bm = bmesh.new()
    rings = []
    for r, h in profile:
        ring = [bm.verts.new((r * math.cos(2 * math.pi * i / segs), r * math.sin(2 * math.pi * i / segs), h))
                for i in range(segs)]
        rings.append(ring)
    pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if closed else [])
    for a, b in pairs:
        for i in range(segs):
            bm.faces.new((a[i], a[(i + 1) % segs], b[(i + 1) % segs], b[i]))
    if caps and not closed:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
    bm.normal_update()
    ob = _mesh_obj(name, bm, col)
    ob.location = T(*at)
    if levels:
        subsurf(ob, levels)
    shade_smooth(ob, 60)
    if mat:
        ob.data.materials.append(mat)
    return ob


def shade_smooth(ob, angle_deg=35):
    for p in ob.data.polygons:
        p.use_smooth = True
    try:
        ob.data.set_sharp_from_angle(angle=math.radians(angle_deg))
    except Exception:
        pass


def subsurf(ob, levels=2):
    m = ob.modifiers.new("subsurf", "SUBSURF")
    m.levels = levels
    m.render_levels = levels
    return m


def rotate_about(objs, cx, cz, yaw):
    """Rotate objects about the vertical axis through three.js (cx, cz) by yaw radians."""
    from mathutils import Matrix
    bpy.context.view_layer.update()  # new objects' matrix_world is stale until an update
    piv = T(cx, 0, cz)
    R = Matrix.Rotation(yaw, 4, "Z")
    for o in objs:
        o.matrix_world = Matrix.Translation(piv) @ R @ Matrix.Translation(-piv) @ o.matrix_world


def decimate(ob, ratio):
    d = ob.modifiers.new("decimate", "DECIMATE")
    d.ratio = ratio
    return ob


def apply_all(ob):
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    ob.select_set(True)
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
    old = ob.data
    ob.modifiers.clear()
    ob.data = me
    if old.users == 0:
        bpy.data.meshes.remove(old)
    return ob


def tri_count(objs) -> int:
    dg = bpy.context.evaluated_depsgraph_get()
    n = 0
    for o in objs:
        if o.type != "MESH":
            continue
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        n += sum(len(p.vertices) - 2 for p in me.polygons)
        ev.to_mesh_clear()
    return n


# ------------------------------------------------------------ materials ----
def _inp(node, *names):
    for s in node.inputs:
        if s.identifier in names or s.name in names:
            return s
    raise KeyError(names)


def _principled(mat):
    return next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")


def _new(nt, kind, x=0, y=0, **props):
    n = nt.nodes.new(kind)
    n.location = (x, y)
    for k, v in props.items():
        setattr(n, k, v)
    return n


def hexcol(h, a=1.0):
    h = h.lstrip("#")
    srgb = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    return (*lin, a)


def material(name, kind, base, base2=None, rough=(0.5, 0.7), metal=0.0, bump=0.3, scale=1.0,
             grain_axis="X", sheen=0.0, coat=0.0, emit=None, emit_strength=0.0):
    """Procedural PBR material in metres (Object coordinates).

    kind: leather | wood | fabric | metal | plastic | ceramic | stone | paper | fur | carpet | sisal | plain
    base/base2: hex colours; rough: (min, max) roughness range driven by the pattern.
    grain_axis: the direction wood grain runs, in three.js axes like every other
    coordinate in these scripts ('Y' is up).
    """
    grain_axis = {"X": "X", "Y": "Z", "Z": "Y"}[grain_axis]  # three.js -> Blender
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        if n.type != "OUTPUT_MATERIAL":
            nt.nodes.remove(n)
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    bsdf = _new(nt, "ShaderNodeBsdfPrincipled", 300, 0)
    nt.links.new(bsdf.outputs[0], _inp(out, "Surface"))
    tc = _new(nt, "ShaderNodeTexCoord", -1200, 0)
    mp = _new(nt, "ShaderNodeMapping", -1000, 0)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    if kind == "wood":
        # Grain runs along grain_axis: squash the other two axes.
        s = {"X": (0.6, 14, 14), "Y": (14, 0.6, 14), "Z": (14, 14, 0.6)}[grain_axis]
        mp.inputs["Scale"].default_value = (s[0] * scale, s[1] * scale, s[2] * scale)
    else:
        mp.inputs["Scale"].default_value = (scale, scale, scale)
    vec = mp.outputs["Vector"]
    c1 = hexcol(base)
    c2 = hexcol(base2) if base2 else tuple(min(1, c * 0.72) for c in c1[:3]) + (1,)

    def ramp(fac_socket, a, b, x, y, p0=0.3, p1=0.7):
        r = _new(nt, "ShaderNodeValToRGB", x, y)
        r.color_ramp.elements[0].position = p0
        r.color_ramp.elements[0].color = a
        r.color_ramp.elements[1].position = p1
        r.color_ramp.elements[1].color = b
        nt.links.new(fac_socket, r.inputs["Fac"])
        return r

    def noise(scale_, detail=4, rough_=0.55, x=-800, y=0, dist=0.0):
        n = _new(nt, "ShaderNodeTexNoise", x, y)
        n.inputs["Scale"].default_value = scale_
        n.inputs["Detail"].default_value = detail
        n.inputs["Roughness"].default_value = rough_
        n.inputs["Distortion"].default_value = dist
        nt.links.new(vec, n.inputs["Vector"])
        return n

    pattern = None  # 0..1 macro variation
    fine = None  # 0..1 micro detail for bump
    if kind == "wood":
        w = _new(nt, "ShaderNodeTexWave", -800, 200)
        w.wave_type = "BANDS"
        # Bands must vary ACROSS the grain so the stripes run along it.
        w.bands_direction = {"X": "Y", "Y": "X", "Z": "X"}[grain_axis]
        w.inputs["Scale"].default_value = 1.6
        w.inputs["Distortion"].default_value = 7.0
        w.inputs["Detail"].default_value = 3.0
        w.inputs["Detail Scale"].default_value = 1.4
        w.inputs["Detail Roughness"].default_value = 0.6
        nt.links.new(vec, w.inputs["Vector"])
        n2 = noise(40, 6, 0.6, -800, -100)
        mx = _new(nt, "ShaderNodeMath", -600, 100, operation="MULTIPLY")
        nt.links.new(w.outputs["Fac"], mx.inputs[0])
        nt.links.new(n2.outputs["Fac"], mx.inputs[1])
        # Broad tonal drift between boards / along a board, blended with the grain.
        n3 = noise(1.2 * scale, 3, 0.5, -800, -300)
        a_ = _new(nt, "ShaderNodeMath", -600, 250, operation="MULTIPLY")
        a_.inputs[1].default_value = 0.6
        nt.links.new(w.outputs["Fac"], a_.inputs[0])
        b_ = _new(nt, "ShaderNodeMath", -600, 350, operation="MULTIPLY_ADD")
        nt.links.new(n3.outputs["Fac"], b_.inputs[0])
        b_.inputs[1].default_value = 0.4
        nt.links.new(a_.outputs[0], b_.inputs[2])
        pattern = b_.outputs[0]
        fine = mx.outputs[0]
    elif kind in ("leather",):
        n1 = noise(6, 3, 0.5, -800, 200)
        v = _new(nt, "ShaderNodeTexVoronoi", -800, -150)
        v.feature = "DISTANCE_TO_EDGE"
        v.inputs["Scale"].default_value = 180
        nt.links.new(vec, v.inputs["Vector"])
        pattern = n1.outputs["Fac"]
        fine = v.outputs["Distance"]
    elif kind == "sisal":
        # Wound rope: horizontal grooves (bands along Blender Z) roughened by fibre noise.
        n1 = noise(5, 3, 0.5, -800, 200)
        w = _new(nt, "ShaderNodeTexWave", -800, -50)
        w.wave_type, w.bands_direction = "BANDS", "Z"
        w.inputs["Scale"].default_value = 78.0
        w.inputs["Distortion"].default_value = 1.2
        w.inputs["Detail"].default_value = 1.0
        nt.links.new(vec, w.inputs["Vector"])
        n2 = noise(400, 2, 0.4, -800, -250, dist=0.6)
        mf = _new(nt, "ShaderNodeMath", -600, -150, operation="MULTIPLY_ADD")
        nt.links.new(n2.outputs["Fac"], mf.inputs[0])
        mf.inputs[1].default_value = 0.35
        nt.links.new(w.outputs["Fac"], mf.inputs[2])
        mp_ = _new(nt, "ShaderNodeMix", -600, 150)
        mp_.data_type = "FLOAT"
        mp_.inputs["Factor"].default_value = 0.45
        nt.links.new(n1.outputs["Fac"], mp_.inputs[2])
        nt.links.new(w.outputs["Fac"], mp_.inputs[3])
        pattern = mp_.outputs[0]
        fine = mf.outputs[0]
    elif kind in ("fabric", "carpet", "fur"):
        n1 = noise(5, 3, 0.5, -800, 200)
        sc = {"fabric": 700, "carpet": 260, "fur": 900}[kind]
        n2 = noise(sc, 2, 0.4, -800, -150, dist=0.4)
        pattern = n1.outputs["Fac"]
        fine = n2.outputs["Fac"]
    elif kind == "metal":
        n1 = noise(4, 4, 0.6, -800, 200)
        mp2 = _new(nt, "ShaderNodeMapping", -1000, -250)
        mp2.inputs["Scale"].default_value = (2, 400, 2)
        nt.links.new(tc.outputs["Object"], mp2.inputs["Vector"])
        n2 = _new(nt, "ShaderNodeTexNoise", -800, -150)
        n2.inputs["Scale"].default_value = 1.0
        n2.inputs["Detail"].default_value = 2
        nt.links.new(mp2.outputs["Vector"], n2.inputs["Vector"])
        pattern = n1.outputs["Fac"]
        fine = n2.outputs["Fac"]
    elif kind in ("stone",):
        n1 = noise(14, 6, 0.65, -800, 200)
        v = _new(nt, "ShaderNodeTexVoronoi", -800, -150)
        v.inputs["Scale"].default_value = 220
        nt.links.new(vec, v.inputs["Vector"])
        pattern = n1.outputs["Fac"]
        fine = v.outputs["Distance"]
    else:  # plastic, ceramic, paper, plain
        n1 = noise(3, 3, 0.5, -800, 200)
        n2 = noise(300, 2, 0.5, -800, -150)
        pattern = n1.outputs["Fac"]
        fine = n2.outputs["Fac"]

    col = ramp(pattern, c2, c1, -400, 250)
    nt.links.new(col.outputs["Color"], _inp(bsdf, "Base Color"))
    rr = ramp(pattern, (rough[1],) * 3 + (1,), (rough[0],) * 3 + (1,), -400, 0)
    nt.links.new(rr.outputs["Color"], _inp(bsdf, "Roughness"))
    _inp(bsdf, "Metallic").default_value = metal
    if bump > 0:
        b = _new(nt, "ShaderNodeBump", 0, -250)
        b.inputs["Strength"].default_value = bump
        b.inputs["Distance"].default_value = 0.002
        nt.links.new(fine, _inp(b, "Height"))
        nt.links.new(b.outputs["Normal"], _inp(bsdf, "Normal"))
    if sheen > 0:
        _inp(bsdf, "Sheen Weight").default_value = sheen
        _inp(bsdf, "Sheen Roughness").default_value = 0.5
    if coat > 0:
        _inp(bsdf, "Coat Weight").default_value = coat
    if emit:
        _inp(bsdf, "Emission Color").default_value = hexcol(emit)
        _inp(bsdf, "Emission Strength").default_value = emit_strength
    mat["v4_kind"] = kind
    mat["v4_sheen"] = sheen
    return mat


def flat(name, color, rough=0.5, metal=0.0, emit=None, emit_strength=0.0, alpha=1.0, double_sided=False):
    """Factor-only material for named hook meshes (screens, shades, glass)."""
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    b = _principled(mat)
    _inp(b, "Base Color").default_value = hexcol(color)
    _inp(b, "Roughness").default_value = rough
    _inp(b, "Metallic").default_value = metal
    if emit:
        _inp(b, "Emission Color").default_value = hexcol(emit)
        _inp(b, "Emission Strength").default_value = emit_strength
    if double_sided:
        mat["double_sided"] = True
    if alpha < 1:
        _inp(b, "Alpha").default_value = alpha
        try:
            mat.surface_render_method = "BLENDED"
        except Exception:
            pass
    return mat


# ----------------------------------------------------------------- bake ----
def join(objs, name):
    for o in objs:
        apply_all(o)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = name
    ob.data.name = name
    return ob


def unwrap(ob, margin=0.004, angle=66):
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=margin, area_weight=0.0,
                             correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode="OBJECT")


def _target_image(name, size, data=False, linear=False):
    img = bpy.data.images.get(name)
    if img and (img.size[0] != size or img.is_float != linear):
        bpy.data.images.remove(img)
        img = None
    if img is None:
        img = bpy.data.images.new(name, size, size, alpha=False, float_buffer=linear, is_data=data)
    if data:
        img.colorspace_settings.name = "Non-Color"
    return img


def _set_active_image(ob, img):
    for slot in ob.material_slots:
        nt = slot.material.node_tree
        n = nt.nodes.get("__bake_target") or nt.nodes.new("ShaderNodeTexImage")
        n.name = "__bake_target"
        n.image = img
        n.location = (600, 400)
        for x in nt.nodes:
            x.select = False
        n.select = True
        nt.nodes.active = n


def _route_emission(ob, which):
    """Temporarily drive the material output from a Principled input via Emission."""
    saved = []
    for slot in ob.material_slots:
        mat = slot.material
        nt = mat.node_tree
        out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        surf = _inp(out, "Surface")
        prev = surf.links[0].from_socket if surf.links else None
        b = _principled(mat)
        src = _inp(b, which)
        em = nt.nodes.new("ShaderNodeEmission")
        em.name = "__bake_emit"
        if src.links:
            nt.links.new(src.links[0].from_socket, em.inputs["Color"])
        else:
            v = src.default_value
            em.inputs["Color"].default_value = (v[0], v[1], v[2], 1) if hasattr(v, "__len__") else (v, v, v, 1)
        nt.links.new(em.outputs[0], surf)
        saved.append((mat, prev))
    return saved


def _restore(saved):
    for mat, prev in saved:
        nt = mat.node_tree
        out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        em = nt.nodes.get("__bake_emit")
        if em:
            nt.nodes.remove(em)
        if prev is not None:
            nt.links.new(prev, _inp(out, "Surface"))


def _bake(kind, samples=4, margin=8):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.render.bake.margin = margin
    sc.render.bake.use_clear = True
    if kind == "NORMAL":
        sc.render.bake.normal_space = "TANGENT"
    bpy.ops.object.bake(type=kind, margin=margin, use_clear=True)


def bake_set(ob, name, size=1024, orm_size=None, ao_strength=0.7, ao_samples=48, sheen=0.0):
    """Bake ob's materials into one atlas: base(+AO), normal, ORM. Returns the new material."""
    orm_size = orm_size or size // 2
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob

    # Base colour bakes into a float image, which holds scene-linear values as is.
    # (Baking straight into a byte sRGB image converts on write in some sessions
    # and not in others; the float target makes the single encode below exact.)
    base_lin = _target_image(f"{name}_base_lin", size, linear=True)
    _set_active_image(ob, base_lin)
    s = _route_emission(ob, "Base Color")
    _bake("EMIT", samples=4)
    _restore(s)

    ao = _target_image(f"{name}_ao", size, data=True)
    _set_active_image(ob, ao)
    _bake("AO", samples=ao_samples)

    nrm = _target_image(f"{name}_normal", size, data=True)
    _set_active_image(ob, nrm)
    _bake("NORMAL", samples=4)

    rough = _target_image(f"{name}_rough_tmp", size, data=True)
    _set_active_image(ob, rough)
    s = _route_emission(ob, "Roughness")
    _bake("EMIT", samples=4)
    _restore(s)
    metal = _target_image(f"{name}_metal_tmp", size, data=True)
    _set_active_image(ob, metal)
    s = _route_emission(ob, "Metallic")
    _bake("EMIT", samples=1)
    _restore(s)

    # Multiply AO into base colour; pack roughness (G) and metalness (B) into ORM.
    n = size * size * 4
    px, a, r, m = (array("f", bytes(4 * n)) for _ in range(4))
    base_lin.pixels.foreach_get(px)
    ao.pixels.foreach_get(a)
    rough.pixels.foreach_get(r)
    metal.pixels.foreach_get(m)
    k0, k1 = 1 - ao_strength, ao_strength
    # Apply AO in linear, then encode once to sRGB for the byte base image.
    def enc(c):
        return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
    for i in range(0, n, 4):
        f = k0 + k1 * a[i]
        px[i] = enc(px[i] * f)
        px[i + 1] = enc(px[i + 1] * f)
        px[i + 2] = enc(px[i + 2] * f)
    base = _target_image(f"{name}_base", size)
    base.pixels.foreach_set(px)
    base.pack()
    bpy.data.images.remove(base_lin)
    o = array("f", [1.0]) * n
    o[1::4] = r[0::4]
    o[2::4] = m[0::4]
    orm = _target_image(f"{name}_orm_full", size, data=True)
    orm.pixels.foreach_set(o)
    if orm_size != size:
        orm.scale(orm_size, orm_size)
    orm.name = f"{name}_orm"
    orm.pack()
    nrm.pack()
    for tmp in (rough, metal, ao):
        bpy.data.images.remove(tmp)

    # Final single material.
    mat = bpy.data.materials.get(f"{name}_baked") or bpy.data.materials.new(f"{name}_baked")
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        if n.type != "OUTPUT_MATERIAL":
            nt.nodes.remove(n)
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    b = _new(nt, "ShaderNodeBsdfPrincipled", 300, 0)
    nt.links.new(b.outputs[0], _inp(out, "Surface"))
    tb = _new(nt, "ShaderNodeTexImage", -400, 300, image=base)
    nt.links.new(tb.outputs["Color"], _inp(b, "Base Color"))
    to = _new(nt, "ShaderNodeTexImage", -600, 0, image=orm)
    sep = _new(nt, "ShaderNodeSeparateColor", -300, 0)
    nt.links.new(to.outputs["Color"], sep.inputs["Color"])
    nt.links.new(sep.outputs["Green"], _inp(b, "Roughness"))
    nt.links.new(sep.outputs["Blue"], _inp(b, "Metallic"))
    tn = _new(nt, "ShaderNodeTexImage", -600, -300, image=nrm)
    nm = _new(nt, "ShaderNodeNormalMap", -300, -300)
    nt.links.new(tn.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], _inp(b, "Normal"))
    if sheen > 0:
        _inp(b, "Sheen Weight").default_value = sheen
        _inp(b, "Sheen Roughness").default_value = 0.5
    ob.data.materials.clear()
    ob.data.materials.append(mat)
    return mat


# --------------------------------------------------------------- export ----
def export_glb(objs, filename):
    """Write a GLB with glb.py (the bundled exporter is unavailable on this bench; see glb.py)."""
    import importlib
    import glb
    importlib.reload(glb)
    os.makedirs(OUT, exist_ok=True)
    return glb.export(objs, os.path.normpath(os.path.join(OUT, filename)))


# ---------------------------------------------------------- render-check ----
def reference_shell(col, room, warm=(2.5, 1.6, 0.3), warm_power=60, floor="#4a3426", wall="#2b2a2e"):
    """Floor, walls and one warm practical for a room rectangle (three.js coords)."""
    r = room
    fm = flat("ref_floor", floor, rough=0.6)
    wm = flat("ref_wall", wall, rough=0.9)
    w, d = r["maxX"] - r["minX"], r["maxZ"] - r["minZ"]
    cx, cz = (r["minX"] + r["maxX"]) / 2, (r["minZ"] + r["maxZ"]) / 2
    rbox(col, "ref_floor", w + 0.4, 0.02, d + 0.4, (cx, -0.01, cz), bevel=0, mat=fm)
    for (x, z, ww, dd) in ((r["minX"] - 0.05, cz, 0.1, d), (r["maxX"] + 0.05, cz, 0.1, d),
                           (cx, r["minZ"] - 0.05, w, 0.1), (cx, r["maxZ"] + 0.05, w, 0.1)):
        rbox(col, "ref_wall", ww, 3.3, dd, (x, 1.65, z), bevel=0, mat=wm)
    ld = bpy.data.lights.new("ref_warm", "POINT")
    ld.energy = warm_power
    ld.color = (1.0, 0.72, 0.45)
    ld.shadow_soft_size = 0.15
    lo = bpy.data.objects.new("ref_warm", ld)
    lo.location = T(*warm)
    col.objects.link(lo)
    return lo


def camera_at(col, pos, target, fov_deg=68, aspect=(1920, 1080)):
    """Camera at a three.js position looking at a three.js target (vertical FOV like the room)."""
    cd = bpy.data.cameras.get("v4_cam") or bpy.data.cameras.new("v4_cam")
    co = bpy.data.objects.get("v4_cam") or bpy.data.objects.new("v4_cam", cd)
    if co.name not in col.objects:
        for c in co.users_collection:
            c.objects.unlink(co)
        col.objects.link(co)
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = aspect
    cd.sensor_fit = "VERTICAL"
    cd.angle_y = math.radians(fov_deg)
    cd.clip_start = 0.02
    co.location = T(*pos)
    direction = T(*target) - T(*pos)
    co.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    sc.camera = co
    return co


def night_world(strength=0.03, color="#1b2a44"):
    w = bpy.context.scene.world or bpy.data.worlds.new("v4_world")
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = hexcol(color)
    bg.inputs["Strength"].default_value = strength


RENDERS = os.environ.get("V4_RENDERS", r"C:\Users\BTI Engineer\AppData\Local\Temp\claude\s\168623839038\scratchpad\renders")


def render(name, w=1280, h=720, engine="BLENDER_EEVEE", samples=32):
    """Render the scene camera to RENDERS/name.png and return the path."""
    sc = bpy.context.scene
    try:
        sc.render.engine = engine
    except TypeError:
        sc.render.engine = "CYCLES"
    if sc.render.engine == "CYCLES":
        sc.cycles.device = "CPU"
        sc.cycles.samples = samples
        sc.cycles.use_denoising = True
    else:
        try:
            sc.eevee.taa_render_samples = samples
        except Exception:
            pass
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.resolution_percentage = 100
    sc.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in sc.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
    os.makedirs(RENDERS, exist_ok=True)
    sc.render.filepath = os.path.join(RENDERS, name + ".png")
    sc.render.image_settings.file_format = "PNG"
    bpy.ops.render.render(write_still=True, scene=sc.name)
    return sc.render.filepath


def hide_others(keep_collections):
    """Exclude every top-level collection not named in keep_collections from render."""
    for c in bpy.context.scene.collection.children:
        c.hide_render = c.name not in keep_collections


def _split_groups(ob, name, groups):
    """Separate a baked atlas mesh into one object per group tag (vertex groups
    'grp_<g>'), named '<name>_<g>'. All pieces keep the shared atlas material."""
    out = []
    for g in groups:
        vg = ob.vertex_groups.get("grp_" + g)
        if vg is None:
            continue
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="DESELECT")
        ob.vertex_groups.active_index = vg.index
        bpy.ops.object.vertex_group_select()
        bpy.ops.mesh.separate(type="SELECTED")
        bpy.ops.object.mode_set(mode="OBJECT")
        piece = next(o for o in bpy.context.selected_objects if o is not ob)
        piece.name = piece.data.name = f"{name}_{g}"
        piece.vertex_groups.clear()
        out.append(piece)
    if len(ob.data.polygons):
        ob.vertex_groups.clear()
        out.append(ob)
    else:
        bpy.data.objects.remove(ob, do_unlink=True)
    return out


def tube(col, name, points, radius, mat=None, segs=12, smooth=True, radii=None):
    """A round tube along three.js `points` (a poly-bezier through them), as a mesh.
    radii: optional per-point radius multipliers (tapers)."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = max(1, segs // 4 - 1)
    cu.use_fill_caps = True
    cu.resolution_u = 8
    sp = cu.splines.new("BEZIER" if smooth else "POLY")
    if smooth:
        sp.bezier_points.add(len(points) - 1)
        for i, (bp, p) in enumerate(zip(sp.bezier_points, points)):
            bp.co = T(*p)
            bp.handle_left_type = bp.handle_right_type = "AUTO"
            if radii:
                bp.radius = radii[i]
    else:
        sp.points.add(len(points) - 1)
        for pt, p in zip(sp.points, points):
            pt.co = (*T(*p), 1.0)
    cob = bpy.data.objects.new(name + "_crv", cu)
    col.objects.link(cob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(cob.evaluated_get(dg), depsgraph=dg)
    bpy.data.objects.remove(cob, do_unlink=True)
    bpy.data.curves.remove(cu)
    ob = bpy.data.objects.new(name, me)
    col.objects.link(ob)
    shade_smooth(ob, 50)
    if mat:
        ob.data.materials.append(mat)
    return ob


def finish(name, parts, hooks=(), size=1024, orm_size=None, ao_strength=0.7, margin=0.004, sheen=0.0,
           groups=None):
    """Join `parts` into one baked atlas mesh, then export it plus the `hooks` (named,
    unbaked meshes the room code drives: screens, glowing shades, glass).

    groups: optional {part object name: tag}. The baked mesh is split back into one
    object per tag ('<name>_<tag>') so the room can hand each to its own hotspot."""
    parts = list(parts)
    if groups:
        for o in parts:
            apply_all(o)
            vg = o.vertex_groups.new(name="grp_" + groups.get(o.name, "misc"))
            vg.add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
    ob = join(parts, name)
    unwrap(ob, margin=margin)
    bake_set(ob, name, size=size, orm_size=orm_size, ao_strength=ao_strength, sheen=sheen)
    pieces = _split_groups(ob, name, sorted(set(groups.values()) | {"misc"})) if groups else [ob]
    for h in hooks:
        apply_all(h)
    tris = tri_count([*pieces, *hooks])
    path, nbytes = export_glb([*pieces, *hooks], f"{name}.glb")
    print(f"{name}: {tris} tris, raw {nbytes} bytes -> {path}")
    return pieces, tris, nbytes
