"""Soft-form helpers: cushions, pillows, draped slabs."""
from __future__ import annotations

import math
import random

import bmesh
import bpy

from lib import T, _mesh_obj, shade_smooth, subsurf


def cushion(col, name, w, h, d, at, crown=0.02, bulge=0.012, sag=0.0, cuts=6, levels=1,
            wrinkle=0.003, mat=None, rot=(0.0, 0.0, 0.0), seed=1, pinch=0.0):
    """Upholstery cushion: w along x, h up, d along z (three.js), centred at `at`.

    crown: top doming; bulge: side belly; sag: dip in the middle of the top;
    pinch: draws the side seams in (pillow corners); rot: three.js Euler (x, y, z) radians.
    """
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    rnd = random.Random(seed)
    for v in bm.verts:
        x, y, z = v.co  # blender local: x->w, y->d, z->h, each in [-0.5, 0.5]
        fx, fy, fz = 1 - (2 * x) ** 2, 1 - (2 * y) ** 2, 1 - (2 * z) ** 2
        X, Y, Z = x * w, y * d, z * h
        if z > 0:
            Z += crown * fx * fy - sag * fx * fy * fx * fy
        else:
            Z -= 0.3 * crown * fx * fy
        # Side belly, strongest at mid-height, none at the seams.
        X += math.copysign(bulge * fz * fy, x) if abs(x) > 0.49 else 0
        Y += math.copysign(bulge * fz * fx, y) if abs(y) > 0.49 else 0
        if pinch:
            k = pinch * (1 - fx * fy)
            Z *= 1 - k
        v.co = (X, Y, Z)
    ob = _mesh_obj(name, bm, col)
    ob.location = T(*at)
    # three.js Euler (x, y, z) -> blender: x stays x, three y (up) -> blender z, three z -> blender -y
    ob.rotation_euler = (rot[0], -rot[2], rot[1])
    subsurf(ob, levels)
    if wrinkle > 0:
        tex = bpy.data.textures.get(f"wrinkle_{seed}") or bpy.data.textures.new(f"wrinkle_{seed}", "CLOUDS")
        tex.noise_scale = 0.06 + rnd.random() * 0.04
        tex.noise_depth = 2
        dm = ob.modifiers.new("wrinkle", "DISPLACE")
        dm.texture = tex
        dm.strength = wrinkle
        dm.mid_level = 0.5
        dm.texture_coords = "OBJECT"
    shade_smooth(ob, 80)
    if mat:
        ob.data.materials.append(mat)
    return ob


def pillow(col, name, w, h, t, at, rot=(0.0, 0.0, 0.0), cuts=10, mat=None, seed=3, wrinkle=0.003):
    """Square throw pillow: w x h face, t thick at the centre, pinched corners.

    Built in its own frame with the face in the local (x, y) plane and the
    thickness along local z, then rotated: rot is three.js Euler radians.
    """
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    for v in bm.verts:
        x, y, z = v.co
        fx, fy = 1 - (2 * x) ** 2, 1 - (2 * y) ** 2
        k = max(0.08, (fx * fy) ** 0.6)
        # Edges bow inward a little at the corners: the classic pillow outline.
        X = x * w * (1 - 0.06 * (1 - fy))
        Y = y * h * (1 - 0.06 * (1 - fx))
        v.co = (X, Y, z * t * k)
    ob = _mesh_obj(name, bm, col)
    ob.location = T(*at)
    ob.rotation_euler = (rot[0], -rot[2], rot[1])
    subsurf(ob, 1)
    if wrinkle:
        tex = bpy.data.textures.get(f"wrinkle_{seed}") or bpy.data.textures.new(f"wrinkle_{seed}", "CLOUDS")
        tex.noise_scale = 0.05
        dm = ob.modifiers.new("wrinkle", "DISPLACE")
        dm.texture = tex
        dm.strength = wrinkle
        dm.texture_coords = "OBJECT"
    shade_smooth(ob, 80)
    if mat:
        ob.data.materials.append(mat)
    return ob


def drape(col, name, w, d, at, colliders, frames=45, segs=(36, 36), thickness=0.006, mat=None,
          rot_y=0.0, mass=0.25, bend=0.6, pin_ground=None, rumple=0.0, seed=7):
    """Cloth-simulated drape: a w (x) by d (z) sheet released at three.js `at` onto colliders."""
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=segs[0], y_segments=segs[1], size=0.5)
    bmesh.ops.scale(bm, vec=(w, d, 1), verts=bm.verts)
    if rumple:
        # Pre-crumple the sheet so it lands in folds, as real bedding does.
        from mathutils import Vector, noise
        off = Vector((seed * 3.1, seed * 1.7, 0))
        for v in bm.verts:
            v.co.z += rumple * noise.noise(v.co * 6.0 + off)
            v.co.x += 0.3 * rumple * noise.noise(v.co * 4.0 + off + Vector((5, 0, 0)))
    ob = _mesh_obj(name, bm, col)
    ob.location = T(*at)
    ob.rotation_euler = (0, 0, rot_y)
    # Collide against frozen copies: collision does not follow topology-changing
    # modifier stacks (subsurf), so each collider's evaluated mesh is baked first.
    dg0 = bpy.context.evaluated_depsgraph_get()
    proxies = []
    for c in colliders:
        me = bpy.data.meshes.new_from_object(c.evaluated_get(dg0), depsgraph=dg0)
        px = bpy.data.objects.new(c.name + "_collider", me)
        px.matrix_world = c.matrix_world.copy()
        col.objects.link(px)
        px.modifiers.new("v4_collision", "COLLISION")
        px.collision.thickness_outer = 0.004
        px.collision.cloth_friction = 40
        proxies.append(px)
    cm = ob.modifiers.new("cloth", "CLOTH")
    s = cm.settings
    s.quality = 8
    s.mass = mass
    s.tension_stiffness = s.compression_stiffness = 15
    s.shear_stiffness = 5
    s.bending_stiffness = bend
    s.air_damping = 2
    cm.collision_settings.distance_min = 0.004
    cm.collision_settings.collision_quality = 4
    cm.collision_settings.use_self_collision = False
    sc = bpy.context.scene
    bpy.context.view_layer.update()
    cm.point_cache.frame_start = 1
    sc.frame_set(0)
    cm.point_cache.frame_start = 1
    cm.point_cache.frame_end = frames
    sc.frame_start = 1
    for f in range(1, frames + 1):
        sc.frame_set(f)
    # Freeze the simulated shape.
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev, depsgraph=dg)
    ob.modifiers.clear()
    ob.data = me
    sc.frame_set(1)
    for px in proxies:
        me = px.data
        bpy.data.objects.remove(px, do_unlink=True)
        bpy.data.meshes.remove(me)
    so = ob.modifiers.new("solid", "SOLIDIFY")
    so.thickness = thickness
    so.offset = 1.0
    subsurf(ob, 1)
    shade_smooth(ob, 80)
    if mat:
        ob.data.materials.append(mat)
    return ob
