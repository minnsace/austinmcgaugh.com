"""Set 11 — plants. Shaped leaves with a folded midrib, droop and a little thickness,
on real stems in lathed pots with soil.

- Living window: fiddle-leaf fig in a cream ceramic pot at (-2.32, 0.62).
- Hanging pothos over the Bible table at (-2.42, 0.0): ceramic pot on three jute
  cords, five trailing vines of heart-shaped leaves.
- Bedroom window corner: snake plant in terracotta at (10.12, -2.87).
- Bath, by the vanity: a small rubber plant in matte white at (5.58, 6.42).
- Kitchen sill: three terracotta pots of basil at x 3.82 / 3.98 / 4.12, z -2.22.
"""
import math
import random

import bmesh

import lib
from lib import T, lathe, tube, cyl, material

COUNTER = 0.92  # kitchen worktop height under the herb pots


def _shape(kind, u):
    if kind == "ovate":  # fiddle-leaf: broad above the middle
        return math.sin(math.pi * min(u, 0.999) ** 0.75) ** 0.8
    if kind == "heart":  # pothos: broad near the base, pointed tip
        return math.sin(math.pi * (0.12 + 0.88 * u) ** 1.25) ** 0.7
    if kind == "sword":  # snake plant: long, nearly parallel, sharp tip
        return min(1.0, 6 * u) * (1 - u ** 3) ** 0.6
    if kind == "basil":
        return math.sin(math.pi * u) ** 0.9
    raise ValueError(kind)


def leaf(col, name, base, az, el, L, W, mat, kind="ovate", droop=0.15, fold=0.25, twist=0.0, nu=8, nv=3,
         thick=0.0015):
    """One leaf in apartment coordinates: blade along (azimuth az, elevation el)
    from `base`, droop pulls the tip down, fold lifts the edges off the midrib."""
    f = (math.cos(el) * math.cos(az), math.sin(el), math.cos(el) * math.sin(az))
    s = (-math.sin(az), 0.0, math.cos(az))
    n = (s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0])
    ct, st = math.cos(twist), math.sin(twist)
    s, n = (tuple(ct * a + st * b for a, b in zip(s, n)), tuple(-st * a + ct * b for a, b in zip(s, n)))
    bm = bmesh.new()
    rows = []
    for i in range(nu + 1):
        u = i / nu
        hw = W / 2 * _shape(kind, u)
        row = []
        for j in range(-nv, nv + 1):
            v = j / nv
            a, sd, up = u * L, v * hw, fold * abs(v) * hw
            p = [base[k] + f[k] * a + s[k] * sd + n[k] * up for k in range(3)]
            p[1] -= droop * L * u * u
            row.append(bm.verts.new(T(*p)))
        rows.append(row)
    for i in range(nu):
        for j in range(2 * nv):
            q = (rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j])
            bm.faces.new(q if i < nu - 1 or True else q)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    ob = lib._mesh_obj(name, bm, col)
    ob.data.materials.append(mat)
    m = ob.modifiers.new("thick", "SOLIDIFY")
    m.thickness = thick
    m.offset = 0.0
    lib.shade_smooth(ob, 60)
    return ob


def pot(col, name, at, r_top, r_bot, h, mat, soil, rim=0.012):
    x, y, z = at
    prof = [(0.0, 0.0), (r_bot, 0.0), (r_bot + 0.004, 0.006), (r_top, h - rim), (r_top + 0.006, h - rim + 0.002),
            (r_top + 0.006, h), (r_top - 0.008, h), (r_top - 0.012, h - 0.045), (0.0, h - 0.045)]
    out = [lathe(col, name, prof, (x, y, z), segs=40, mat=mat, levels=0)]
    out.append(cyl(col, name + "_soil", r_top - 0.013, r_top - 0.013, 0.024, (x, y + h - 0.033, z), segs=32,
                   mat=soil))
    return out


