import * as T from 'three'
import {device,phone} from './device.js'
import {Batch,tiles} from './geometry.js'
import {axis,deck,riverLeft,tingX} from './layout.js'
import {tower,bridges,pavilion,gate} from './architecture.js'

function fabricate(id){
  // Keep headroom small. Transferring a subarray also transfers unused
  // capacity, including any buffers grown during the build.
  const b=id===0
    ?new Batch(phone?420000:482000,phone?1530000:1880000)
    :new Batch(phone?780000:824000,phone?1910000:2100000)
  if(id===0)tower(b)
  else{
    bridges(b)
    pavilion(b,tingX,axis(tingX),deck,1.127,true)
    gate(b,riverLeft-1.4,axis(riverLeft))
  }
  const model=b.mesh(null)
  const parts=tiles(model,id===0?0:17)
  const {position,color,normal,kind}=model.geometry.attributes
  return {
    name:id===0?'甲秀楼':'浮玉桥',halos:b.halos,signs:b.signs,
    attributes:[position.array,color.array,normal.array,kind.array],
    sections:parts.map(({geometry:g})=>{
      if(!g.boundingSphere)g.computeBoundingSphere()
      return {index:g.index.array,sphere:g.boundingSphere}
    })
  }
}

// The same self-contained script runs on file: and HTTPS. Workers return
// ownership of their typed buffers, avoiding a second copy on low-memory GPUs.
export function workshop(){
  self.onmessage=({data:ids})=>{
    const parts=ids.map(fabricate)
    const transfer=parts.flatMap(p=>p.attributes.map(a=>a.buffer).concat(p.sections.map(s=>s.index.buffer)))
    self.postMessage(parts,transfer)
  }
}

export async function architecture(script){
  const cores=navigator.hardwareConcurrency||4
  const jobs=cores>=6&&navigator.deviceMemory!==2?[[0],[1]]:[[0,1]]
  let url,timer
  const workers=[]
  try{
    if(typeof Worker==='undefined'||!script||cores<3||navigator.deviceMemory<2)throw Error()
    url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}))
    const deadline=new Promise((_,reject)=>{timer=setTimeout(reject,12000)})
    const work=Promise.all(jobs.map(ids=>new Promise((resolve,reject)=>{
      const worker=new Worker(url,{name:device})
      workers.push(worker)
      worker.onmessage=({data})=>resolve(data)
      worker.onmessageerror=reject
      worker.onerror=e=>{e.preventDefault();reject(e)}
      worker.postMessage(ids)
    })))
    const parts=await Promise.race([work,deadline])
    document.body.dataset.assembly='worker'
    return parts.flat()
  }catch{
    document.body.dataset.assembly='main'
    return [fabricate(0),fabricate(1)]
  }finally{
    clearTimeout(timer)
    workers.forEach(w=>w.terminate())
    if(url)URL.revokeObjectURL(url)
  }
}

export function unpack(part,material){
  const [p,c,n,k]=part.attributes
  const attrs={position:new T.BufferAttribute(p,3),color:new T.BufferAttribute(c,3),
    normal:new T.BufferAttribute(n,3,true),kind:new T.BufferAttribute(k,1)}
  return part.sections.map(({index,sphere})=>{
    const geo=new T.BufferGeometry()
    for(const [key,attr] of Object.entries(attrs))geo.setAttribute(key,attr)
    geo.setIndex(new T.BufferAttribute(index,1))
    geo.boundingSphere=new T.Sphere().copy(sphere)
    const mesh=new T.Mesh(geo,material)
    mesh.name=part.name
    return mesh
  })
}
