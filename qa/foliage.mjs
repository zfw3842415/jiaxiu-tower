// Compare identical camera paths before and after changing the canopy.
import {studio} from './studio.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const [tag='foliage',...names]=process.argv.slice(2)
assert.match(tag,/^[a-zA-Z0-9-]+$/)
const views={
  bank:[-63,20.4,142,-1.17,-15.68,1.98,43],
  crown:[-63,25.8,142,-1.17,-15.68,1.98,43],
  shore:[-56.7,21.1,118,-2.4,4.6,1.44,42],
  upstream:[-62.1,20.4,148,-1.18,-15.6,1.54,43],
  branch:[-56.73,19.4,141,-52.17,11.3,130,42],
  side:[-52.3,12.5,117,-68.2,11.3,99,46],
  wall:[-4.2,3.45,16.9,.6,2.56,12.09,43],
  garden:[-32.22,5.64,-58.7,-30.2,5.991,-67,39],
  front:[-11.8,7.64,49.1,-3.1,10.32,.36,38.7],
  high:[-64.1,25.5,92,-13.6,8,0,45],
  willow:[-39.2,7.2,-47.3,-22,10,-65,52],
  near:[-57.1,14.18,106,-66.23,12.4,89.5,51],
  hill:[-24.12,56.74,106,43,53,-115,31],
  wide:[-27.23,59.38,152.4,.7,29.76,-.03,40.73],
  home:[-18.692,6.818,61.376,-4.988,10.304,0,38.14]
}
const {page,browser}=await studio(900,652)
const errors=[]
page.on('pageerror',err=>errors.push(err.message))
page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,320))})
try{
  for(const name of names.length?names:Object.keys(views)){
    assert(views[name],name)
    const [data,info]=await page.evaluate(([p,orbit])=>{
      if(orbit)p[1]=Math.max(p[1],cameraFloor(p[0],p[2],Math.hypot(p[0]-p[3],p[2]-p[5])))
      const stats=shot(2.83,p,[1,0,0])
      const canvas=document.getElementById('view')
      const lod=[0,0,0,0]
      stage.traverseVisible(m=>{
        const g=m.geometry
        if(g?.attributes.growth){
          const level=g.attributes.blade.getW(0)>=0?(g.index.count<200?0:1):g.index.count<15000?2:3
          lod[level]+=g.instanceCount
        }
      })
      return [canvas.toDataURL().split(',')[1],[...stats.slice(1,3),lod,stats[0][1]]]
    },[views[name],['bank','upstream','shore'].includes(name)])
    await writeFile('qa/'+tag+'-'+name+'.png',Buffer.from(data,'base64'))
    const [triangles,calls,lod,y]=info
    assert(triangles>0&&calls>0&&lod.some(n=>n>0),'Empty foliage draw in '+name)
    if(name==='bank'||name==='upstream'){
      assert(y>views[name][1]&&y<35,'The pulled-back camera should clear the nearby crown')
      assert(lod.every(n=>n>0),'The pulled-back view needs both close blades and distant shoots')
    }else if(name==='front'||name==='home'){
      assert.equal(y,views[name][1])
      assert(lod[0]>0&&lod[1]>0)
    }else if(name==='garden'||name==='branch')assert(lod[3]>0,'Missing close-up leaves')
    console.log(name,triangles,calls,lod,y.toFixed(1))
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
