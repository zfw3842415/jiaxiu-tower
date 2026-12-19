// Compile the real desktop geometry with no DOM or browser startup. Do not
// reimplement the three roofs, carved screens, steps or piers in Python.
import {build} from 'esbuild'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {inscriptions} from '../src/inscriptions.js'

const prefix='qa/bake'
await mkdir(prefix,{recursive:true})
const built=await build({
  stdin:{resolveDir:resolve('src'),contents:`
    export {Batch} from './geometry.js'
    export {tower,pavilion,bridges} from './architecture.js'
    export {gate} from './gate.js'
    export {riverLeft,axis,tingX,deck} from './layout.js'
  `},
  plugins:[{name:'geometry-only',setup(b){
    b.onLoad({filter:/[\\/]device\.js$/},()=>({contents:'export const phone=false,device="desktop"'}))
    b.onLoad({filter:/[\\/]lettering\.js$/},()=>({contents:'export function paintLettering(){throw Error("No canvas in geometry export")}'}))
  }}],
  bundle:true,format:'esm',platform:'node',write:false
})
const lib=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'))
const {Batch,tower,gate,pavilion,bridges,axis,tingX,riverLeft,deck}=lib
const assembly=[]
for(const [name,paint] of [
  ['tower',tower],
  ['gate',b=>gate(b,riverLeft-1.4,axis(riverLeft))],
  ['pavilion',b=>pavilion(b,tingX,axis(tingX),deck,1.127,true)],
  ['bridge',bridges]
]){
  const b=new Batch(570000,1800000)
  paint(b)
  const arrays={xyz:b.p.subarray(0,b.count*3),mark:b.c.subarray(0,b.count*3),kind:b.f.subarray(0,b.count),tris:b.i.subarray(0,b.used)}
  for(const [key,data] of Object.entries(arrays)){
    if(!data.every(Number.isFinite))throw Error(name+' has non-finite '+key)
    await writeFile(prefix+'/'+name+'-'+key+'.raw',data)
  }
  console.log(name,b.count,'vertices,',b.used/3,'triangles')
  const signs=b.signs.filter(v=>inscriptions[v.text])
  assembly.push({name,signs,count:b.count,faces:b.used/3})
}
// Lower corner, size in metres, X/Y/Z voxels and first row in the shared map.
const volumes={
  tower:{origin:[-8.32,4.077,-8.32],extent:[16.64,18.72,16.64],dims:[128,144,128],offset:0},
  gate:{origin:[-67.76,4.038,axis(riverLeft)-7.6],extent:[6.08,9.6,15.2],dims:[64,128,160],offset:1152},
  pavilion:{origin:[tingX-4.8,3.799,axis(tingX)-4.8],extent:[9.6,12.8,9.6],dims:[64,128,64],offset:1792}
}
await writeFile(prefix+'/assembly.json',JSON.stringify({volumes,assembly,inscriptions},null,2)+'\n')
