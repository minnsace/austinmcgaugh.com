"""Set 1 — the sofa (living room, back to the east wall, facing the glass).

Three-seat leather sofa 2.30 (z) x 0.95 (x) x 0.82 (y), centre (2.16, 0.85),
seat height 0.45. Worn cognac leather, walnut legs, a teal wool pillow and a
folded oat throw over the north arm.
"""
import math, lib
from lib import T, rbox, cyl, material
from soft import cushion, pillow


def build():
    col = lib.clear_collection("set_sofa")
    leather = material("sofa_leather", "leather", "#6e4129", "#563120", rough=(0.42, 0.6), bump=0.3, scale=2.5)
    walnut = material("sofa_walnut", "wood", "#4a2f1d", "#2d1b10", rough=(0.45, 0.6), bump=0.1, grain_axis="Y")
    wool = material("sofa_wool", "fabric", "#2f5560", "#22404a", rough=(0.85, 0.95), bump=0.35, sheen=0.6)
    throw = material("sofa_throw", "fabric", "#a4937a", "#857560", rough=(0.88, 0.97), bump=0.45, sheen=0.7)

    x0, x1 = 1.70, 2.65   # front, back
    z0, z1 = -0.30, 2.00  # north, south ends
    cz = (z0 + z1) / 2
    parts = []
    # Upholstered base and back frame.
    parts.append(rbox(col, "base", x1 - x0 - 0.06, 0.26, z1 - z0 - 0.04, ((x0 + x1) / 2 + 0.01, 0.25, cz),
                      bevel=0.035, segs=4, mat=leather))
    parts.append(rbox(col, "back", 0.20, 0.50, z1 - z0 - 0.04, (x1 - 0.11, 0.62, cz), bevel=0.07, segs=5, mat=leather))
    # Rolled arms.
    for z in (z0 + 0.085, z1 - 0.085):
        parts.append(cushion(col, "arm", 0.93, 0.56, 0.17, ((x0 + x1) / 2 + 0.01, 0.40, z), crown=0.035,
                             bulge=0.01, cuts=6, levels=1, wrinkle=0.002, mat=leather, seed=int(z * 10) + 5))
    # Seat cushions: three, slightly sat-in.
    inner0, inner1 = z0 + 0.175, z1 - 0.175
    seat_len = (inner1 - inner0) / 3
    for i in range(3):
        zc = inner0 + seat_len * (i + 0.5)
        parts.append(cushion(col, f"seat{i}", 0.70, 0.15, seat_len - 0.012, (x0 + 0.38, 0.455, zc),
                             crown=0.018, bulge=0.012, sag=0.012 + 0.004 * i, cuts=7, levels=1,
                             wrinkle=0.0035, mat=leather, seed=11 + i))
        # Back cushions lean back about 12 degrees.
        parts.append(cushion(col, f"backc{i}", 0.19, 0.40, seat_len - 0.02, (x1 - 0.31, 0.74, zc),
                             crown=0.03, bulge=0.015, cuts=6, levels=1, wrinkle=0.003, mat=leather,
                             rot=(0.0, 0.0, -0.16), seed=21 + i))
    # Legs: tapered walnut.
    for x in (x0 + 0.08, x1 - 0.08):
        for z in (z0 + 0.08, z1 - 0.08):
            parts.append(cyl(col, "leg", 0.016, 0.022, 0.12, (x, 0.06, z), segs=16, mat=walnut))
    # The pillow face is local XY. Turn its thickness towards the seat,
    # then lean the crown onto the back, keeping its edge inside the arm.
    from mathutils import Matrix
    pad = pillow(col, "pillow", .394, .382, .155, (2.126,.716,1.575), mat=wool, seed=31)
    pad.rotation_euler=(Matrix.Rotation(.245,3,'Y') @ Matrix.Rotation(math.pi/2,3,'Z') @
                        Matrix.Rotation(math.pi/2-.084,3,'X')).to_euler()
    parts.append(pad)
    # Three folds on the north seat. Rounded spines join alternating edges.
    edge = material("selvedge","fabric","#674731","#79583b",rough=(.83,.96),bump=.18)
    for i in range(3):
        h=.551+i*.029
        parts.append(cushion(col,"fold",.386-.006*i,.032,.455-.006*i,
            (1.982+i*.004,h,.18+i*.005),crown=.004,bulge=.004,cuts=6,levels=1,
            wrinkle=.002,mat=throw,seed=47+i))
        if i<2:
            parts.append(cyl(col,"turn",.029,.029,.373,(1.984,h+.014,.392 if not i else -.029),
                             segs=20,bevel=.009,mat=throw,axis="X"))
    for z in [.321,.340]:
        parts.append(lib.tube(col,"hem",[(1.807,.623,z),(1.88,.628,z),(1.99,.629,z),
                            (2.12,.627,z),(2.17,.621,z)],.003,edge,segs=6))
    return col, parts


def bake_and_export():
    col, parts = build()
    print("tris before join:", lib.tri_count(parts))
    ob = lib.join(parts, "sofa")
    lib.unwrap(ob, margin=0.006)
    lib.bake_set(ob, "sofa", size=1024, orm_size=512, sheen=0.0)
    print("tris:", lib.tri_count([ob]))
    return lib.export_glb([ob], "sofa.glb")
