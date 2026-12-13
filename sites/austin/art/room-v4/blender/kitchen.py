"""Set 4 — kitchen run (fridge, north run with sink, east run with hob and oven,
hood and flue, open shelf, breakfast counter and two stools, counter smalls).

One baked atlas, split back into four named meshes so each keeps its v3 hotspot:
  kitchen_fridge   -> fridge group   (hotspot "fridge")
  kitchen_counter  -> counter group  (hotspot "counter")
  kitchen_stove    -> east run       (no hotspot)
  kitchen_bar      -> breakfast bar  (no hotspot)
Hooks (unbaked, code-driven): kitchen_strip (under-cabinet light), hob_on (the
lit hob ring), hood_light, jar_glass.

Stays code-side for now: the fridge's canvas screen, glow decals, toe-kick
strips, kitchen herbs (plants set) and the bar pendants (lamps set).
"""
import math

import bmesh
import bpy

import lib
from lib import rbox, cyl, lathe, tube, material, flat
from soft import cushion, drape

ROOM = {"minX": 2.82, "maxX": 6.3, "minZ": -2.4, "maxZ": 2.4}
GAP = 0.003


def hull(col, name, pts, mat, bevel=0.003):
    """Convex hull of three.js points, bevelled."""
    bm = bmesh.new()
    for p in pts:
        bm.verts.new(lib.T(*p))
    bmesh.ops.convex_hull(bm, input=bm.verts)
    ob = lib._mesh_obj(name, bm, col)
    if bevel:
        m = ob.modifiers.new("bevel", "BEVEL")
        m.width, m.segments, m.limit_method = bevel, 2, "ANGLE"
    lib.shade_smooth(ob, 35)
    ob.data.materials.append(mat)
    return ob


def cut(ob, cutter):
    """Boolean-difference `cutter` out of ob (applied at join); the cutter is hidden."""
    m = ob.modifiers.new("cut_" + cutter.name, "BOOLEAN")
    m.operation, m.object, m.solver = "DIFFERENCE", cutter, "EXACT"
    # keep the bevel after the boolean so the cut edge is eased too
    for b in [x for x in ob.modifiers if x.type == "BEVEL"]:
        bw, bs = b.width, b.segments
        ob.modifiers.remove(b)
        nb = ob.modifiers.new("bevel", "BEVEL")
        nb.width, nb.segments, nb.limit_method = bw, bs, "ANGLE"
    # The cut faces take the cutter's material: make it the target's, so no empty slot lands in the atlas.
    cutter.data.materials.clear()
    cutter.data.materials.append(ob.data.materials[0])
    cutter.hide_render = True
    cutter.display_type = "WIRE"
    return ob


def ring(col, name, r, tube_r, at, mat, segs=32, rsegs=8):
    prof = [(r + tube_r * math.cos(t), tube_r * math.sin(t))
            for t in [i * 2 * math.pi / rsegs for i in range(rsegs)]]
    return lathe(col, name, prof, at, segs=segs, mat=mat, levels=0, closed=True)


def shaker(col, name, w, h, at, face, mat, frame=0.055, t=0.019, out=None):
    """Shaker front: a recessed panel inside a raised frame. `face` is the outward
    axis: '-z' (north run, facing +z... the front faces the room) etc."""
    x, y, z = at
    out = out if out is not None else []
    if face == "+z":
        out.append(rbox(col, name, w, h, t * 0.6, (x, y, z - t * 0.2), bevel=0.002, mat=mat))
        for (dx, dy, ww, hh) in ((0, (h - frame) / 2, w, frame), (0, -(h - frame) / 2, w, frame),
                                 (-(w - frame) / 2, 0, frame, h - 2 * frame), ((w - frame) / 2, 0, frame, h - 2 * frame)):
            out.append(rbox(col, name + "_f", ww, hh, t, (x + dx, y + dy, z), bevel=0.0025, mat=mat))
    else:  # '-x': front faces -x (east run)
        out.append(rbox(col, name, t * 0.6, h, w, (x + t * 0.2, y, z), bevel=0.002, mat=mat))
        for (dz, dy, ww, hh) in ((0, (h - frame) / 2, w, frame), (0, -(h - frame) / 2, w, frame),
                                 (-(w - frame) / 2, 0, frame, h - 2 * frame), ((w - frame) / 2, 0, frame, h - 2 * frame)):
            out.append(rbox(col, name + "_f", t, hh, ww, (x, y + dy, z + dz), bevel=0.0025, mat=mat))
    return out


