"""Set 8 — walnut bookshelf on the living-room window wall, centre (-2.42, 1.35).

Open shelf 0.94 (z) x 0.28 x 1.80 high with a thin back, five boards; about
forty books of varied height, thickness, depth and colour, spines to the room
(+x), with gilt bands or paper labels on some, leaning ends and horizontal
stacks; a ceramic vase, a small photo frame, and two linen storage bins on top.
"""
import math
import random

import lib
from lib import rbox, cyl, lathe, material

X_BACK, X_FRONT = -2.55, -2.27
Z0, Z1 = 0.88, 1.82
BOARDS = [0.06, 0.49, 0.93, 1.37]
TOP = 1.785
T = 0.025


def build(seed=11):
    rnd = random.Random(seed)
    col = lib.clear_collection("set_bookshelf")
    walnut = material("bs_walnut", "wood", "#5e4128", "#47301d", rough=(0.42, 0.6), bump=0.1, grain_axis="Z")
    walnut_v = material("bs_walnut_v", "wood", "#5e4128", "#47301d", rough=(0.42, 0.6), bump=0.1, grain_axis="Y")
    paper = material("bs_paper", "paper", "#e6dcc6", "#d2c6ab", rough=(0.8, 0.92), bump=0.15)
    gilt = material("bs_gilt", "metal", "#b8913f", "#9a7630", rough=(0.3, 0.45), metal=1.0, bump=0.05)
    label = material("bs_label", "paper", "#efe7d4", "#ddd2b8", rough=(0.75, 0.9), bump=0.05)
    cloths = [material(f"bs_cloth_{i}", "fabric", c, None, rough=(0.65, 0.85), bump=0.25)
              for i, c in enumerate(["#7a3b2e", "#2e4a6e", "#51683c", "#8a6d3b", "#5e3a5e", "#74522f",
                                     "#d8cfbd", "#22252b", "#2f4d3f", "#6c6a66", "#9a4b2a", "#3b3f63"])]
    ceramic = material("bs_vase", "ceramic", "#c9b79c", "#a8957a", rough=(0.25, 0.4), bump=0.02)
    linen = material("bs_linen", "fabric", "#8c8170", "#7d7262", rough=(0.82, 0.92), bump=0.12, scale=3.0)
    binding = material("bs_binding", "fabric", "#3b342c", "#2f2923", rough=(0.7, 0.85), bump=0.1, scale=3.0)
    tab = material("bs_tab", "leather", "#5a3a24", "#452c1b", rough=(0.4, 0.6), bump=0.15, scale=3.0)
    frame = material("bs_frame", "plastic", "#1d1d20", "#151517", rough=(0.4, 0.55), bump=0.02)
    photo = material("bs_photo", "plain", "#8c7a68", "#5b6a75", rough=(0.3, 0.4), bump=0.0, scale=40)
    parts = []
    D = X_FRONT - X_BACK
    XC = (X_BACK + X_FRONT) / 2
    ZC = (Z0 + Z1) / 2
    # Carcass.
    for z in (Z0 + T / 2, Z1 - T / 2):
        parts.append(rbox(col, "side", D, 1.80, T, (XC, 0.90, z), bevel=0.003, mat=walnut_v))
    parts.append(rbox(col, "back", 0.01, 1.78, Z1 - Z0 - 2 * T, (X_BACK + 0.005, 0.90, ZC), bevel=0.001,
                      mat=walnut_v))
    for y in BOARDS:
        parts.append(rbox(col, "board", D - 0.01, T, Z1 - Z0 - 2 * T, (XC, y, ZC), bevel=0.003, mat=walnut))
    parts.append(rbox(col, "top", D, T, Z1 - Z0, (XC, TOP + T / 2, ZC), bevel=0.003, mat=walnut))
    parts.append(rbox(col, "kick", 0.02, 0.05, Z1 - Z0 - 2 * T, (X_FRONT - 0.03, 0.025, ZC), bevel=0.002,
                      mat=walnut))

    def book(z, w, h, d, y0, lean=0.0, flat=False, x_front=X_FRONT - 0.02):
        """A book: page block, two boards and a rounded spine facing +x. z is the centre
        along the shelf, w its thickness (along z), h height, d depth (along x)."""
        cl = rnd.choice(cloths)
        objs = []
        xc = x_front - d / 2
        objs.append(rbox(col, "pages", d - 0.006, h - 0.006, w - 0.004, (xc - 0.002, h / 2, 0), bevel=0.001,
                         segs=1, mat=paper))
        for s in (-1, 1):
            objs.append(rbox(col, "board", d, h, 0.0025, (xc, h / 2, s * (w / 2 - 0.00125)), bevel=0.0008,
                             segs=1, mat=cl))
        sp = cyl(col, "spine", w / 2, w / 2, h, (x_front - 0.002, h / 2, 0), segs=8, bevel=0.0008, mat=cl)
        sp.scale = (0.35, 1.0, 1.0)
        objs.append(sp)
        r = rnd.random()
        if r < 0.3:
            for yy in (0.12, 0.85):
                objs.append(rbox(col, "band", 0.0016, 0.004, w * 0.8, (x_front + 0.0002, h * yy, 0), bevel=0,
                                 mat=gilt))
        elif r < 0.55 and w > 0.022:
            objs.append(rbox(col, "label", 0.0012, min(0.05, h * 0.2), w * 0.6,
                             (x_front + 0.0004, h * 0.62, 0), bevel=0, mat=label))
        # Place: pivot at the bottom-back edge for leans, or lay flat.
        for o in objs:
            o.location.x -= 0  # keep blender coords
        import bpy
        from mathutils import Matrix
        bpy.context.view_layer.update()
        if flat:
            # lie on its side: rotate about the shelf's x axis (three x), spine still facing +x
            R = Matrix.Rotation(math.pi / 2, 4, "X")
            M = Matrix.Translation(lib.T(0, y0 + w / 2, z)) @ R
        else:
            # Positive lean tips the top toward +z, about the bottom edge on that side.
            piv = lib.T(0, 0, (w / 2) * (1 if lean > 0 else -1))
            R = Matrix.Rotation(lean, 4, "X")
            M = Matrix.Translation(lib.T(0, y0, z)) @ Matrix.Translation(piv) @ R @ Matrix.Translation(-piv)
        for o in objs:
            o.matrix_world = M @ o.matrix_world
        return objs

    # Fill each compartment.
    plan = {0: "row+stack", 1: "row+vase", 2: "row+frame", 3: "row+stack"}
    for ci, y in enumerate(BOARDS):
        base = y + T / 2
        clear_h = (BOARDS[ci + 1] if ci + 1 < len(BOARDS) else TOP) - T / 2 - base
        z = Z0 + T + 0.01
        zend = Z1 - T - 0.01
        kind = plan[ci]
        reserve = 0.2
        dirn = 1 if ci % 2 == 0 else -1  # rows grow from the low-z end on even shelves
        start = z if dirn == 1 else zend
        limit = (zend - reserve - 0.12) if dirn == 1 else (z + reserve + 0.12)
        zz = start
        while True:
            w = rnd.uniform(0.018, 0.048)
            h = min(clear_h - 0.03, rnd.uniform(0.19, 0.31))
            d = rnd.uniform(0.14, 0.21)
            nxt = zz + dirn * w
            if (nxt - limit) * dirn > 0:
                break
            parts += book(zz + dirn * w / 2, w, h, d, base)
            zz = nxt + dirn * rnd.uniform(0.0, 0.003)
        # A book leaning back against the end of the row.
        w = rnd.uniform(0.022, 0.035)
        h = min(clear_h - 0.04, rnd.uniform(0.2, 0.27))
        lean = 0.3
        reach = h * math.sin(lean)
        zl = zz + dirn * (reach + w / 2 - 0.004)
        parts += book(zl, w, h, rnd.uniform(0.15, 0.2), base, lean=-dirn * lean)
        # The reserved end.
        rz = (zend - reserve / 2) if dirn == 1 else (z + reserve / 2)
        if "stack" in kind:
            yy = base
            for _ in range(rnd.choice((3, 4))):
                w = rnd.uniform(0.025, 0.045)
                parts += book(rz + rnd.uniform(-0.01, 0.01), w, rnd.uniform(0.15, 0.2), rnd.uniform(0.18, 0.22), yy,
                              flat=True)
                yy += w
        elif "vase" in kind:
            parts.append(lathe(col, "vase", [(0.0, 0.0), (0.045, 0.0), (0.055, 0.05), (0.05, 0.12), (0.03, 0.17),
                                             (0.026, 0.2), (0.03, 0.21), (0.026, 0.212), (0.022, 0.2), (0.0, 0.03)],
                               (X_FRONT - 0.12, base, rz), segs=40, mat=ceramic, levels=1, caps=False))
        elif "frame" in kind:
            fr = rbox(col, "frame", 0.012, 0.2, 0.15, (X_FRONT - 0.15, base + 0.1, rz), bevel=0.002, mat=frame)
            ph = rbox(col, "photo", 0.002, 0.15, 0.10, (X_FRONT - 0.143, base + 0.1, rz), bevel=0, mat=photo)
            for o in (fr, ph):
                o.rotation_euler[1] = 0.0
            import bpy
            from mathutils import Matrix
            bpy.context.view_layer.update()
            piv = lib.T(X_FRONT - 0.15, base, rz)
            R = Matrix.Rotation(0.2, 4, "Y")  # lean back against the books
            for o in (fr, ph):
                o.matrix_world = Matrix.Translation(piv) @ R @ Matrix.Translation(-piv) @ o.matrix_world
            parts += [fr, ph]
    # Two linen storage bins on top: soft sides, a bound top edge, a leather pull.
    for i, z in enumerate((1.05, 1.42)):
        y0 = TOP + T
        parts.append(rbox(col, "bin", 0.24, 0.16, 0.30, (XC + 0.005, y0 + 0.08, z), bevel=0.012, segs=3,
                          mat=linen))
        parts.append(rbox(col, "bin_rim", 0.246, 0.016, 0.306, (XC + 0.005, y0 + 0.152, z), bevel=0.006, segs=2,
                          mat=binding))
        parts.append(rbox(col, "bin_tab", 0.008, 0.028, 0.07, (XC + 0.005 + 0.122, y0 + 0.118, z), bevel=0.003,
                          segs=2, mat=tab))
    return col, parts


def bake_and_export():
    col, parts = build()
    return lib.finish("bookshelf", parts, [], size=1024, orm_size=512)
