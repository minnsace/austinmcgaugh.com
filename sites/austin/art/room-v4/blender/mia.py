"""Set 6 — Mia, curled asleep in the fleece bed on the cat tree's top perch.

A domestic shorthair at real size (about 0.36 x 0.30, 0.15 high): the body
coils around, the head rests on the curl with the face turned three-quarters
toward the room (+x), forepaws tucked under the chin, the tail wrapped round
the front to the nose. Coat as v3 established: cool dark grey with a paler
muzzle, bib and toes. The body is a metaball sculpt converted to mesh; the
markings are a painted vertex mask read by the material and baked.
"""
import math

import bmesh
import bpy
from mathutils import Vector

import lib
from lib import lathe, tube, material

# Bed centre on the pad's top surface (cattree.py: perch top 1.50, pad 0.03).
ORIGIN = (-2.37, 1.528, 3.29)
TARGET = (0.36, 0.15, 0.30)  # x, y (height), z
GREY, GREY_DARK, PALE = "#66636c", "#4a4850", "#c4bcb0"


def _v(x, y, z):
    """three.js local offset -> Blender local vector."""
    return Vector((x, -z, y))


def _layout():
    """Metaball elements and named anchors, three.js local coords (metres, real size).

    A C-shaped curl seen from the room (+x): the spine runs from the neck at the
    front-south, round the back, to the rump at the front-north; the head rests
    on the forepaws in the gap, raised above the bed's bolster rim so the face,
    pale muzzle, chin and bib face the visitor. The tail wraps the front low,
    inside the rim, under the paws.
    """
    els = []  # (pos, radius, squash_y)
    C = Vector((-0.025, 0.0, 0.0))
    R = 0.078
    spine = [(62, 0.054), (92, 0.065), (122, 0.072), (152, 0.075), (182, 0.076), (212, 0.076),
             (242, 0.076), (272, 0.073), (300, 0.068)]
    for deg, r in spine:
        t = math.radians(deg)
        els.append(((C.x + R * math.cos(t), r * 0.78, C.z + R * math.sin(t)), r, 0.78))
    # Belly: fills the inside of the curl, so the coil reads as one loaf.
    els.append(((C.x - 0.005, 0.05, C.z), 0.06, 0.8))
    # Haunch: the rump's rounded crown and the folded hind thigh under the chin.
    t = math.radians(318)
    els.append(((C.x + 0.07 * math.cos(t), 0.07, C.z + 0.07 * math.sin(t)), 0.056, 0.85))
    els.append(((0.07, 0.036, -0.055), 0.046, 0.7))
    # Head: raised on the forepaws, facing the room, a little nose-down.
    head = Vector((0.083, 0.098, 0.022))
    d = Vector((1.0, -0.2, -0.18)).normalized()
    lat = Vector((0.0, 0.0, 1.0))
    lat = (lat - d * lat.dot(d)).normalized()
    up = lat.cross(d).normalized()
    if up.y < 0:
        up = -up
    els.append((tuple(head), 0.042, 0.9))
    els.append((tuple(head - d * 0.015 + up * 0.011), 0.039, 0.88))  # skull crown
    for s in (-1, 1):
        els.append((tuple(head + d * 0.011 + lat * 0.024 * s - up * 0.010), 0.026, 0.9))  # cheeks
    muzzle = head + d * 0.040 - up * 0.014
    els.append((tuple(muzzle), 0.021, 0.85))
    chin = head + d * 0.026 - up * 0.034
    els.append((tuple(chin), 0.017, 0.9))
    # Chest and bib between the chin and the paws, facing out.
    chest = head - up * 0.052 + d * 0.004
    els.append((tuple(chest), 0.038, 0.95))
    # Forepaws folded under the chin, toes forward.
    paws = []
    for s in (-1, 1):
        p = Vector((0.118, 0.052, 0.022 + 0.026 * s))
        els.append((tuple(p - Vector((0.02, 0.004, 0))), 0.021, 0.7))
        els.append((tuple(p), 0.018, 0.66))
        paws.append(tuple(p + Vector((0.008, 0, 0))))
    # Hind foot peeking out beside the thigh.
    hf = (0.098, 0.02, -0.098)
    els.append((hf, 0.02, 0.66))
    # Tail: out of the rump, round the front low and inside the rim, tip curling up.
    tail = []
    for deg, rr, y in [(300, 0.112, 0.030), (322, 0.140, 0.024), (344, 0.150, 0.022), (6, 0.150, 0.022),
                       (28, 0.146, 0.024), (48, 0.136, 0.030), (62, 0.124, 0.040)]:
        t = math.radians(deg)
        tail.append((C.x + rr * math.cos(t), y, C.z + rr * math.sin(t)))
    anchors = {"head": tuple(head), "muzzle": tuple(muzzle), "chin": tuple(chin), "chest": tuple(chest),
               "d": tuple(d), "lat": tuple(lat), "up": tuple(up), "paws": paws, "hind": hf, "tail": tail}
    return els, anchors


