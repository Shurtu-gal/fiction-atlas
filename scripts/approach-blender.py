"""Original schematic of the northern approach. Omnibus III, 24.2, 24.8, 24.14.

Only the relationships of mountain, park, road, hill, open ground, dry ditch,
bridge, gate and rising city are claimed. The architecture is illustrative.
"""
import math as m
import json
from pathlib import Path
import runpy
import random
import bpy

kit=runpy.run_path(str(Path(__file__).with_name("terrain-blender.py")))
art=kit["ART"]
mix,rgb,smooth=kit["pigment"],kit["rgb"],kit["smooth"]
rand=random.Random(32448)
road=[(58,-5),(56,7),(63,13),(65,20),(58,28),(60,37),(60,61),(60,74),(60,102)]
def distance(x,z):
    return m.sqrt(min(kit["segment_distance_squared"](x,z,p,q)[0] for p,q in zip(road,road[1:])))

class Flank:
    kind="coast"
    def height(self,x,z):
        noise=kit["fractal"](x*.25,z*.25,.48)
        mountain=18.7*m.exp(-((x-13.5-.08*z)/16.6)**2-((z-46)/36)**2)
        hill=4.15*m.exp(-((x-49)/6.5)**2-((z-40)/5.9)**2)
        ridge=2.13*m.exp(-((z-34-.028*x)/5)**2)
        park=1.54*m.exp(-((z-5)/5.7)**2)
        valley=3.2+ridge+hill+park+.28*noise+mountain*(1+.08*noise+.047*m.cos(x*.7+z*.4))
        moat=2.52*smooth((z-63.6)/3.1)*smooth((72.3-z)/2.6)*smooth((x-26)/19)
        city=.83*smooth((z-69)/5)+5.83*smooth((z-75)/18)
        return max(.3,valley+city-moat)
    def color(self,x,z,h):
        noise=kit["fractal"](x*.24,z*.24,.24)
        meadow=mix(rgb("a69c63"),rgb("c7af72"),.44+noise*.58)
        wooded=mix(rgb("516844"),rgb("87934d"),.51+noise*.62)
        park=max(smooth((34-z+noise*5)/9),smooth((45-x)/15))
        base=mix(meadow,wooded,park)
        base=mix(base,rgb("958c79"),smooth((h-10)/11)*.68)
        if z>62 and x>34:
            base=mix(base,rgb("795842"),smooth((3.2-h)/2.4))
        if z>74:
            base=mix(base,rgb("a79370"),smooth((z-74)/3))
        return mix(rgb("e8c787"),base,smooth((distance(x,z)-.64)/.83))

bpy.ops.wm.read_factory_settings(use_empty=True)
field=Flank()
grid=kit["terrain_mesh"](field)
(art/"relief-324.json").write_text(json.dumps(grid,separators=(",",":"))+"\n")
mat=kit["material"]
stone=mat("Grey limestone","a49579",.94)
cope=mat("Sunlit coping","d9c69c",.88)
bronze=mat("Bronze doors","865232",.65)
slate=mat("Blue slate","3c5660",.85)
chestnut=mat("Chesnut tiles","925d43",.89)
office=mat("Plaster","d3b98b",.93)
def block(name,x,z,lo,hi,w,d,material):
    kit["DETAIL_MESHES"].add(name)
    corners=[(x-w/2,-z-d/2),(x+w/2,-z-d/2),(x+w/2,-z+d/2),(x-w/2,-z+d/2)]
    vertices=[(a,b,y) for y in (lo,hi) for a,b in corners]
    faces=[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)]+[(4,5,6,7)]
    kit["mesh_object"](name,vertices,faces,material)

for x in [37,45,53,67,75,83,91,99]:
    base=field.height(x,74)
    block("Northern wall",x,74,base-1.8,base+5.0,8,2.3,stone)
    block("Coping",x,74,base+4.94,base+5.23,8,2.49,cope)
    for j in [-3,-1,1,3]:
        block("Merlon",x+j,73.25,base+5.2,base+5.88,1.17,.7,cope)
for x in [41,56,64,79,95]:
    kit["tower"](field,x,74,2.23 if x in [56,64] else 1.7,7.8 if x in [56,64] else 6,stone,slate)
block("Gate arch",60,74,8.67,11.36,6.78,3.4,stone)
block("Gate lintel",60,74,11.26,11.65,7,3.6,cope)
for x in [59.1,60.9]:
    block("Sheeted doors",x,74,3.73,8.77,1.75,.73,bronze)
# The raised deck sits on stone piers. There is no water plane in the ditch.
for i in range(12):
    z=62+i
    h=3.42+(z-62)*.07
    block("Stone bridge",60,z,h-.62,h,3.22,1.04,cope)
    for x in [58.43,61.57]: block("Stone parapet",x,z,h-.51,h+.48,.31,1.02,stone)
    if i in [3,8]: block("Stone pier",60,z,.3,h-.25,2.85,1.17,stone)
for row in [79,84,88]:
    for i in range(13):
        x=36+5.4*i+rand.uniform(-.65,.65)
        z=row+rand.uniform(-.54,.54)
        if abs(x-60)<3.65: continue
        w,d=rand.uniform(1.55,2.33),rand.uniform(.93,1.41)
        kit["building"](field,[(x-w,z-d),(x+w,z-d),(x+w,z+d),(x-w,z+d)],
                        rand.uniform(1.14,3.26),rand.choice([stone,office]),rand.choice([slate,chestnut]),True)

leaves=[mat("Park canopy",t,.95) for t in ["526a41","657c47","84924f","385c43","8c9e62"]]
kit["DETAIL_MESHES"].add("Coppice")
for _ in range(630):
    x,z=rand.uniform(3,114),rand.uniform(2,80)
    if z>32 and x>35 or distance(x,z)<2.8: continue
    if m.cos(x*.22-z*.3)+m.sin(z*.13+x*.4) < -.65: continue
    y=field.height(x,z)
    radius=rand.uniform(.76,1.65)
    high=rand.uniform(1.7,3.87)
    points,faces=[],[]
    for j,(h,s) in enumerate([(-1.2,.23),(.36*high,1),(.78*high,.73),(high,.31)]):
        for i in range(5):
            a=i*m.tau/5+j*.19
            points.append((x+radius*s*m.cos(a),-z+radius*s*m.sin(a),y+h))
            if j:
                b=(j-1)*5
                faces.append((b+i,b+(i+1)%5,b+5+(i+1)%5,b+5+i))
    faces.append(tuple(range(15,20)))
    kit["mesh_object"]("Coppice",points,faces,rand.choice(leaves))
kit["scene_appearance"](field,art/"relief-324.png")
scene=bpy.context.scene
scene.camera.location=(24,76,95)
scene.camera.data.ortho_scale=120
kit["aim"](scene.camera,(59,-47,4))
scene.render.resolution_x,scene.render.resolution_y=1040,744
scene.cycles.samples=6
scene.render.filepath=str(art/"relief-324.png")
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(art/"relief-324.blend"),compress=True)
kit["export_details"](324)
bpy.ops.render.render(write_still=True)
