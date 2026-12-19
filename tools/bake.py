"""Run in cloud Blender with --background --factory-startup. Units in metres."""
from pathlib import Path
import json

import bpy
import numpy as np

out = Path.cwd() / 'bake'
out.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 1
scene.cycles.use_denoising = False
scene.cycles.use_preview_denoising = False
scene.render.bake.margin = 0
scene.render.bake.use_clear = True
scene.render.bake.use_selected_to_active = False
N = 640
recipes = [
    # name, base colour (linear), anisotropy, grain scales, distortion, roughness
    ('Limestone', (.48, .415, .335), (1, 1.6), (5, 41, 191), .32, .82),
    ('Cinnabar', (.29, .027, .012), (8.3, .53), (3, 13, 35), 1.1, .48),
    ('Celadon', (.033, .133, .136), (1.2, 1), (6, 38, 134), .59, .27),
    ('Bronze', (.50, .226, .056), (1, 1.26), (4, 22, 104), .75, .39),
]

def make_material(name, colour, stretch, sizes, warp, roughness, index):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, link = mat.node_tree.nodes, mat.node_tree.links.new
    nodes.clear()

    def node(kind, x, y, label):
        a = nodes.new('ShaderNode' + kind)
        a.location = (x, y)
        a.label = label
        return a

    uv = node('TexCoord', -1150, 0, 'Tile space')
    v = node('VectorMath', -885, 0, 'Grain direction')
    v.operation = 'MULTIPLY'
    v.inputs[1].default_value = (*stretch, 1)
    link(uv.outputs['UV'], v.inputs[0])
    signals = []
    for i, scale in enumerate(sizes):
        tex = node('TexNoise', -650, 390-i*465, ['Drift', 'Striation', 'Pores'][i])
        tex.noise_dimensions = '3D'
        link(v.outputs[0], tex.inputs['Vector'])
        for k, val in dict(Scale=scale, Detail=5.5-i, Roughness=.64, Distortion=warp/(1+i)).items():
            tex.inputs[k].default_value = val
        signals.append(tex.outputs['Fac'])
    # Bake three independent frequency bands in a single linear pass.
    rgb = node('CombineXYZ', -307, -284, 'Raw signal bands')
    for k, value in enumerate(signals):
        link(value, rgb.inputs[k])
    emission = node('Emission', 15, -510, 'Cycles data pass')
    link(rgb.outputs[0], emission.inputs['Color'])
    output = node('OutputMaterial', 712, 44, 'Surface')
    link(emission.outputs[0], output.inputs['Surface'])
    image = bpy.data.images.new(name+'-data', width=N, height=N, float_buffer=True, alpha=False)
    image.colorspace_settings.name = 'Non-Color'
    target = node('TexImage', -227, -777, 'Bake target')
    target.image = image
    nodes.active = target
    bpy.ops.mesh.primitive_plane_add(size=1.9, location=((index%2)*2, -(index//2)*2, 0))
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    bpy.ops.object.bake(type='EMIT')
    rgba = np.empty(N*N*4, np.float32)
    image.pixels.foreach_get(rgba)
    data = rgba.reshape(N, N, 4)[:, :, :3]
    print(name, data.min(), data.max(), data.std((0,1)), flush=True)
    if not np.all(np.isfinite(data)) or np.min(np.std(data, axis=(0,1))) < .01:
        raise ValueError('Empty or invalid bake: '+name)
    np.save(out/(name+'.npy'), data)
    print(name, np.std(data,axis=(0,1)), flush=True)
    nodes.remove(target)
    bpy.data.images.remove(image)
    # Leave editable shaded swatches in the .blend, with the data pass
    # available beside them for artists wanting to inspect the source.
    bsdf = node('BsdfPrincipled', 309, 281, name)
    tint = node('MixRGB', -196, 410, 'Pigment')
    tint.inputs[1].default_value = (*[c*.47 for c in colour], 1)
    tint.inputs[2].default_value = (*[c*1.53 for c in colour], 1)
    link(signals[0], tint.inputs[0])
    link(tint.outputs[0], bsdf.inputs['Base Color'])
    gloss = node('Math', -189, 156, 'Roughness')
    gloss.operation = 'ADD'
    gloss.inputs[1].default_value = roughness-.5
    link(signals[1], gloss.inputs[0])
    link(gloss.outputs[0], bsdf.inputs['Roughness'])
    bump = node('Bump', 41, -98, 'Micro-relief')
    bump.inputs['Strength'].default_value = .26
    bump.inputs['Distance'].default_value = [.02,.007,.004,.006][index]
    link(signals[2], bump.inputs['Height'])
    link(bump.outputs[0], bsdf.inputs['Normal'])
    if index == 3:
        bsdf.inputs['Metallic'].default_value = .79
    link(bsdf.outputs[0], output.inputs['Surface'])
    obj.modifiers.new('Slab', 'SOLIDIFY').thickness = .077
    bevel = obj.modifiers.new('Polished edge', 'BEVEL')
    bevel.width = .018
    bevel.segments = 4

for i, recipe in enumerate(recipes):
    make_material(*recipe, i)
bpy.ops.object.light_add(type='AREA', location=(1, -1, 4))
bpy.context.object.data.energy = 470
bpy.context.object.data.size = 4
bpy.ops.object.camera_add(location=(1, -1, 6))
scene.camera = bpy.context.object
scene.camera.data.type = 'ORTHO'
scene.camera.data.ortho_scale = 4.45
scene.render.resolution_x = scene.render.resolution_y = 1024
scene.cycles.samples = 24
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Jiaxiu.blend'), compress=True)
(out/'recipe.json').write_text(json.dumps(dict(blender=bpy.app.version_string, recipes=recipes, engine='Cycles'), indent=2))
