"""The northern road. Omnibus II, Chapter 20, scenes 9–11.

Longitudinal distances compressed. The two planted banks, flanking ditches,
east barrows, first-third descent, village arch and gate towers come from
¶378–379, 402, 431–437 and 450–454. Architecture and planting are illustrative.
Use -- --later for the view from the crest in Chapter 24, ¶34–38.
"""
import bpy
import sys
from pathlib import Path
import runpy, json, random, math as m

kit=runpy.run_path(str(Path(__file__).with_name('terrain-blender.py')))
art=kit['ART']
smooth, mix, rgb = kit['smooth'],kit['pigment'],kit['rgb']
rand=random.Random(220378)
later='--later' in sys.argv
sheet=224 if later else 220
barrows=[(81,15,5,3.7),(92,13,7,4),(87,25,8,4.7),(78,31,4,3.4),
         (97,34,8,5.4),(83,42,7.2,4.4),(94,48,6.5,4.4),(84,55,5.5,3.6),(85,64,8.6,6.4)]
class Course:
    kind='coast'
    def height(self,x,z):
        across=abs(x-60)
        base=2.5+5.85*(1-smooth((z-7)/24))
        noise=kit['fractal'](x*.27,z*.29,.12)
        step=smooth((z-4)/5)*(1-smooth((z-73)/5))
        road=1.28*(1-smooth((across-2.1)/1.1))
        cuts=1.47*smooth((across-2.8)/1.3)*(1-smooth((across-4.1)/1.8))
        banks=1.57*smooth((across-4.8)/1.42)*(1-smooth((across-7.7)/1.87))
        dunes=.22*noise+1.04*(.46+.43*m.cos(.35*x+.11*z+.8*noise))
        bank=step*(road-cuts+banks)
        hill=max((h*max(0,1-m.hypot((x-a)*.93,z-b)/w)**1.2 for a,b,w,h in barrows),default=0)
        return base+bank+dunes*smooth((across-8)/10)+hill
    def color(self,x,z,height):
        across=abs(x-60)
        t=kit['fractal'](.17*x,.21*z,.72)
        sands=mix(rgb('b3874b'),rgb('d8bd7c'),.71+.42*t)
        if z<77 and z>6:
            sands=mix(sands,rgb('887044'),.66*smooth((across-2.2)/1.1)*(1-smooth((across-4.2)/1.4)))
            sands=mix(sands,rgb('878045'),.80*smooth((across-5.1)/.74)*(1-smooth((across-8.1)/1.2)))
        ground=mix(rgb('e3ce9c'),sands,smooth((across-1.97)/.65))
        if later and z<11:
            soot=(1-smooth((z-5-t*2)/6))*(1-smooth((across-14)/6))
            return mix(ground,rgb('413931'),soot*(.58+.32*t))
        return ground

bpy.ops.wm.read_factory_settings(use_empty=True)
field=Course()
grid=kit['terrain_mesh'](field)
(art/f'relief-{sheet}.json').write_text(json.dumps(grid,separators=(',',':'))+'\n')
mat=kit['material']
plaster=mat('Sun-dried adobe','cf9c64',.98)
red=mat('Clay tablet','a56444',.88)
white=mat('Whitewashed roof','e3cba2',.91)
stone=mat('Sandstone','b17e4e',.95)
stone2=mat('Carved limestone','e2bd80',.95)
dusk=mat('Dark wood','614324',.9)
gold=mat('Carved bands','bc9045',.8)
needle=[mat('Old green '+str(i),c,.92) for i,c in enumerate(['27483b','405a3a','364f36','4c633e'])]
if later:
    charcoal=mat('Smoke-stained sandstone','44392e',.99)
    ash=mat('Ash and clay','735b49',.99)
    crust=mat('Exposed mudbrick','996c4d',.99)
def box(x,z,w,d,lo,hi,material):
    kit['DETAIL_MESHES'].add('Masonry')
    corners=[(x-w/2,-z-d/2),(x+w/2,-z-d/2),(x+w/2,-z+d/2),(x-w/2,-z+d/2)]
    verts=[(a,b,y) for y in [lo,hi] for a,b in corners]
    kit['mesh_object']('Masonry',verts,[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)]+[(4,5,6,7)],material)

