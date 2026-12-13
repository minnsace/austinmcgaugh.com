"""Set 13 — frames: black-ash mouldings for the six project posters and the hall and
bedroom prints. The art stays code-side as generated canvas textures; each frame
sits around its art plane (posters 0.58 x 0.78 at z -2.36; hall print 0.50 x 0.66
at x 7.768; bedroom print 0.84 x 0.54 at x 10.318). No cover glass: the room has no
environment reflections for it to show, so it would add draw calls and nothing else.
"""
import lib
from lib import rbox, material

POSTERS = [(x, y) for y in (2.02, 1.08) for x in (0.5, 1.3, 2.1)]


def frame(col, mats, c, art_w, art_h, face, wall, art):
    """Moulding around an art plane. face '+z' (on a north wall at z=wall) or '-x'
    (on an east wall at x=wall); `art` is the art plane's depth coordinate."""
    ash_h, ash_v, back = mats
    b, lip = 0.04, 0.012
    depth = abs(art - wall) + lip
    out = []
    cx, cy = c
    if face == "+z":
        zc = wall + depth / 2
        out.append(rbox(col, "fr_back", art_w, art_h, 0.006, (cx, cy, wall + 0.003), bevel=0.001, mat=back))
        for s in (-1, 1):
            out.append(rbox(col, "fr_h", art_w + 2 * b, b, depth, (cx, cy + s * (art_h + b) / 2, zc), bevel=0.004,
                            mat=ash_h))
            out.append(rbox(col, "fr_v", b, art_h, depth, (cx + s * (art_w + b) / 2, cy, zc), bevel=0.004,
                            mat=ash_v))
    else:
        xc = wall - depth / 2
        out.append(rbox(col, "fr_back", 0.006, art_h, art_w, (wall - 0.003, cy, cx), bevel=0.001, mat=back))
        for s in (-1, 1):
            out.append(rbox(col, "fr_h", depth, b, art_w + 2 * b, (xc, cy + s * (art_h + b) / 2, cx), bevel=0.004,
                            mat=ash_h))
            out.append(rbox(col, "fr_v", depth, art_h, b, (xc, cy, cx + s * (art_w + b) / 2), bevel=0.004,
                            mat=ash_v))
    return out


def build():
    col = lib.clear_collection("set_frames")
    ash_h = material("fr_ash_h", "wood", "#211d1a", "#151210", rough=(0.45, 0.6), bump=0.08, grain_axis="X")
    ash_v = material("fr_ash_v", "wood", "#211d1a", "#151210", rough=(0.45, 0.6), bump=0.08, grain_axis="Y")
    ash_z = material("fr_ash_z", "wood", "#211d1a", "#151210", rough=(0.45, 0.6), bump=0.08, grain_axis="Z")
    back = material("fr_back", "plain", "#141210", "#100e0c", rough=(0.8, 0.9), bump=0.0)
    parts = []
    for (x, y) in POSTERS:
        parts += frame(col, (ash_h, ash_v, back), (x, y), 0.58, 0.78, "+z", -2.40, -2.36)
    parts += frame(col, (ash_z, ash_v, back), (3.36, 1.55), 0.50, 0.66, "-x", 7.80, 7.768)
    parts += frame(col, (ash_z, ash_v, back), (-0.64, 1.72), 0.84, 0.54, "-x", 10.35, 10.318)
    return col, parts


def bake_and_export():
    col, parts = build()
    return lib.finish("frames", parts, [], size=512, orm_size=256)
