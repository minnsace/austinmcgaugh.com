"""Set 16 — the front door, on the living room's south wall.

Replaces v3's flat slab and ball knob: a painted four-panel entry door in a
black steel frame, brass lever and deadbolt, peephole, three butt hinges on
the west edge, a brushed-steel kick plate and an oak threshold. The door
faces into the room (-z); its face sits 7 cm proud of the wall plane z 4.2,
where v3's slab sat, so the v3 jamb positions (x -0.03 and 1.13) hold.
"""
import math

import lib
from lib import rbox, cyl, tube, material

CX = 0.55  # door centre (x)
W, H, TH = 1.0, 2.24, 0.045  # slab
ZF = 4.13  # slab front face (z); the slab runs back to z ZF + TH
HINGE_X = CX - W / 2
LOCK_X = CX + W / 2 - 0.075


def build():
    col = lib.clear_collection("set_door")
    paint = material("door_paint", "plain", "#27313a", "#252e37", rough=(0.46, 0.52), bump=0.015, scale=40)
    steel = material("door_steel", "metal", "#1c1d20", "#151618", rough=(0.45, 0.6), metal=0.85, bump=0.05)
    brass = material("door_brass", "metal", "#b08d57", "#8f7044", rough=(0.25, 0.4), metal=.51, bump=0.02)
    brushed = material("door_kick", "metal", "#9a9da2", "#7f8287", rough=(0.3, 0.45), metal=1.0, bump=0.06,
                       scale=40)
    oak = material("door_oak", "wood", "#7a5a3a", "#5e4329", rough=(0.4, 0.58), bump=0.1, grain_axis="X")
    glass = material("door_lens", "plain", "#0d1114", "#0d1114", rough=(0.05, 0.1), bump=0.0)
    parts = []
    zc = ZF + TH / 2
    parts.append(rbox(col, "slab", W, H, TH, (CX, H / 2 + 0.012, zc), bevel=0.004, mat=paint))
    # Shaker frame laid on the face: stiles, a centre mullion and three rails make four panels.
    p = 0.008  # proud of the slab face
    zf = ZF - p / 2
    for x in (HINGE_X + 0.06, CX + W / 2 - 0.06):
        parts.append(rbox(col, "stile", 0.12, H, p, (x, H / 2 + 0.012, zf), bevel=0.003, mat=paint))
    for y, h in ((H - 0.06 + 0.012, 0.12), (1.02, 0.2), (0.131, 0.238)):
        parts.append(rbox(col, "rail", W - 0.24, h, p, (CX, y, zf), bevel=0.003, mat=paint))
    # Centre mullion in two lengths, rail to rail, so no two face pieces overlap.
    for y0, y1 in ((0.25, 0.92), (1.12, H - 0.108)):
        parts.append(rbox(col, "mullion", 0.1, y1 - y0, p, (CX, (y0 + y1) / 2, zf), bevel=0.003, mat=paint))
    # Panel bead: a thin moulding inside each panel opening.
    for (x0, x1) in ((HINGE_X + 0.12, CX - 0.05), (CX + 0.05, CX + W / 2 - 0.12)):
        for (y0, y1) in ((0.25, 0.92), (1.12, H - 0.108)):
            cx, cy, w, h = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0
            for (bx, by, bw, bh) in ((cx, y0 + 0.006, w, 0.012), (cx, y1 - 0.006, w, 0.012),
                                     (x0 + 0.006, cy, 0.012, h), (x1 - 0.006, cy, 0.012, h)):
                parts.append(rbox(col, "bead", bw, bh, 0.006, (bx, by, ZF - 0.003), bevel=0.002, mat=paint))
    # Kick plate.
    parts.append(rbox(col, "kick", W - 0.08, 0.2, 0.002, (CX, 0.115, ZF - p - 0.001), bevel=0.0008, mat=brushed))
    # 3 mm shadow gap on all edges, closed behind by overlapping stops.
    bottom=.012
    head=bottom+H+.003
    reveal=W+.006
    for sign in (-1,1):
        x=CX+sign*(reveal/2+.0515)
        parts.append(rbox(col,"jamb",.103,head,.109,(x,head/2,4.148),bevel=.003,mat=steel))
        parts.append(rbox(col,"rebate",.042,H+.006,.019,(CX+sign*.5,head/2,4.186),bevel=.002,mat=steel))
    parts.append(rbox(col,"head",reveal+.206,2.379-head,.109,(CX,(head+2.379)/2,4.148),bevel=.003,mat=steel))
    parts.append(rbox(col,"stop",1.005,.045,.021,(CX,head-.003,4.186),bevel=.002,mat=steel))
    parts.append(rbox(col,"weatherseal",1.009,.025,.016,(CX,.0125,4.186),bevel=.002,mat=steel))
    parts.append(rbox(col,"threshold",reveal,.009,.095,(CX,.0045,4.142),bevel=.002,mat=oak))
    # Hinges: knuckle barrels on the west edge.
    for y in (0.25, 1.12, 2.0):
        parts.append(cyl(col, "hinge", 0.008, 0.008, 0.1, (HINGE_X - 0.002, y, ZF - 0.004), segs=12, bevel=0.001,
                         mat=brass))
        parts.append(cyl(col, "hinge_cap", 0.009, 0.009, 0.006, (HINGE_X - 0.002, y + 0.052, ZF - 0.004), segs=12,
                         bevel=0.001, mat=brass))
    # Lever set: rosette, neck and a lever pointing toward the hinge side.
    zr = ZF - p
    for y, kind in ((1.02, "lever"), (1.3, "bolt")):
        ro = cyl(col, "rosette", 0.028, 0.03, 0.01, (LOCK_X, y, zr - 0.005), segs=32, bevel=0.002, mat=brass,
                 axis="Z")
        parts.append(ro)
        if kind == "lever":
            parts.append(cyl(col, "neck", 0.009, 0.009, 0.05, (LOCK_X, y, zr - 0.035), segs=16, bevel=0.001,
                             mat=brass, axis="Z"))
            parts.append(tube(col, "lever", [(LOCK_X, y, zr - 0.06), (LOCK_X - 0.06, y - 0.002, zr - 0.063),
                                             (LOCK_X - 0.12, y - 0.006, zr - 0.055)], 0.008, mat=brass, segs=12,
                              radii=[1.0, 1.0, 0.85]))
        else:
            parts.append(rbox(col, "thumbturn", 0.012, 0.045, 0.016, (LOCK_X, y, zr - 0.018), bevel=0.004,
                              mat=brass))
    # Peephole at eye height.
    parts.append(cyl(col, "peephole", 0.012, 0.013, 0.008, (CX, 1.55, zr - 0.004), segs=24, bevel=0.002,
                     mat=brass, axis="Z"))
    parts.append(cyl(col, "peephole_lens", 0.006, 0.006, 0.002, (CX, 1.55, zr - 0.0085), segs=24, bevel=0,
                     mat=glass, axis="Z"))
    return col, parts


def bake_and_export():
    col, parts = build()
    return lib.finish("door", parts, [], size=1024, orm_size=512)
