"""Assemble the interactive model and bake ambient visibility in Blender.

Three spatial light probes cover the tower, the archway and Hanbi Pavilion.
The data is indexed by local metres so simplified phone meshes can sample
the very same bake. No per-vertex data, extra UVs or camera-facing images.
"""
from hashlib import sha256
from math import cos, pi, sin, sqrt
from pathlib import Path
import json
import sys
import time

import numpy as np

cache = Path('qa/bake')
output = Path('materials')
spec = json.loads((cache/'assembly.json').read_text())
side = 2048
nrays = 54


def pack():
    from PIL import Image
    atlas = np.load(cache/'sky.npy')
    assert atlas.shape == (side, side) and np.all(np.isfinite(atlas))
    assert .18 < np.mean(atlas) < .99
    dest = output/'visibility.webp'
    # Luminance only. No gamma conversion is performed by the viewer.
    Image.fromarray(np.uint8(np.clip(atlas*255+.5, 0, 255))).save(dest, quality=95, method=6)
    check = np.float32(Image.open(dest).convert('L')) / 255
    error = np.sqrt(((atlas-check)**2).mean())
    assert error < .04, error
    meta = dict(volumes=spec['volumes'], size=side, rays=nrays, rmse=round(float(error), 6),
                statistics=json.loads((cache/'notes.json').read_text()),
                sha256={dest.name: sha256(dest.read_bytes()).hexdigest()})
    (output/'visibility.json').write_text(json.dumps(meta, indent=2)+'\n')
    print('Visibility map:', dest.stat().st_size, 'bytes. RMS error', error)


if '--pack' in sys.argv:
    pack()
    sys.exit(0)

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.render.resolution_x = 1600
scene.render.resolution_y = 1000
scene.render.resolution_percentage = 100
scene.world = bpy.data.worlds.new('Nanming sky')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.48, .64, .85, 1.)
scene.world.node_tree.nodes['Background'].inputs[1].default_value = .62
scene.view_settings.view_transform = 'AgX'
names = dict(tower='甲秀楼', bridge='浮玉桥与鳌矶', gate='城南胜迹', pavilion='涵碧亭')


def packed(filename):
    img = bpy.data.images.load(str(Path(filename).resolve()))
    img.pack()
    return img


decoration = packed(output/'carvings.webp')
decoration.colorspace_settings.name = 'Non-Color'
inscriptions = packed('src/lettering.png')
weather = packed(output/'patina.webp')
weather.colorspace_settings.name = 'Non-Color'


def finish(nt, bs, ink, material):
    """Share the web finish atlas, mirrored within each guarded quadrant."""
    col, row, mean, scale, amount = {
        'tile': (0, 0, .405, 1.81, .006),
        'clay': (1, 0, .332, 1.56, .009),
        'timber': (0, 1, .26, 1.08, .004),
        'lime': (1, 1, .682, .864, .012),
    }[material]
    link = nt.links.new
    def add(kind, x, y, op=None):
        n = nt.nodes.new('ShaderNode'+kind)
        n.location = (x,y)
        if op:
            n.operation = op
        return n
    coords=add('TexCoord',-1750,0)
    uv=add('CombineXYZ',-950,0)
    axes=[(.991,.977,.127),(-.151,.229,1.)]
    if material=='tile':
        axes=[(.951,.078,.268),(.127,.988,.275)]
    for j,axis in enumerate(axes):
        y=50-j*260
        dot=add('VectorMath',-1530,y,'DOT_PRODUCT')
        link(coords.outputs['Object'],dot.inputs[0])
        dot.inputs[1].default_value=tuple(scale*a for a in axis)
        repeat=add('Math',-1330,y,'PINGPONG')
        repeat.inputs[1].default_value=1.
        link(dot.outputs['Value'],repeat.inputs[0])
        guard=add('Math',-1140,y,'MULTIPLY_ADD')
        guard.inputs[1].default_value=.47
        guard.inputs[2].default_value=.015+.5*(col if j==0 else 1-row)
        link(repeat.outputs[0],guard.inputs[0])
        link(guard.outputs[0],uv.inputs[j])
    tex=add('TexImage',-773,0)
    tex.image=weather
    link(uv.outputs[0],tex.inputs['Vector'])
    grain=add('RGBToBW',-497,-35)
    link(tex.outputs['Color'],grain.inputs[0])
    ink.location=(-481,412)
    factor=add('Math',-315,150,'MULTIPLY_ADD')
    gain=1.79 if material=='lime' else 1.36
    factor.inputs[1].default_value=gain
    factor.inputs[2].default_value=1-mean*gain
    link(grain.outputs[0],factor.inputs[0])
    pigment=add('MixRGB',-104,331)
    pigment.blend_type='MULTIPLY'
    pigment.inputs[0].default_value=1.
    link(ink.outputs['Color'],pigment.inputs[1])
    link(factor.outputs[0],pigment.inputs[2])
    link(pigment.outputs[0],bs.inputs['Base Color'])
    bump=add('Bump',-109,-104)
    bump.inputs['Strength'].default_value=.397
    bump.inputs['Distance'].default_value=amount
    link(grain.outputs[0],bump.inputs['Height'])
    link(bump.outputs['Normal'],bs.inputs['Normal'])
    bs.location=(121,196)
    nt.nodes['Material Output'].location=(484,196)


