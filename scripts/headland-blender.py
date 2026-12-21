"""Build the disclosure-only headland using the printed plate and Book 10, 5.4.

The coast points, grouping and stair curve are illustrative. The sea falls
to the climber's right. The narrow western connection is the only land access.
"""
from pathlib import Path
import json
import math as m
import random
import runpy
import sys

import bpy

kit = runpy.run_path(str(Path(__file__).with_name('terrain-blender.py')))
art = kit['ART']
mix, rgb, smooth = kit['pigment'], kit['rgb'], kit['smooth']
random.seed(104195)
# The three exports share the same profile and stair. The silhouette must
# survive a change of checkpoint. See the private headland evidence notes.
end='--later' in sys.argv
marked=end or '--scorched' in sys.argv
sheet=1025 if end else 1023 if marked else 10
shore = [(0,0),(21,0),(23,11),(31,22),(29,34),(35,44),(41,45),(44,36),(51,28),
         (56,25),(66,23),(75,26),(81,33),(84,41),(82,48),(85,56),(81,61),(73,65),
         (63,67),(55,64),(47,60),(42,52),(34,51),(31,58),(37,70),(46,80),(54,90),(0,90)]
trail = [(45,48),(48,53),(52,57),(58,59),(64,59),(70,57),(75,53),(77,48),(77,43),(74,36)]
lengths = [0]
for a,b in zip(trail,trail[1:]):
    lengths.append(lengths[-1] + m.dist(a,b))

def on_path(x,z):
    best,grade = 1e6,0
    for i,((px,pz),(qx,qz)) in enumerate(zip(trail,trail[1:])):
        dx,dz=qx-px,qz-pz
        t=max(0,min(1,((x-px)*dx+(z-pz)*dz)/(dx*dx+dz*dz)))
        distance=m.hypot(x-px-t*dx,z-pz-t*dz)
        if distance < best:
            best,grade=distance,(lengths[i]+t*(lengths[i+1]-lengths[i]))/lengths[-1]
    return best,2.55+grade*15.05

class Crater:
    kind='coast'
    def height(self,x,z):
        if x>90 or z>=90 or z<0 or x<0:
            return -2.6 if x>(54 if z>=90 else 21) else 1.7
        inside = kit['point_in_polygon'](shore,x,z)
        offset=m.sqrt(min(kit['segment_distance_squared'](x,z,shore[i-1],pt)[0] for i,pt in enumerate(shore)))
        if not inside:
            return max(-3.6,-offset*.75)
        angle=m.atan2(z-44,x-63)
        ring=m.hypot((x-63)*.97,(z-44)*1.03)
        edge=smooth(offset/3.4)
        noise=kit['fractal'](x*.32,z*.32,.815)
        radial=1.2*m.sin(9*angle)+.67*m.cos(17*angle+.3)+.75*noise
        rim=m.exp(-((ring-(13.9+radial))/5.8)**2)
        tower=2.6+12.6*rim + 1.55*noise+m.cos(4*angle)*.57 + 3.7*smooth((44-z)/18)
        approach=1.75+5*m.exp(-((x-10+.22*(z-42))/12)**2)+1.7*noise
        weight=smooth((x-40)/12)
        y=approach*(1-weight)+tower*weight
        route,height=on_path(x,z)
        slope=smooth((route-.97)/3.3)
        y=y*slope+height*(1-slope)
        top=smooth((m.hypot(x-73.8,z-35.7)-3.2)/3.2)
        return edge*(top*y+(1-top)*17.6)

    def color(self,x,z,y):
        if y<=0:
            return mix(rgb('84d0c0'),rgb('195162'),-y/3.5)
        noise=kit['fractal'](x*.3,z*.3,.114)
        if marked and x>31 and y<10:
            weight=smooth((x-31)/8)*smooth((10-y)/5)
            rock=mix(rgb('493936'),rgb('1f2324'),.51+noise*.72)
            metal=(.5+.5*m.sin((z+x*.31)*2.7+noise*6))**12
            return mix(rgb('8a7352'),mix(rock,rgb('805a41'),metal*.83),weight)
        if x<38:
            return mix(rgb('9b875a'),rgb('62704f'),.42+.36*noise)
        rock=mix(rgb('4b4646'),rgb('987153'),.24+y/24+noise*.33)
        sulfur=smooth((9-m.hypot(x-63,z-44))/5)
        lip=mix(rock,rgb('c59a56'),sulfur*.72)
        return mix(lip,rgb('d9b988'),.25*smooth((y-9)/5))

bpy.ops.wm.read_factory_settings(use_empty=True)
field=Crater()
grid=kit['terrain_mesh'](field)
(art/f'relief-{sheet}.json').write_text(json.dumps(grid,separators=(',',':'))+'\n')
sea=kit['material']('Bay at the cliff foot','18566b',.84)
kit['mesh_object']('Bay surface',[(-80,-170,0),(220,-170,0),(220,90,0),(-80,90,0)],[(0,1,2,3)],sea)

