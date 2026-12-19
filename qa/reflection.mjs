import {studio} from './studio.mjs'
import {strict as assert} from 'node:assert'
const {page,browser}=await studio(1152,720)
try{
  const result=await page.evaluate(()=>{
    const cn=document.createElement('canvas')
    const src=document.getElementById('view')
    cn.width=src.width;cn.height=src.height
    const ctx=cn.getContext('2d',{willReadFrequently:true})
    const sample=()=>{
      ctx.drawImage(src,0,0)
      return ctx.getImageData(0,0,cn.width,cn.height).data
    }
    const tests=[]
    for(const i of [0,1,3,4,6]){
      const old=views[i],current=old.slice()
      current[0]+=.149
      const mode=i===0?[0,0,1]:[1,0,0]
      shot(3,old,mode,true)
      const partial=shot(3.033,current,mode,true),a=sample()
      // Compare the same live rendering path. Taking a still instead would
      // measure 4x multisampling across the entire frame as well as the river.
      const full=shot(3.033,current,mode,true),b=sample()
      if(full[3])throw Error('The reference frame must update the entire reflection')
      let diff=0,high=0
      for(let j=0;j<a.length;j+=4){
        const x=(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2]))/3
        diff+=x
        if(x>24)high++
      }
      tests.push({view:i+1,reused:partial[3],triangles:partial[1]/full[1],meanError:diff*4/a.length,changed:high*4/a.length})
    }
    return tests
  })
  console.table(result)
  for(const test of result){
    assert(test.reused&&test.triangles<.85)
    assert(test.meanError<1.6&&test.changed<.012)
  }
}finally{await browser.close()}
