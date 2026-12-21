"""A floating, north-up relief study. No continental coordinates are implied.

Omnibus 3.15 ¶168–182, 206–207 and 495–497. The mesa/valley/range
ordering and northward fracture are attested. Slopes and scale are schematic.
"""
import json
import math as m
import random
import runpy
from pathlib import Path
import bpy

kit = runpy.run_path(str(Path(__file__).with_name("terrain-blender.py")))
art = kit["ART"]
mix, rgb, smooth = kit["pigment"], kit["rgb"], kit["smooth"]
random.seed(315173)

def spine(x):
    return 17 + 4.2*m.sin(.096*x) + 2*m.sin(.28*x)

def crack(z):
    return 47 + (54-z)*.13 + 1.3*m.sin(.5*z) + .6*m.sin(1.13*z)

def mesa(x,z):
    return m.hypot((x-41)*.93,(z-59)*1.05)+.65*m.sin(x*.65+z*.27)

class Plain:
    kind="coast"
    def height(self,x,z):
        noise=kit["fractal"](x*.23,z*.23,.32)
        n2=kit["fractal"](x*.47,z*.47,.12)
        base=2.4+.45*m.sin(x*.18+z*.096)+.9*noise+.16*n2
        # Tilted ridges merge into a single spine across the far valley.
        inner=z-spine(x)+noise*1.45
        wall=11.4+3*m.sin(.27*x)+1.7*m.cos(.65*x)+4.3*noise+1.8*n2
        wall*=smooth(min(x+1,120-x)/11)
        y=base+wall*m.exp(-abs(inner/7.6)**1.63)
        y+=2.2*m.exp(-((inner-11)/10)**2)*(1+.4*m.cos(x*.7+z*.33))
        y+=11*smooth((10-mesa(x,z)+noise)/2.15)
        y+=2.2*m.exp(-((x-51)**2+(z-50)**2)/126)
        d=abs(x-crack(z))
        if z<57:
            y=1.12+(y-1.12)*smooth((d-.56)/1.98)
        return max(.65,y)

    def color(self,x,z,y):
        noise=kit["fractal"](x*.27,z*.27,.81)
        grass=mix(rgb("738053"),rgb("d1b472"),.49+.42*noise)
        ash=mix(rgb("322f36"),rgb("807973"),.21+.34*noise+max(0,y-10)*.048)
        colour=mix(grass,ash,smooth((y-3.8)/5))
        if mesa(x,z)<13:
            colour=mix(rgb("986049"),rgb("e6be81"),.15+y/17+.17*noise)
        if z<57:
            colour=mix(rgb("542832"),colour,smooth((abs(x-crack(z))-.67)/1.03))
        return colour

bpy.ops.wm.read_factory_settings(use_empty=True)
field=Plain()
grid=kit["terrain_mesh"](field)
(art/"relief-3.json").write_text(json.dumps(grid,separators=(",",":"))+"\n")
basalt=[kit["material"]("Faceted basalt",c,.87) for c in ["585359","645956","35343a","7a6d63"]]
stone=[kit["material"]("Fresh talus",c,.85) for c in ["82604f","c19e6b","9d745b"]]
def outcrop(x,z,r,h,materials):
    name="Rock fragments"
    kit["DETAIL_MESHES"].add(name)
    y=field.height(x,z)
    count=random.randint(5,7)
    lean=random.uniform(-.35,.35)
    angle=random.random()*6.28
    vertices=[]
    faces=[]
    for j,(height,w) in enumerate([(max(.1,y-max(3,r*2.7)),1.25),(y+.68*h,.95),(y+h,.55)]):
        for i in range(count):
            a=angle+i*2*m.pi/count
            vertices.append((x+r*w*m.cos(a)+lean*h*.5*j,-z-r*w*m.sin(a),height+.12*r*m.sin(a)))
            if j:
                k=(i+1)%count
                b=(j-1)*count
                faces.append((b+i,b+i+count,b+k+count,b+k))
    faces.append(tuple(reversed(range(2*count,3*count))))
    kit["mesh_object"](name,vertices,faces,random.choice(materials))
for _ in range(285):
    x=random.uniform(4,116)
    z=spine(x)+random.uniform(-4,7)
    if abs(x-crack(z))<3.25: continue
    outcrop(x,z,random.uniform(.52,1.75),random.uniform(.7,4.6),basalt)
for _ in range(142):
    x=random.gauss(51,7.5)
    z=random.gauss(49,6)
    if mesa(x,z)<9 or abs(x-crack(z))<1.8: continue
    outcrop(x,z,random.uniform(.17,.98),random.uniform(.18,1.06),stone)
kit["scene_appearance"](field,art/"relief-3.png")
scene=bpy.context.scene
scene.camera.location=(89,-147,108)
scene.camera.data.ortho_scale=129
kit["aim"](scene.camera,(60,-41,5))
scene.render.resolution_x,scene.render.resolution_y=1024,704
scene.cycles.samples=6
scene.render.filepath=str(art/"relief-3.png")
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(art/"relief-3.blend"),compress=True)
kit["export_details"](3)
bpy.ops.render.render(write_still=True)