def shader(title, rough=.61, metal=0., mode='', alpha=False, lamp=False, surface=None):
    mat = bpy.data.materials.new(title)
    mat.use_nodes = True
    nt = mat.node_tree
    link = nt.links.new
    bs = nt.nodes['Principled BSDF']
    bs.inputs['Roughness'].default_value = rough
    bs.inputs['Metallic'].default_value = metal
    node = nt.nodes.new('ShaderNodeVertexColor')
    node.layer_name = 'Pigment'
    node.location = (-370, 215)
    link(node.outputs['Color'], bs.inputs['Base Color'])
    if surface:
        finish(nt,bs,node,surface)
    if lamp:
        link(node.outputs['Color'], bs.inputs['Emission Color'])
        bs.inputs['Emission Strength'].default_value = 1.09
    if mode:
        tex = nt.nodes.new('ShaderNodeTexImage')
        tex.image = decoration if mode == 'relief' else inscriptions
        tex.location = (-878, -90)
        if alpha:
            link(tex.outputs['Alpha'], bs.inputs['Alpha'])
            if hasattr(mat, 'blend_method'):
                mat.blend_method = 'HASHED'
        if mode == 'relief':
            separate = nt.nodes.new('ShaderNodeSeparateColor')
            separate.location = (-635, -131)
            link(tex.outputs['Color'], separate.inputs[0])
            combine = nt.nodes.new('ShaderNodeCombineColor')
            combine.location = (-438, -131)
            combine.inputs[2].default_value = 1
            link(separate.outputs[0], combine.inputs[0])
            link(separate.outputs[1], combine.inputs[1])
            normal = nt.nodes.new('ShaderNodeNormalMap')
            normal.location = (-218, -151)
            normal.inputs['Strength'].default_value = .93
            link(combine.outputs[0], normal.inputs['Color'])
            link(normal.outputs[0], bs.inputs['Normal'])
    return mat


palette = {
    '结构': shader('朱漆与木构', .57, surface='timber'),
    '石材': shader('石灰岩与灰浆', .76, surface='lime'),
    '瓦作': shader('旧绿釉', .375, surface='tile'),
    '陶脊': shader('红陶与脊饰', .486, surface='clay'),
    '门窗': shader('玻璃与背板', .265, .091),
    '灯火': shader('丝绢与灯具', .47, lamp=True),
    '雕花': shader('透雕与瓦当', .53, mode='relief', alpha=True),
    '纹样': shader('石雕彩绘', .67, mode='relief'),
    '漆牌': shader('分板漆地', .34, .068),
    '贴金': shader('金箔与暗金侧壁', .29, .72),
    '匾额': shader('金字', .33, .58, mode='ink', alpha=True)
}


