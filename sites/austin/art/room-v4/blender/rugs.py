"""Set 12 — rugs: real thickness, rounded edges, a cotton-bound perimeter, and a
fringe on the bedroom rug's short ends. The woven pattern stays code-side: each
v3 rug plane (generated canvas pattern, walkable for click-to-walk) is lifted to
sit on top of its modeled body.
"""
import lib
from lib import rbox, material

TOP = 0.011  # the code-side pattern plane sits at TOP + 0.0005
RUGS = {  # name: (cx, cz, w (x), d (z), side colour, binding colour, fringe)
    "living": (0.45, 1.0, 3.2, 3.1, "#4a2b2e", "#2a1c1e", False),
    "kitchen": (4.9, -1.3, 2.0, 0.7, "#4f3743", "#2c2027", False),
    "hall": (5.25, 3.36, 4.4, 0.78, "#5a4236", "#30231c", False),
    "bed": (7.75, -0.29, 2.6, 1.9, "#46424f", "#27242c", True),
}


def build():
    col = lib.clear_collection("set_rugs")
    parts = []
    for name, (cx, cz, w, d, side, bind, fringe) in RUGS.items():
        pile = material(f"rug_{name}", "carpet", side, None, rough=(0.9, 1.0), bump=0.5)
        tape = material(f"rug_{name}_bind", "fabric", bind, None, rough=(0.8, 0.95), bump=0.3)
        parts.append(rbox(col, f"rug_{name}", w - 0.03, TOP - 0.002, d - 0.03, (cx, (TOP - 0.002) / 2, cz),
                          bevel=0.003, segs=2, mat=pile))
        # Binding: a rounded tape around the perimeter, flush with the top.
        for s in (-1, 1):
            parts.append(rbox(col, "bind", w, TOP, 0.022, (cx, TOP / 2, cz + s * (d / 2 - 0.011)), bevel=0.005,
                              segs=3, mat=tape))
            parts.append(rbox(col, "bind", 0.022, TOP, d - 0.04, (cx + s * (w / 2 - 0.011), TOP / 2, cz),
                              bevel=0.005, segs=3, mat=tape))
        if fringe:
            cream = material("rug_fringe", "fabric", "#d8ccb4", "#c4b79c", rough=(0.85, 0.95), bump=0.3)
            n = int(d / 0.014)
            for s in (-1, 1):
                for i in range(n):
                    z = cz - d / 2 + 0.01 + i * (d - 0.02) / (n - 1)
                    ln = 0.05 + 0.012 * ((i * 7) % 5) / 4
                    parts.append(rbox(col, "fringe", ln, 0.003, 0.004,
                                      (cx + s * (w / 2 + ln / 2 - 0.002), 0.0016, z), bevel=0.0012, segs=1,
                                      mat=cream))
    return col, parts


def bake_and_export():
    col, parts = build()
    return lib.finish("rugs", parts, [], size=1024, orm_size=256)
