// Capture the buildings and trees seen by the landmark's glass at the
// height of the second storey. The four 94 degree views overlap slightly.
// Do this at authoring time, avoiding four more passes on a phone.
import {studio} from './studio.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const {page,browser}=await studio(768,768)
try{
  const png=await page.evaluate(()=>{
    const out=document.createElement('canvas'),side=512
    out.width=4*side;out.height=side
    const c=out.getContext('2d')
    c.imageSmoothingQuality='high'
    let hidden=0
    stage.traverse(m=>{
      if(m.name==='甲秀楼'||m.name==='南明河游船'||m.name.includes('车')||m.material?.uniforms?.board){
        m.visible=false;hidden++
      }
    })
    if(!hidden)throw Error('No architecture found')
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2
      shot(.15,[0,14,0,Math.sin(a)*100,14,Math.cos(a)*100,94],[1,0,0])
      c.drawImage(document.getElementById('view'),side*i,0,side,side)
    }
    return out.toDataURL('image/webp',.855).split(',')[1]
  })
  const data=Buffer.from(png,'base64')
  assert.equal(data.subarray(8,12).toString(),'WEBP')
  assert(data.length>10000)
  await writeFile('materials/riverside.webp',data)
  console.log(data.length+' bytes')
}finally{await browser.close()}