def mesh(collection, name, pos, tris, c, kind, uv=None):
    # Right-handed Three.js Y up to Blender Z up.
    p = np.ascontiguousarray(pos[:, [0, 2, 1]], np.float32)
    p[:, 1] *= -1
    idx = np.ascontiguousarray(tris, np.int32).ravel()
    data = bpy.data.meshes.new(name)
    data.vertices.add(len(p))
    data.vertices.foreach_set('co', p.ravel())
    data.loops.add(len(idx))
    data.loops.foreach_set('vertex_index', idx)
    data.polygons.add(len(idx)//3)
    data.polygons.foreach_set('loop_start', np.arange(0, len(idx), 3, dtype=np.int32))
    data.update(calc_edges=True)
    # The export already splits hard edges for every pier, beam and facet.
    # Keep the shared vertex normals on the curved tiles and lion masks.
    data.polygons.foreach_set('use_smooth', np.ones(len(idx)//3, np.bool_))
    colors = np.ones((len(c), 4), np.float32)
    colors[:, :3] = np.clip(c, 0, 1)**2.2
    attr = data.color_attributes.new('Pigment', 'BYTE_COLOR', 'POINT')
    attr.data.foreach_set('color', colors.ravel())
    if uv is not None:
        coords = np.ascontiguousarray(uv[idx], np.float32)
        coords[:, 1] = 1.-coords[:, 1]
        uvmap = data.uv_layers.new(name='Carved panels')
        uvmap.data.foreach_set('uv', coords.ravel())
    data.materials.append(palette[kind])
    ob = bpy.data.objects.new(name, data)
    collection.objects.link(ob)
    return ob


def signs(coll, rows):
    for sign in rows:
        text, a, w, h = [sign[k] for k in ('text', 'a', 'w', 'h')]
        left, top, width, height = spec['inscriptions'][text]
        tt = np.float32([[0, 1], [1, 1], [1, 0], [0, 0]])
        uv = (np.float32([left, top])+tt*np.float32([width, height]))/np.float32(inscriptions.size[:])
        pos = np.float32([sign['p'] for i in range(4)])
        pos[:, 0] += w*(tt[:, 0]-.5)*cos(a) + .007*sin(a)
        pos[:, 1] -= h*(tt[:, 1]-.5)
        pos[:, 2] -= w*(tt[:, 0]-.5)*sin(a) - .007*cos(a)
        mesh(coll, text, pos, [[0, 1, 2], [0, 2, 3]], np.float32([[1., .786, .327]]*4), '匾额', uv)

def read_part(part):
    key=part['name']
    def fetch(tag, typ=np.float32, shape=3):
        return np.fromfile(cache/(key+'-'+tag+'.raw'), dtype=typ).reshape(-1, shape)
    pos, color, kinds, tris = fetch('xyz'), fetch('mark'), fetch('kind', shape=1).ravel(), fetch('tris', np.int32)
    assert len(pos)==part['count'] and tris.max()<len(pos)
    # Endpoints that land precisely on a hip can share a position.
    triangle = pos[tris]
    cross = np.cross(triangle[:, 1]-triangle[:, 0], triangle[:, 2]-triangle[:, 0])
    valid = np.sum(cross*cross, axis=1)>1.e-17
    return pos, color, kinds, tris[valid]


def assemble(part):
    key=part['name']
    coll=bpy.data.collections.new(names[key])
    scene.collection.children.link(coll)
    pos, color, kind, tris = read_part(part)
    code = kind[tris[:, 0]].astype('i')
    classes = np.full(len(tris), '结构', dtype='<U3')
    red,green,blue=color[tris[:,0]].T
    classes[(code==0)&(red>.451)&(red>1.28*green)&(green>.232)&(blue<.42)]='陶脊'
    for title, values in [('石材',[8,10,12,18,108,109]), ('瓦作',[11]), ('门窗',[2]), ('灯火',[1,19]),
                          ('雕花',[101,102,103,104,107]), ('纹样',[100,105,106]),
                          ('漆牌',[128]), ('贴金',[129])]:
        classes[np.isin(code, values)]=title
    values = {100:[.867,.841,.804], 101:[.908,.871,.808], 102:[.194,.126,.106],
              103:[.356,.198,.136], 104:[.443,.537,.48], 105:[.128,.372,.354],
              106:[.746,.471,.226], 107:[.902,.863,.801]}
    # Split the tower at the soffits so its storeys can be edited separately.
    group=np.zeros(len(tris), np.int32)
    if key=='tower':
        mean=pos[tris,1].mean(axis=1)
        for split in [9.93,11.56,14.48,16.131,18.848,22.77]:
            group+=mean>split
    for ix in range(1+int(group.max())):
        for role in np.unique(classes):
            part_tris=tris[(group==ix)&(classes==role)]
            if not len(part_tris):
                continue
            ids, local=np.unique(part_tris.ravel(),return_inverse=True)
            marks=color[ids]
            uv=None
            if role=='石材':
                lion=kind[ids]>107
                marks[lion]=np.float32([.881,.862,.829])*(.637+.354*marks[lion,2:3])
            if role in ('雕花','纹样'):
                uv=marks[:, :2].copy()
                for n,tint in values.items():
                    marks[kind[ids]==n]=tint
            mesh(coll, '%s %02d · %s'%(names[key],ix+1,role), pos[ids], local, marks, role, uv)
    signs(coll, part['signs'])
    print('Assembled', key, len(tris),'nondegenerate faces', flush=True)
    # Openwork and painted details already have local AO in carvings.webp.
    # Exclude those rectangles from the spatial cast so openings stay clear.
    return pos, tris[(code<100)|(code>107)]


def save():
    key = bpy.data.lights.new('南明河西照',type='SUN')
    key.energy=2.14
    key.angle=.103
    obj=bpy.data.objects.new(key.name, key)
    scene.collection.objects.link(obj)
    obj.location=(-7.9,-4.9,9.3)
    obj.rotation_euler=Vector((.79,.49,-.93)).to_track_quat('-Z','Y').to_euler()
    for label,eye,aim,lens in [('临水观楼',(-40.827,-44.813,3.07),(0.,0.,11.5),45),
                                ('牌坊',(-82.,0.,5.9),(-64.7,0.,7.29),31),
                                ('飞檐',(-10.,-15.4,13.5),(0.,-1.4,16.33),35),
                                ('寿纹花窗',(-24.9,4.55,5.764),(0.,-.91,13.712),28),
                                ('卷脊石雕',(-76.86,-.19,5.573),(-64.717,.05,9.692),31)]:
        cam=bpy.data.cameras.new(label)
        cam.lens=lens
        obj=bpy.data.objects.new(label,cam)
        obj.location=eye
        obj.rotation_euler=(Vector(aim)-obj.location).to_track_quat('-Z','Y').to_euler()
        scene.collection.objects.link(obj)
        if label=='临水观楼':
            scene.camera=obj
    for area in bpy.context.screen.areas if bpy.context.screen else []:
        if area.type=='VIEW_3D':
            vp=area.spaces.active
            vp.shading.color_type='VERTEX'
            vp.region_3d.view_location=(-15,0,9)
            vp.region_3d.view_distance=77.
    bpy.ops.wm.save_as_mainfile(filepath=str((output/'JiaxiuArchitecture.blend').resolve()),compress=True)


def probe(key, config, source, foundation, atlas):
    start=time.time()
    X,Y,Z=config['dims']
    size=np.float64(config['extent'])
    base=np.float64(config['origin'])
    step=size/np.float64([X,Y,Z])
    points, cells=source
    f, t=foundation
    # The bridge parapets, deck and exposed stone are also occluders.
    include=((f>base-3)&(f<base+size+3)).all(axis=1)
    union=np.vstack([cells,t[include[t].any(axis=1)]+len(points)])
    verts=np.vstack([points,f])
    ix, remap=np.unique(union.ravel(),return_inverse=True)
    tree=BVHTree.FromPolygons(verts[ix].tolist(),remap.reshape(-1,3).tolist(),all_triangles=True)
    cast=tree.ray_cast
    nearest=tree.find_nearest
    # A Fibonacci sphere weights diffusely lit upper directions a little
    # more than ground bounce. Sample in scene metres, independent of UVs.
    rays=[]
    for i in range(nrays):
        y=2*(i+.5)/nrays-1
        r=sqrt(1-y*y)
        a=i*2.39996322972865
        rays.append((Vector((r*sin(a),y,r*cos(a))),1+.526*y))
    radius=2.35 if key=='tower' else 1.76
    weight=1/sum(w for _,w in rays)
    volume=np.ones((Y,Z,X),np.float32)
    xs,ys,zs=[(base[i]+step[i]*(np.arange(n)+.5)).tolist() for i,n in enumerate((X,Y,Z))]
    hits=0
    for j,y in enumerate(ys):
        for k,z in enumerate(zs):
            for i,x in enumerate(xs):
                p=Vector((x,y,z))
                if nearest(p,radius)[0] is None:
                    continue
                blocked=0.
                for d,w in rays:
                    distance=cast(p,d,radius)[3]
                    if distance is not None:
                        blocked+=w*(1-distance/radius)**1.42
                volume[j,k,i]=1-blocked*weight
                hits+=1
        if j%16==0:
            print(key,'layer',j+1,'of',Y,'elapsed',round(time.time()-start,1),flush=True)
    assert volume.min()<.46 and volume.max()>.92
    for j in range(Y):
        i=(j%(side//X))*X
        k=config['offset']+(j//(side//X))*Z
        atlas[k:k+Z,i:i+X]=volume[j]
    info=dict(sampled=hits,mean=round(float(volume.mean()),6),minimum=round(float(volume.min()),6),
              maximum=round(float(volume.max()),6),triangles=len(union))
    print('Baked',key,info,flush=True)
    return info


meshes={part['name']:assemble(part) for part in spec['assembly']}
save()
atlas=np.zeros((side,side),np.float32)
stats={name:probe(name,volume,meshes[name],meshes['bridge'],atlas) for name,volume in spec['volumes'].items()}
np.save(cache/'sky.npy',atlas)
(cache/'notes.json').write_text(json.dumps({'blender':bpy.app.version_string,**stats},indent=2)+'\n')
