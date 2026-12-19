"""Rebuild the shoot library. Blender coordinates are Z-up, one unit per crown.
No photos are projected onto the leaves. The smaller meshes use visibility,
normals and coverage traced through the actual folded blades of their parent.
"""
import base64
import hashlib
import json
import math
from pathlib import Path
import random
import struct
import sys

OUT = Path('materials')
CELL = 128
SIDE = CELL * 4
RAW = Path('flora.rgba')
META = OUT / 'flora.json'

if '--pack' in sys.argv:
    from PIL import Image
    image = Image.frombytes('RGBA', (SIDE, SIDE), RAW.read_bytes())
    path = OUT / 'flora.webp'
    image.save(path, 'WEBP', quality=90, method=6)
    data = json.loads(META.read_text())
    data['sha256'] = {path.name: hashlib.sha256(path.read_bytes()).hexdigest()}
    META.write_text(json.dumps(data, separators=(',', ':')) + '\n')
    print('Library bytes', META.stat().st_size, path.stat().st_size)
    sys.exit()

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
species = ('Laurel', 'Plane', 'Willow', 'Ivy')
materials = []
for name, rgb in [('Deep leaves', (.039, .099, .029)), ('Spring growth', (.135, .238, .049)),
                  ('Twigs', (.091, .051, .026))]:
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb, 1)
    m.roughness = .64
    materials.append(m)

TAU = math.tau
up = Vector((0, 0, 1))
zero = Vector((0, 0, 0))
atlas = bytearray(SIDE * SIDE * 4)
rand = random.Random(253028).uniform

def angle(a):
    return Vector((math.cos(a), math.sin(a), 0))

def u8(f):
    return max(0, min(255, round(255 * f)))

def packed(blob):
    return base64.b64encode(blob).decode('ascii')

class Mesh:
    def __init__(self):
        self.points, self.faces, self.values, self.uv = [], [], [], []

    def vertex(self, point, value=0, uv=(0, 0)):
        self.values.append(value)
        self.uv.append(uv)
        self.points.append(point)
        return len(self.points) - 1

    def stem(self, a, b, ra, rb):
        v = (b-a).normalized()
        u = v.orthogonal().normalized()
        w = v.cross(u)
        n = len(self.points)
        for i in range(3):
            d = u * math.cos(TAU*i/3) + w * math.sin(TAU*i/3)
            self.vertex(a + d * ra)
            self.vertex(b + d * rb)
        for i in range(3):
            l, r = n+2*i, n+2*((i+1)%3)
            self.faces.extend(((l,r,l+1), (r,r+1,l+1)))

    def blade(self, origin, heading, length, width, pitch, roll, value, kind):
        forward = heading * math.cos(pitch) + up * math.sin(pitch)
        right = up.cross(heading).normalized()
        normal = forward.cross(right)
        right = right * math.cos(roll) + normal * math.sin(roll)
        normal = forward.cross(right)
        curl = rand(.07, .29)
        sweep = rand(-.095, .095)
        # Two creases on the midrib, a keeled cross section and a drooping tip.
        p = self.vertex(origin, value*.71, (.5, 0))
        for t, span in ((.30, 1 if kind == 3 else .80), (.64, .69 if kind == 3 else 1)):
            mid = origin + length * (forward*t - normal*curl*t*t + right*sweep*t*t)
            for sign in (-1, 0, 1):
                pt = mid + width * span * (right*sign - normal*(abs(sign)*.27))
                self.vertex(pt, value*(.92 + .09*t + .07*sign), (.5+.5*sign, t))
        self.vertex(origin + length*(forward - normal*curl + right*sweep),
                    value*1.04, (.5, 1))
        self.faces.extend((p+i,p+k,p+j) for i,j,k in (
            (0,2,1),(0,3,2),(1,2,4),(2,5,4),(2,3,5),(3,6,5),(4,5,7),(5,6,7)))

    def tree(self):
        return BVHTree.FromPolygons(self.points, self.faces, all_triangles=True)

    def visibility(self, tree):
        # The same short-range diffuse occlusion travels with a leaf at all distances.
        rays = [angle(i*2.39996) * math.sqrt(1-z*z) + up*z
                for i in range(13) for z in [(i+.47)/13]]
        for i in range(len(self.points)-1):
            if not self.values[i] or self.uv[i] != (.5,0):
                continue
            c = self.points[i+5]
            clear = sum(tree.ray_cast(c+.009*d,d,.38)[0] is None for d in rays)
            for j in range(i,i+8):
                self.values[j] *= .57 + .43*clear/len(rays)

    def export(self, name):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.points, [], self.faces)
        mesh.update()
        assert not mesh.validate(), name
        for m in materials:
            mesh.materials.append(m)
        for f in mesh.polygons:
            tone = self.values[f.vertices[0]]
            f.material_index = 2 if not tone else int(tone > .707)
        attr = mesh.attributes.new('Sun and ambient visibility', 'FLOAT', 'POINT')
        attr.data.foreach_set('value', self.values)
        layer = mesh.uv_layers.new(name='Midrib')
        layer.data.foreach_set('uv', [k for loop in mesh.loops for k in self.uv[loop.vertex_index]])
        vb = bytearray()
        for i, v in enumerate(mesh.vertices):
            vb += struct.pack('<3h3b3B', *(round(x * 20000) for x in v.co),
                              *(round(x * 127) for x in v.normal), u8(self.values[i]),
                              *(u8(x) for x in self.uv[i]))
        ib = b''.join(struct.pack('<3H', *t.vertices) for t in mesh.polygons)
        return mesh, [packed(vb), packed(ib)]

