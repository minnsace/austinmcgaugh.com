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
    return c
