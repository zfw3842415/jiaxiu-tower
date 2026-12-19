// Inspect geometry retained after construction, including buffers
// transferred from workers and the ranges assigned to each surface shader.
import {studio} from './studio.mjs'
import assert from 'node:assert/strict'

const {page:desktop,browser}=await studio(1480,840)
try{
  const phone=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  await phone.goto(desktop.url())
  await phone.waitForFunction(()=>typeof window.shot==='function')
  for(const page of [desktop,phone]){
    const {device,stats,batches}=await page.evaluate(()=>{
      const nodes=new Map()
      let batches=0
      stage.traverse(({geometry:g,name,material})=>{
        const pos=g?.attributes?.position
        if(!pos||pos.count<8000)return
        let rec=nodes.get(pos)
        if(!rec){
          const unused=a=>a.array.buffer.byteLength-a.array.byteLength
          rec={name,v:pos.count,capacity:pos.array.buffer.byteLength/12,indices:0,
            unused:Object.values(g.attributes).reduce((s,a)=>s+unused(a),0)}
          nodes.set(pos,rec)
        }
        if(!g.index)return
        rec.indices+=g.index.count
        rec.unused+=g.index.array.buffer.byteLength-g.index.array.byteLength
        if(!g.attributes.kind)return
        const k=g.attributes.kind.array,ix=g.index.array
        const ranges=Array.isArray(material)?g.groups:[{start:0,count:ix.length,materialIndex:0}]
        let expected=0
        for(const {start,count,materialIndex} of ranges){
          const mat=Array.isArray(material)?material[materialIndex]:material
          const detail=mat.fragmentShader.includes('vec3 ornament(')
          if(start!==expected||count%3||count<=0)throw Error('Invalid index range in '+name)
          expected+=count
          for(let i=start;i<expected;i++)if((k[ix[i]]>=20)!==detail)
            throw Error('Inconsistent material at '+name+' index '+i)
        }
        if(expected!==ix.length)throw Error('Missing triangles in '+name)
        if(ranges.length>1)batches++
      })
      return {device:document.body.dataset.device,stats:[...nodes.values()],batches}
    })
    console.log(device,batches,'split batches')
    console.table(stats)
    assert.equal(device,page===phone?'phone':'desktop')
    assert(batches>0)
    assert(stats.some(s=>s.name==='甲秀楼'&&s.v>400000))
    assert(stats.reduce((n,s)=>n+s.unused,0)<2*1024*1024,'Excess capacity in large geometry buffers')
  }
}finally{await browser.close()}
