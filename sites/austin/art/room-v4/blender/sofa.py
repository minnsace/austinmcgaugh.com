"""Set 1 — the sofa (living room, back to the east wall, facing the glass).

Three-seat leather sofa 2.30 (z) x 0.95 (x) x 0.82 (y), centre (2.16, 0.85),
seat height 0.45. Worn cognac leather, walnut legs, a teal wool pillow and a
folded oat throw over the north arm.
"""
import lib
from lib import T, rbox, cyl, material
from soft import cushion, pillow, drape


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
                             rot=(0.0, 0.0, -0.21), seed=21 + i))
    # Legs: tapered walnut.
    for x in (x0 + 0.08, x1 - 0.08):
        for z in (z0 + 0.08, z1 - 0.08):
            parts.append(cyl(col, "leg", 0.016, 0.022, 0.12, (x, 0.06, z), segs=16, mat=walnut))
    # Teal wool pillow, leaning into the south arm and the back cushion.
    parts.append(pillow(col, "pillow", 0.44, 0.44, 0.15, (x1 - 0.40, 0.78, z1 - 0.40),
                        rot=(0.0, 0.3, 1.22), mat=wool, seed=31))
    # Oat wool throw, cloth-simulated over the north arm.
    arm_n = next(p for p in parts if p.name.startswith("arm"))
    colliders = [arm_n] + [p for p in parts if p.name.startswith(("seat0", "base", "backc0", "back"))]
    parts.append(drape(col, "throw", 0.62, 1.15, (x0 + 0.45, 0.86, z0 + 0.22), colliders, frames=60,
                       thickness=0.012, mat=throw, mass=0.3, bend=0.35))
    return col, parts


def bake_and_export():
    col, parts = build()
    print("tris before join:", lib.tri_count(parts))
    ob = lib.join(parts, "sofa")
    lib.unwrap(ob, margin=0.006)
    lib.bake_set(ob, "sofa", size=1024, orm_size=512, sheen=0.0)
    print("tris:", lib.tri_count([ob]))
    return lib.export_glb([ob], "sofa.glb")