def create_shoot(kind):
    mesh = Mesh()
    if kind < 2:
        # Small lateral shoots grow around a woody fork. Vary the pitch and
        # phyllotaxis rather than rotating a single photograph around the trunk.
        spokes = 8 if kind == 0 else 7
        for j in range(spokes):
            a = j*TAU/spokes + rand(-.19,.19)
            bend = rand(-.45,.45)
            radial = rand(.249,.358)
            lift = rand(-.077,.046)
            pt = lambda t: angle(a+bend*t)*radial*t + up*(-.117+.21*math.sin(t*2.38)+lift*t)
            q = pt(0)
            for t in (.39, .68, 1):
                p = pt(t)
                mesh.stem(q, p, .0052-.003*t, .004-.003*t)
                q = p
            n = 10 if kind == 0 else 9
            for i in range(n):
                t = .19 + .79*(i+rand(-.18,.18))/(n-1)
                d = angle(a+bend*t+(-1 if i%2 else 1)*rand(.49,1.45))
                length = rand(.096,.168) * (1-t*.105)
                mesh.blade(pt(t),d,length,length*rand(.22,.305)*(1 if kind == 0 else 1.26),
                           rand(-.22,.93)-.24*t,rand(-.87,.82),rand(.48,.95),kind)
    else:
        # Gravity follows local +Y. Each separate stem has its own hanging curve.
        for j in range(4 if kind == 2 else 5):
            x = (j/(3 if kind == 2 else 4)-.5)*.658
            end = rand(.21,.439)
            offset = rand(-.08,.096)
            pt = lambda t: Vector((x*(.31+.69*t)+(.021 if kind == 2 else .059)*math.sin(6*t+j),
                                  -.48+(end+.48)*t, offset+.12*math.sin(3.09*t)))
            n = 14 if kind == 2 else 10
            for i in range(n):
                t = i/n
                if i%2 == 0:
                    mesh.stem(pt(t),pt(t+2/n),.006-.003*t,.004-.002*t)
                d = angle(math.pi*.5+(1 if i%2 else -1)*rand(.41,1.2))
                length = rand(.123,.207)*(1-.415*t)
                mesh.blade(pt(t),d,length,length*(.12 if kind == 2 else .486),
                           rand(-.48,.613),rand(-1.1,.71),rand(.53,.91),kind)
    return mesh