def ring(name,x,z,phases,sides,rotation,color):
    kit['DETAIL_MESHES'].add(name)
    values,faces=[],[]
    for step,(y,rx,rz) in enumerate(phases):
        for k in range(sides):
            a=2*m.pi*(k+(.5 if sides==4 else 0))/sides
            dx,dz=rx*m.cos(a),rz*m.sin(a)
            values.append((x+dx*m.cos(rotation)-dz*m.sin(rotation),
                           -z-dx*m.sin(rotation)-dz*m.cos(rotation), y))
            if step:
                i=(step-1)*sides
                j=(k+1)%sides
                faces.append((i+k,i+k+sides,i+j+sides,i+j))
    top=(len(phases)-1)*sides
    faces.append(tuple(reversed(range(top,top+sides))))
    kit['mesh_object'](name,values,faces,color)

walls=[kit['material']('Columnar stone '+c,c,.91) for c in ['504442','645048','796253','8b6c55','68544b','997b5e']]
steps=[kit['material']('Pumice '+c,c,.88) for c in ['c1a889','af9374','d8c09a']]
quartz=kit['material']('Quartzite','efe4c7',.58)
if marked:
    steps=[kit['material']('Darkened stone '+c,c,.92) for c in ['6d5947','52463b','92785c']]
for k in range(175):
    a=random.uniform(-m.pi,m.pi)
    r=random.uniform(6.2,22.9)
    x,z=63+r*m.cos(a),44+r*m.sin(a)
    y=field.height(x,z)
    if y<1.1 or on_path(x,z)[0]<2.25 or m.hypot(x-74,z-36)<4.4:
        continue
    w=random.uniform(.34,1.32)
    h=random.uniform(.45,2.5)
    ring('Weathered volcanic columns',x,z,[(max(-.8,y-5),w*1.2,w),(y+h*.6,w*.96,w*.83),
        (y+h,w*.55,w*.56)],random.choice((5,6,7)),a,random.choice(walls))

for n in range(55):
    dist=(n+.5)*lengths[-1]/55
    i=next(i for i in range(9) if lengths[i+1]>dist)
    x,z=trail[i]
    dx,dz=trail[i+1][0]-x,trail[i+1][1]-z
    a=m.atan2(dz,dx)
    t=(dist-lengths[i])/(lengths[i+1]-lengths[i])
    x,z=x+dx*t,z+dz*t
    y=on_path(x,z)[1]+.28
    ring('Carved stair',x,z,[(y-1.34,.91,1.81),(y,.89,1.78)],4,a,random.choice(steps))
ring('Summit platform',74,36,[(14.4,3.95,3.55),(17.7,3.75,3.48),(17.97,3.67,3.38)],8,.3927,quartz)
ring('Summit platform',74,35.7,[(17.95,1.69,1.21),(18.6,1.55,1.18)],8,.3927,quartz)
if not marked:
    ring('Dark stone',74,35.7,[(18.5,1.33,.85),(19.2,1.12,.76),(19.53,.69,.55)],7,.18,walls[0])
if marked and not end:
    # 23 ¶937–939, 1130–1132, 1301–1311. Ice is already breaking up.
    # The fragments are representative and do not imply a safe crossing.
    frost=[kit['material']('Ice '+c,c,.74) for c in ['a1c8cc','cde1d7','7aaabb','c2d9d4']]
    ice=random.Random(10938)
    for i in range(126):
        a=ice.uniform(-1.85,1.07)
        r=ice.uniform(21.2,36)
        x,z=63+r*m.cos(a),44+r*m.sin(a)
        if field.height(x,z)>-.78: continue
        h=ice.uniform(.26,2.3)*smooth((38-r)/14)
        w=ice.uniform(.7,2.52)
        ring('Parting ice',x,z,[(-.9,w,w*.84),(h*.54,w*.96,w*.77),(h,w*.63,w*.45)],ice.randrange(4,8),a,ice.choice(frost))
if end:
    # Epilogue I ¶92, ¶140 and ¶178. Three earthworks and a smaller,
    # separate mound. Spacing is compressed and bearings are unknown.
    earth=kit['material']('Raw earth','aa7950',.97)
    for x,z,w,d,rot in [(22,35,5.3,1.91,.46),(22,42,5.1,1.88,.23),(21,49,5.6,1.8,.1),(34,48,1.42,1.5,0)]:
        y=field.height(x,z)
        h=1.56 if w>3 else .91
        ring('Earthwork',x,z,[(y-1.73,w,d),(y+.27,w,d),(y+h*.85,w*.83,d*.68),(y+h,w*.47,d*.32)],14,rot,earth)
    dark=kit['material']('Rock fissures','282129',.98)
    kit['DETAIL_MESHES'].add('Rock fissures')
    for path in [[(47,40),(50,43),(53,41),(56,44),(58,43),(61,45)],[(53,41),(53,38),(56,35),(56,33)],
                 [(62,29),(64,32),(63,34),(65,38),(63,42)],[(64,46),(66,49),(65,50),(69,54),(69,55)]]:
        kit['road_ribbon'](field,path,dark,.23,'Rock fissures')
kit['scene_appearance'](field,art/f'relief-{sheet}.png')
scene=bpy.context.scene
scene.camera.location=(106,-123,78)
scene.camera.data.ortho_scale=83
kit['aim'](scene.camera,(56,-44,8))
scene.render.resolution_x,scene.render.resolution_y=968,704
scene.cycles.samples=6
scene.render.filepath=str(art/f'relief-{sheet}.png')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(art/f'relief-{sheet}.blend'),compress=True)
kit['export_details'](sheet)
bpy.ops.render.render(write_still=True)
