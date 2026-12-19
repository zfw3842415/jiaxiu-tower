import * as T from 'three'
import preview from '../materials/preview.webp'
import {integrateSpecular} from './specular.js'

// The atlas is linear data, including a roughness channel in the alpha
// plane. Keep its bytes unpremultiplied and the Blender row order intact.
function load(url){
  return new Promise((resolve,reject)=>{
    const image=new Image()
    image.decoding='async'
    image.onerror=reject
    image.onload=()=>{
      const tex=new T.Texture(image)
      tex.flipY=false
      tex.needsUpdate=true
      resolve(tex)
    }
    image.src=url
  })
}
export function surfaces(uni,invalidate){
  uni.surfaces={value:null}
  uni.surfaceSize={value:0}
  uni.splitSum={value:null}
  uni.hasLut={value:false}
  uni.clouds={value:null}
  uni.cloudMix={value:0}
  let hi=false,computing=false,sky=false
  const status=document.body.dataset
  status.light='analytic'
  status.maps='procedural'
  status.sky='procedural'
  function set(texture){
    const size=texture.image.width
    if(size<=uni.surfaceSize.value){texture.dispose();return}
    uni.surfaces.value?.dispose()
    uni.surfaces.value=texture
    uni.surfaceSize.value=size
    status.maps=size>256?'full':'preview'
    invalidate()
  }
  load(preview).then(set).catch(()=>{})
  return level=>{
    if(level<1)return
    const detail=__INLINE_HD__||location.protocol!=='file:'&&(!navigator.connection?.saveData||level===3)
    if(!hi&&detail){
      hi=true
      load(__STONE__).then(set).catch(()=>{hi=false})
    }
    if(!sky&&detail){
      sky=true
      load(__CLOUDS__).then(tex=>{
        tex.wrapS=T.RepeatWrapping
        uni.clouds.value=tex
        status.sky='volume'
        invalidate()
      }).catch(()=>{sky=false})
    }
    if(!computing&&level>=2&&navigator.gpu){
      computing=true
      integrateSpecular().then(data=>{
        if(!data)return
        const table=new T.DataTexture(data,128,128)
        table.minFilter=table.magFilter=T.LinearFilter
        table.needsUpdate=true
        uni.splitSum.value=table
        uni.hasLut.value=true
        status.light='webgpu'
        invalidate()
      }).catch(()=>{status.light='analytic'})
    }
  }
}