def bar_pull(col, at, length, axis, steel, face):
    """Bar pull with two standoffs. axis: 'x' | 'y' | 'z' (pull direction);
    face: '+z' or '-x' (outward)."""
    x, y, z = at
    out = []
    if face == "+z":
        bz = z + 0.03
        ax = {"x": "X", "y": "Y"}[axis]
        out.append(cyl(col, "pull", 0.006, 0.006, length, (x, y, bz), segs=12, bevel=0.001, mat=steel, axis=ax))
        for s in (-1, 1):
            off = (s * (length / 2 - 0.02), 0) if axis == "x" else (0, s * (length / 2 - 0.02))
            out.append(cyl(col, "pull_post", 0.004, 0.004, 0.03, (x + off[0], y + off[1], z + 0.015), segs=8,
                           bevel=0, mat=steel, axis="Z"))
    else:
        bx = x - 0.03
        ax = {"z": "Z", "y": "Y"}[axis]
        out.append(cyl(col, "pull", 0.006, 0.006, length, (bx, y, z), segs=12, bevel=0.001, mat=steel, axis=ax))
        for s in (-1, 1):
            off = (s * (length / 2 - 0.02), 0) if axis == "z" else (0, s * (length / 2 - 0.02))
            out.append(cyl(col, "pull_post", 0.004, 0.004, 0.03, (x - 0.015, y + off[1], z + off[0]), segs=8,
                           bevel=0, mat=steel, axis="X"))
    return out