def build():
    col = lib.clear_collection("set_plants")
    rnd = random.Random(7)
    cream = material("pl_cream", "ceramic", "#d6cebf", "#c8bfae", rough=(0.55, 0.7), bump=0.02)
    white = material("pl_white", "ceramic", "#dedad3", "#d0cbc2", rough=(0.6, 0.75), bump=0.02)
    terra = material("pl_terra", "ceramic", "#9b5d3b", "#83492c", rough=(0.8, 0.95), bump=0.15)
    soil = material("pl_soil", "carpet", "#2a1d15", "#1c130e", rough=(0.9, 1.0), bump=0.6)
    jute = material("pl_jute", "fabric", "#a88d63", "#8e7550", rough=(0.85, 0.95), bump=0.5)
    stem_m = material("pl_stem", "plain", "#4d5b32", "#3e4a28", rough=(0.5, 0.65), bump=0.0)
    bark = material("pl_bark", "plain", "#5a4a3a", "#4a3c2f", rough=(0.7, 0.85), bump=0.1)
    fig = material("pl_fig", "plain", "#3d5f2c", "#2f4d22", rough=(0.35, 0.5), bump=0.02)
    pothos = material("pl_pothos", "plain", "#4f7a34", "#6b8f3e", rough=(0.4, 0.55), bump=0.02)
    snake = material("pl_snake", "plain", "#3f5a33", "#2c4226", rough=(0.4, 0.55), bump=0.02)
    rubber = material("pl_rubber", "plain", "#29402a", "#203320", rough=(0.25, 0.4), bump=0.01)
    basil = material("pl_basil", "plain", "#4f8a3a", "#5f9a44", rough=(0.45, 0.6), bump=0.02)
    parts = []

    # ---- fiddle-leaf fig by the living-room window ----
    px, pz = -2.32, 0.62
    parts += pot(col, "fig_pot", (px, 0.0, pz), 0.14, 0.11, 0.27, cream, soil)
    trunks = [((px, 0.24, pz), (px + 0.03, 0.6, pz - 0.02), (px + 0.05, 0.95, pz + 0.01)),
              ((px - 0.02, 0.24, pz + 0.01), (px - 0.07, 0.55, pz + 0.05), (px - 0.09, 0.82, pz + 0.07))]
    for t in trunks:
        parts.append(tube(col, "fig_trunk", list(t), 0.011, mat=bark, segs=8, radii=[1.0, 0.8, 0.55]))
        (x0, y0, z0), (x1, y1, z1), (x2, y2, z2) = t
        for k in range(12):
            q = 0.2 + 0.8 * k / 11
            # point along the two-segment trunk
            if q < 0.5:
                w = q / 0.5
                b = (x0 + (x1 - x0) * w, y0 + (y1 - y0) * w, z0 + (z1 - z0) * w)
            else:
                w = (q - 0.5) / 0.5
                b = (x1 + (x2 - x1) * w, y1 + (y2 - y1) * w, z1 + (z2 - z1) * w)
            az = k * 2.4 + rnd.uniform(-0.3, 0.3)
            # keep blades off the window glass (wall at x -2.62)
            if math.cos(az) < -0.55:
                az += 1.2
            L = 0.2 + 0.06 * (1 - abs(q - 0.6)) + rnd.uniform(-0.02, 0.02)
            parts.append(leaf(col, "fig_leaf", b, az, rnd.uniform(0.25, 0.6), L, L * 0.62, fig, "ovate",
                              droop=rnd.uniform(0.15, 0.3), fold=0.3, twist=rnd.uniform(-0.25, 0.25)))

    # ---- hanging pothos over the Bible table ----
    hx, hy, hz = -2.42, 2.52, 0.0
    parts += pot(col, "hang_pot", (hx, hy, hz), 0.13, 0.09, 0.19, cream, soil)
    for k in range(3):
        a = k * 2 * math.pi / 3 + 0.3
        parts.append(tube(col, "hang_cord", [(hx + 0.131 * math.cos(a), hy + 0.184, hz + 0.131 * math.sin(a)),
                                             (hx, 3.015, hz)], 0.005, mat=jute, segs=6, smooth=False))
    for v in range(5):
        a = v * 2 * math.pi / 5 + 0.4
        pts, y = [], hy + 0.15
        rx, rz = hx + 0.125 * math.cos(a), hz + 0.125 * math.sin(a)
        pts.append((rx - 0.02 * math.cos(a), y + 0.02, rz - 0.02 * math.sin(a)))
        pts.append((rx + 0.03 * math.cos(a), y - 0.03, rz + 0.03 * math.sin(a)))
        length = 0.75 + 0.35 * ((v * 3) % 5) / 4
        n = 11
        for i in range(1, n + 1):
            t = i / n
            sway = 0.05 * math.sin(t * 5 + v)
            pts.append((rx + 0.05 * math.cos(a) + sway * -math.sin(a), y - 0.03 - length * t,
                        rz + 0.05 * math.sin(a) + sway * math.cos(a)))
        # pull the window-side vines in from the glass
        pts = [(max(p[0], -2.58), p[1], p[2]) for p in pts]
        parts.append(tube(col, "pothos_vine", pts, 0.0032, mat=stem_m, segs=6))
        for i in range(2, len(pts)):
            for side in (-1, 1):
                if (i + side) % 2 and i % 3:
                    continue
                b = pts[i]
                az = a + side * 1.3 + rnd.uniform(-0.4, 0.4)
                if math.cos(az) < -0.5:
                    az = math.pi - az
                L = 0.085 + 0.03 * (1 - i / len(pts)) + rnd.uniform(-0.012, 0.012)
                parts.append(leaf(col, "pothos_leaf", b, az, rnd.uniform(-0.3, 0.2), L, L * 0.75, pothos, "heart",
                                  droop=0.25, fold=0.2, twist=rnd.uniform(-0.5, 0.5), nu=6, nv=3))

    # ---- snake plant in the bedroom window corner ----
    sx, sz = 10.12, -2.87
    parts += pot(col, "snake_pot", (sx, 0.0, sz), 0.15, 0.12, 0.32, terra, soil)
    for k in range(13):
        a = k * 2.4
        r = 0.02 + 0.07 * ((k * 5) % 7) / 6
        b = (sx + r * math.cos(a), 0.29, sz + r * math.sin(a))
        H = 0.5 + 0.35 * ((k * 3) % 5) / 4
        parts.append(leaf(col, "snake_leaf", b, a, math.radians(78 + rnd.uniform(-6, 6)), H, 0.065, snake, "sword",
                          droop=0.0, fold=0.35, twist=rnd.uniform(-0.6, 0.6), nu=10, nv=2, thick=0.003))

    # ---- rubber plant by the vanity ----
    bx, bz = 5.58, 6.42
    parts += pot(col, "rubber_pot", (bx, 0.0, bz), 0.11, 0.085, 0.24, white, soil)
    stems = [((bx, 0.21, bz), (bx + 0.02, 0.45, bz - 0.02), (bx + 0.03, 0.64, bz - 0.01)),
             ((bx - 0.01, 0.21, bz + 0.01), (bx - 0.04, 0.38, bz + 0.03), (bx - 0.06, 0.52, bz + 0.03))]
    for t in stems:
        parts.append(tube(col, "rubber_stem", list(t), 0.008, mat=bark, segs=8, radii=[1.0, 0.8, 0.6]))
        for k in range(6):
            w = 0.3 + 0.7 * k / 5
            (x0, y0, z0), _, (x2, y2, z2) = t
            b = (x0 + (x2 - x0) * w, y0 + (y2 - y0) * w, z0 + (z2 - z0) * w)
            az = k * 2.3 + (0.0 if t is stems[0] else 1.1)
            L = 0.15 + rnd.uniform(-0.02, 0.02)
            parts.append(leaf(col, "rubber_leaf", b, az, rnd.uniform(0.1, 0.5), L, L * 0.45, rubber, "ovate",
                              droop=0.2, fold=0.15, twist=rnd.uniform(-0.3, 0.3)))

    # ---- basil on the kitchen worktop ----
    for i, x in enumerate((3.82, 3.98, 4.12)):
        parts += pot(col, "herb_pot", (x, COUNTER, -2.22), 0.05, 0.04, 0.09, terra, soil, rim=0.008)
        for k in range(11):
            a = k * 2.4 + i
            top = COUNTER + 0.07 + 0.06 * (k % 4) / 3 + 0.02
            st = [(x + 0.008 * math.cos(a), COUNTER + 0.07, -2.22 + 0.008 * math.sin(a)),
                  (x + 0.015 * math.cos(a), top, -2.22 + 0.015 * math.sin(a))]
            parts.append(tube(col, "herb_stem", st, 0.0018, mat=stem_m, segs=5, smooth=False))
            for side in (-1, 1):
                parts.append(leaf(col, "basil_leaf", st[1], a + side * 1.4, rnd.uniform(0.1, 0.5), 0.05, 0.032,
                                  basil, "basil", droop=0.25, fold=0.35, nu=5, nv=2))
    return col, parts


def bake_and_export():
    col, parts = build()
    return lib.finish("plants", parts, [], size=1024, orm_size=256)
