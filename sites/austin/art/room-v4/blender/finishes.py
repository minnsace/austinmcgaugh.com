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
          [box((.44,.03,.05),(-2.36,h,z),brass) for h in [.79,1.48] for z in [2.11,2.43]])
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
    for z in [-1.06,-.82,-.56,-.3,-.04,.22,.48]:
        parts.append(box((.03,1.55,.235),(9.27,2.005,z),wood,.008))
    parts.append(box((.033,.016,1.79),(9.238,2.736,-.29),light))
    group('Shutters',parts)
    parts=[box((.62,.04,.22),(6.99,1.32,6.476),oak),box((.59,.022,.012),(6.99,1.292,6.398),light)]
    for i,x in enumerate([6.79,6.89,7.01]):
        parts.extend([rod((x,1.415,6.48),.043,.15,[bone,stone,coal][i]),rod((x,1.508,6.48),.021,.038,brass)])
    for i in range(7):
        parts.append(rod((7.206,1.54,6.473),.003,.235,coal))
        parts[-1].rotation_euler.y=(i-3)*.103
    parts.append(rod((7.206,1.393,6.473),.055,.11,stone,'Y',.045))
    for i in range(3):
        parts.append(rod((8.846,.85+i*.119,6.353),.063,.39,cord,'X'))
        for x in [8.696,8.994]:parts.append(rod((x,.85+i*.119,6.353),.064,.016,bone,'X'))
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
        thin((.042,2.75,.034),(6.444,1.49,-1.31+.074*i),wood if i%4 else oak)
    relief(6.48,1.65,-.33,1)
    for z in [-1.38,.839]:
        thin((.036,2.76,.045),(6.451,1.49,z),brass)
        thin((.022,2.62,.024),(6.48,1.49,z),light)
    thin((2.88,.12,.13),(7.86,3.237,1.32),coal)
    bar(7.86,3.15,1.32,2.38)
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
    group("Architecture",[ob for ob in list(c.objects) if ob.name not in {"GameRack","LetheFrame","Thermostat","Note"}])
    return c
