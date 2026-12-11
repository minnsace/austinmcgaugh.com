"""Set 2 — the bed (bedroom, headboard on the solid east wall).

Walnut platform bed 2.02 (x) x 1.76 (z), centre (8.2, -0.29); upholstered
charcoal-linen headboard; mattress; a cloth-simulated navy duvet with its
top folded back; two linen pillows; a rust wool throw across the foot.
Two walnut nightstands with drawers, a ceramic lamp with a glowing linen
shade (hook `lampshade_bed`) and a book.
"""
import lib
from lib import rbox, cyl, material, flat
from soft import cushion, pillow, drape


def build():
    col = lib.clear_collection("set_bed")
    walnut = material("bed_walnut", "wood", "#4a2f1d", "#2b1a10", rough=(0.42, 0.6), bump=0.12, grain_axis="X")
    walnut_z = material("bed_walnut_z", "wood", "#4a2f1d", "#2b1a10", rough=(0.42, 0.6), bump=0.12, grain_axis="Y")
    linen = material("bed_linen", "fabric", "#3a3a40", "#2c2c31", rough=(0.86, 0.96), bump=0.4, scale=1.5)
    ticking = material("bed_ticking", "fabric", "#b8b4ac", "#9a968e", rough=(0.85, 0.95), bump=0.3)
    duvet = material("bed_duvet", "fabric", "#26324a", "#1b2436", rough=(0.82, 0.95), bump=0.35)
    pillowcase = material("bed_pillow", "fabric", "#8e9198", "#73767e", rough=(0.85, 0.95), bump=0.35)
    rust = material("bed_throw", "fabric", "#7a3a22", "#5a2817", rough=(0.88, 0.97), bump=0.5)
    brass = material("bed_brass", "metal", "#b08a4a", "#8a6a34", rough=(0.25, 0.4), metal=1.0, bump=0.05)
    ceramic = material("bed_ceramic", "ceramic", "#b07a4f", "#8f5f3a", rough=(0.12, 0.25), bump=0.02)
    paper = material("bed_book", "paper", "#2e4a6e", "#243a58", rough=(0.7, 0.85), bump=0.05)

    x0, x1 = 7.19, 9.21
    z0, z1 = -1.17, 0.59
    cz = (z0 + z1) / 2
    parts, hooks = [], []
    # Platform: side rails, foot rail, slats deck, recessed legs.
    parts.append(rbox(col, "rail_n", x1 - x0, 0.20, 0.05, ((x0 + x1) / 2, 0.20, z0 + 0.025), bevel=0.006, mat=walnut))
    parts.append(rbox(col, "rail_s", x1 - x0, 0.20, 0.05, ((x0 + x1) / 2, 0.20, z1 - 0.025), bevel=0.006, mat=walnut))
    parts.append(rbox(col, "rail_foot", 0.05, 0.20, z1 - z0, (x0 + 0.025, 0.20, cz), bevel=0.006, mat=walnut_z))
    parts.append(rbox(col, "deck", x1 - x0 - 0.08, 0.03, z1 - z0 - 0.08, ((x0 + x1) / 2, 0.27, cz), bevel=0.003, mat=walnut))
    for x in (x0 + 0.12, x1 - 0.14):
        for z in (z0 + 0.12, z1 - 0.12):
            parts.append(rbox(col, "leg", 0.07, 0.10, 0.07, (x, 0.05, z), bevel=0.004, mat=walnut))
    # Upholstered headboard with three vertical channels.
    for i in range(3):
        w = (z1 - z0 + 0.10) / 3
        zc = z0 - 0.05 + w * (i + 0.5)
        parts.append(cushion(col, f"head{i}", 0.09, 0.86, w - 0.006, (x1 + 0.0, 0.76, zc), crown=0.02,
                             bulge=0.008, cuts=6, wrinkle=0.0015, mat=linen, seed=50 + i))
    parts.append(rbox(col, "head_base", 0.06, 0.34, z1 - z0 + 0.10, (x1 + 0.0, 0.17, cz), bevel=0.01, mat=linen))
    # Mattress.
    mattress = cushion(col, "mattress", x1 - x0 - 0.10, 0.22, z1 - z0 - 0.10, ((x0 + x1) / 2 - 0.01, 0.41, cz),
                       crown=0.012, bulge=0.012, cuts=8, wrinkle=0.0015, mat=ticking, seed=60)
    parts.append(mattress)
    # Pillows against the headboard.
    pills = []
    for i, z in enumerate((cz - 0.40, cz + 0.38)):
        p = pillow(col, f"pillow{i}", 0.46, 0.66, 0.17, (x1 - 0.23, 0.74, z), rot=(0.0, 0.0, 1.2 - 0.06 * i),
                   mat=pillowcase, seed=61 + i)
        pills.append(p)
    parts += pills
    # Duvet: simulated over the mattress, stopping short of the pillows.
    rails = [p for p in parts if p.name.startswith("rail")]
    duv = drape(col, "duvet", 1.62, 2.30, ((x0 + x1) / 2 - 0.22, 0.70, cz), [mattress, *rails], frames=70,
                segs=(40, 48), thickness=0.035, mat=duvet, mass=0.35, bend=0.08, rumple=0.06, seed=3)
    lib.decimate(duv, 0.4)  # simulated sheets carry most of the triangles; smooth enough to thin
    parts.append(duv)
    # Folded-back top edge of the duvet, under the pillows' front.
    parts.append(cushion(col, "duvet_fold", 0.24, 0.045, z1 - z0 + 0.02, (x1 - 0.60, 0.575, cz), crown=0.012,
                         bulge=0.008, cuts=8, wrinkle=0.009, mat=duvet, seed=62, rot=(0.0, 0.0, 0.05)))
    # Rust throw across the foot.
    parts.append(drape(col, "throw", 0.52, 2.15, (x0 + 0.42, 0.85, cz), [mattress, duv, *rails], frames=60,
                       segs=(26, 52), thickness=0.012, mat=rust, mass=0.3, bend=0.12, rumple=0.04, seed=9))
    lib.decimate(parts[-1], 0.4)
    # Nightstands.
    for z in (-1.43, 0.85):
        x = 9.03
        parts.append(rbox(col, "ns_body", 0.42, 0.40, 0.42, (x, 0.32, z), bevel=0.006, mat=walnut_z))
        parts.append(rbox(col, "ns_drawer", 0.012, 0.15, 0.37, (x - 0.215, 0.42, z), bevel=0.003, mat=walnut_z))
        parts.append(cyl(col, "ns_knob", 0.012, 0.012, 0.02, (x - 0.232, 0.42, z), segs=16, mat=brass, axis="X"))
        for dx in (-0.17, 0.17):
            for dz in (-0.17, 0.17):
                parts.append(cyl(col, "ns_leg", 0.014, 0.011, 0.12, (x + dx, 0.06, z + dz), segs=12, mat=walnut))
    # Lamp on the south (door-side) nightstand: ceramic gourd base, brass neck.
    lx, lz = 9.05, 0.85
    parts.append(cyl(col, "lamp_foot", 0.05, 0.055, 0.02, (lx, 0.53, lz), segs=32, mat=ceramic))
    parts.append(lib.lathe(col, "lamp_body", [(0.045, 0.0), (0.075, 0.05), (0.082, 0.10), (0.07, 0.17),
                                              (0.03, 0.235), (0.018, 0.26)], (lx, 0.54, lz), segs=40, mat=ceramic))
    parts.append(cyl(col, "lamp_neck", 0.012, 0.012, 0.10, (lx, 0.79, lz), segs=16, mat=brass))
    shade = cyl(col, "lampshade_bed", 0.105, 0.15, 0.20, (lx, 0.92, lz), segs=40, bevel=0, caps=False,
                mat=flat("lampshade_bed", "#ffe2b8", rough=0.9, emit="#ffb062", emit_strength=2.2, double_sided=True))
    hooks.append(shade)
    # A book on the north nightstand.
    parts.append(rbox(col, "book", 0.16, 0.035, 0.23, (9.02, 0.540, -1.43), bevel=0.003, mat=paper, rot_y=0.2))
    return col, parts, hooks


def bake_and_export():
    col, parts, hooks = build()
    return lib.finish("bed", parts, hooks, size=1024, orm_size=512)
