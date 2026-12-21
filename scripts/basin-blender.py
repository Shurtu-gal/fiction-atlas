"""Two states of the same local cross-section. Book IV, map 3, 24.1 and 26.

Plate north is up after one clockwise turn. The falls at the edge are beyond
the model. Neither state implies a surveyed shoreline or a world coordinate.
"""
from pathlib import Path
import json, math as m, random, runpy
import bpy

kit=runpy.run_path(str(Path(__file__).with_name('terrain-blender.py')))
art=kit['ART']
smooth, mix, rgb=kit['smooth'],kit['pigment'],kit['rgb']
isles=[(30,69,6.4,4.1),(39.8,72,4.3,3.2),(48.8,74.8,5.7,2.45),(58.1,76.8,4.15,3.8),
       (67,74.6,5.1,3.15),(75.6,74.3,2.9,2.1),(82.6,71.4,4.8,2.9),(88.3,67.4,2.4,2.05)]
def shelf(x,z,noise):
    return max(smooth((1.18+noise*.24-m.hypot((x-a)/w,(z-b)/d))/.44) for a,b,w,d in isles)
class Section:
    kind='coast'
    def __init__(self,later): self.later=later
    def height(self,x,z):
        noise=kit['fractal'](x*.28,z*.32,.51)
        sand=1.85+.29*noise+.32*m.cos(.24*z+.14*x+noise*.31)
        ridge=(3.5+noise*.6)*m.exp(-((z-9-.0038*(x-54)**2-1.2*m.sin(.12*x)-noise)/2.7)**2)
        road=3.6*m.exp(-((x-15-.12*z+.65*m.sin(.11*z))/2.3)**2)
        escarp=(10+2*noise)*smooth((x-96-3*noise-5.22*m.sin(z*.11))/9)
        ledge=(7.45+1.18*m.sin(x*.22))*shelf(x,z,noise)
        lip=8*smooth((z-80+.0035*(x-60)**2-3.6*noise)/8)
        ramp=0
        for u in [49,58.5,69]:
            ramp=max(ramp,smooth((3.5-abs(x-u))/.84)*smooth((z-44)/8)*(1-smooth((z-52)/11)))
        former=3.4*m.exp(-((x-42)/4.15)**2-((z-48)/3.9)**2)
        west=smooth((23-x+.09*z)/7)
        water=5.14*smooth((z-10+.035*x+3*noise)/13)*(1-west) if self.later else 0
        return sand+ridge+road+escarp+ledge+lip+former+2.9*ramp-water
    def color(self,x,z,h):
        noise=kit['fractal'](x*.28,z*.32,.51)
        dunes=mix(rgb('bc864c'),rgb('edce88'),.5+.097*m.cos(.46*x+.62*z+2*noise)+noise*.4)
        if self.later and h<.06:
            return mix(rgb('184e5e'),rgb('4e9b9e'),smooth((h+3.76)/3.87))
        moss=smooth((1.06-m.hypot((x-53)/30,(z-29)/11)+.28*noise)/.39)
        base=mix(dunes,rgb('859448'),moss*.92)
        if abs(x-15-.12*z+.65*m.sin(.11*z))<.84:base=rgb('e7d59f')
        if x>98 or z>82:base=mix(base,rgb('9b7147'),.56)
        return mix(base,mix(rgb('d1b58a'),rgb('ffedce'),.69+noise*.31),shelf(x,z,noise))

def build(num,wet):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    rand=random.Random(42404)
    field=Section(wet)
    raw=kit['terrain_mesh'](field)
    (art/f'relief-{num}.json').write_text(json.dumps(raw,separators=(',',':'))+'\n')
    mat=kit['material']
    pale=mat('Fossil coral','e6daba',.94)
    ocre=mat('Sheltered faces','bf9868',.92)
    rubble=mat('Ruin','9b775b',.92)
    green=mat('Palm leaf','51753f',.96)
    bark=mat('Trunk','785534',.93)
    if wet:
        kit['mesh_object']('Basin surface',[(-80,-170,0),(220,-170,0),(220,90,0),(-80,90,0)],[(0,1,2,3)],mat('Rising surface','286979',.78))
    def shaft(x,z,radius,y,high,material):
        points=[]
        for opacity,h in [(1,y),(.79,high)]:
            for i in range(5):
                a=i*m.tau/5
                points.append((x+radius*opacity*m.cos(a),-z+radius*opacity*m.sin(a),h))
        faces=[(i,(i+1)%5,(i+1)%5+5,i+5) for i in range(5)]+[tuple(range(5,10))]
        kit['DETAIL_MESHES'].add('Pinnacle')
        kit['mesh_object']('Pinnacle',points,faces,material)
    for x,z,w,d in isles:
        for _ in range(20):
            ang=rand.random()*m.tau
            a,b=x+m.cos(ang)*w*.81,z+m.sin(ang)*d*.83
            y=field.height(a,b)
            shaft(a,b,rand.uniform(.38,1.09),y-3.27,y+rand.uniform(.14,1.16),rand.choice([pale,pale,ocre]))
    if not wet:
        for _ in range(114):
            x,z=rand.uniform(24,83),rand.uniform(19,37)
            if m.hypot((x-53)/30,(z-29)/11)>1:continue
            y=field.height(x,z)
            h=rand.uniform(2.4,4.7)
            shaft(x,z,.14,y-.65,y+h,bark)
            verts=[(x,-z,y+h)]
            for i in range(12):
                a=m.tau*i/12
                r=1.32 if i%2 else .45
                verts.append((x+m.cos(a)*r,-z+m.sin(a)*r,y+h-(.63 if i%2 else .08)))
            kit['mesh_object']('Pinnacle',verts,[(0,1+i,1+(i+1)%12) for i in range(12)],green)
        for _ in range(64):
            x,z=rand.uniform(33,65),rand.uniform(34,43)
            w,d=rand.uniform(.29,1.06),rand.uniform(.43,1.3)
            kit['building'](field,[(x-w,z-d),(x+w,z-d),(x+w,z+d),(x-w,z+d)],rand.uniform(.34,1.74),rubble,ocre)
    kit['scene_appearance'](field,art/f'relief-{num}.png')
    scene=bpy.context.scene
    scene.camera.location=(64,-149,117)
    scene.camera.data.ortho_scale=132
    kit['aim'](scene.camera,(60,-46,3))
    scene.render.resolution_x,scene.render.resolution_y=1040,744
    scene.cycles.samples=5
    scene.render.filepath=str(art/f'relief-{num}.png')
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(art/f'relief-{num}.blend'),compress=True)
    kit['export_details'](num)
    bpy.ops.render.render(write_still=True)

build(424,False)
build(426,True)
