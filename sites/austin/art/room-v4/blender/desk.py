"""Set 3 — desk and gaming setup (living room back wall, under the cross).

Oak desk 1.70 x 0.72, top at 0.77, on a black steel frame, centre (-0.95, -2.0);
felt desk mat; main 27" monitor (-1.0, 1.13, -2.22) and portrait side monitor
(-0.47, 1.11, -2.18) whose canvas screens stay code-side (the screen planes sit
just in front of these bezels); keyboard with keycaps and an underglow strip
(hook `kb_glow`); mouse; two speakers; headset on a stand; architect lamp
(bulb hook `lampshade_desk`); PC tower on the floor at (-0.29, -2.05) with a
glass side panel (hook `pc_glass`) and a lit interior (hook `pc_glow`); a
gaming chair tucked in at (-0.51, -1.24).
"""
import math

import lib
from lib import rbox, cyl, material, flat
from soft import cushion


def build():
    col = lib.clear_collection("set_desk")
    oak = material("desk_oak", "wood", "#94613c", "#55321d", rough=(0.55, 0.73), bump=0.12, grain_axis="X")
    steel = material("desk_steel", "metal", "#1c1d21", "#141518", rough=(0.38, 0.55), metal=0.85, bump=0.05)
    plastic = material("desk_plastic", "plastic", "#1e2026", "#16181d", rough=(0.42, 0.58), bump=0.04)
    alu = material("desk_alu", "metal", "#5a5d63", "#474a50", rough=(0.3, 0.42), metal=1.0, bump=0.03)
    keycap = material("desk_keycap", "plastic", "#2c3038", "#24272e", rough=(0.5, 0.62), bump=0.02)
    keycap_alt = material("desk_keycap_alt", "plastic", "#6d6a62", "#5c5952", rough=(0.5, 0.62), bump=0.02)
    felt = material("desk_felt", "carpet", "#212633", "#181c26", rough=(0.9, 0.98), bump=0.3)
    mesh = material("desk_mesh", "fabric", "#1a1b1f", "#121316", rough=(0.8, 0.92), bump=0.4)
    leather = material("desk_pu", "leather", "#202126", "#17181c", rough=(0.4, 0.55), bump=0.2, scale=3.0)
    cloth = material("desk_cloth", "fabric", "#26282d", "#1c1e22", rough=(0.85, 0.95), bump=0.35)
    pcb = material("desk_pcb", "plastic", "#0f1a14", "#0b130f", rough=(0.45, 0.6), bump=0.05)
    parts, hooks = [], []

    # ---- Desk ----
    dx, dz = -0.95, -2.0
    parts.append(rbox(col, "top", 1.70, 0.035, 0.72, (dx, 0.7525, dz), bevel=0.004, mat=oak))
    for sx in (-0.78, 0.78):
        x = dx + sx
        parts.append(rbox(col, "leg", 0.05, 0.70, 0.05, (x, 0.385, dz - 0.25), bevel=0.003, mat=steel))
        parts.append(rbox(col, "leg", 0.05, 0.70, 0.05, (x, 0.385, dz + 0.25), bevel=0.003, mat=steel))
        parts.append(rbox(col, "foot", 0.05, 0.03, 0.62, (x, 0.015, dz), bevel=0.003, mat=steel))
        parts.append(rbox(col, "upper", 0.04, 0.04, 0.60, (x, 0.715, dz), bevel=0.003, mat=steel))
    parts.append(rbox(col, "apron", 1.52, 0.05, 0.03, (dx, 0.71, dz - 0.27), bevel=0.003, mat=steel))
    parts.append(rbox(col, "mat", 0.835, 0.004, 0.38, (dx - 0.05, 0.772, -1.856), bevel=0.0015, mat=felt))

    # ---- Main monitor: thin bezel, tapered back, stand ----
    mx, my, mz = -1.0, 1.13, -2.22
    parts.append(rbox(col, "mon_bezel", 0.615, 0.359, 0.022, (mx, my, mz), bevel=0.004, mat=plastic))
    parts.append(rbox(col, "mon_back", 0.46, 0.27, 0.05, (mx, my - 0.02, mz - 0.03), bevel=0.02, mat=plastic))
    parts.append(rbox(col, "mon_neck", 0.06, 0.30, 0.025, (mx, 0.93, mz - 0.07), bevel=0.006, mat=alu))
    parts.append(rbox(col, "mon_base", 0.26, 0.012, 0.17, (mx, 0.776, mz - 0.03), bevel=0.004, mat=alu))
    # ---- Side monitor, portrait ----
    sx_, sy, sz = -0.47, 1.11, -2.18
    parts.append(rbox(col, "side_bezel", 0.319, 0.55, 0.022, (sx_, sy, sz + 0.006), bevel=0.004, mat=plastic))
    parts.append(rbox(col, "side_back", 0.22, 0.30, 0.04, (sx_, sy, sz - 0.022), bevel=0.015, mat=plastic))
    parts.append(rbox(col, "side_neck", 0.05, 0.27, 0.025, (sx_, 0.905, sz - 0.06), bevel=0.006, mat=alu))
    parts.append(rbox(col, "side_base", 0.20, 0.012, 0.15, (sx_, 0.776, sz - 0.05), bevel=0.004, mat=alu))

    # ---- Keyboard: case, plate, 5 rows of keycaps ----
    kx, kz = -1.015, -1.839
    parts.append(rbox(col, "kb_case", .327,.015,.125, (kx,.782,kz),bevel=.003,mat=alu))
    pitch=.01905
    layout=[[1]*16, [1]*13+[2,1], [1.5]+[1]*12+[1.5,1], [1.75]+[1]*11+[2.25,1], [2.25]+[1]*10+[1.75,1,1], [1.25]*3+[6.25]+[1]*6]
    for r,row in enumerate(layout):
        x=kx-pitch*8
        for i,units in enumerate(row):
            w=pitch*units
            mat=keycap_alt if (i==0 or i==len(row)-1 or (r==0 and 4<=i<8)) else keycap
            parts.append(rbox(col,"key",w-.0019,.009,.017,(x+w/2,.7935,kz+(r-2.5)*pitch),bevel=.0015,segs=1,mat=mat))
            x+=w
    glow=flat("kb_glow","#151920",rough=.5,emit="#6899ad",emit_strength=1.1)
    hooks.append(rbox(col,"kb_glow",.312,.0016,.003,(kx,.779,kz+.063),bevel=0,mat=glow))
    def cable(pts,r=.003,mat=plastic):
        parts.append(lib.tube(col,"loom",pts,r,mat=mat,segs=6))
    # Cable tree from keyboard to display hub, monitors to tower and its power strip.
    cable([(-1.1,.783,-1.9),(-1.13,.780,-1.978),(-1.24,.778,-2.009),(-1.24,.780,-2.15),(-1.08,.833,-2.295),(-1.06,.975,-2.26)],.0026)
    for x,z in [(-1.02,-2.265),(-.47,-2.21)]:
        cable([(x,1.00,z),(x-.035,.851,z-.038),(x-.02,.79,-2.362),(x+.03,.69,-2.375),(-.545,.645,-2.365),(-.31,.58,-2.331),(-.29,.36,-2.28)],.004)
    parts.append(rbox(col,"tray",1.21,.05,.045,(-.97,.625,-2.365),bevel=.004,mat=steel))
    cable([(-1.62,.787,-2.175),(-1.59,.774,-2.304),(-1.537,.765,-2.37),(-1.509,.629,-2.365)])
    # Glazed mug and coffee on a cork round.
    ceramic=material('desk_celadon','plastic','#618883','#496666',rough=(.21,.31),bump=.008)
    parts.append(cyl(col,"coaster",.063,.064,.006,(-.425,.773,-1.882),segs=32,mat=oak))
    parts.append(lib.lathe(col,"mug",[(.029,0),(.036,.004),(.039,.012),(.042,.089),(.041,.095),(.037,.095),(.036,.088),(.033,.012)],(-.425,.776,-1.882),segs=36,mat=ceramic,levels=0))
    parts.append(cyl(col,"drink",.036,.036,.002,(-.425,.857,-1.882),segs=36,mat=leather))
    cable([(-.389,.853,-1.882),(-.359,.852,-1.882),(-.354,.826,-1.882),(-.367,.802,-1.882),(-.391,.796,-1.882)],.0057,ceramic)
    # Mouse: a lathed shell squashed to an egg.
    mouse = lib.lathe(col, "mouse", [(0.012, 0.0), (0.03, 0.004), (0.032, 0.014), (0.022, 0.03), (0.002, 0.036)],
                      (-0.708, 0.774, -1.865), segs=24, mat=plastic)
    mouse.scale = (0.95, 1.9, 1.0)
    parts.append(mouse)
    parts.append(cyl(col,'scroll',.006,.006,.007,(-.708,.806,-1.886),segs=12,axis='X',mat=alu))
    cable([(-.708,.806,-1.89),(-.709,.802,-1.905),(-.708,.792,-1.916)],.0009,steel)

    # ---- Speakers ----
    for x in (-1.704, -0.192):
        parts.append(rbox(col, "spk", 0.10, 0.17, 0.12, (x, 0.855, -2.22), bevel=0.006, mat=plastic))
        parts.append(cyl(col, "spk_woofer", 0.032, 0.032, 0.006, (x, 0.84, -2.159), segs=24, mat=cloth, axis="Z"))
        parts.append(cyl(col, "spk_tweet", 0.012, 0.012, 0.006, (x, 0.905, -2.159), segs=16, mat=alu, axis="Z"))

    # ---- Headset on a stand ----
    hx, hz = -1.42, -2.142
    cable([(hx+.085*math.cos(i*math.pi/16),1.003+.105*math.sin(i*math.pi/16),hz) for i in range(17)],.0085,leather)
    parts.append(cyl(col, "hs_base", 0.05, 0.055, 0.012, (hx, 0.776, hz), segs=24, mat=alu))
    parts.append(cyl(col, "hs_post", 0.008, 0.008, 0.26, (hx, 0.90, hz), segs=12, mat=alu))
    parts.append(cyl(col, "hs_top", 0.012, 0.012, 0.16, (hx, 1.04, hz), segs=12, mat=leather, axis="X"))
    for side in (-1, 1):
        parts.append(cushion(col, "hs_cup", 0.035, 0.085, 0.07, (hx + side * 0.085, 0.96, hz), crown=0.004,
                             bulge=0.006, cuts=4, wrinkle=0, mat=leather, seed=70 + side))
        parts.append(rbox(col, "hs_yoke", 0.006, 0.08, 0.012, (hx + side * 0.075, 1.0, hz), bevel=0.002, mat=alu))

    # ---- Task lamp: weighted base, upright stem, elbow, arm, down-facing head ----
    lx, lz = -1.62, -2.12
    parts.append(cyl(col, "lamp_base", 0.075, 0.08, 0.022, (lx, 0.783, lz), segs=40, mat=steel))
    parts.append(cyl(col, "lamp_stem", 0.009, 0.009, 0.40, (lx, 0.994, lz), segs=16, mat=steel))
    parts.append(lib.lathe(col, "lamp_elbow", [(0.001, -0.016), (0.016, -0.012), (0.017, 0.0), (0.016, 0.012),
                                               (0.001, 0.016)], (lx, 1.20, lz), segs=20, mat=steel, levels=0))
    ex, ez = 0.19, 0.11  # arm reaches toward the keyboard
    arm_len = (ex * ex + ez * ez) ** 0.5
    arm = cyl(col, "lamp_arm", 0.008, 0.008, arm_len, (lx + ex / 2, 1.20, lz + ez / 2), segs=16, mat=steel, axis="X")
    arm.rotation_euler[2] = -math.atan2(ez, ex)  # three +z is blender -y
    parts.append(arm)
    hx_, hz_ = lx + ex, lz + ez
    parts.append(lib.lathe(col, "lamp_head", [(0.050, 0.0), (0.052, 0.004), (0.050, 0.05), (0.03, 0.075),
                                              (0.012, 0.085)], (hx_, 1.12, hz_), segs=40, mat=steel, levels=0,
                           caps=False))
    parts.append(cyl(col, "lamp_neck", 0.007, 0.007, 0.035, (hx_, 1.20 - 0.0, hz_), segs=12, mat=steel))
    bulb = flat("lampshade_desk", "#fff1d8", rough=0.6, emit="#ffc07a", emit_strength=2.0)
    hooks.append(cyl(col, "lampshade_desk", 0.046, 0.046, 0.003, (hx_, 1.124, hz_), segs=32, bevel=0, mat=bulb))

    # ---- PC tower: case, glass side, lit interior ----
    px, pz = -0.29, -2.05
    W, H, D = 0.23, 0.50, 0.46
    parts.append(rbox(col, "pc_top", W, 0.012, D, (px, H + 0.03, pz), bevel=0.003, mat=steel))
    parts.append(rbox(col, "pc_bottom", W, 0.03, D, (px, 0.045, pz), bevel=0.003, mat=steel))
    parts.append(rbox(col, "pc_back_side", 0.01, H, D, (px - W / 2, H / 2 + 0.03, pz), bevel=0.002, mat=steel))
    parts.append(rbox(col, "pc_front", W, H, 0.02, (px, H / 2 + 0.03, pz + D / 2), bevel=0.004, mat=mesh))
    parts.append(rbox(col, "pc_rear", W, H, 0.01, (px, H / 2 + 0.03, pz - D / 2), bevel=0.002, mat=steel))
    for x in (-0.09, 0.09):
        for z in (-0.17, 0.17):
            parts.append(cyl(col, "pc_foot", 0.014, 0.014, 0.03, (px + x, 0.015, pz + z), segs=12, mat=plastic))
    # Interior (seen through the glass on the +x side).
    parts.append(rbox(col, "pc_mobo", 0.004, H - 0.08, D - 0.10, (px - W / 2 + 0.02, H / 2 + 0.03, pz - 0.02),
                      bevel=0, mat=pcb))
    parts.append(rbox(col, "pc_gpu", 0.05, 0.12, 0.30, (px - 0.02, 0.24, pz + 0.02), bevel=0.004, mat=steel))
    parts.append(rbox(col, "pc_cooler", 0.07, 0.12, 0.08, (px - 0.04, 0.40, pz - 0.05), bevel=0.004, mat=alu))
    parts.append(rbox(col, "pc_psu", W - 0.03, 0.08, D - 0.06, (px, 0.085, pz), bevel=0.003, mat=steel))
    # RAM sticks beside the cooler.
    for i in range(4):
        parts.append(rbox(col, "pc_ram", 0.035, 0.03, 0.006, (px - 0.07, 0.43, pz + 0.03 + i * 0.012), bevel=0.001,
                          mat=steel))
    # Emissive: ARGB rings on the front panel, the AIO pump cap and RAM tops facing
    # the glass, and an LED strip down the inside front edge.
    lit = flat("pc_glow", "#0a1418", rough=0.4, emit="#6fd9e6", emit_strength=2.2)
    for y in (0.17, 0.30, 0.43):
        ring = lib.lathe(col, "pc_glow", [(0.052, 0.0), (0.056, 0.0), (0.056, 0.003), (0.052, 0.003)],
                         (px, y, pz + D / 2 + 0.0115), segs=32, mat=lit, levels=0, closed=True)
        ring.rotation_euler = (math.pi / 2, 0, 0)
        hooks.append(ring)
    pump = lib.lathe(col, "pc_glow", [(0.027, 0.0), (0.032, 0.0), (0.032, 0.004), (0.027, 0.004)],
                     (px - 0.004, 0.40, pz - 0.05), segs=32, mat=lit, levels=0, closed=True)
    pump.rotation_euler = (0, math.pi / 2, 0)
    hooks.append(pump)
    for i in range(4):
        hooks.append(rbox(col, "pc_glow", 0.03, 0.004, 0.005, (px - 0.07, 0.447, pz + 0.03 + i * 0.012), bevel=0,
                          mat=lit))
    hooks.append(rbox(col, "pc_glow", 0.004, H - 0.06, 0.006, (px + 0.09, H / 2 + 0.03, pz + D / 2 - 0.035), bevel=0,
                      mat=lit))
    hooks.append(rbox(col, "pc_glow", 0.004, 0.008, 0.28, (px + 0.006, 0.30, pz + 0.02), bevel=0, mat=lit))
    glass = flat("pc_glass", "#0c1318", rough=0.05, metal=0.0, alpha=0.28)
    hooks.append(rbox(col, "pc_glass", 0.004, H - 0.01, D - 0.01, (px + W / 2 - 0.002, H / 2 + 0.03, pz),
                      bevel=0, mat=glass))

    # ---- Ergonomic mesh chair, pushed back and turned out toward the room ----
    cx, cz = -0.51, -1.24
    chair = []
    chair.append(cyl(col, "ch_hub", 0.03, 0.035, 0.06, (cx, 0.10, cz), segs=16, mat=steel))
    for i in range(5):
        a = i * 2 * math.pi / 5 + 0.3
        chair.append(rbox(col, "ch_spoke", 0.29, 0.028, 0.04, (cx + 0.145 * math.cos(a), 0.08, cz + 0.145 * math.sin(a)),
                          bevel=0.008, mat=alu, rot_y=-a))
        chair.append(lib.lathe(col, "ch_caster", [(0.001, 0.0), (0.024, 0.006), (0.026, 0.025), (0.018, 0.045),
                                                  (0.001, 0.05)], (cx + 0.29 * math.cos(a), 0.0, cz + 0.29 * math.sin(a)),
                               segs=16, mat=plastic))
    chair.append(cyl(col, "ch_lift", 0.022, 0.022, 0.30, (cx, 0.27, cz), segs=16, mat=steel))
    chair.append(rbox(col, "ch_mech", 0.20, 0.05, 0.22, (cx, 0.42, cz), bevel=0.01, mat=steel))
    chair.append(cushion(col, "ch_seat", 0.48, 0.07, 0.46, (cx, 0.48, cz), crown=0.015, bulge=0.01,
                         cuts=6, wrinkle=0.0015, mat=cloth, seed=80))
    for side in (-1, 1):
        chair.append(rbox(col, "ch_arm_post", 0.03, 0.20, 0.04, (cx + side * 0.255, 0.56, cz + 0.06), bevel=0.008,
                          mat=plastic))
        chair.append(cushion(col, "ch_arm_pad", 0.065, 0.028, 0.23, (cx + side * 0.255, 0.675, cz + 0.02),
                             crown=0.004, bulge=0.004, cuts=4, wrinkle=0, mat=plastic, seed=83 + side))
        chair.append(rbox(col, "ch_spine", 0.03, 0.62, 0.03, (cx + side * 0.21, 0.80, cz + 0.255), bevel=0.01,
                          mat=plastic))
    chair.append(rbox(col, "ch_spine_c", 0.05, 0.28, 0.03, (cx, 0.58, cz + 0.27), bevel=0.012, mat=plastic))
    back = cushion(col, "ch_back", 0.44, 0.56, 0.025, (cx, 0.82, cz + 0.245), crown=0.0, bulge=0.004, cuts=7,
                   wrinkle=0.0008, mat=mesh, seed=85, rot=(-0.1, 0.0, 0.0))
    chair.append(back)
    chair.append(cushion(col, "ch_lumbar", 0.36, 0.08, 0.03, (cx, 0.70, cz + 0.225), crown=0.006, bulge=0.006,
                         cuts=4, wrinkle=0, mat=plastic, seed=89))
    lib.rotate_about(chair, cx, cz, 0.55)
    parts += chair
    # Combine repeated emissive trim under one material and one draw.
    rings=[o for o in hooks if o.name.startswith("pc_glow")]
    hooks=[o for o in hooks if o not in rings]+[lib.join(rings,'pc_glow')]
    return col, parts, hooks


def bake_and_export():
    col, parts, hooks = build()
    return lib.finish("desk", parts, hooks, size=1024, orm_size=512)
