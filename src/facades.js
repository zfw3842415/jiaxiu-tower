import {phone} from './device.js'
import * as T from 'three'
import {styles,paintFacades} from './paint.js'

// Run in parallel with geometry generation. Hosts that block blob workers
// or lack OffscreenCanvas use exactly the same painter on the main thread.
async function createAtlas(){
  if(typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'){
    let url,worker,timer
    try{
      url=URL.createObjectURL(new Blob([__PAINTER__],{type:'text/javascript'}))
      worker=new Worker(url)
      const atlas=await new Promise((resolve,reject)=>{
        worker.onmessage=({data})=>resolve(data)
        worker.onerror=e=>{e.preventDefault();reject(e)}
        worker.onmessageerror=reject
        timer=setTimeout(reject,10000)
        worker.postMessage(phone)
      })
      document.body.dataset.facade='worker'
      return atlas
    }catch{}finally{
      clearTimeout(timer)
      worker?.terminate()
      if(url)URL.revokeObjectURL(url)
    }
  }
  document.body.dataset.facade='main'
  return paintFacades(phone)
}

export async function facadeTexture(){
  const {pixels,W}=await createAtlas()
  const map=new T.DataTexture(new Uint8Array(pixels.buffer),W,W,T.RGBAFormat)
  map.generateMipmaps=true;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.anisotropy=4;map.needsUpdate=true
  return map
}

// Boundaries of bays and closed balconies in each wall sample. Cut on
// masonry wherever a bay projects from a slab, not through a window.
const sections=[
  [0,.193,.535,1],[0,.181,.494,.866,1],[0,.154,.511,.842,1],[0,.258,.503,.726,1]
]
const types=[2,0,-1,0,1,3,-1,0,2,-1,-1,1,-1,3,-1,3]
function residence(b,points,style,floors,bays,shade,offset,arc){
  const type=types[style]
  if(!(type>=0)||floors<2)return false
  const width=arc?.width??Math.hypot(points[1][0]-points[0][0],points[1][2]-points[0][2])
  if(width<1.51&&bays>=1){
    b.quad(...points,[0xbeb29a,0xb78270,0xc5c3b6,0xbbb9b5][type],18)
    return true
  }
  const seed=Math.abs(Math.floor(413*b.base[0]+921*b.base[2]+213*b.base[3]+193*offset))
  const edges=sections[type]
  const span=width/(type===2?15.21:type===3?16.33:17.52)
  let length=Infinity,left=0,right=1
  for(let j=0;j<edges.length-1;j++){
    for(let i=j+1;i<j+edges.length+1;i++){
      const end=edges[i%(edges.length-1)]+Math.floor(i/(edges.length-1))
      const error=Math.abs(end-edges[j]-span)+.064*Math.sin(seed+i*7+j*13)
      if(error<length){length=error;left=edges[j];right=end}
    }
  }
  if(seed%3===0)[left,right]=[right,left]
  if(arc){
    const delta=right-left
    right=left+delta*arc.to
    left+=delta*arc.from
  }
  // Keep the same random sequence up each shaft through every level.
  const v=seed%877
  const idx=b.count
  const tint=shade*(.948+.094*(seed%31)/30)
  // Style 14 is a procedural glass wall, so its apartment slot is free.
  // Keep type 15 in the apartment range [40,99], below carved joinery.
  const kind=40+type+(style===15?14:style)*4
  for(const [k,u,y] of [[0,left,floors],[1,right,floors],[2,right,0],[3,left,0]]){
    b.vertex(points[k],[u,v+y,tint],kind)
  }
  b.indices(idx,idx+1,idx+2,idx,idx+2,idx+3)
  return true
}

// COLOR.rg holds continuous facade coordinates. The shader repeats a cell
// only when the block is wider or taller than one atlas tile.
export function facade(b,points,style,floors,bays,shading=1,offset=0,arc=null){
  if((bays>=1||arc)&&residence(b,points,style,floors,bays,shading,offset,arc))return
  const index=b.count
  const [nx,ny]=styles[style]
  const w=bays/nx,h=floors/ny
  // Choose whole rows from the same atlas per building. Use the building
  // transform (not a vertex) so curved window strips align at each join.
  const row=style===9||style===13?0:Math.floor(Math.abs(b.base[0]*.73+b.base[2]*.51))%ny
  for(const [k,x,y] of [[0,0,h],[1,w,h],[2,w,0],[3,0,0]]){
    b.vertex(points[k],[x+offset/nx,y+row/ny,shading],20+style)
  }
  b.indices(index,index+1,index+2,index,index+2,index+3)
}