def _metaball_mesh(col, els):
    mb = bpy.data.metaballs.new("mia_mb")
    mb.resolution = 0.006
    mb.render_resolution = 0.004
    mb.threshold = 0.6
    for pos, r, sq in els:
        e = mb.elements.new(type="ELLIPSOID")
        e.co = _v(*pos)
        e.radius = r * 1.45
        e.size_x = e.size_y = 1.0
        e.size_z = sq
        e.stiffness = 2.0
    ob = bpy.data.objects.new("mia_mb", mb)
    col.objects.link(ob)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), depsgraph=dg)
    bpy.data.objects.remove(ob, do_unlink=True)
    bpy.data.metaballs.remove(mb)
    body = bpy.data.objects.new("mia_body", me)
    col.objects.link(body)
    return body


def _fur_material():
    mat = bpy.data.materials.get("mia_fur") or bpy.data.materials.new("mia_fur")
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        if n.type != "OUTPUT_MATERIAL":
            nt.nodes.remove(n)
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    N = lib._new
    b = N(nt, "ShaderNodeBsdfPrincipled", 400, 0)
    nt.links.new(b.outputs[0], lib._inp(out, "Surface"))
    tc = N(nt, "ShaderNodeTexCoord", -1200, 0)
    # Fine fur streaks: noise stretched along the body's long direction.
    mp = N(nt, "ShaderNodeMapping", -1000, 0)
    mp.inputs["Scale"].default_value = (900, 900, 260)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    fn = N(nt, "ShaderNodeTexNoise", -800, -200)
    fn.inputs["Scale"].default_value = 1.0
    fn.inputs["Detail"].default_value = 3
    fn.inputs["Distortion"].default_value = 0.8
    nt.links.new(mp.outputs["Vector"], fn.inputs["Vector"])
    big = N(nt, "ShaderNodeTexNoise", -800, 250)
    big.inputs["Scale"].default_value = 30
    big.inputs["Detail"].default_value = 3
    nt.links.new(tc.outputs["Object"], big.inputs["Vector"])
    pale = N(nt, "ShaderNodeAttribute", -800, 450)
    pale.attribute_name = "pale"
    dark = N(nt, "ShaderNodeAttribute", -800, 650)
    dark.attribute_name = "dark"
    # base grey with soft variation
    r1 = N(nt, "ShaderNodeValToRGB", -550, 250)
    r1.color_ramp.elements[0].color = lib.hexcol(GREY_DARK)
    r1.color_ramp.elements[1].color = lib.hexcol(GREY)
    r1.color_ramp.elements[0].position, r1.color_ramp.elements[1].position = 0.3, 0.7
    nt.links.new(big.outputs["Fac"], r1.inputs["Fac"])
    m_dark = N(nt, "ShaderNodeMix", -300, 350)
    m_dark.data_type = "RGBA"
    nt.links.new(dark.outputs["Fac"], m_dark.inputs["Factor"])
    nt.links.new(r1.outputs["Color"], m_dark.inputs[6])
    m_dark.inputs[7].default_value = lib.hexcol("#35333a")
    m_pale = N(nt, "ShaderNodeMix", -100, 350)
    m_pale.data_type = "RGBA"
    nt.links.new(pale.outputs["Fac"], m_pale.inputs["Factor"])
    nt.links.new(m_dark.outputs[2], m_pale.inputs[6])
    m_pale.inputs[7].default_value = lib.hexcol(PALE)
    # streaks: darken slightly by the fine noise
    m_st = N(nt, "ShaderNodeMix", 150, 350)
    m_st.data_type = "RGBA"
    m_st.blend_type = "MULTIPLY"
    m_st.inputs["Factor"].default_value = 0.25
    nt.links.new(m_pale.outputs[2], m_st.inputs[6])
    nt.links.new(fn.outputs["Fac"], m_st.inputs[7])
    nt.links.new(m_st.outputs[2], lib._inp(b, "Base Color"))
    rr = N(nt, "ShaderNodeMapRange", 100, 0)
    rr.inputs["To Min"].default_value, rr.inputs["To Max"].default_value = 0.62, 0.86
    nt.links.new(fn.outputs["Fac"], rr.inputs["Value"])
    nt.links.new(rr.outputs[0], lib._inp(b, "Roughness"))
    bump = N(nt, "ShaderNodeBump", 150, -250)
    bump.inputs["Strength"].default_value = 0.45
    bump.inputs["Distance"].default_value = 0.0015
    nt.links.new(fn.outputs["Fac"], lib._inp(bump, "Height"))
    nt.links.new(bump.outputs["Normal"], lib._inp(b, "Normal"))
    lib._inp(b, "Sheen Weight").default_value = 0.6
    lib._inp(b, "Sheen Roughness").default_value = 0.45
    mat["v4_kind"] = "fur"
    mat["v4_sheen"] = 0.6
    return mat