def build():
    col = lib.clear_collection("set_kitchen")
    cab = material("k_cab", "plain", "#2a2d33", "#22252a", rough=(0.5, 0.64), bump=0.03)
    plinth = material("k_plinth", "plain", "#121316", "#0e0f11", rough=(0.6, 0.7), bump=0.02)
    stone = material("k_stone", "stone", "#7c7872", "#5d5953", rough=(0.38, 0.62), bump=0.04, scale=1.5)
    steel = material("k_steel", "metal", "#a9aeb3", "#8f959a", rough=(0.26, 0.4), metal=1.0, bump=0.02)
    inox = material("k_inox", "metal", "#b4b8bc", "#9ca1a6", rough=(0.3, 0.42), metal=1.0, bump=0.015)
    bglass = material("k_bglass", "plain", "#07080a", "#0a0b0e", rough=(0.06, 0.12), metal=0.3, bump=0.0)
    oak = material("k_oak", "wood", "#94714c", "#735538", rough=(0.4, 0.6), bump=0.1, grain_axis="X")
    oak_z = material("k_oak_z", "wood", "#94714c", "#735538", rough=(0.4, 0.6), bump=0.1, grain_axis="Z")
    walnut = material("k_walnut", "wood", "#4e3523", "#3b2819", rough=(0.45, 0.62), bump=0.1, grain_axis="Y")
    ceramic = material("k_ceramic", "ceramic", "#dcd8cf", "#cfcac0", rough=(0.18, 0.3), bump=0.01)
    leather = material("k_leather", "leather", "#3e2b20", "#2f2018", rough=(0.4, 0.6), bump=0.2, scale=3.0)
    black = material("k_black", "plastic", "#141518", "#101114", rough=(0.4, 0.55), bump=0.02)
    towel = material("k_towel", "fabric", "#8f5c3a", "#7a4c2f", rough=(0.85, 0.95), bump=0.4)
    coffee = flat("k_coffee", "#1e0e07", rough=0.15)
    orange = material("k_orange", "plain", "#d9822b", "#c46f1f", rough=(0.45, 0.6), bump=0.05, scale=40)
    apple = material("k_apple", "plain", "#9b2a22", "#7d1f19", rough=(0.3, 0.45), bump=0.01, scale=8)
    pear = material("k_pear", "plain", "#8fa040", "#76862f", rough=(0.45, 0.6), bump=0.03, scale=20)
    pasta = material("k_pasta", "plain", "#d9b46a", "#c79f55", rough=(0.7, 0.85), bump=0.2, scale=60)
    beans = material("k_beans", "plain", "#5a2f22", "#3f2018", rough=(0.5, 0.7), bump=0.3, scale=80)
    grains = material("k_grains", "plain", "#e4dcc8", "#cfc5ae", rough=(0.75, 0.9), bump=0.2, scale=90)

    groups = {}
    hooks = []

    def tag(objs, g):
        objs = objs if isinstance(objs, (list, tuple)) else [objs]
        for o in objs:
            groups[o.name] = g
        return objs

    # ================================================================ fridge
    F = []
    fx, fz = 3.23, -2.04
    F.append(rbox(col, "fr_body", 0.74, 1.93, 0.62, (fx, 0.985, fz - 0.03), bevel=0.012, mat=inox))
    F.append(rbox(col, "fr_grille", 0.70, 0.05, 0.02, (fx, 0.035, -1.735), bevel=0.004, mat=black))
    F.append(rbox(col, "fr_door_top", 0.725, 0.68, 0.055, (fx, 1.595, -1.7325), bevel=0.01, mat=inox))
    F.append(rbox(col, "fr_door_bot", 0.725, 1.16, 0.055, (fx, 0.655, -1.7325), bevel=0.01, mat=inox))
    F.append(rbox(col, "fr_screen_bezel", 0.27, 0.34, 0.004, (3.28, 1.45, -1.7035), bevel=0.0015, mat=bglass))
    for (y, hh) in ((1.6, 0.5), (0.78, 0.6)):
        F.append(cyl(col, "fr_handle", 0.011, 0.011, hh, (2.93, y, -1.665), segs=16, mat=steel))
        for s in (-1, 1):
            F.append(cyl(col, "fr_handle_post", 0.008, 0.008, 0.04, (2.93, y + s * (hh / 2 - 0.03), -1.685),
                         segs=12, bevel=0, mat=steel, axis="Z"))
    tag(F, "fridge")

    # ============================================================= north run
    C = []
    x0, x1 = 3.63, 6.29
    cx = (x0 + x1) / 2
    W = x1 - x0
    C.append(rbox(col, "n_plinth", W, 0.10, 0.50, (cx, 0.05, -2.15), bevel=0.002, mat=plinth))
    case = rbox(col, "n_carcass", W, 0.78, 0.58, (cx, 0.49, -2.11), bevel=0.003, mat=cab)
    C.append(cut(case, rbox(col, "cut_sump", .594, .30, .445, (4.45,.79,-2.06), bevel=.014)))
    FRONT = -1.8095
    units = [(3.63, 4.15, "drawers"), (4.15, 4.75, "sink"), (4.75, 5.35, "drawers"), (5.35, 5.70, "door")]
    for (a, b, kind) in units:
        w = b - a - GAP
        mx = (a + b) / 2
        if kind == "drawers":
            hs = [0.30, 0.25, 0.19]
            y = 0.10
            for h in hs:
                h2 = h - GAP
                shaker(col, "n_drawer", w, h2, (mx, y + h / 2, FRONT), "+z", cab, frame=0.05, out=C)
                C += bar_pull(col, (mx, y + h - 0.045, FRONT + 0.0095), 0.16, "x", steel, "+z")
                y += h
        elif kind == "sink":
            for s in (-1, 1):
                dw = w / 2 - GAP / 2
                dx = mx + s * (w / 4 + GAP / 4)
                shaker(col, "n_door", dw, 0.74 - GAP, (dx, 0.10 + 0.37, FRONT), "+z", cab, out=C)
                C += bar_pull(col, (mx + s * 0.045, 0.70, FRONT + 0.0095), 0.14, "y", steel, "+z")
        else:
            shaker(col, "n_door", w, 0.74 - GAP, (mx, 0.47, FRONT), "+z", cab, out=C)
            C += bar_pull(col, (a + 0.05, 0.70, FRONT + 0.0095), 0.14, "y", steel, "+z")
    # Stone top with the sink cut.
    top = rbox(col, "n_top", 2.68, 0.04, 0.64, (cx, 0.90, -2.08), bevel=0, mat=stone)
    m = top.modifiers.new("bevel", "BEVEL")
    m.width, m.segments, m.limit_method = 0.004, 2, "ANGLE"
    hole = rbox(col, "cut_sink", 0.54, 0.2, 0.38, (4.45, 0.90, -2.06), bevel=0.02, segs=4)
    cut(top, hole)
    C.append(top)
    # Deep-drawn open sink. Each rounded rectangle steps down from the
    # undermount lip to the waste. No cutter caps across the opening.
    brushed = material("basin_steel","metal","#b7bfc6","#929da3",rough=(.32,.48),metal=.53,bump=.006)
    bm=bmesh.new()
    prev=[]
    for w,d,y,r in [(.292,.216,.884,.043),(.274,.194,.883,.029),
                    (.273,.193,.873,.028),(.262,.182,.729,.036),
                    (.258,.178,.713,.039),(.248,.168,.702,.044),
                    (.231,.151,.698,.045),(.034,.034,.69,.033)]:
        course=[]
        for j,(sx,sz) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
            for k in range(8):
                a=(j+k/7)*math.pi*.5
                course.append(bm.verts.new(lib.T(4.45+sx*(w-r)+r*math.cos(a),y,-2.06+sz*(d-r)+r*math.sin(a))))
        if prev:
            for i in range(len(course)):
                bm.faces.new((prev[i],prev[i-1],course[i-1],course[i])).smooth=True
        prev=course
    basin=lib._mesh_obj("n_basin",bm,col)
    basin.data.materials.append(brushed)
    C.append(basin)
    C.append(cyl(col, "n_drain", 0.035, 0.035, 0.004, (4.45, 0.692, -2.06), segs=24, mat=steel))
    C.append(cyl(col, "n_drain_hole", 0.02, 0.02, 0.005, (4.45, 0.693, -2.06), segs=16, bevel=0, mat=black))
    # Mixer tap: gooseneck behind the basin.
    C.append(cyl(col, "seal", .033, .032, .006, (4.45,.922,-2.32), segs=32, mat=black))
    C.append(cyl(col, "n_tap_base", 0.026, 0.028, 0.03, (4.45, .938, -2.32), segs=24, mat=brushed))
    C.append(tube(col, "n_tap", [(4.45, 0.94, -2.32), (4.45, 1.20, -2.32), (4.45, 1.30, -2.26),
                                 (4.45, 1.27, -2.18), (4.45, 1.18, -2.15)], 0.012, mat=brushed, segs=16))
    C.append(cyl(col, "n_tap_tip", 0.014, 0.014, 0.025, (4.45, 1.17, -2.15), segs=16, mat=brushed))
    lever = rbox(col, "n_tap_lever", 0.012, 0.012, 0.08, (4.49, 1.02, -2.30), bevel=0.004, mat=brushed)
    lever.rotation_euler[0] = -0.5
    C.append(lever)
    C.append(cyl(col, "n_tap_lever_hub", 0.016, 0.016, 0.03, (4.475, 1.02, -2.32), segs=16, mat=brushed, axis="X"))
    # Mug with coffee and a handle.
    mug = lathe(col, "n_mug", [(0.0, 0.0), (0.036, 0.0), (0.04, 0.01), (0.041, 0.09), (0.037, 0.092),
                               (0.035, 0.012), (0.0, 0.012)], (4.86, 0.92, -1.94), segs=40, mat=ceramic, levels=0,
                caps=False)
    C.append(mug)
    C.append(cyl(col, "n_coffee", 0.035, 0.035, 0.002, (4.86, 0.995, -1.94), segs=32, bevel=0, mat=coffee))
    C.append(tube(col, "n_mug_handle", [(4.897, 0.995, -1.94), (4.925, 0.99, -1.94), (4.935, 0.965, -1.94),
                                        (4.925, 0.94, -1.94), (4.898, 0.935, -1.94)], 0.006, mat=ceramic, segs=12))
    # Kettle on its base in the corner.
    kx, kz = 5.95, -2.12
    C.append(cyl(col, "n_kettle_base", 0.09, 0.095, 0.018, (kx, 0.929, kz), segs=40, mat=black))
    C.append(lathe(col, "n_kettle", [(0.0, 0.0), (0.084, 0.0), (0.09, 0.015), (0.088, 0.10), (0.075, 0.15),
                                     (0.045, 0.175), (0.0, 0.178)], (kx, 0.938, kz), segs=48, mat=steel, levels=1))
    C.append(lathe(col, "n_kettle_knob", [(0.0, 0.0), (0.015, 0.0), (0.017, 0.012), (0.01, 0.022), (0.0, 0.024)],
                   (kx, 1.114, kz), segs=24, mat=black, levels=0))
    C.append(tube(col, "n_kettle_handle", [(kx + 0.06, 1.07, kz), (kx + 0.05, 1.16, kz), (kx, 1.19, kz),
                                           (kx - 0.05, 1.16, kz), (kx - 0.06, 1.07, kz)], 0.011, mat=black, segs=12))
    C.append(tube(col, "n_kettle_spout", [(kx - 0.07, 0.98, kz + 0.04), (kx - 0.10, 1.03, kz + 0.07),
                                          (kx - 0.11, 1.07, kz + 0.09)], 0.012, mat=steel, segs=12))
    # Cutting board with a handle and a lemon.
    board = rbox(col, "n_board", 0.42, 0.022, 0.28, (5.15, 0.931, -2.05), bevel=0.006, mat=oak, rot_y=0.12)
    C.append(board)
    C.append(lathe(col, "n_lemon", [(0.0, 0.0), (0.03, 0.006), (0.034, 0.03), (0.03, 0.054), (0.0, 0.062)],
                   (5.22, 0.942, -2.02), segs=24, mat=material("k_lemon", "plain", "#e2c23c", "#cfae2c",
                                                               rough=(0.45, 0.6), bump=0.05, scale=50)))
    C[-1].rotation_euler = (0, math.pi / 2, 0.3)
    # Wall cabinets with bottom pulls.
    C.append(rbox(col, "w_carcass", W, 0.72, 0.32, (cx, 1.83, -2.24), bevel=0.003, mat=cab))
    for i in range(4):
        a = x0 + i * W / 4
        w = W / 4 - GAP
        mx = a + W / 8
        shaker(col, "w_door", w, 0.72 - GAP, (mx, 1.83, -2.0705), "+z", cab, out=C)
        C += bar_pull(col, (mx, 1.505, -2.061), 0.18, "x", steel, "+z")
    strip = flat("kitchen_strip", "#ffe1b8", rough=0.6, emit="#ffd6a0", emit_strength=4.0)
    hooks.append(rbox(col, "kitchen_strip", 2.6, 0.008, 0.025, (cx, 1.464, -2.12), bevel=0, mat=strip))
    tag(C, "counter")

    # ============================================================== east run
    E = []
    ez0, ez1 = -1.76, 0.70
    ecz = (ez0 + ez1) / 2
    L = ez1 - ez0
    EF = 5.7095
    E.append(rbox(col, "e_plinth", 0.50, 0.10, L, (6.05, 0.05, ecz), bevel=0.002, mat=plinth))
    E.append(rbox(col, "e_carcass", 0.58, 0.78, L, (6.01, 0.49, ecz), bevel=0.003, mat=cab))
    E.append(rbox(col, "e_top", 0.64, 0.04, 2.48, (5.98, 0.90, ecz), bevel=0.004, segs=2, mat=stone))
    eunits = [(-1.76, -1.26, "drawers"), (-1.26, -0.75, "door"), (-0.75, -0.15, "oven"),
              (-0.15, 0.30, "drawers"), (0.30, 0.70, "door")]
    for (a, b, kind) in eunits:
        w = b - a - GAP
        mz = (a + b) / 2
        if kind == "drawers":
            y = 0.10
            for h in (0.30, 0.25, 0.19):
                shaker(col, "e_drawer", w, h - GAP, (EF, y + h / 2, mz), "-x", cab, frame=0.05, out=E)
                E += bar_pull(col, (EF - 0.0095, y + h - 0.045, mz), 0.16, "z", steel, "-x")
                y += h
        elif kind == "door":
            shaker(col, "e_door", w, 0.74 - GAP, (EF, 0.47, mz), "-x", cab, out=E)
            E += bar_pull(col, (EF - 0.0095, 0.70, b - 0.05), 0.14, "y", steel, "-x")
        else:
            # Built-in oven: steel fascia, control strip, glass door, bar handle.
            E.append(rbox(col, "ov_fascia", 0.02, 0.76, w, (5.712, 0.48, mz), bevel=0.003, mat=steel))
            E.append(rbox(col, "ov_controls", 0.006, 0.09, w - 0.04, (5.700, 0.80, mz), bevel=0.002, mat=bglass))
            for dz in (-0.2, 0.2):
                E.append(cyl(col, "ov_knob", 0.018, 0.02, 0.022, (5.688, 0.80, mz + dz), segs=24, mat=steel,
                             axis="X"))
            E.append(rbox(col, "ov_door", 0.022, 0.6, w - 0.03, (5.692, 0.42, mz), bevel=0.004, mat=steel))
            E.append(rbox(col, "ov_glass", 0.004, 0.42, w - 0.11, (5.680, 0.40, mz), bevel=0.002, mat=bglass))
            E.append(cyl(col, "ov_bar", 0.012, 0.012, 0.50, (5.645, 0.72, mz), segs=16, mat=steel, axis="Z"))
            for s in (-1, 1):
                E.append(cyl(col, "ov_bar_post", 0.008, 0.008, 0.04, (5.665, 0.72, mz + s * 0.22), segs=12,
                             bevel=0, mat=steel, axis="X"))
    # Hob: black glass, printed rings (one lit = hook).
    E.append(rbox(col, "hob", 0.58, 0.008, 0.62, (5.98, 0.924, -0.45), bevel=0.002, mat=bglass))
    hob_off = material("k_hob_ring", "plain", "#3b3e44", "#33363b", rough=(0.3, 0.4), bump=0.0)
    hob_on = flat("hob_on", "#3a120c", rough=0.3, emit="#ff4a1c", emit_strength=2.5)
    for (dx, dz, on) in ((-0.14, -0.17, False), (0.14, -0.17, False), (-0.14, 0.15, True), (0.14, 0.15, False)):
        for rr in (0.09, 0.06):
            rg = ring(col, "hob_ring", rr, 0.0025, (5.98 + dx, 0.928, -0.45 + dz), hob_on if on else hob_off,
                      segs=40, rsegs=6)
            (hooks if on else E).append(rg)
    # Canopy hood, taper and flue against the east wall.
    E.append(rbox(col, "hood_canopy", 0.50, 0.06, 0.70, (6.05, 1.90, -0.45), bevel=0.006, mat=inox))
    E.append(hull(col, "hood_taper", [(5.80, 1.93, -0.80), (6.30, 1.93, -0.80), (5.80, 1.93, -0.10),
                                      (6.30, 1.93, -0.10), (6.04, 2.10, -0.62), (6.30, 2.10, -0.62),
                                      (6.04, 2.10, -0.28), (6.30, 2.10, -0.28)], inox, bevel=0.004))
    E.append(rbox(col, "hood_flue", 0.26, 1.20, 0.34, (6.17, 2.70, -0.45), bevel=0.004, mat=inox))
    hl = flat("hood_light", "#fff3dc", rough=0.6, emit="#ffe1b8", emit_strength=3.0)
    for dz in (-0.2, 0.2):
        hooks.append(cyl(col, "hood_light", 0.03, 0.03, 0.004, (6.02, 1.868, -0.45 + dz), segs=24, bevel=0, mat=hl))
    # Open oak shelf with brackets, jars and two leaning plates.
    E.append(rbox(col, "shelf", 0.24, 0.03, 0.90, (6.18, 1.62, -1.45), bevel=0.003, mat=oak_z))
    for z in (-1.8, -1.1):
        E.append(rbox(col, "shelf_bracket", 0.18, 0.012, 0.02, (6.21, 1.596, z), bevel=0.002, mat=black))
        E.append(rbox(col, "shelf_bracket", 0.012, 0.12, 0.02, (6.294, 1.545, z), bevel=0.002, mat=black))
    jar_glass = flat("jar_glass", "#c9dad8", rough=0.05, alpha=0.22, double_sided=False)
    for (i, z), fill in zip(enumerate((-1.78, -1.62, -1.46)), (pasta, beans, grains)):
        h = 0.14 + i * 0.03
        hooks.append(cyl(col, "jar_glass", 0.045, 0.045, h, (6.18, 1.635 + h / 2, z), segs=32, bevel=0.003,
                         mat=jar_glass))
        fh = h * (0.55 + 0.15 * i)
        E.append(cyl(col, "jar_fill", 0.041, 0.041, fh, (6.18, 1.637 + fh / 2, z), segs=24, bevel=0.004, mat=fill))
        E.append(cyl(col, "jar_lid", 0.047, 0.047, 0.022, (6.18, 1.635 + h + 0.011, z), segs=32, bevel=0.003,
                     mat=oak))
    for z in (-1.22, -1.15):
        pl = lathe(col, "plate", [(0.0, 0.0), (0.08, 0.0), (0.1, 0.008), (0.13, 0.018), (0.128, 0.022),
                                  (0.098, 0.012), (0.078, 0.006), (0.0, 0.006)], (6.235, 1.765, z), segs=48,
                   mat=ceramic, levels=0, caps=False)
        pl.rotation_euler = (math.pi / 2 - 0.12, 0, math.pi / 2)
        pl.location = lib.T(6.235, 1.765, z)
        E.append(pl)
    # Dish towel over the oven bar.
    bar_col = cyl(col, "tw_bar_proxy", 0.012, 0.012, 0.5, (5.645, 0.72, -0.45), segs=16, bevel=0, axis="Z")
    door_col = rbox(col, "tw_door_proxy", 0.04, 0.8, 0.6, (5.69, 0.42, -0.45), bevel=0)
    tw = drape(col, "towel", 0.46, 0.20, (5.645, 0.76, -0.33), [bar_col, door_col], frames=60, segs=(28, 14),
               thickness=0.004, mat=towel, bend=0.3, mass=0.15, seed=5)
    for o in (bar_col, door_col):
        bpy.data.objects.remove(o, do_unlink=True)
    E.append(tw)
    tag(E, "stove")

    # ============================================================ breakfast bar
    B = []
    bx, bz = 4.25, 0.46
    B.append(rbox(col, "bar_carcass", 1.2, 0.96, 0.30, (bx, 0.49, bz), bevel=0.004, mat=walnut))
    # Reeded front facing the stools (+z).
    n = 36
    for i in range(n):
        x = bx - 0.58 + (i + 0.5) * (1.16 / n)
        B.append(cyl(col, "bar_reed", 0.0158, 0.0158, 0.90, (x, 0.50, bz + 0.15), segs=10, bevel=0, mat=walnut))
    B.append(rbox(col, "bar_top", 1.30, 0.05, 0.62, (bx, 1.005, 0.61), bevel=0.006, segs=2, mat=stone))
    for sx in (3.97, 4.53):
        z = 1.29
        B.append(lathe(col, "stool_base", [(0.0, 0.0), (0.17, 0.0), (0.172, 0.006), (0.15, 0.018), (0.03, 0.026),
                                           (0.0, 0.026)], (sx, 0.0, z), segs=48, mat=steel, levels=0))
        B.append(cyl(col, "stool_col", 0.024, 0.03, 0.70, (sx, 0.37, z), segs=24, mat=steel))
        B.append(ring(col, "stool_foot", 0.13, 0.009, (sx, 0.30, z), steel, segs=40, rsegs=10))
        for i in range(3):
            a = i * 2 * math.pi / 3
            sp = cyl(col, "stool_spoke", 0.006, 0.006, 0.11, (sx + 0.075 * math.cos(a), 0.30, z + 0.075 * math.sin(a)),
                     segs=8, bevel=0, mat=steel, axis="X")
            sp.rotation_euler[2] = -a
            B.append(sp)
        B.append(cyl(col, "stool_pan", 0.15, 0.12, 0.03, (sx, 0.72, z), segs=40, mat=black))
        B.append(lathe(col, "stool_seat", [(0.0, 0.0), (0.15, 0.0), (0.168, 0.008), (0.175, 0.03),
                                           (0.168, 0.052), (0.14, 0.062), (0.0, 0.066)], (sx, 0.735, z), segs=48,
                       mat=leather, levels=1))
        B.append(ring(col, "stool_welt", 0.1745, 0.004, (sx, 0.765, z), leather, segs=48, rsegs=6))
    # Fruit bowl.
    fbx, fby, fbz = 4.62, 1.03, 0.6
    B.append(lathe(col, "bowl", [(0.0, 0.0), (0.06, 0.0), (0.065, 0.008), (0.12, 0.05), (0.135, 0.075),
                                 (0.128, 0.077), (0.113, 0.056), (0.058, 0.016), (0.0, 0.014)], (fbx, fby, fbz),
                   segs=48, mat=oak, levels=1, caps=False))
    for (dx, dz, kind) in ((-0.04, 0.02, "orange"), (0.05, -0.03, "apple"), (0.0, -0.06, "pear"),
                           (0.035, 0.055, "orange")):
        at = (fbx + dx, fby + 0.03, fbz + dz)
        if kind == "orange":
            o = lathe(col, "orange", [(0.0, 0.0), (0.03, 0.008), (0.042, 0.04), (0.03, 0.072), (0.0, 0.08)], at,
                      segs=28, mat=orange)
        elif kind == "apple":
            o = lathe(col, "apple", [(0.0, 0.012), (0.03, 0.0), (0.043, 0.03), (0.04, 0.058), (0.02, 0.07),
                                     (0.0, 0.06)], at, segs=28, mat=apple)
        else:
            o = lathe(col, "pear", [(0.0, 0.0), (0.035, 0.008), (0.04, 0.035), (0.025, 0.07), (0.018, 0.095),
                                    (0.0, 0.1)], at, segs=28, mat=pear)
            o.rotation_euler = (0.0, 0.9, 0.4)
        B.append(o)
    tag(B, "bar")

    parts = F + C + E + B
    return col, parts, hooks, groups


def preview(names=("kitchen_pre",)):
    """Build plus a render-check from the v3 audit's kitchen viewpoint."""
    col, parts, hooks, groups = build()
    return col, parts, hooks, groups


def bake_and_export():
    col, parts, hooks, groups = build()
    return lib.finish("kitchen", parts, hooks, size=2048, orm_size=1024, groups=groups)