def project(mesh, cell, front=False, scale=1):
    # A small branch, never a whole tree, is the far mesh's unit of detail.
    # RGBA = irradiance, tangent normal XY, sample coverage.
    tree = mesh.tree()
    x, y = (cell%4)*CELL, (cell//4)*CELL
    axis = Vector((0,-1,0)) if front else up
    vertical = Vector((0,0,1)) if front else Vector((0,1,0))
    horizontal = Vector((1,0,0))
    for j in range(CELL):
        for i in range(CELL):
            shade, nx, ny, count = 0, 0, 0, 0
            for dx,dy in ((.25,.25),(.75,.25),(.25,.75),(.75,.75)):
                a = ((i+dx)/CELL-.5)*scale
                b = ((j+dy)/CELL-.5)*scale
                pos, n, idx, _ = tree.ray_cast(axis*1.6+horizontal*a+vertical*b,-axis,3.2)
                if idx is None:
                    continue
                if n.dot(axis)<0:
                    n = -n
                tone = sum(mesh.values[k] for k in mesh.faces[idx])/3 or .24
                shade += tone * (.80 + .20*n.dot(axis))
                nx += n.dot(horizontal)
                ny += n.dot(vertical)
                count += 1
            pix = 4*((j+y)*SIDE+x+i)
            if count:
                atlas[pix:pix+4] = bytes((u8(shade/count), u8(.5+.5*nx/count),
                                          u8(.5+.5*ny/count), u8(.25*count)))
            else:
                atlas[pix:pix+4] = bytes((130,128,128,0))

def object_at(collection, mesh, name, matrix):
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.matrix_world = matrix
    return obj

def assemble(kind, shoots, library):
    name = species[kind]
    group = bpy.data.collections.new(name)
    scene.collection.children.link(group)
    offset = Matrix.Translation(Vector(((kind%2)*1.8, (kind//2)*2, .608)))
    full, spine, parts = Mesh(), Mesh(), []

    def insert(variant, point, mat, tone):
        slot = kind*2 + variant
        local = mat.to_4x4()
        local.translation = point
        source = shoots[slot]
        object_at(group, library[slot], name + ' spray', offset @ local)
        n = len(full.points)
        for p,q in zip(source.points,source.values):
            full.vertex(mat @ p + point, q*tone)
        full.faces.extend(tuple(n+i for i in f) for f in source.faces)
        parts.append([slot, *[round(v,5) for row in range(3) for v in local[row]], round(tone,4)])

    if kind < 2:
        n = 22 if kind == 0 else 19
        for j in range(n):
            a = j*2.399963 + rand(-.232,.232)
            t = j/(n-1)
            radius = (.282+rand(-.061,.081)) * math.sqrt(1-t**2.4)
            h = -.144 + .376*t + rand(-.041, .043)
            p = angle(a)*radius + up*h
            size = rand(.368,.491)
            scale = Matrix.Diagonal(Vector((size, size*rand(.866,1.125), size)))
            rot = (Matrix.Rotation(a,3,'Z') @ Matrix.Rotation(rand(.23,.99)*(1-.61*t),3,'Y')
                   @ Matrix.Rotation(rand(-math.pi,math.pi),3,'Z'))
            mat = rot @ scale
            root, end = up*(-.21), p + mat @ Vector((0,0,-.117))
            mid = root.lerp(end,.58) + angle(a+.72)*.037 - up*.041
            spine.stem(root,mid,.0062,.0037)
            spine.stem(mid,end,.0037,.0015)
            insert(j%2,p,mat,(.78+.24*t)*rand(.91,1.076))
    else:
        for j in range(5 if kind == 2 else 6):
            step = TAU*j/(5 if kind == 2 else 6)
            a = step + rand(-.37,.37)
            length = rand(.56,1.04)
            count = 3
            for i in range(count):
                t = (i+.5)/count
                root = angle(a)*(.065+.205*math.sin(t*2.85)) + up*(.45-length*t)
                rot = Matrix.Rotation(a+math.pi*.5+rand(-.32,.32),3,'Z') @ Matrix.Rotation(-1.57,3,'X')
                mat = rot @ Matrix.Diagonal(Vector((rand(.446,.724)*(1-.51*t),length*.41,.412)))
                insert((i+j)%2,root,mat,rand(.816,1.06))
                if not i:
                    spine.stem(up*.46,root+up*.084,.009,.004)
    print(name, len(full.faces), 'triangles', flush=True)
    for front in (True,False):
        project(full,kind+(8 if front else 12),front,1.24)
    mesh, packed_spine = spine.export(name + ' wood')
    object_at(group,mesh,name + ' wood',offset)
    return {'name': name, 'sprays':parts, 'wood':packed_spine}

shoots, library, blades = [], [], []
for idx in range(8):
    name = species[idx//2] + ' ' + str(idx%2+1)
    source = create_shoot(idx//2)
    source.visibility(source.tree())
    mesh, payload = source.export(name)
    shoots.append(source)
    library.append(mesh)
    blades.append(payload)
    project(source,idx)

forms = [assemble(k,shoots,library) for k in range(4)]
RAW.write_bytes(atlas)
META.write_text(json.dumps({'blender':bpy.app.version_string, 'sprays':blades,
                            'forms':forms},separators=(',', ':'))+'\n')
scene['Authoring'] = 'Z-up local frames; editable linked sprays, visibility and leaf UVs'
bpy.ops.wm.save_as_mainfile(filepath=str((OUT/'Flora.blend').resolve()),compress=True)
