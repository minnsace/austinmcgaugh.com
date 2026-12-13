"""Apartment finish carpentry and smalls. Run in room-v4 through Blender MCP."""
import lib, math
from lib import rbox,cyl,tube,flat,join
def build():
    lib.work_scene('Resident')
    c=lib.clear_collection('FinishCarpentry')
    brass=flat('bronzed','#bd8545',.32,.71)
    wood=flat('oiled','#895534',.46)
    steel=flat('gunmetal','#303039',.37,.66)
    oak=flat('oak','#b68b62',.6)
    coal=flat('charcoal','#1b2026',.63)
    bone=flat('china','#e0d4b5',.38)
    stone=flat('slateware','#506068',.53)
    cord=flat('towelling','#ad8971',.96)
    light=flat('strip','#fff1bc',.3,emit='#ffb961',emit_strength=2.6)
    def box(d,p,m,b=.003):return rbox(c,'part',*d,p,b,3,m)
    def rod(p,r,h,m,axis='Y',r2=None):return cyl(c,'turned',r,r2 or r,h,p,24,min(.002,r/3),m,axis)
    def group(name,parts):return join(parts,name)
    # Floating console and physical clamshell cases, lettered by the scene.
    parts=[box((2.25,.057,.29),(1.32,.345,-2.243),wood,.008),box((2.13,.014,.015),(1.32,.316,-2.158),light)]
    for i in range(6):
        x=.48+i*.336
        parts.extend([box((.154,.235,.031),(x,.49,-2.211),coal,.007),box((.15,.209,.032),(x,.494,-2.21),stone)])
    for x in [.48,1.32,2.22]:
        parts.extend([box((.028,.22,.028),(x,.22,-2.37),steel),box((.03,.018,.24),(x,.301,-2.255),steel)])
    group('GameRack',parts)
    group('LetheFrame',[box((.6,.825,.026),(-1.65,1.76,4.163),brass),box((.568,.792,.032),(-1.65,1.76,4.157),coal)])
    group('Thermostat',[box((.49,.31,.064),(-.62,1.5,4.143),brass,.022),box((.47,.29,.074),(-.62,1.5,4.14),coal,.021)])
    group('Note',[box((.21,.164,.006),(3.27,1.07,-1.683),bone),rod((3.27,1.137,-1.671),.017,.016,brass,'Z')])
    # Separate shelf walk beside the walnut unit, clear of its books.
    group('Steps',[box((.48,.055,.45),(-2.31,h,2.27),wood,.012) for h in [.84,1.52]]+
          [box((.427,.02,.417),(-2.31,h,2.27),cord,.009) for h in [.8775,1.5575]]+
          [box((.526,.03,.05),(-2.415,h,z),brass) for h in [.798,1.478] for z in [2.11,2.43]])
    # Suspension rails, hand-thrown cups and a stack of side plates.
    parts=[rod((4.96,1.56,-2.302),.015,1.23,brass,'X')]
    for x in [4.4,5.52]:parts.append(rod((x,1.56,-2.347),.021,.09,steel,'Z'))
    for i,x in enumerate([4.54,4.77,5,5.23,5.42]):
        parts.append(tube(c,'hook',[(x,1.54,-2.32),(x,1.58,-2.30),(x,1.43,-2.248)],.006,brass))
        parts.append(rod((x,1.396,-2.245),.048,.095,[stone,bone][i%2],'Y',.04))
        parts.append(tube(c,'handle',[(x+.038,1.431,-2.245),(x+.082,1.4,-2.245),(x+.036,1.37,-2.245)],.007,bone))
    for i in range(6):parts.append(rod((5.45,.942+i*.016,-2.056),.118,.021,bone,'Y',.086))
    # Keep the rail below the upper cabinet, whose underside is at 1.47 m.
    for part in parts[:-6]: part.location.z-=.161
    group('CoffeeRail',parts)
    parts=[]
    for x in [7.44,9.05]:
        parts.append(rod((x,2.68,-2.25),.014,.28,brass,'Z'))
    parts.append(rod((8.22,2.68,-2.112),.021,1.96,steel,'X'))
    for i in range(11):
        b=box((1.89,.013,.088),(8.22,2.6-i*.046,-2.116),oak)
        b.rotation_euler.x=.44
        parts.append(b)
    for x in [7.62,8.83]:parts.append(rod((x,2.36,-2.062),.004,.57,coal))
    for part in parts:
        part.location.x+=.52
        part.location.y+=.7
    for z in [-1.06,-.82,-.56,-.3,-.04,.22,.48]:
        parts.append(box((.03,1.55,.235),(10.32,2.005,z-.35),wood,.008))
    parts.append(box((.033,.016,1.79),(10.288,2.736,-.64),light))
    group('Shutters',parts)
    parts=[box((.62,.04,.22),(6.99,1.32,6.476),oak),box((.59,.022,.012),(6.99,1.292,6.398),light)]
    for i,x in enumerate([6.79,6.89,7.01]):
        parts.extend([rod((x,1.415,6.48),.043,.15,[bone,stone,coal][i]),rod((x,1.508,6.48),.021,.038,brass)])
    for i in range(7):
        parts.append(rod((7.206,1.54,6.473),.003,.235,coal))
        parts[-1].rotation_euler.y=(i-3)*.103
    parts.append(rod((7.206,1.393,6.473),.055,.11,stone,'Y',.045))
    for i,m in enumerate([flat('terry green','#56776c',.99),flat('flax','#e3cdb0',.99),flat('terry blue','#678798',.98)]):
        x,y,z=8.871-.009*i,.781+i*.077,6.439-.006*i
        w=.421-.023*i
        for level in range(2):
            parts.append(box((w,.04,.237),(x,y+.02+.037*level,z+.004*level),m,.018))
        parts.append(box((w,.073,.077),(x,y+.038,z-.089),m,.035))
        for end in [-1,1]:
            for dx in [.045,.054]:
                xx=x+end*(w*.5-dx)
                parts.append(tube(c,'hem',[(xx,y+.005,z-.1),(xx,y+.011,z-.12),(xx,y+.038,z-.128),(xx,y+.063,z-.12),(xx,y+.077,z-.095),(xx,y+.077,z+.093)],.0023,bone,segs=6))
    parts.append(box((.53,.04,.28),(8.87,.76,6.447),wood))
    group('BathShelf',parts)
    # Centered 2.16 m sign on a pair of rails and four turned spacers.
    parts=[box((2.09,.018,.022),(0,y,-2.344),steel,.002) for y in [2.585,2.766]]
    for x in [-.943,.943]:
        for y in [2.585,2.766]:
            parts.append(rod((x,y,-2.364),.017,.071,brass,'Z'))
    parts.append(tube(c,'feed',[(-.994,2.584,-2.33),(-1.12,2.56,-2.377),(-1.295,2.535,-2.386),(-1.38,2.51,-2.386),(-1.395,2.36,-2.386),(-1.393,1.61,-2.386),(-1.403,1.01,-2.386),(-1.43,.815,-2.386),(-1.49,.642,-2.373)],.0065,coal,segs=6))
    for y in [1.25,1.75,2.24]:
        parts.append(box((.033,.019,.021),(-1.394,y,-2.383),steel,.002))
    group("SignTracks",parts)
    # Blackened channels, machined diffusers and relief panels. Keep the
    # emergency egress and every door reveal clear of projecting fittings.
    def thin(d,p,m,b=.002):return rbox(c,'inlay',*d,p,b,1,m)
    def disk(p,r,h,m,axis='Y',r2=None):return cyl(c,'spun',r,r2 or r,h,p,20,0,m,axis)
    def bar(x,y,z,w,depth=.08):
        thin((w+.045,.054,depth),(x,y,z),steel)
        thin((w,.019,depth*.57),(x,y-.033,z),light)
        for dx in [-w*.48,w*.48]:
            thin((.022,.056,depth+.006),(x+dx,y,z),brass)
    def relief(x,y,z,sgn):
        thin((.038,.98,.745),(x,y,z),brass)
        thin((.024,.944,.707),(x+sgn*.021,y,z),coal)
        thin((.008,.877,.65),(x+sgn*.035,y,z),stone)
        disk((x+sgn*.042,y+.149,z-.044),.205,.009,oak,'X')
        for i in range(16):
            h=.14+.145*(math.sin(i*.385+.3)+1)+.05*math.cos(i*1.15)
            thin((.01,h,.032),(x+sgn*.052,y-.423+h*.5,z+(i-7.5)*.039),[coal,steel,wood,brass][i%4],0)
        for j in range(3):
            thin((.013,.008,.34-j*.058),(x+sgn*.059,y-.307+j*.022,z-.12),bone,0)
    # Hall gallery, double light track and wainscot.
    for z in [2.69,4.03]:
        thin((4.955,.105,.106),(5.305,3.245,z),steel)
        thin((4.94,.015,.028),(5.305,3.19,z),brass)
    for x in [3.47,5.27,7.05]:
        thin((.132,.089,1.66),(x,3.144,3.36),coal)
        thin((.07,.012,1.33),(x,3.094,3.36),light)
    for lo,hi in [(2.85,5.45),(6.35,7.79)]:
        thin((hi-lo,.95,.03),((hi+lo)/2,.5,4.183),coal)
        for i in range(int((hi-lo)/.058)):
            thin((.041,.88,.034),(lo+.035+.058*i,.5,4.156),wood,.001)
        thin((hi-lo,.04,.098),((hi+lo)/2,.97,4.151),oak)
        thin((hi-lo,.012,.015),((hi+lo)/2,.943,4.12),brass)
    for x in [3.38,4.2,5.02]:
        thin((.714,.892,.036),(x,1.773,4.181),steel)
        thin((.66,.837,.014),(x,1.773,4.16),bone)
        thin((.56,.737,.008),(x,1.773,4.15),coal)
        disk((x,1.894,4.14),.18,.018,brass,'Z')
        for j in range(7):
            thin((.51-j*.024,.026,.012),(x,1.558+.044*j,4.126),stone if j%2 else oak)
    # End-wall reading light and fluted bedroom feature wall.
    bar(7.68,2.161,3.36,.18,.256)
    for i in range(29):
        thin((.041,2.75,.034),(6.444,1.49,-1.31+.074*i),wood if i%4 else oak)
    relief(6.48,1.65,-.33,1)
    for z in [-1.38,.839]:
        thin((.036,2.76,.045),(6.451,1.49,z),brass)
        thin((.022,2.62,.024),(6.48,1.49,z),light)
    thin((3.93,.12,.13),(8.385,3.237,1.32),coal)
    bar(8.385,3.15,1.32,3.37)
    # Kitchen return: two floating walnut boards on folded brackets,
    # turned jars with individual brass lids and a small framed relief.
    relief(6.277,2.036,1.525,-1)
    for y in [.957,1.378]:
        thin((.199,.043,1.178),(6.194,y,1.527),wood)
        for z in [1.054,2.0]:
            thin((.026,.19,.032),(6.272,y-.11,z),steel)
            thin((.175,.014,.03),(6.195,y-.026,z),brass)
        for i in range(5):
            z=1.128+i*.192
            h=.15+.041*((i+(1 if y<1 else 0))%3)
            disk((6.184,y+.023+h/2,z),.067,h,[bone,stone,coal][i%3])
            disk((6.184,y+.031+h,z),.068,.016,brass)
            thin((.005,.042,.064),(6.116,y+.021+h*.56,z),cord)
    # The existing under-cabinet strip belongs to the kitchen set.
    # Wet room: over-mirror bar, ceiling diffuser, trim and shelf by the bath.
    thin((.95,.104,.137),(6.15,2.215,6.524),steel)
    thin((.824,.052,.065),(6.15,2.208,6.44),light)
    for x in [5.72,6.58]:
        thin((.027,.109,.188),(x,2.215,6.5),brass)
    for z in [4.35,6.567]:
        thin((3.9,.027,.04),(7.35,2.518,z),brass)
    for x in [5.426,9.273]:
        thin((.045,.027,2.22),(x,2.518,5.46),brass)
    thin((1.705,.095,.44),(8.25,3.25,5.472),coal)
    for z in [5.37,5.578]:bar(8.25,3.18,z,1.475)
    relief(9.275,1.78,4.932,-1)
    # The game wall has a continuous recessed gallery rail and a reading
    # spot over the work area. Brackets fasten to the brick above the rail.
    thin((5.344,.117,.131),(0,3.195,-1.83),coal)
    for x in [-2.44,-1.2,.08,1.31,2.44]:
        thin((.047,.063,.55),(x,3.218,-2.122),steel)
        thin((.038,.121,.135),(x,3.195,-1.83),brass)
    for x in [-1.193,1.3]:
        disk((x,3.053,-1.83),.085,.171,steel)
        disk((x,2.969,-1.83),.087,.025,brass)
        disk((x,2.952,-1.83),.07,.012,light)
    for y in [2.993,3.062]:
        disk((0,y,-2.32),.021,5.38,brass,'X')
        for x in [-2.54,-1.3,0,1.3,2.54]:
            disk((x,y,-2.32),.026,.055,steel,'X')
            thin((.027,.043,.072),(x,y,-2.36),coal)
    # Reading light beside the lounge, anchored into the return brick.
    thin((.124,.281,.043),(-1.043,2.135,4.174),steel)
    disk((-1.043,2.22,4.036),.018,.277,brass,'Z')
    disk((-1.043,2.177,3.912),.027,.107,steel)
    disk((-1.043,2.108,3.912),.085,.125,coal,'Y',.118)
    disk((-1.043,2.049,3.912),.119,.012,brass)
    disk((-1.043,2.04,3.912),.107,.014,light)
    # Eye screw through a backing plate below the window beam. The three
    # cords in plants.py terminate in this brass ring.
    disk((-2.42,3.104,0),.068,.022,brass)
    disk((-2.42,3.084,0),.013,.066,brass)
    tube(c,"eye",[(-2.42,3.048+.034*math.cos(i*math.pi/10),.034*math.sin(i*math.pi/10)) for i in range(21)],.009,brass,segs=8)
    # Sill-mounted standard, bolted crossrails and diagonal braces
    thin((.098,1.108,.082),(-2.568,1.034,2.27),oak)
    thin((.137,.034,.26),(-2.556,.515,2.27),brass)
    for y in [.84,1.52]:
        thin((.036,.091,.404),(-2.512,y-.067,2.27),steel)
        thin((.037,.072,.391),(-2.515,y-.246,2.27),steel)
        for z in [2.11,2.43]:
            tube(c,"gusset",[(-2.508,y-.247,z),(-2.216,y-.052,z)],.019,brass,segs=8)
            disk((-2.489,y-.248,z),.019,.023,brass,'X')
    # Jamb returns, bronze stops, shoe and head. Catch light on the edges.
    for z in [-2.13,3.73]:
        thin((.155,3.293,.15),(-2.615,1.65,z),wood,.008)
        thin((.012,3.146,.059),(-2.534,1.65,z),brass)
        for y in [.067,.493,3.112,3.248]:
            thin((.182,.088,.186),(-2.61,y,z),steel)
            thin((.184,.013,.189),(-2.61,y+.039,z),brass)
    for x in [-.097,1.197]:
        thin((.082,2.385,.099),(x,1.192,4.141),wood,.007)
        thin((.012,2.34,.012),(x,1.17,4.089),brass)
    thin((1.382,.079,.094),(.55,2.415,4.141),wood,.006)
    thin((1.305,.014,.013),(.55,2.399,4.09),brass)
    thin((1.208,.012,.683),(.55,.006,3.737),coal)
    for i in range(29):
        thin((1.139,.009,.018),(.55,.013,3.434+i*.0216),stone if i in (2,3,25,26) else cord)
    thin((.531,.102,.128),(.55,2.658,4.139),steel)
    bar(.55,2.62,4.057,.61,.108)
    # Positive shelf returns into the wet-room wall.
    for x in [8.694,9.043]:
        thin((.023,.213,.038),(x,.675,6.582),brass)
        thin((.025,.021,.22),(x,.731,6.474),brass)
    # Stand, foam gasket, ceramic shell, three recessed optical modules,
    # head cradle and stitched crown strap beside the task lamp.
    shell=flat('porcelain ABS','#eeeae1',.325)
    glass=flat('lens glass','#182338',.11,.53)
    def V(x,y,z):return (-1.522+x,.77+y,-1.779+z)
    start=set(c.objects)
    box((.151,.014,.155),V(0,.007,-.034),coal,.006)
    rod(V(0,.083,-.052),.011,.157,steel)
    box((.127,.024,.065),V(0,.136,-.021),steel,.009)
    box((.193,.102,.064),V(0,.191,.005),coal,.032)
    box((.206,.112,.075),V(0,.191,.032),shell,.034)
    box((.18,.094,.042),V(0,.191,.049),shell,.019)
    for side in [-1,1]:
        x=side*.101
        rod(V(x,.198,.011),.018,.012,shell,"X")
        rod(V(x*1.065,.198,.011),.011,.003,steel,"X")
        box((.013,.03,.103),V(x,.199,-.033),shell,.006)
    for x in [-.061,0,.061]:
        box((.021,.063,.012),V(x,.194,.068),coal,.006)
        for y in [.176,.212]:
            rod(V(x,y,.074),.008,.005,glass,'Z')
            rod(V(x-.002,y+.003,.077),.0018,.0012,stone,'Z')
    def strap(points,width):
        for j in range(-2,3):
            tube(c,'webbing',[(x+width[0]*j,y+width[1]*j,z) for x,y,z in points],.004,shell if abs(j)==2 else bone,segs=6)
    strap([V(.101*math.cos(a*.15708),.2-.019*math.sin(a*.15708),-.076-.109*math.sin(a*.15708)) for a in range(21)],(0,.006))
    strap([V(0,.234+.074*math.sin(a*.15708)-.052*a/20,-.003-.18*a/20) for a in range(21)],(.006,0))
    lib.rotate_about(list(set(c.objects)-start),-1.522,-1.779,.235)
    # Double dresser on tapered legs. Three pairs of recessed drawer fronts.
    x,z=8.96,2.106
    for a in [-.805,.805]:
        for b in [-.18,.18]:
            disk((x+a,.069,z+b),.037,.138,wood,'Y',.022)
            disk((x+a,.016,z+b),.027,.032,brass)
    thin((1.79,.655,.44),(x,.454,z),coal)
    for side in [-1,1]:
        thin((.027,.669,.468),(x+.902*side,.453,z),wood)
        for i in range(3):
            h=.241+i*.214
            dx=x+.447*side
            box((.883,.205,.03),(dx,h,1.877),wood,.007)
            thin((.84,.165,.008),(dx,h,1.861),oak)
            for u in [-.092,.092]:
                disk((dx+u,h+.023,1.844),.009,.03,brass,'Z')
            disk((dx,h+.023,1.831),.008,.211,brass,'X')
    box((1.856,.045,.494),(x,.808,z),wood,.011)
    # Glazed urn lamp, brass foot and warm linen shade.
    x=9.55
    rod((x,.847,z),.093,.029,brass)
    rod((x,.93,z),.104,.143,stone,'Y',.064)
    rod((x,1.044,z),.038,.086,stone,'Y',.104)
    rod((x,1.134,z),.018,.117,brass)
    rod((x,1.287,z),.128,.215,bone,'Y',.174)
    disk((x,1.18,z),.173,.009,light)
    disk((x,1.395,z),.129,.009,brass)
    for i,m in enumerate((stone,cord,bone)):
        thin((.31-.018*i,.036,.22),(8.325,.849+.036*i,z),m)
        thin((.24,.022,.217),(8.326,.849+.036*i,z-.004),bone)
    disk((8.742,.85,z),.114,.039,brass)
    disk((8.742,.871,z),.103,.006,coal)
    # Framed diptych, the same sun over two different horizons.
    for i,x in enumerate((8.46,9.25)):
        thin((.691,.915,.046),(x,1.811,2.352),wood)
        thin((.645,.87,.01),(x,1.811,2.327),bone)
        thin((.514,.728,.009),(x,1.811,2.319),[stone,cord][i])
        disk((x+(.055 if i else -.063),1.898+.088*i,2.311),.13,.006,[oak,bone][i],'Z')
        for j in range(9):
            thin((.51,.018,.004),(x,1.48+.031*j,2.31),[coal,wood][i])
    # Low reading bench. Leave a gap at the east end to reach the planter.
    x,z=8.36,-2.832
    for y in [.087,.386]:
        box((1.81,.041,.448),(x,y,z),wood,.008)
    for a in [-.864,-.291,.291,.864]:
        thin((.035,.375,.417),(x+a,.189,z),wood)
    for a in [-.575,.575]:
        box((.487,.202,.374),(x+a,.209,z),cord,.015)
        for i in range(7):
            thin((.474,.009,.01),(x+a,.13+i*.026,z+.188),oak)
        box((.104,.028,.012),(x+a,.259,z+.194),coal,.006)
    for i in range(11):
        h=.16+.07*math.sin(i*2)**2
        thin((.039,h,.207),(x-.223+.044*i,.107+h/2,z+.072),[coal,stone,bone,wood][i%4])
        thin((.039,.009,.004),(x-.223+.044*i,.151,z+.176),brass)
    for a in [-.441,.441]:
        box((.873,.098,.415),(x+a,.453,z),bone,.042)
    for a in [-.77,.77]:
        rod((x+a,.579,z),.081,.365,stone,'Z')
        disk((x+a,.579,z+.184),.063,.008,cord,'Z')
        disk((x+a,.579,z+.19),.013,.009,brass,'Z')
    group("Architecture",[ob for ob in list(c.objects) if ob.name not in {"GameRack","LetheFrame","Thermostat","Note"}])
    return c
