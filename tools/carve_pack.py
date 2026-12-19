"""Package linear Cycles normal XY, AO and coverage. No reference image inputs."""
from pathlib import Path
import hashlib
import json
import shutil

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

bake=Path('bake')
out=Path('materials')
out.mkdir(exist_ok=True)
meta=json.loads((bake/'carvings.json').read_text())
data=np.load(bake/'ornaments.npy')
mask=np.float32(data[:,:,2]>.09)
assert .12<float(mask.mean())<.84
# Dilate the normal channels into transparent pixels and antialias coverage
# independently so a fine wood strip stays visible even in the preview.
meta.update(channels=['normal X','normal Y','ambient occlusion','coverage'],sha256={})
for size,name,quality in [(2048,'carvings',95),(320,'carvings-lite',85)]:
    sample=(np.arange(size)+.5)*(2048/size)
    i=np.int32(sample)
    def take(channel):
        return gaussian_filter(channel,.48*2048/size)[i][:,i]
    w=take(mask)
    rgb=np.stack([take(mask*data[:,:,i])/np.maximum(w,1e-6) for i in range(3)],2)
    rgb[w<.00025]=[.5,.5,1]
    a=np.minimum(w*(1.34 if size==320 else 1.045),1)
    rgba=np.dstack([rgb,a])
    result=Image.fromarray(np.uint8(np.clip(rgba,0,1)*255+.5))
    dest=out/(name+'.webp')
    result.save(dest,quality=quality,method=6)
    meta['sha256'][dest.name]=hashlib.sha256(dest.read_bytes()).hexdigest()
    print(name,size,dest.stat().st_size)
    if size==2048:
        l=rgb[:,:,2]*(.72-.38*(rgb[:,:,0]-.5)+.55*(rgb[:,:,1]-.5))
        Image.fromarray(np.uint8(np.clip(l*a,0,1)*255)).save(bake/'inspection.png')
shutil.copyfile(bake/'Carvings.blend',out/'Carvings.blend')
(out/'carvings.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
