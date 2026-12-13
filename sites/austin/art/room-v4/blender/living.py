"""Set 14 — living-room smalls.

Reading armchair (leather club chair, rolled arms, buttoned back, walnut legs)
at (-2.0, -1.3) turned 0.6; walnut pedestal side table with a cup; the Bible
(leather boards, gilt page edges, rounded spine, red ribbon) on the table;
oak-and-steel coffee table with a lower shelf of books, a magazine, a
notebook, a mug and a remote; a pair of hex dumbbells by the hall doorway.

Split meshes: living_chair -> chair group (hotspot "chair"), living_bible ->
bible group (hotspot "bible"), living_main for the rest.
"""
import math

import bpy

import lib
from lib import rbox, cyl, lathe, tube, material
from soft import cushion


def build():
    col = lib.clear_collection("set_living")
    leather = material("lv_leather", "leather", "#6a3b24", "#4f2a19", rough=(0.4, 0.62), bump=0.25, scale=2.5)
    walnut = material("lv_walnut", "wood", "#5e4128", "#47301d", rough=(0.42, 0.6), bump=0.1, grain_axis="Y")
    walnut_x = material("lv_walnut_x", "wood", "#5e4128", "#47301d", rough=(0.42, 0.6), bump=0.1, grain_axis="X")
    oak = material("lv_oak", "wood", "#8f6f4c", "#715438", rough=(0.4, 0.6), bump=0.1, grain_axis="Z")
    steel = material("lv_steel", "metal", "#1d2026", "#15181d", rough=(0.35, 0.5), metal=0.85, bump=0.04)
    brass = material("lv_brass", "metal", "#b08a48", "#8f6e36", rough=(0.25, 0.4), metal=1.0, bump=0.02)
    bible_lth = material("lv_bible", "leather", "#5e2620", "#471b17", rough=(0.45, 0.6), bump=0.2, scale=6)
    gilt = material("lv_gilt", "metal", "#c9a55a", "#a8853f", rough=(0.3, 0.45), metal=0.7, bump=0.05, scale=200)
    ribbon = material("lv_ribbon", "fabric", "#b03030", "#8f2424", rough=(0.5, 0.7), bump=0.1)
    paper = material("lv_paper", "paper", "#e6dcc6", "#d2c6ab", rough=(0.8, 0.92), bump=0.1)
    ceramic = material("lv_mug", "ceramic", "#d8cbb1", "#c6b89c", rough=(0.25, 0.4), bump=0.01)
    cup = material("lv_cup", "ceramic", "#b8b0a4", "#a39b8f", rough=(0.25, 0.4), bump=0.01)
    coffee = lib.flat("lv_coffee", "#28120b", rough=0.15)
    mag = material("lv_magazine", "paper", "#c3ac84", "#a98f68", rough=(0.4, 0.6), bump=0.02, scale=20)
    note = material("lv_notebook", "leather", "#344f5b", "#273d47", rough=(0.5, 0.7), bump=0.15, scale=8)
    remote = material("lv_remote", "plastic", "#1a1c21", "#14161a", rough=(0.4, 0.55), bump=0.02)
    iron = material("lv_iron", "metal", "#2c2e33", "#232529", rough=(0.5, 0.7), metal=0.6, bump=0.1)
    chrome = material("lv_chrome", "metal", "#b9bdc1", "#a3a8ad", rough=(0.2, 0.35), metal=1.0, bump=0.2,
                      scale=1.0)
    cloths = [material(f"lv_book_{i}", "fabric", c, None, rough=(0.65, 0.85), bump=0.25)
              for i, c in enumerate(["#7a3b2e", "#2e4a6e", "#51683c", "#8a6d3b", "#5e3a5e"])]
    groups = {}
    chair, bible, main = [], [], []

    # ------------------------------------------------------- armchair (local, facing +z)
    cx, cz, yaw = -2.0, -.863, 1.065
    def L(x, y, z):
        return (cx + x, y, cz + z)
    for (x, z) in ((-0.28, -0.24), (0.28, -0.24), (-0.28, 0.24), (0.28, 0.24)):
        chair.append(lathe(col, "ch_leg", [(0.0, 0.0), (0.018, 0.0), (0.024, 0.12), (0.026, 0.14), (0.0, 0.14)],
                           L(x, 0.0, z), segs=16, mat=walnut, levels=0))
        chair.append(cyl(col, "ch_ferrule", 0.019, 0.019, 0.018, L(x, 0.009, z), segs=16, mat=brass))
    chair.append(cushion(col, "ch_base", 0.76, 0.22, 0.70, L(0, 0.25, 0.0), crown=0.0, bulge=0.012, cuts=6,
                         wrinkle=0.0015, mat=leather, seed=31))
    chair.append(cushion(col, "ch_seat", 0.54, 0.11, 0.54, L(0, 0.41, 0.06), crown=0.022, bulge=0.016, cuts=8,
                         wrinkle=0.003, mat=leather, seed=32))
    for s in (-1, 1):
        chair.append(cushion(col, "ch_arm", 0.12, 0.26, 0.66, L(s * 0.32, 0.47, 0.02), crown=0.0, bulge=0.012,
                             cuts=6, wrinkle=0.002, mat=leather, seed=33 + s))
        chair.append(cyl(col, "ch_roll", 0.068, 0.068, 0.66, L(s * 0.335, 0.6, 0.02), segs=24, bevel=0.02,
                         mat=leather, axis="Z"))
    back = cushion(col, "ch_back", 0.76, 0.54, 0.16, L(0, 0.65, -0.28), crown=0.0, bulge=0.02, cuts=8,
                   wrinkle=0.002, mat=leather, seed=35, rot=(-0.12, 0.0, 0.0))
    chair.append(back)
    # Buttons tufting the back (on its front face, following the tilt).
    for i, bx in enumerate((-0.2, 0.0, 0.2)):
        for by in (0.56, 0.76):
            dz = (by - 0.65) * math.tan(0.12)
            chair.append(lathe(col, "ch_button", [(0.0, 0.0), (0.011, 0.0), (0.012, 0.005), (0.0, 0.008)],
                               L(bx, by, -0.198 - dz), segs=12, mat=leather, levels=0))
            chair[-1].rotation_euler[0] = math.pi / 2 - 0.12
    lib.rotate_about(chair, cx, cz, yaw)

    # ------------------------------------------------------- side table and cup
    tx, tz = -2.32, -.032
    main.append(cyl(col, "st_top", .234, .234, 0.035, (tx, 0.56, tz), segs=56, bevel=0.006, mat=walnut_x))
    main.append(lathe(col, "st_column", [(0.0, 0.0), (0.04, 0.0), (0.03, 0.06), (0.026, 0.3), (0.032, 0.48),
                                         (0.05, 0.54), (0.0, 0.54)], (tx, 0.0, tz), segs=24, mat=walnut, levels=0))
    main.append(cyl(col, "st_foot", 0.16, 0.18, 0.025, (tx, 0.0125, tz), segs=48, bevel=0.006, mat=walnut_x))
    main.append(lathe(col, "st_cup", [(0.0, 0.0), (0.03, 0.0), (0.035, 0.065), (0.031, 0.067), (0.027, 0.006),
                                      (0.0, 0.006)], (-2.16, 0.578, -.118), segs=28, mat=cup, levels=1, caps=False))
    main.append(cyl(col, "st_tea", 0.03, 0.03, 0.002, (-2.16, 0.628, -.118), segs=24, bevel=0, mat=coffee))

    # ------------------------------------------------------- the Bible (local, then turned 0.4)
    bx, by, bz, byaw = -2.363, 0.578, -.018, 0.4
    def B(x, y, z):
        return (bx + x, by + y, bz + z)
    for y in (0.002, 0.043):
        bible.append(rbox(col, "bb_board", 0.17, 0.004, 0.24, B(0, y, 0), bevel=0.0015, segs=2, mat=bible_lth))
    bible.append(rbox(col, "bb_pages", 0.16, 0.037, 0.23, B(0.004, 0.0225, 0), bevel=0.001, segs=1, mat=gilt))
    sp = cyl(col, "bb_spine", 0.0235, 0.0235, 0.24, B(-0.084, 0.0225, 0), segs=16, bevel=0.001, mat=bible_lth,
             axis="Z")
    sp.scale = (0.45, 1.0, 1.0)
    bible.append(sp)
    bible.append(tube(col, "bb_ribbon", [B(0.0, 0.041, 0.10), B(0.0, 0.041, 0.118), B(0.004, 0.03, 0.128),
                                         B(0.008, 0.012, 0.13)], 0.0022, mat=ribbon, segs=6, smooth=True))
    bible[-1].scale = (1.0, 1.0, 1.0)
    lib.rotate_about(bible, bx, bz, byaw)

    # ------------------------------------------------------- coffee table and clutter
    start = len(main)
    ctx, ctz = 0.72, 1.4
    main.append(rbox(col, "ct_top", 0.98, 0.055, 1.03, (ctx, 0.42, ctz), bevel=0.008, segs=3, mat=oak))
    for x in (0.30, 1.13):
        for z in (0.97, 1.83):
            main.append(rbox(col, "ct_leg", 0.035, 0.40, 0.035, (x, 0.2, z), bevel=0.004, mat=steel))
    for z in (0.97, 1.83):
        main.append(rbox(col, "ct_rail", 0.83, 0.025, 0.025, (ctx, 0.095, z), bevel=0.003, mat=steel))
    main.append(rbox(col, "ct_shelf", 0.80, 0.022, 0.84, (ctx, 0.12, ctz), bevel=0.005, mat=oak))
    import random
    rnd = random.Random(4)
    y = 0.131
    for i in range(5):
        h = rnd.uniform(0.028, 0.042)
        bk_parts = [rbox(col, "cb_pages", 0.28, h - 0.006, 0.20, (0.68, y + h / 2, 1.35), bevel=0.001, segs=1,
                         mat=paper)]
        for s in (-1, 1):
            bk_parts.append(rbox(col, "cb_board", 0.29, 0.003, 0.21, (0.68, y + h / 2 + s * (h / 2 - 0.0015), 1.35),
                                 bevel=0.001, segs=1, mat=cloths[i]))
        bk_parts.append(rbox(col, "cb_spine", 0.29, h, 0.004, (0.68, y + h / 2, 1.35 + 0.105), bevel=0.0015,
                             segs=2, mat=cloths[i]))
        lib.rotate_about(bk_parts, 0.68, 1.35, i * 0.13 - 0.25)
        main += bk_parts
        y += h
    top = 0.4475
    mg = rbox(col, "magazine", 0.32, 0.008, 0.24, (0.85, top + 0.004, 1.63), bevel=0.001, segs=1, mat=mag)
    main.append(mg)
    lib.rotate_about([mg], 0.85, 1.63, 0.25)
    main.append(rbox(col, "notebook", 0.26, 0.018, 0.18, (0.47, top + 0.009, 1.3), bevel=0.003, mat=note))
    main.append(rbox(col, "nb_band", 0.008, 0.019, 0.181, (0.56, top + 0.0095, 1.3), bevel=0.0, mat=remote))
    main.append(lathe(col, "mug", [(0.0, 0.0), (0.04, 0.0), (0.045, 0.01), (0.046, 0.09), (0.042, 0.092),
                                   (0.04, 0.012), (0.0, 0.012)], (0.92, top, 1.12), segs=40, mat=ceramic, levels=0,
                      caps=False))
    main.append(cyl(col, "mug_coffee", 0.04, 0.04, 0.002, (0.92, top + 0.075, 1.12), segs=32, bevel=0, mat=coffee))
    main.append(tube(col, "mug_handle", [(0.962, top + 0.075, 1.12), (0.99, top + 0.07, 1.12),
                                         (1.0, top + 0.045, 1.12), (0.99, top + 0.02, 1.12),
                                         (0.963, top + 0.016, 1.12)], 0.007, mat=ceramic, segs=12))
    rm = rbox(col, "remote", 0.05, 0.016, 0.19, (0.48, top + 0.008, 1.68), bevel=0.006, segs=3, mat=remote)
    main.append(rm)
    for j in range(4):
        main.append(cyl(col, "remote_key", 0.006, 0.006, 0.003, (0.48, top + 0.0165, 1.62 + j * 0.03), segs=10,
                        bevel=0, mat=steel))
    lib.rotate_about(main[-5:], 0.48, 1.68, -0.2)

    # Set the entire vignette on the sofa centreline, Blender +Y is room -Z.
    for obj in main[start:]:
        obj.location.y += ctz - .85
    # ------------------------------------------------------- dumbbells
    for dz in (-0.12, 0.12):
        z = 2.38 + dz
        main.append(cyl(col, "db_handle", 0.016, 0.016, 0.13, (2.42, 0.05, z), segs=16, mat=chrome, axis="X"))
        for hx in (2.325, 2.515):
            hexh = cyl(col, "db_head", 0.05, 0.05, 0.06, (hx, 0.05, z), segs=6, bevel=0.006, mat=iron, axis="X")
            hexh.rotation_mode = "ZYX"  # spin about its own axis first, then lay it along x
            hexh.rotation_euler = (0, math.pi / 2, math.pi / 6)
            main.append(hexh)

    for o in chair:
        groups[o.name] = "chair"
    for o in bible:
        groups[o.name] = "bible"
    for o in main:
        groups[o.name] = "main"
    return col, chair + bible + main, groups


def bake_and_export():
    col, parts, groups = build()
    return lib.finish("living", parts, [], size=1024, orm_size=512, groups=groups)
