"""Set 9 — bathroom.

Wall-hung oak vanity with a stone top, ceramic vessel basin and a tall mixer;
soap pump and tumbler; the mirror's frame (glass and the Daily Verse overlay
stay code-side, in front of it); built-in tub with a glazed-tile apron and
real grout, shower rail, rain head and a glass screen (hook `bath_glass`);
wall-hung toilet on an in-wall frame with a flush plate; towel rail with a
cloth-draped towel; slatted oak bath mat.

Split meshes: bath_mirror -> mirror group (hotspot "mirror"); bath_main.
"""
import math

import bpy

import lib
from lib import rbox, cyl, lathe, tube, material, flat
from soft import cushion

ROOM = {"minX": 5.4, "maxX": 9.3, "minZ": 4.32, "maxZ": 6.6}


def build():
    col = lib.clear_collection("set_bath")
    glaze = material("b_ceramic", "ceramic", "#ecebe6", "#dedcd5", rough=(0.08, 0.18), bump=0.01)
    stone = material("b_stone", "stone", "#8b8780", "#6f6b65", rough=(0.35, 0.55), bump=0.04, scale=1.5)
    oak = material("b_oak", "wood", "#a07b53", "#7d5e3d", rough=(0.4, 0.58), bump=0.1, grain_axis="X")
    oak_z = material("b_oak_z", "wood", "#a07b53", "#7d5e3d", rough=(0.4, 0.58), bump=0.1, grain_axis="Z")
    chrome = material("b_chrome", "metal", "#d3d6d9", "#c2c6ca", rough=(0.08, 0.16), metal=1.0, bump=0.005)
    tile = material("b_tile", "ceramic", "#3f5d55", "#34514a", rough=(0.1, 0.22), bump=0.02)
    grout = material("b_grout", "stone", "#b9b4a9", "#a8a397", rough=(0.85, 0.95), bump=0.2)
    panel = material("b_panel", "plain", "#d9d6cf", "#cdc9c1", rough=(0.5, 0.6), bump=0.02)
    towel_m = material("b_towel", "fabric", "#9a7458", "#86634a", rough=(0.9, 0.98), bump=0.7)
    soap = material("b_soap", "ceramic", "#2f5a52", "#264b44", rough=(0.25, 0.35), bump=0.01)
    tumbler = material("b_tumbler", "ceramic", "#cfc7b8", "#bdb4a3", rough=(0.3, 0.45), bump=0.01)
    brush = material("b_brush", "plastic", "#e7e2d6", "#3f7c74", rough=(0.4, 0.5), bump=0.0, scale=60)
    groups, hooks = {}, []
    main, mirror = [], []

    # ------------------------------------------------------------- vanity
    vx, vz = 6.15, 6.34
    main.append(rbox(col, "van_body", 0.86, 0.40, 0.46, (vx, 0.62, vz + 0.01), bevel=0.004, mat=oak))
    for s in (-1, 1):
        main.append(rbox(col, "van_drawer", 0.425, 0.38, 0.02, (vx + s * 0.2155, 0.62, vz - 0.225), bevel=0.003,
                         mat=oak))
    main.append(rbox(col, "van_pull_slot", 0.84, 0.012, 0.004, (vx, 0.795, vz - 0.236), bevel=0, mat=chrome))
    main.append(rbox(col, "van_top", 0.90, 0.035, 0.52, (vx, 0.8375, vz - 0.01), bevel=0.004, mat=stone))
    main.append(lathe(col, "van_basin", [(0.0, 0.0), (0.075, 0.0), (0.14, 0.02), (0.185, 0.06), (0.2, 0.105),
                                         (0.2, 0.115), (0.192, 0.115), (0.18, 0.068), (0.13, 0.03), (0.0, 0.022)],
                      (vx, 0.855, 6.30), segs=56, mat=glaze, levels=1, caps=False))
    main.append(cyl(col, "van_drain", 0.022, 0.022, 0.003, (vx, 0.879, 6.30), segs=24, bevel=0, mat=chrome))
    main.append(cyl(col, "van_tap_base", 0.024, 0.026, 0.025, (vx, 0.868, 6.53), segs=24, mat=chrome))
    main.append(tube(col, "van_tap", [(vx, 0.87, 6.53), (vx, 1.08, 6.53), (vx, 1.12, 6.49), (vx, 1.11, 6.42),
                                      (vx, 1.06, 6.40)], 0.011, mat=chrome, segs=16))
    main.append(cyl(col, "van_lever", 0.006, 0.006, 0.07, (vx + 0.035, 0.98, 6.53), segs=10, mat=chrome, axis="X"))
    main.append(lathe(col, "soap", [(0.0, 0.0), (0.03, 0.0), (0.032, 0.012), (0.03, 0.13), (0.018, 0.15),
                                    (0.012, 0.16), (0.0, 0.16)], (6.48, 0.855, 6.45), segs=28, mat=soap, levels=1))
    main.append(cyl(col, "soap_pump", 0.008, 0.008, 0.035, (6.48, 1.03, 6.45), segs=12, mat=chrome))
    main.append(rbox(col, "soap_nozzle", 0.04, 0.01, 0.01, (6.46, 1.046, 6.45), bevel=0.003, mat=chrome))
    main.append(lathe(col, "tumbler", [(0.0, 0.0), (0.03, 0.0), (0.035, 0.09), (0.031, 0.09), (0.027, 0.006),
                                       (0.0, 0.006)], (5.84, 0.855, 6.46), segs=28, mat=tumbler, levels=1,
                      caps=False))
    br = cyl(col, "toothbrush", 0.005, 0.005, 0.17, (5.85, 0.95, 6.46), segs=8, mat=brush)
    br.rotation_euler[0] = 0.25
    main.append(br)

    # ------------------------------------------------- mirror frame (hotspot)
    mx, my, mz = 6.15, 1.62, 6.588
    mirror.append(rbox(col, "mir_back", 0.80, 0.98, 0.02, (mx, my, 6.59), bevel=0.003, mat=chrome))
    for (dx, dy, w, h) in ((0, 0.47, 0.80, 0.04), (0, -0.47, 0.80, 0.04), (-0.38, 0, 0.04, 0.90),
                           (0.38, 0, 0.04, 0.90)):
        mirror.append(rbox(col, "mir_rim", w, h, 0.018, (mx + dx, my + dy, 6.572), bevel=0.004, mat=chrome))

    # --------------------------------------------------------------- tub
    tx0, tx1, tz0, tz1 = 7.40, 9.26, 5.83, 6.59
    tcx, tcz = (tx0 + tx1) / 2, (tz0 + tz1) / 2
    deck = rbox(col, "tub_deck", tx1 - tx0, 0.05, tz1 - tz0, (tcx, 0.535, tcz), bevel=0, mat=glaze)
    cutter = rbox(col, "cut_tub", 1.66, 0.6, 0.58, (tcx, 0.50, tcz + 0.02), bevel=0.12, segs=6)
    m = deck.modifiers.new("cut", "BOOLEAN")
    m.operation, m.object, m.solver = "DIFFERENCE", cutter, "EXACT"
    bv = deck.modifiers.new("bevel", "BEVEL")
    bv.width, bv.segments, bv.limit_method = 0.006, 2, "ANGLE"
    cutter.data.materials.append(glaze)
    cutter.hide_render = True
    cutter.display_type = "WIRE"
    main.append(deck)
    basin = rbox(col, "tub_basin", 1.68, 0.44, 0.60, (tcx, 0.30, tcz + 0.02), bevel=0.13, segs=6, mat=glaze)
    inner = rbox(col, "cut_basin", 1.64, 0.44, 0.56, (tcx, 0.34, tcz + 0.02), bevel=0.12, segs=6)
    m2 = basin.modifiers.new("cut", "BOOLEAN")
    m2.operation, m2.object, m2.solver = "DIFFERENCE", inner, "EXACT"
    inner.data.materials.append(glaze)
    inner.hide_render = True
    inner.display_type = "WIRE"
    main.append(basin)
    # Tiled apron facing the room (-z) and the open west end (-x), with grout behind.
    main.append(rbox(col, "apron_grout", tx1 - tx0, 0.505, 0.02, (tcx, 0.2525, tz0 + 0.012), bevel=0, mat=grout))
    main.append(rbox(col, "apron_grout_w", 0.02, 0.505, tz1 - tz0, (tx0 + 0.012, 0.2525, tcz), bevel=0, mat=grout))
    tw_, th_ = 0.15, 0.075
    rows = 6
    for r in range(rows):
        y = 0.04 + r * (th_ + 0.003) + th_ / 2
        off = (tw_ / 2) if r % 2 else 0.0
        x = tx0 - off
        while x < tx1 - 0.01:
            a, b = max(x, tx0), min(x + tw_, tx1)
            if b - a > 0.02:
                main.append(rbox(col, "tile", b - a - 0.003, th_, 0.012, ((a + b) / 2, y, tz0 + 0.0), bevel=0.002,
                                 segs=2, mat=tile))
            x += tw_ + 0.003
        z = tz0
        zz = tz0 + (tw_ / 2 if r % 2 else 0.0)
        z = tz0
        while z < tz1 - 0.01:
            a, b = z, min(z + tw_, tz1)
            if r % 2 and z == tz0:
                b = tz0 + tw_ / 2
            if b - a > 0.02:
                main.append(rbox(col, "tile", 0.012, th_, b - a - 0.003, (tx0, y, (a + b) / 2), bevel=0.002, segs=2,
                                 mat=tile))
            z = b + 0.003
    main.append(rbox(col, "apron_base", tx1 - tx0 + 0.02, 0.04, 0.025, (tcx, 0.02, tz0), bevel=0.003, mat=grout))
    main.append(rbox(col, "apron_base_w", 0.025, 0.04, tz1 - tz0, (tx0, 0.02, tcz), bevel=0.003, mat=grout))
    # Tub filler and shower on the east wall.
    main.append(rbox(col, "sh_plate", 0.01, 0.09, 0.2, (9.295, 0.95, 6.21), bevel=0.003, mat=chrome))
    for dz in (-0.05, 0.05):
        main.append(cyl(col, "sh_valve", 0.022, 0.022, 0.03, (9.28, 0.95, 6.21 + dz), segs=20, mat=chrome, axis="X"))
    main.append(tube(col, "sh_spout", [(9.29, 0.70, 6.21), (9.22, 0.70, 6.21), (9.19, 0.67, 6.21)], 0.012,
                     mat=chrome, segs=12))
    main.append(tube(col, "sh_riser", [(9.28, 0.95, 6.21), (9.28, 1.9, 6.21), (9.26, 2.0, 6.21),
                                       (9.15, 2.04, 6.21), (9.02, 2.04, 6.21)], 0.011, mat=chrome, segs=12))
    main.append(cyl(col, "sh_head", 0.11, 0.11, 0.012, (9.0, 2.03, 6.21), segs=48, bevel=0.003, mat=chrome))
    # Glass screen: steel frame in the set; the glass pane is a hook.
    main.append(rbox(col, "scr_top", 0.88, 0.02, 0.025, (8.8, 1.96, 5.85), bevel=0.003, mat=chrome))
    main.append(rbox(col, "scr_side", 0.02, 1.42, 0.025, (8.37, 1.25, 5.85), bevel=0.003, mat=chrome))
    main.append(rbox(col, "scr_shoe", 0.86, 0.012, 0.025, (8.8, 0.567, 5.85), bevel=0.002, mat=chrome))
    glass = flat("bath_glass", "#bfe8ff", rough=0.04, metal=0.1, alpha=0.16)
    hooks.append(rbox(col, "bath_glass", 0.84, 1.37, 0.008, (8.8, 1.26, 5.85), bevel=0, mat=glass))

    # ------------------------------------------------------------ toilet
    tox, toz = 8.92, 4.76
    main.append(rbox(col, "wc_duct", 0.2, 1.1, 0.56, (9.20, 0.55, toz), bevel=0.004, mat=panel))
    main.append(rbox(col, "wc_shelf", 0.22, 0.025, 0.58, (9.19, 1.1125, toz), bevel=0.003, mat=stone))
    main.append(rbox(col, "wc_plate", 0.008, 0.16, 0.24, (9.096, 0.98, toz), bevel=0.003, mat=chrome))
    for dz in (-0.055, 0.055):
        main.append(rbox(col, "wc_button", 0.006, 0.12, 0.1, (9.092, 0.98, toz + dz), bevel=0.003, mat=chrome))
    bowl = lathe(col, "wc_bowl", [(0.0, 0.0), (0.09, 0.0), (0.15, 0.04), (0.185, 0.12), (0.19, 0.16),
                                  (0.182, 0.17), (0.15, 0.15), (0.08, 0.08), (0.0, 0.07)], (0, 0, 0), segs=48,
                 mat=glaze, levels=1, caps=False)
    bowl.scale = (1.42, 1.0, 1.0)  # elongated along x (three x = blender x)
    bowl.location = lib.T(8.835, 0.25, toz)
    main.append(bowl)
    main.append(rbox(col, "wc_neck", 0.16, 0.16, 0.30, (9.03, 0.33, toz), bevel=0.05, segs=4, mat=glaze))
    seat = lathe(col, "wc_seat", [(0.0, 0.0), (0.19, 0.0), (0.195, 0.012), (0.19, 0.024), (0.0, 0.026)],
                 (0, 0, 0), segs=48, mat=glaze, levels=1)
    seat.scale = (1.42, 1.0, 1.0)
    seat.location = lib.T(8.835, 0.42, toz)
    main.append(seat)

    # --------------------------------------------- towel rail, towel, mat
    main.append(cyl(col, "rail", 0.012, 0.012, 0.66, (8.0, 1.15, 4.38), segs=16, mat=chrome, axis="X"))
    for dx in (-0.31, 0.31):
        main.append(cyl(col, "rail_post", 0.01, 0.01, 0.06, (8.0 + dx, 1.15, 4.35), segs=12, mat=chrome, axis="Z"))
        main.append(cyl(col, "rail_rose", 0.025, 0.025, 0.01, (8.0 + dx, 1.15, 4.325), segs=24, mat=chrome,
                        axis="Z"))
    # Towel folded over the rail: a soft front fall, a shorter back fall, a rounded fold.
    main.append(cushion(col, "towel_front", 0.5, 0.54, 0.011, (8.0, 1.15 - 0.285, 4.401), crown=0.0,
                        bulge=0.0015, cuts=12, wrinkle=0.006, mat=towel_m, seed=21))
    main.append(cushion(col, "towel_back", 0.5, 0.34, 0.010, (8.0, 1.15 - 0.185, 4.359), crown=0.0,
                        bulge=0.0015, cuts=10, wrinkle=0.004, mat=towel_m, seed=22))
    fold = cyl(col, "towel_fold", 0.022, 0.022, 0.5, (8.0, 1.15, 4.38), segs=20, bevel=0.004, mat=towel_m, axis="X")
    main.append(fold)
    for i in range(6):
        main.append(rbox(col, "mat_slat", 0.6, 0.02, 0.05, (7.95, 0.032, 5.48 + i * 0.075), bevel=0.004,
                         mat=oak))
    for dx in (-0.22, 0.22):
        main.append(rbox(col, "mat_rail", 0.04, 0.022, 0.43, (7.95 + dx, 0.011, 5.6675), bevel=0.003, mat=oak_z))

    for o in main:
        groups[o.name] = "main"
    for o in mirror:
        groups[o.name] = "mirror"
    return col, main + mirror, hooks, groups


def bake_and_export():
    col, parts, hooks, groups = build()
    return lib.finish("bath", parts, hooks, size=1024, orm_size=512, groups=groups)
