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
            streak[x]=.78*streak[x]+rng.uniform(-.034,.034)
            v=.215+streak[x]+.013*math.cos(x*.14+math.sin(y*.06))
            i=4*(y*512+x)
            a[i:i+4]=[v*.89,v*.975,v*1.135,1]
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
            streak[u]=.75*streak[u]+rng.uniform(-.038,.038)
            level=.217+streak[u]+.067*g(9,-35,25,17)
            level-=.099*g(29,4,19,12)+.039*g(0,-8,9,18)
            level+=.036*g(32,17,17,6)-.034*g(3+.16*y,39,3.7,18)
            level-=.031*g(13+.29*y,38,4,17)
            k=4*(j*512+i)
            pixels[k:k+4]=[level*.91,level*.974,level*1.119,1]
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
    down=flat('blue_down','#343944',.91)
    shadow=flat('earvelvet','#392f39',.95)
    dark=flat('kohl','#211e27',.78)
    nose=flat('slate','#3c3138',.5)
    pupil=flat('pupil','#090c11',.18)
    glint=flat('catchlight','#fcfff2',.17,emit='#fcfff2',emit_strength=.97)
    white=flat('guardhair','#848383',.85)
    def o(p,a,m=fur,n=28,r=0): return oval(col,'form',p,a,m,n,r)
    def line(ps,r,m): return tube(col,'line',ps,r,mat=m,segs=8,radii=[1]*(len(ps)-1)+[.22])
    body=fuse([o((0,.098,-.022),(.094,.083,.169)),o((-.009,.101,-.105),(.096,.091,.103)),o((.018,.095,.07),(.082,.079,.106)),o((.026,.105,.103),(.073,.069,.072))],'Torso',.00515)
    # Narrow flank behind the rib cage, arch the belly onto the haunch.
    for v in body.data.vertices:
        z=-v.co.y-.022
        v.co.x*=.78-.12*math.exp(-((z+.042)/.045)**2)
        v.co.z*=.93
        v.co.z+=.022*math.exp(-((z+.042)/.06)**2)*max(0,-v.co.z/.08)
    neck=o((.026,.101,.086),(.054,.06,.085),fur,32)
    neck.name='Ruff'
    skin(neck)
    hx,hy,hz=.039,.098,.122
    def P(x,y,z):return (hx+x,hy+y,hz+z)
    face=[o(P(0,0,0),(.068,.063,.066)),o(P(0,-.016,.02),(.058,.045,.054)),o(P(0,.003,.052),(.018,.029,.018))]
    for s in [-1,1]: face.append(o(P(s*.039,-.013,.019),(.029,.032,.037)))
    face.append(o(P(0,-.045,.054),(.021,.011,.019)))
    for s in [-1,1]:
        face.append(o(P(.013*s,-.028,.061),(.022,.016,.019)))
    head=fuse(face,'Skull',.0025)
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
        outer=[(.005,.043,.036),(.031,.063,.019),(.066,.119,.016),(.072,.121,.014),(.078,.092,.007),(.075,.039,.002),(.058,.019,.032)]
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
        # The lid margins run obliquely across an almond, with a domed
        # cornea and limbal ring. The iris pigment varies along radial fibres.
        fs.append(line([P(.014*s,.0005,.064),P(.024*s,-.001,.0628),P(.034*s,.0012,.060),P(.044*s,.008,.055)],.00086,dark))
        eyeMat=flat("hazel","#a5af68",.24,emit="#828a39",emit_strength=.033)
        if s==-1:
            tex=bpy.data.images.get("IrisFibres") or bpy.data.images.new("IrisFibres",128,128)
            buf=[]
            for j in range(128):
                for i in range(128):
                    u=(i-63.5)/64; v=(j-63.5)/64
                    r=math.hypot(u,v)
                    a=math.atan2(v,u)
                    grain=(math.sin(51*a+r*5)+math.cos(97*a+3*r)+math.sin(27*a-r*9))*.038
                    val=(.68+grain-.24*v)*min(1,max(.11,(1.01-r)*6))*min(1,.48+r)
                    pupil_mask=max(0,min(1,(math.hypot(u/.424,v/.884)-.958)*14))
                    val=.018+(val-.018)*pupil_mask
                    buf.extend([val*.96,val,val*.58,1])
            tex.pixels.foreach_set(buf); tex.pack()
            nt=eyeMat.node_tree
            for node in list(nt.nodes):
                if node.type=='TEX_IMAGE':nt.nodes.remove(node)
            node=nt.nodes.new('ShaderNodeTexImage');node.image=tex
            nt.links.new(node.outputs[0],lib._principled(eyeMat).inputs['Base Color'])
        verts=[];coords=[];faces=[]
        for j in range(9):
            r=.002+.998*j/8
            for i in range(40):
                a=math.tau*i/40;u=r*math.cos(a);v=r*math.sin(a)
                verts.append(P(s*(.029+u*.0145),.005+v*.0085*(1-.42*u*u)+.0046*u,.0675-.00465*u-.006*r*r))
                coords.append((.5+.49*u,.5+.49*v))
                if j:
                    a=(j-1)*40+i;b=(j-1)*40+(i+1)%40
                    face=(a,a+40,b+40,b);faces.append(face if s==1 else face[::-1])
        me=bpy.data.meshes.new('Cornea')
        me.from_pydata([T(*p) for p in verts],[],faces)
        me.materials.append(eyeMat)
        uv=me.uv_layers.new()
        for i,l in enumerate(me.loops):uv.data[i].uv=coords[l.vertex_index]
        for f in me.polygons:f.use_smooth=True
        cornea=bpy.data.objects.new('Lens',me);col.objects.link(cornea)
        eyes=[cornea,o(P(.028*s-.003,.009,.0675+.001*s),(.0015,.00084,.00052),glint,12),
              o(P(.028*s+.001,.009,.06805),(.00054,.00046,.00032),glint,10)]
        for upper in [-1,1]:
            lid=[]
            for i in range(13):
                a=math.pi*i/12;u=math.cos(a)
                lid.append(P(s*(.029+u*.0145),.005+upper*math.sin(a)*.0085*(1-.42*u*u)+.0046*u,.0617-.00465*u))
            eyes.append(line(lid,.001 if upper>0 else .00063,dark))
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
            x=.052*s; z=-.111 if back else .078
            key=('Hind' if back else 'Fore')+('L' if s<0 else 'R')
            # The proximal limb is full at the hip and narrows into the knee.
            limb=o((x,.076,z),(.033 if back else .026,.068,.044 if back else .031),fur)
            for v in limb.data.vertices:
                t=v.co.z/.076
                v.co.x*=.94+.19*t
                v.co.y*=.9+.23*t
                v.co.y+=(.007 if back else -.005)*(1-t*t)
            skin(limb);limb.name=key+'Upper'
            shin=o((x,.048,z+.021),(.0175,.049,.019),fur,24)
            for v in shin.data.vertices:
                t=v.co.z/.049
                v.co.x*=1+.14*t; v.co.y*=1+.09*t
            skin(shin);shin.name=key+'Lower'
            # Single continuous metacarpal silhouette, compressed plantar plane,
            # shallow fur furrows between toes, no bead-shaped toe meshes.
            paw=o((x,.021,z+.039),(.019,.0185,.029),fur,32)
            for v in paw.data.vertices:
                t=-v.co.y/.029
                v.co.x*=1+.16*t
                v.co.z=max(-.017,v.co.z-.003*t+.005*max(0,-t))
                g=sum(math.exp(-((v.co.x-k)/.0016)**2) for k in [-.0105,0,.0105])*max(0,t)**2
                v.co.y+=.00125*g;v.co.z-=.0018*g
            skin(paw);paw.name=key+'Paw'
    pts=[(-.014,.076,-.175),(-.095,.049,-.199),(-.146,.038,-.136),(-.149,.035,-.039),(-.132,.031,.068),(-.09,.032,.137),(-.038,.031,.159)]
    tube(col,'Tail',pts,.0178,mat=down,segs=16,radii=[1,1.16,1.2,1.13,1,.88,.62])
    o(pts[-1],(.011,.011,.011),down,16).name='Tip'
    pivot=T(hx,hy,hz)
    for part in col.objects:
        if part.name.startswith(('Head','Ear','Eye')):
            # Taper continuously from the brow to the chin. Transform the
            # pads, kohl, irises and whisker roots with the same surface.
            if not part.name.startswith('Ear'):
                for point in part.data.vertices:
                    h=(point.co.z+part.location.z-pivot.z)
                    point.co.x*=.955-.259*min(1,max(0,(.009-h)/.054))
                    forward=pivot.y-part.location.y-point.co.y
                    chin=min(1,max(0,(-h-.004)/.02))
                    point.co.y-=.011*chin*min(1,max(0,(forward-.025)/.043))
                    point.co.z-=.005*chin*min(1,max(0,forward/.064))
            part.location=pivot+(part.location-pivot)*.784
            part.scale*=.784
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