def cedar(x,z):
    base=field.height(x,z)
    h=rand.uniform(5.8,7.8)
    box(x,z,.36,.36,base-.51,base+h*.63,dusk)
    tint=rand.choice(needle)
    kit['DETAIL_MESHES'].add('Cedar')
    for layer in range(3):
        radius=rand.uniform(1.23,1.52)*(1-layer*.17)
        y=base+h*(.24+.195*layer)
        pts=[(x+m.cos(i*m.tau/7+layer*.3)*radius,-z+m.sin(i*m.tau/7+layer*.3)*radius,y+rand.uniform(-.27,.27)) for i in range(7)]
        pts.append((x,-z,y+h*.372))
        kit['mesh_object']('Cedar',pts,[(i,(i+1)%7,7) for i in range(7)],tint)
for i in range(17):
    for side in [-1,1]: cedar(60+side*6.77,11+i*3.78)

# Flat-roofed houses at opposite scales on either side of the pass.
for start,count in [(4,8),(81,14),(86,16)]:
    for i in range(count):
        x=(43 if start==4 else 30)+i*4.2+rand.uniform(-.5,.5)
        if abs(x-60)<4.1: continue
        z=start+rand.uniform(-1.48,1.48)
        w,d=rand.uniform(.92,1.86),rand.uniform(1.02,1.74)
        h,roof=rand.uniform(1.17,2.74),rand.choice([white,red])
        if later and start==4:
            y=field.height(x,z)
            box(x,z,2*w,2*d,y-.81,y+.14,charcoal)
            box(x-w+.16,z,.32,2*d,y-.46,y+h*.73,ash)
            box(x+w-.16,z-.4,.31,1.2*d,y-.45,y+h*.38,crust)
            box(x,z-d+.15,2*w,.3,y-.51,y+h*.53,ash)
            box(x-w*.45,z+d-.16,w,.32,y-.45,y+.54,crust)
            for j in range(3):
                box(x+(j-1)*.62,z+m.sin(i+j)*.65,.49,.39,y+.07,y+.27+.09*j,ash if j==1 else charcoal)
        else:
            kit['building'](field,[(x-w,z-d),(x+w,z-d),(x+w,z+d),(x-w,z+d)],h,plaster,roof,False)
for x in range(24,101,6):
    if abs(x-60)<5: continue
    box(x,77,6.05,2,1.56,8,stone)
    box(x,77,6.12,2.29,7.9,8.38,stone2)
    for d in [-2,0,2]: box(x+d,76.39,1.04,.8,8.31,9,stone2)
for x in [55.6,64.4]:
    box(x,77,4.3,4.3,1.62,11,stone)
    for y in [5.52,10.7]: box(x,77,4.61,4.61,y,y+.62,stone2)
    for a in [-1.59,0,1.59]:
        for b in [-1.59,1.59]: box(x+a,77+b,1.08,1.08,11.3,12.18,stone2)
box(60,77,5,2.04,8.37,10.01,gold)
box(60,77,5.1,2.27,9.93,10.33,stone2)
# An open arch marks the village end, distinct from the city wall.
if later: stone,stone2=charcoal,ash
for x in [56.86,63.14]:
    box(x,9.3,1.61,1.42,7.32,14.11,stone)
    box(x,9.3,1.89,1.63,13.53,14.17,stone2)
for i in range(12):
    coords=[(60+r*m.cos(a*m.pi/12),13.88+r*m.sin(a*m.pi/12)) for r,a in [(2.33,i),(3.82,i),(3.82,i+1),(2.33,i+1)]]
    pts=[(x,-9.3+b,y) for b in [-.6,.6] for x,y in coords]
    faces=[(0,1,2,3),(4,7,6,5)]+[(j,j+4,(j+1)%4+4,(j+1)%4) for j in range(4)]
    kit['mesh_object']('Masonry',pts,faces,stone2 if i%3 else stone)
kit['scene_appearance'](field,art/f'relief-{sheet}.png')
scene=bpy.context.scene
scene.camera.location=(9,67,84)
scene.camera.data.ortho_scale=117
kit['aim'](scene.camera,(60,-46,5))
scene.render.resolution_x,scene.render.resolution_y=1040,744
scene.cycles.samples=6
scene.render.filepath=str(art/f'relief-{sheet}.png')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(art/f'relief-{sheet}.blend'),compress=True)
kit['export_details'](sheet)
bpy.ops.render.render(write_still=True)