def _smoothstep(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def build():
    col = lib.clear_collection("set_mia")
    els, A = _layout()
    body = _metaball_mesh(col, els)
    # Smooth the metaball facets.
    sm = body.modifiers.new("smooth", "CORRECTIVE_SMOOTH")
    sm.iterations, sm.factor, sm.use_only_smooth = 6, 0.5, True
    sm.smooth_type = "LENGTH_WEIGHTED"
    lib.apply_all(body)
    lib.decimate(body, 0.6)
    lib.apply_all(body)
    # Scale to the target real size.
    me = body.data
    xs = [v.co.x for v in me.vertices]
    ys = [v.co.y for v in me.vertices]
    zs = [v.co.z for v in me.vertices]
    dims = (max(xs) - min(xs), max(zs) - min(zs), max(ys) - min(ys))  # three x, y, z
    fu = (TARGET[0] / dims[0] + TARGET[2] / dims[2]) / 2  # footprint drives a uniform scale
    f = (fu, fu, fu)
    zmin = min(zs)
    for v in me.vertices:
        v.co = Vector((v.co.x * f[0], v.co.y * f[2], (v.co.z - zmin) * f[1]))

    def S(p):  # scale a three-local anchor the same way
        return Vector((p[0] * f[0], (p[1] - zmin) * f[1], p[2] * f[2]))

    head, muzzle = S(A["head"]), S(A["muzzle"])
    paws = [S(p) for p in A["paws"]]
    hind = S(A["hind"])
    d, lat, up = Vector(A["d"]), Vector(A["lat"]), Vector(A["up"])
    chest, chin = S(A["chest"]), S(A["chin"])
    print("mia scale", round(fu, 3))
    # Markings: a pale muzzle and chin running down into a bib, pale front toes;
    # slightly darker along the back. The muzzle patch stays below the eye line.
    pale = me.attributes.new("pale", "FLOAT", "POINT")
    dark = me.attributes.new("dark", "FLOAT", "POINT")
    top = max(v.co.z for v in me.vertices)
    for i, v in enumerate(me.vertices):
        p = Vector((v.co.x, v.co.z, -v.co.y))  # three local
        below_eyes = 1 - _smoothstep(-0.004, 0.006, (p - head).dot(up))
        a = 0.9 * (1 - _smoothstep(0.018, 0.032, (p - muzzle).length)) * below_eyes
        a = max(a, 1 - _smoothstep(0.016, 0.03, (p - chin).length))
        a = max(a, 1 - _smoothstep(0.03, 0.052, (p - chest).length))
        for q in paws:
            a = max(a, 1 - _smoothstep(0.016, 0.028, (p - q).length))

        pale.data[i].value = a * 0.95
        dark.data[i].value = 0.55 * _smoothstep(top * 0.55, top * 0.95, p.y) * (1 - a)
    fur = _fur_material()
    me.materials.append(fur)
    lib.shade_smooth(body, 80)
    body.data.update()
    bpy.context.view_layer.update()
    body.location = lib.T(*ORIGIN)
    parts = [body]
    tail_pts = [tuple(Vector(ORIGIN) + S(p)) for p in A["tail"]]
    n = len(tail_pts)
    tail = tube(col, "mia_tail", tail_pts, 0.019, mat=fur, segs=16,
                radii=[1.0 - 0.62 * (i / (n - 1)) ** 1.5 if i < n - 1 else 0.04 for i in range(n)])
    tpale = tail.data.attributes.new("pale", "FLOAT", "POINT")
    tdark = tail.data.attributes.new("dark", "FLOAT", "POINT")
    tip = Vector(tail_pts[-1])
    for i, v in enumerate(tail.data.vertices):
        tpale.data[i].value = 0.0
        tdark.data[i].value = 0.35
    parts.append(tail)

    def on_surface(direction, start):
        """First hit of a ray cast inward toward `start` from outside along `direction` (three local)."""
        o = start + direction * 0.2
        ok, loc, nrm, _ = body.ray_cast(_v(*o), _v(*(-direction)))
        if not ok:
            return start + direction * 0.05, direction
        return Vector((loc.x, loc.z, -loc.y)), Vector((nrm.x, nrm.z, -nrm.y))

    # Ears: thin rounded cones on the crown, tipped a little back.
    ear_mat = material("mia_ear", "fur", GREY_DARK, "#3c3a41", rough=(0.7, 0.85), bump=0.3, sheen=0.4)
    for s in (-1, 1):
        dirn = (up * 0.95 + lat * 0.55 * s - d * 0.12).normalized()
        base, n = on_surface(dirn, head)
        ear = lathe(col, "mia_ear", [(0.0, -0.008), (0.031, 0.0), (0.027, 0.014), (0.016, 0.024), (0.004, 0.032),
                                     (0.0, 0.034)],
                    (0, 0, 0), segs=12, mat=ear_mat, levels=1)
        axis = (n * 0.55 + up * 0.55 + lat * 0.15 * s - d * 0.2).normalized()
        q = Vector((0, 0, 1)).rotation_difference(_v(*axis))
        ear.rotation_mode = "QUATERNION"
        ear.rotation_quaternion = q
        ear.scale = (1.0, 0.5, 1.0)
        ear.location = lib.T(*(Vector(ORIGIN) + base - n * 0.006))
        parts.append(ear)
    # Closed eyes: short dark arcs; nose: a small dusky wedge.
    lid = lib.flat("mia_lid", "#1c1a1e", rough=0.5)
    for s in (-1, 1):
        dirn = (d * 0.78 + up * 0.32 + lat * 0.42 * s).normalized()
        c, n = on_surface(dirn, head)
        side = lat * s
        pts = []
        for k in (-1, 0, 1):
            p = c + side * (0.0065 * k) + up * (0.0025 * k * s * 0.4 - 0.0018 * (1 - abs(k))) + n * 0.0006
            pts.append(tuple(Vector(ORIGIN) + p))
        parts.append(tube(col, "mia_eye", pts, 0.0009, mat=lid, segs=6))
    nose_mat = material("mia_nose", "plain", "#5a4448", "#4a383c", rough=(0.35, 0.5), bump=0.05, scale=200)
    nc, nn = on_surface((d * 0.9 + up * 0.15).normalized(), muzzle)
    nose = lathe(col, "mia_nose", [(0.0, 0.0), (0.0045, 0.0), (0.0038, 0.0025), (0.0, 0.0035)], (0, 0, 0), segs=3,
                 mat=nose_mat, levels=0)
    nose.rotation_mode = "QUATERNION"
    nose.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(_v(*nn))
    nose.location = lib.T(*(Vector(ORIGIN) + nc - nn * 0.002))
    parts.append(nose)
    return col, parts


def bake_and_export():
    col, parts = build()
    return lib.finish("mia", parts, [], size=1024, orm_size=512, ao_strength=0.6, sheen=0.6)
