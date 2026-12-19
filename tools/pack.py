"""Convert Blender linear bands to periodic normal / pigment / roughness atlases."""
import hashlib
import json
from pathlib import Path
from shutil import copyfile

import numpy as np
from PIL import Image

out = Path('materials')
out.mkdir(exist_ok=True)
data = Path('bake')
recipe = json.loads((data/'recipe.json').read_text())

def wrap(a, axis):
    a = np.moveaxis(a, axis, 0)
    n = a.shape[0]-512
    s = np.linspace(0, 1, n)[:, None, None]
    w = s*s*(3-2*s)
    b = np.concatenate([a[512:]*(1-w)+a[:n]*w, a[n:512]])
    return np.moveaxis(b, 0, axis)

def tile(name, i):
    f = np.load(data/(name+'.npy'))
    f = wrap(wrap(f, 0), 1)
    broad, vein, grit = ((f-f.mean((0,1)))/f.std((0,1))).transpose(2,0,1)
    pits = np.maximum(0, -grit-1.4)
    if i==0:
        h = broad*.53+vein*.24+grit*.095-pits*.45
        pigment = .48+.09*broad+.061*vein+.044*grit-.15*pits
    elif i==1:
        h = broad*.41+vein*.23+grit*.071
        pigment = .5+.126*broad+.108*vein+.052*grit
    elif i==2:
        h = broad*.38+vein*.14+grit*.063
        pigment = .50+.115*broad+.049*vein+.052*grit
    else:
        h = broad*.27+vein*.139+grit*.093-pits*.12
        pigment = .5+.144*broad+.091*vein+.041*grit
    rough = np.round(np.clip(recipe['recipes'][i][-1]-.068*broad+.043*vein+.091*pits,.1,.96)*15)/15
    grad = lambda dim: np.roll(h, 1, axis=dim)-np.roll(h, -1, axis=dim)
    x,y=grad(1),grad(0)
    norm = .5/np.sqrt(1+x*x+y*y)
    packed = np.stack([.5+norm*x,.5+norm*y,pigment,rough],axis=-1)
    return Image.fromarray(np.uint8(np.clip(packed,0,1)*255+.5))

recipe['channels'] = ['normal X','normal Y','pigment','roughness']
recipe['sha256'] = {'clouds.webp':hashlib.sha256((out/'clouds.webp').read_bytes()).hexdigest()}
maps = [tile(r[0], i) for i,r in enumerate(recipe['recipes'])]
for name, size, quality in [('jiaxiu',512,92),('preview',96,81)]:
    atlas = Image.new('RGBA', (size*2, size*2))
    for i, m in enumerate(maps):
        atlas.paste(m.resize((size,size),Image.Resampling.LANCZOS),(i%2*size,i//2*size))
    dest=out/(name+'.webp')
    atlas.save(dest,quality=quality,method=6)
    recipe['sha256'][dest.name]=hashlib.sha256(dest.read_bytes()).hexdigest()
copyfile(data/'Jiaxiu.blend',out/'Jiaxiu.blend')
(out/'recipe.json').write_text(json.dumps(recipe, indent=2)+'\n')
