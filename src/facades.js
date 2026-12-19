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

// COLOR.rg holds continuous facade coordinates. The shader repeats a cell
// only when the block is wider or taller than one atlas tile.
export function facade(b,points,style,floors,bays,shading=1,offset=0){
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
