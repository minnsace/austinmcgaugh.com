"""Set 10 — lamps.

Living-room floor lamp at (1.70, 2.35): weighted base, slim stem, linen drum
shade (hook `lampshade_floor`) with a bulb inside. Kept upright rather than
the manifest's arc so the shade stays on the v3 practical light at
(1.70, 1.65, 2.35), one of the room's eight capped lights.
Three Edison pendants in the lounge: ceiling rose, cloth cord, brass cap,
wire cage, ST64 bulb (hook `bulb_glow`). Two kitchen pendants over the
breakfast counter: black steel shade with a white interior, globe bulb.
"""
import math

import lib
from lib import cyl, lathe, tube, material, flat

LOUNGE_PENDANTS = [(-0.7, 1.7, 0.5), (0.15, 2.45, 0.75), (1.0, 0.5, 0.38)]
KITCHEN_PENDANTS = [(3.97, 0.61), (4.53, 0.61)]
CEIL = 3.3


def build():
    col = lib.clear_collection("set_lamps")
    black = material("lp_black", "metal", "#1b1d21", "#141619", rough=(0.35, 0.5), metal=0.8, bump=0.03)
    brass = material("lp_brass", "metal", "#b08a48", "#8f6e36", rough=(0.25, 0.4), metal=1.0, bump=0.02)
    cord = material("lp_cord", "fabric", "#2a2420", "#1f1a17", rough=(0.8, 0.95), bump=0.5)
    white = material("lp_white", "plain", "#e9e4da", "#ddd7cc", rough=(0.5, 0.6), bump=0.0)
    shade_m = flat("lampshade_floor", "#ffd49a", rough=0.8, emit="#ffae4f", emit_strength=2.3)
    bulb_m = flat("bulb_glow", "#ffd49a", rough=0.3, emit="#ffae4f", emit_strength=2.6)
    parts, hooks = [], []

    # ---- floor lamp ----
    fx, fz = 1.70, 2.35
    parts.append(lathe(col, "fl_base", [(0.0, 0.0), (0.17, 0.0), (0.175, 0.008), (0.17, 0.026), (0.05, 0.034),
                                        (0.0, 0.034)], (fx, 0.0, fz), segs=48, mat=black, levels=0))
    parts.append(cyl(col, "fl_stem", 0.011, 0.011, 1.56, (fx, 0.034 + 0.78, fz), segs=16, mat=brass))
    parts.append(cyl(col, "fl_socket", 0.02, 0.02, 0.06, (fx, 1.63, fz), segs=20, mat=black))
    for a in range(3):
        t = a * 2 * math.pi / 3
        parts.append(tube(col, "fl_spider", [(fx, 1.70, fz), (fx + 0.2 * math.cos(t), 1.84, fz + 0.2 * math.sin(t))],
                          0.003, mat=brass, segs=6, smooth=False))
    hooks.append(lathe(col, "lampshade_floor", [(0.222, 0.0), (0.228, 0.0), (0.204, 0.30), (0.198, 0.30)],
                       (fx, 1.545, fz), segs=56, mat=shade_m, levels=0, closed=True))
    hooks.append(lathe(col, "bulb_glow", [(0.0, 0.0), (0.03, 0.02), (0.032, 0.05), (0.016, 0.085), (0.012, 0.1)],
                       (fx, 1.57, fz), segs=24, mat=bulb_m, levels=1))

    # ---- lounge Edison pendants ----
    for (x, z, drop) in LOUNGE_PENDANTS:
        parts.append(lathe(col, "pd_rose", [(0.0, 0.0), (0.04, 0.0), (0.038, 0.012), (0.0, 0.014)],
                           (x, CEIL - 0.014, z), segs=28, mat=black, levels=0))
        cap_top = CEIL - drop
        parts.append(tube(col, "pd_cord", [(x, CEIL - 0.01, z), (x, cap_top + 0.01, z)], 0.0045, mat=cord, segs=8,
                          smooth=False))
        parts.append(lathe(col, "pd_cap", [(0.0, -0.06), (0.019, -0.06), (0.021, -0.05), (0.021, -0.012),
                                           (0.012, 0.0), (0.0, 0.0)], (x, cap_top, z), segs=24, mat=brass, levels=0))
        bb = cap_top - 0.06 - 0.13  # bulb bottom
        hooks.append(lathe(col, "bulb_glow", [(0.0, 0.0), (0.02, 0.006), (0.032, 0.03), (0.032, 0.07),
                                             (0.017, 0.11), (0.013, 0.13)], (x, bb, z), segs=28, mat=bulb_m,
                           levels=1))
        for k in range(6):
            t = k * math.pi / 3
            c, s = math.cos(t), math.sin(t)
            parts.append(tube(col, "pd_cage", [(x + 0.021 * c, cap_top - 0.055, z + 0.021 * s),
                                               (x + 0.046 * c, bb + 0.09, z + 0.046 * s),
                                               (x + 0.044 * c, bb + 0.03, z + 0.044 * s),
                                               (x + 0.012 * c, bb - 0.012, z + 0.012 * s)], 0.0012, mat=brass,
                              segs=5))
        ring = [(x + 0.046 * math.cos(t), bb + 0.07, z + 0.046 * math.sin(t))
                for t in [i * 2 * math.pi / 24 for i in range(25)]]
        parts.append(tube(col, "pd_cage_ring", ring, 0.0013, mat=brass, segs=5, smooth=False))

    # ---- kitchen pendants ----
    for (x, z) in KITCHEN_PENDANTS:
        parts.append(lathe(col, "kp_rose", [(0.0, 0.0), (0.045, 0.0), (0.043, 0.014), (0.0, 0.016)],
                           (x, CEIL - 0.016, z), segs=28, mat=black, levels=0))
        parts.append(tube(col, "kp_cord", [(x, CEIL - 0.01, z), (x, 2.14, z)], 0.0045, mat=cord, segs=8,
                          smooth=False))
        parts.append(lathe(col, "kp_shade", [(0.165, 0.0), (0.17, 0.003), (0.12, 0.09), (0.05, 0.17), (0.03, 0.2),
                                             (0.028, 0.21), (0.0, 0.212)], (x, 1.92, z), segs=48, mat=black,
                           levels=1, caps=False))
        parts.append(lathe(col, "kp_inner", [(0.0, 0.205), (0.026, 0.2), (0.046, 0.168), (0.116, 0.088),
                                             (0.162, 0.002)], (x, 1.92, z), segs=48, mat=white, levels=1,
                           caps=False))
        parts.append(cyl(col, "kp_socket", 0.018, 0.018, 0.04, (x, 2.09, z), segs=16, mat=black))
        hooks.append(lathe(col, "bulb_glow", [(0.0, 0.0), (0.04, 0.012), (0.055, 0.05), (0.04, 0.09),
                                             (0.015, 0.11), (0.0, 0.11)], (x, 1.96, z), segs=28, mat=bulb_m,
                           levels=1))
    return col, parts, hooks


def bake_and_export():
    col, parts, hooks = build()
    return lib.finish("lamps", parts, hooks, size=512, orm_size=256)
