"""Set 5 — Mia's cat tree (living room, window wall), centre (-2.32, 3.29).

Weighted carpeted base, sisal-wound posts, an enclosed cubby whose round
entrance faces the room, two platforms, and a braced tray with a fleece rim
around the fitted cardboard lounge, so Mia (set 6) curls at eye level. A pom-pom toy
hangs from the middle platform.
"""
import math

import lib
from lib import rbox, cyl, lathe, tube, material

CX, CZ = -2.32, 3.29
PERCH_TOP = 1.598


def build():
    col = lib.clear_collection("set_cattree")
    carpet = material("ct_carpet", "carpet", "#56535b", "#47454c", rough=(0.88, 0.98), bump=0.5)
    sisal = material("ct_sisal", "sisal", "#c9ab7a", "#a88a5c", rough=(0.8, 0.95), bump=0.9)
    fleece = material("ct_fleece", "fur", "#dcd0b8", "#c9bca2", rough=(0.85, 0.95), bump=0.35,
                      sheen=0.5)
    dark = material("ct_dark", "carpet", "#1c1b1f", "#151418", rough=(0.9, 1.0), bump=0.3)
    pom = material("ct_pom", "fur", "#c4553a", "#a8432c", rough=(0.85, 0.95), bump=0.5)
    parts = []

    def at(x, y, z):
        return (CX + x, y, CZ + z)

    parts.append(rbox(col, "base", 0.66, 0.05, 0.66, at(0, 0.025, 0), bevel=0.012, segs=3, mat=carpet))
    # Posts (sisal from base to each platform).
    parts.append(cyl(col, "post_main", 0.055, 0.055, 1.43, at(-0.12, 0.05 + 0.715, -0.04), segs=24, mat=sisal))
    parts.append(cyl(col, "post_low", 0.045, 0.045, 0.49, at(0.15, 0.05 + 0.245, 0.17), segs=20, mat=sisal))
    parts.append(cyl(col, "post_mid", 0.04, 0.04, 0.58, at(0.05, 0.39 + 0.29, -0.16), segs=20, mat=sisal))
    # Post caps (carpet collars where posts meet boards).
    for (x, z, r, y) in ((-0.12, -0.04, 0.065, 0.06), (0.15, 0.17, 0.055, 0.06), (0.05, -0.16, 0.05, 0.40)):
        parts.append(cyl(col, "collar", r, r, 0.02, at(x, y, z), segs=24, mat=carpet))
    # Enclosed cubby with a round entrance facing +x (the room), hollow inside.
    cub = rbox(col, "cubby", 0.42, 0.34, 0.38, at(0.08, 0.05 + 0.17, -0.12), bevel=0.02, segs=3, mat=carpet)
    inner = rbox(col, "cut_cubby", 0.36, 0.28, 0.32, at(0.08, 0.05 + 0.17, -0.12), bevel=0.015, segs=2)
    door = cyl(col, "cut_door", 0.095, 0.095, 0.2, at(0.28, 0.22, -0.12), segs=40, bevel=0, axis="X")
    for c in (inner, door):
        m = cub.modifiers.new("cut_" + c.name, "BOOLEAN")
        m.operation, m.object, m.solver = "DIFFERENCE", c, "EXACT"
        c.data.materials.append(carpet)
        c.hide_render = True
        c.display_type = "WIRE"
    # Move the bevel after the booleans so the doorway edge is soft.
    bv = cub.modifiers["bevel"]
    w_ = bv.width
    cub.modifiers.remove(bv)
    nb = cub.modifiers.new("bevel", "BEVEL")
    nb.width, nb.segments, nb.limit_method = min(w_, 0.012), 3, "ANGLE"
    parts.append(cub)
    parts.append(cyl(col, "cubby_floor_pad", 0.15, 0.15, 0.012, at(0.08, 0.087, -0.12), segs=32, mat=fleece))
    # Platforms.
    parts.append(rbox(col, "plat_low", 0.42, 0.035, 0.38, at(0.1, 0.56, 0.16), bevel=0.01, mat=carpet))
    parts.append(rbox(col, "plat_mid", 0.40, 0.035, 0.40, at(-0.06, 0.98, -0.12), bevel=0.01, mat=carpet))
    # Socket over the sisal upright, two braces under the front corners.
    parts.append(cyl(col,'socket',.072,.065,.074,at(-.12,1.505,-.04),segs=32,bevel=.006,mat=dark))
    for s in [-1,1]:
        parts.append(tube(col,'strut',[at(-.12,1.26,-.04),at(.138,1.548,s*.213)],.024,mat=carpet,segs=14))
    parts.append(cyl(col,'join',.069,.069,.067,at(-.12,1.278,-.04),segs=24,bevel=.006,mat=dark))
    parts.append(rbox(col,'tray',.536,.059,.674,at(-.05,PERCH_TOP-.0295,0),.021,4,carpet))
    # Padded rails enclose the replaceable, flush corrugation insert.
    for s in [-1,1]:
        parts.append(rbox(col,'end',.51,.089,.064,at(-.05,1.633,s*.303),.031,5,fleece))
        parts.append(rbox(col,'rim',.066,.087,.572,at(-.05+s*.229,1.632,0),.031,5,fleece))
    # Pom-pom toy on a cord from the middle platform's front edge.
    parts.append(tube(col, "toy_cord", [at(0.12, 0.962, 0.06), at(0.125, 0.86, 0.065), at(0.13, 0.76, 0.07)],
                      0.0018, mat=dark, segs=6))
    pp = lathe(col, "toy_pom", [(0.0, 0.0), (0.022, 0.006), (0.03, 0.03), (0.022, 0.054), (0.0, 0.06)],
               at(0.13, 0.70, 0.07), segs=24, mat=pom, levels=1)
    parts.append(pp)
    return col, parts


def bake_and_export():
    col, parts = build()
    return lib.finish("cattree", parts, [], size=1024, orm_size=512, sheen=0.3)
