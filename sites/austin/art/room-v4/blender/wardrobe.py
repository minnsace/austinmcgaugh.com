"""Set 15 — bedroom wardrobe on the north wall, (6.87, -2.1), 0.88 x 0.58 x 2.10.

Walnut-veneer carcass on a recessed plinth, two doors with a shadow gap and a
crown reveal, long brushed-steel pulls.
"""
import lib
from lib import rbox, material


def build():
    col = lib.clear_collection("set_wardrobe")
    veneer = material("wd_walnut", "wood", "#4a3322", "#36241a", rough=(0.4, 0.58), bump=0.1, grain_axis="Y")
    veneer_x = material("wd_walnut_x", "wood", "#4a3322", "#36241a", rough=(0.4, 0.58), bump=0.1, grain_axis="X")
    plinth = material("wd_plinth", "plain", "#141012", "#100d0e", rough=(0.6, 0.7), bump=0.02)
    steel = material("wd_steel", "metal", "#9aa0a6", "#868c92", rough=(0.25, 0.38), metal=1.0, bump=0.02)
    x, z = 6.87, -2.1
    W, D, H = 0.88, 0.58, 2.10
    front = z + D / 2  # -1.81
    parts = [
        rbox(col, "plinth", W - 0.06, 0.08, D - 0.08, (x, 0.04, z - 0.02), bevel=0.002, mat=plinth),
        rbox(col, "carcass", W, H - 0.08 - 0.02, D - 0.02, (x, 0.08 + (H - 0.1) / 2, z - 0.01), bevel=0.003,
             mat=veneer),
        rbox(col, "crown", W + 0.01, 0.02, D + 0.005, (x, H - 0.01, z), bevel=0.003, mat=veneer_x),
    ]
    dh = H - 0.08 - 0.03 - 0.006
    for s in (-1, 1):
        dw = W / 2 - 0.003
        parts.append(rbox(col, "door", dw, dh, 0.02, (x + s * (W / 4 + 0.0015), 0.08 + 0.003 + dh / 2, front - 0.01 + 0.004),
                          bevel=0.002, mat=veneer))
        px = x + s * 0.05
        parts.append(rbox(col, "pull", 0.014, 0.30, 0.012, (px, 1.1, front + 0.022), bevel=0.004, mat=steel))
        for dy in (-0.12, 0.12):
            parts.append(rbox(col, "pull_post", 0.01, 0.012, 0.02, (px, 1.1 + dy, front + 0.008), bevel=0.002,
                              mat=steel))
    return col, parts


def bake_and_export():
    col, parts = build()
    return lib.finish("wardrobe", parts, [], size=512, orm_size=256)
