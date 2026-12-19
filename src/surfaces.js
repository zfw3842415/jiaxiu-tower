import * as T from 'three'
import preview from '../materials/preview.webp'
import flora from '../materials/flora.webp'
import balconies from '../materials/balconies-lite.webp'
import westbank from '../materials/westbank-lite.webp'
import carvings from '../materials/carvings-lite.webp'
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
  uni.summer={value:null}
  uni.summerWeight={value:0}
  uni.visibilityMap={value:null}
  uni.visibilityWeight={value:0}
  uni.patinaMap={value:null}
  uni.riverside={value:null}
  uni.patinaWeight={value:0}
  uni.riverWeight={value:0}
  let hi=false,computing=false,sky=false
  const status=document.body.dataset
  status.light='analytic'
  status.maps='procedural'
  status.sky='procedural'
  status.summer='procedural'
  status.visibility='analytic'
  status.patina='analytic'
  status.riverside='analytic'
  const district=[
    ['carvings',carvings,__CARVINGS__],
    ['flora',flora,null],
    ['balconies',balconies,__BALCONIES__],
    ['westbank',westbank,__WESTBANK__]
  ]
  const upgrading=new Set()
  async function apply(name,url){
    const map=await load(url)
    map.anisotropy=name==='carvings'?8:name==='balconies'||name==='westbank'?6:2
    const slot=uni[name]
    if(slot.value?.image.width>=map.image.width){map.dispose();return}
    slot.value?.dispose()
    slot.value=map
    status[name]=map.image.width>320?'full':'preview'
    invalidate()
  }
  const districtReady=Promise.all(district.map(([name,lite])=>{
    uni[name]={value:null}
    return apply(name,lite).catch(()=>{status[name]='missing'})
  }))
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
  const leaves={library:null}
  status.leaves='sprays'
  function refine(level){
    if(level<1)return
    const detail=__INLINE_HD__||location.protocol!=='file:'&&(!navigator.connection?.saveData||level===3)
    if(detail)for(const [name,,url] of district){
      if(!url||upgrading.has(name))continue
      upgrading.add(name)
      apply(name,url).catch(()=>upgrading.delete(name))
    }
    if(detail){
      if(!upgrading.has('leaves')){
        upgrading.add('leaves')
        fetch(__BUDS__).then(r=>{
          if(!r.ok)throw Error('Leaf library unavailable')
          return r.json()
        }).then(data=>{
          if(data.forms?.length!==4||data.sprays?.length!==8)throw Error('Invalid leaf library')
          leaves.library=data
          status.leaves='models'
          invalidate()
        }).catch(()=>upgrading.delete('leaves'))
      }
      const add=(name,slot,weight,url)=>{
        if(upgrading.has(name))return
        upgrading.add(name)
        load(url).then(tex=>{
          if(name==='visibility'){
            tex.generateMipmaps=false
            tex.minFilter=tex.magFilter=T.LinearFilter
          }else{
            tex.minFilter=T.LinearMipmapLinearFilter
            tex.anisotropy=name==='patina'?6:2
          }
          slot.value=tex
          weight.value=1
          status[name]='full'
          invalidate()
        }).catch(()=>upgrading.delete(name))
      }
      add('visibility',uni.visibilityMap,uni.visibilityWeight,__VISIBILITY__)
      add('patina',uni.patinaMap,uni.patinaWeight,__PATINA__)
      add('riverside',uni.riverside,uni.riverWeight,__RIVERSIDE__)
      add('summer',uni.summer,uni.summerWeight,__SUMMER__)
    }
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
  return {refine,districtReady,leaves}
}
