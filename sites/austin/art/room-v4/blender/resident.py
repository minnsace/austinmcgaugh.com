"""Mia in her tree-top lounge. Coordinates local, +Z faces the visitor.
Run with the room-v4 MCP bench. Exports use the existing lib/glb writer.
"""
import math, random, bpy, bmesh
from mathutils import Vector
import lib
from lib import flat, T, tube, rbox, cyl, join

def oval(col, name, pos, axes, mat, n=24, turn=0):
    bm=bmesh.new()
    bmesh.ops.create_uvsphere(bm,u_segments=n,v_segments=n//2,radius=1)
    for v in bm.verts:
        x,y,z=v.co
        v.co.x=x*axes[0]
        v.co.y=y*axes[2]
        v.co.z=z*axes[1]
    ob=lib._mesh_obj(name,bm,col)
    ob.location=T(*pos)
    ob.rotation_euler[1]=turn
    ob.data.materials.append(mat)
    for face in ob.data.polygons: face.use_smooth=True
    return ob

def coat(mat):
    # Fine, low-contrast shorthair grain. UVs are projected cylindrically.
    rng=random.Random(714)
    tex=bpy.data.images.get('Smoke') or bpy.data.images.new('Smoke',512,512)
    a=[0.0]*(512*512*4)
    streak=[0.0]*512
    for y in range(512):
        for x in range(512):
            streak[x]=.78*streak[x]+rng.uniform(-.058,.058)
            v=.33+streak[x]+.013*math.cos(x*.14+math.sin(y*.06))
            i=4*(y*512+x)
            a[i:i+4]=[v*.94,v*.985,v*1.06,1]
    tex.pixels.foreach_set(a)
    tex.pack()
    nt=mat.node_tree
    for node in list(nt.nodes):
        if node.type=='TEX_IMAGE': nt.nodes.remove(node)
    node=nt.nodes.new('ShaderNodeTexImage')
    node.image=tex
    bs=lib._principled(mat)
    nt.links.new(node.outputs[0],bs.inputs['Base Color'])
    bs.inputs['Sheen Weight'].default_value=.25

def skin(ob):
    me=ob.data
    layer=me.uv_layers.new(name='Coat')
    for i,l in enumerate(me.loops):
        x,y,z=me.vertices[l.vertex_index].co
        layer.data[i].uv=(math.atan2(x,z)/math.pi*2, y*6+z*2)
    for f in me.polygons: f.use_smooth=True
    return ob

def fuse(parts,name,size):
    ob=join(parts,name)
    bpy.context.view_layer.objects.active=ob
    ob.data.remesh_voxel_size=size
    bpy.ops.object.voxel_remesh()
    sm=ob.modifiers.new('soft coat','SMOOTH')
    sm.iterations=5
    sm.factor=.75
    lib.apply_all(ob)
    return skin(ob)

def face_coat(ob):
    # A projected fur map, in mm from the skull pivot. Carry the same
    # shorthair colour across the join from the whisker pads to the cheeks.
    mat=flat("blue_face","#5a5e68",.9)
    im=bpy.data.images.get("Cheeks") or bpy.data.images.new("Cheeks",512,512)
    pixels=[0.0]*1048576
    rng=random.Random(501)
    streak=[0.0]*512
    for j in range(512):
        y=(j-256)*.32
        for i in range(512):
            x=abs(i-256)*.32
            def g(a,b,w,h):
                return math.exp(-((x-a)/w)**2-((y-b)/h)**2)
            u=(i+int(.13*y*math.sin(.023*i)))%512
            streak[u]=.75*streak[u]+rng.uniform(-.061,.061)
            level=.33+streak[u]+.067*g(9,-35,25,17)
            level-=.099*g(29,4,19,12)+.039*g(0,-8,9,18)
            level+=.036*g(32,17,17,6)-.034*g(3+.16*y,39,3.7,18)
            level-=.031*g(13+.29*y,38,4,17)
            k=4*(j*512+i)
            pixels[k:k+4]=[level*.955,level*.989,level*1.046,1]
    im.pixels.foreach_set(pixels)
    im.pack()
    nt=mat.node_tree
    for node in list(nt.nodes):
        if node.type=='TEX_IMAGE':nt.nodes.remove(node)
    node=nt.nodes.new('ShaderNodeTexImage')
    node.image=im
    bs=lib._principled(mat)
    nt.links.new(node.outputs[0],bs.inputs['Base Color'])
    bs.inputs['Sheen Weight'].default_value=.25
    ob.data.materials[0]=mat
    uv=ob.data.uv_layers.active
    for i,l in enumerate(ob.data.loops):
        x,_,z=ob.data.vertices[l.vertex_index].co
        uv.data[i].uv=(.5+x/.16384,.5+z/.16384)

def build():
    sc=lib.work_scene('Resident')
    col=lib.clear_collection('MiaResident')
    fur=flat('blue_smoke','#666974',.91)
    coat(fur)
    down=flat('blue_down','#565962',.91)
    shadow=flat('earvelvet','#493c47',.95)
    dark=flat('kohl','#211e27',.78)
    nose=flat('slate','#3c3138',.5)
    iris=flat('chartreuse','#909754',.27,emit='#879040',emit_strength=.21)
    pupil=flat('pupil','#090c11',.18)
    glint=flat('catchlight','#fcfff2',.17,emit='#fcfff2',emit_strength=.97)
    white=flat('guardhair','#848383',.85)
    def o(p,a,m=fur,n=28,r=0): return oval(col,'form',p,a,m,n,r)
    def line(ps,r,m): return tube(col,'line',ps,r,mat=m,segs=8,radii=[1]*(len(ps)-1)+[.22])
    body=fuse([o((0,.096,-.02),(.116,.093,.168)),o((-.015,.101,-.09),(.116,.1,.118)),o((.022,.092,.064),(.10,.09,.094)),o((.034,.096,.094),(.087,.077,.08))],'Torso',.0042)
    neck=o((.026,.101,.086),(.076,.068,.082),fur,32)
    neck.name='Ruff'
    skin(neck)
    hx,hy,hz=.039,.098,.122
    def P(x,y,z):return (hx+x,hy+y,hz+z)
    face=[o(P(0,0,0),(.071,.065,.066)),o(P(0,-.016,.02),(.064,.047,.054)),o(P(0,.003,.052),(.018,.029,.018))]
    for s in [-1,1]: face.append(o(P(s*.039,-.013,.019),(.037,.039,.037)))
    face.append(o(P(0,-.045,.054),(.024,.011,.019)))
    for s in [-1,1]:
        face.append(o(P(.013*s,-.028,.061),(.022,.016,.019)))
    head=fuse(face,'Skull',.00215)
    face_coat(head)
    fs=[head]
    for s in [-1,1]:
        fs.append(line([P(0,-.022,.0785),P(0,-.035,.075),P(.009*s,-.04,.074),P(.018*s,-.042,.07)],.00067,dark))
        for k in range(3):
            for j in range(3):
                x=.016+j*.004+k*.001
                y=-.022-k*.004-.001*j
                z=.061+.019*math.sqrt(1-((x-.013)/.022)**2-((y+.028)/.016)**2)
                fs.append(o(P(x*s,y,z-.00023),(.00076,.00051,.00048),shadow,8))
        for j in range(3):
            fs.append(line([P(.028*s,.022+j*.003,.054),P((.037+j*.005)*s,.045,.067),P((.044+j*.01)*s,.068,.063)],.000135,white))
        for j in range(4):
            fs.append(line([P(.022*s,-.023-j*.003,.078),P(.056*s,-.019-j*.005,.085),P((.101+j*.006)*s,-.016-j*.01,.07-j*.006)],.00016,white))
        # Curved, dished ear with a rolled rim. A separate pivot per side.
        outer=[(.012,.043,.036),(.034,.058,.019),(.061,.10,.012),(.066,.102,.01),(.07,.088,.007),(.072,.042,.002),(.064,.021,.032)]
        outer=[P(s*x,y,z) for x,y,z in outer]
        centre=Vector(P(.054*s,.051,-.006))
        verts=outer+[tuple(Vector(v).lerp(centre,.22)) for v in outer]+[centre,P(.05*s,.046,-.024)]
        faces=[(i,(i+1)%7,7+(i+1)%7,7+i) for i in range(7)]+[(7+i,7+(i+1)%7,14) for i in range(7)]+[((i+1)%7,i,15) for i in range(7)]
        me=bpy.data.meshes.new('pinna')
        me.from_pydata([T(*v) for v in verts],[],faces)
        me.materials.append(down); me.materials.append(shadow)
        bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(me);bm.free()
        for i,f in enumerate(me.polygons):
            f.material_index=int(7<=i<14);f.use_smooth=True
        ear=bpy.data.objects.new('EarL' if s<0 else 'EarR',me);col.objects.link(ear)
        lib.subsurf(ear,2)
        # Closed lids stay in the face. Eye groups open around the lid.
        fs.append(line([P(.012*s,.001,.065),P(.028*s,0,.064),P(.046*s,.009,.055)],.00109,dark))
        eyes=[o(P(.029*s,.005,.056),(.016,.009,.007),dark,32,-s*.19),o(P(.029*s,.005,.058),(.014,.0084,.007),iris,32,-s*.19),o(P(.0295*s,.005,.0646),(.0061,.0078,.0021),pupil),o(P(.028*s-.003,.008,.0665),(.0012,.001,.0006),glint,12)]
        join(eyes,'EyeL' if s<0 else 'EyeR')
    leather=o(P(0,-.018,.078),(.010,.005,.005),nose)
    for v in leather.data.vertices:
        v.co.x*=.82+v.co.z*82
    fs.append(leather)
    for s in [-1,1]:
        fs.append(o(P(.005*s,-.017,.082),(.0018,.00125,.001),dark,12))
    join(fs,'Head')
    for s in [-1,1]:
        for back in (False,True):
            x=.07*s; z=-.111 if back else .078
            key=('Hind' if back else 'Fore')+('L' if s<0 else 'R')
            limb=o((x,.076,z),(.048 if back else .034,.066,.061 if back else .035),down)
            limb.data.materials[0]=fur; skin(limb)
            limb.name=key+'Upper'
            o((x,.042,z+.016),(.024,.048,.024),down).name=key+'Lower'
            toes=[o((x,.021,z+.054),(.028,.019,.039),down)]
            for j in (-1,0,1):toes.append(o((x+.012*j,.018,z+.081-abs(j)*.003),(.01,.014,.012),down,16))
            join(toes,key+'Paw')
    pts=[(-.014,.076,-.175),(-.095,.049,-.199),(-.146,.038,-.136),(-.149,.035,-.039),(-.132,.031,.068),(-.09,.032,.137),(-.038,.031,.159)]
    tube(col,'Tail',pts,.021,mat=down,segs=16,radii=[1,1.16,1.2,1.13,1,.88,.62])
    o(pts[-1],(.013,.013,.013),down,16).name='Tip'
    for part in col.objects:
        if part.name.startswith('Eye'): part.hide_render=True
    bpy.context.view_layer.update()
    return col

def props():
    col=lib.clear_collection('MiaLounge')
    kraft=flat('kraft','#b07a4e',.94)
    honey=flat('honey','#d5ad76',.94)
    black=flat('tweed','#312d33',.85)
    oat=flat('oat','#e8cca7',.89)
    x,y,z=-2.37,1.598,3.29
    items=[rbox(col,'board',.39,.038,.546,(x,y+.018,z),.006,3,kraft)]
    for s in [-1,1]:
        items.append(rbox(col,'lip',.394,.064,.016,(x,y+.032,z+s*.266),.004,2,honey))
        items.append(rbox(col,'edge',.014,.05,.52,(x+s*.19,y+.025,z),.004,2,kraft))
    for i in range(93):
        items.append(rbox(col,'flute',.36,.003,.003,(x,y+.039,z-.252+.0055*i),0,1,honey))
    join(items,'Lounge')
    q=(x+.114,y+.068,z-.196)
    parts=[oval(col,'mouse',q,(.052,.024,.024),oat)]
    for i in range(4):
        parts.append(oval(col,'band',(q[0]-.03+.018*i,q[1],q[2]),(.008,.025-.0018*abs(i-1.5),.025-.0018*abs(i-1.5)),black,16))
    for s in [-1,1]:parts.append(oval(col,'ear',(q[0]+.029,q[1]+.02,q[2]+s*.012),(.006,.011,.009),black,12))
    parts.append(tube(col,'cord',[(q[0]-.04,q[1],q[2]),(x+.02,y+.041,z-.23),(x-.04,y+.042,z-.205)],.002,mat=black))
    join(parts,'Mouse')
    return col
