import {studio} from './studio.mjs'
import {drivingPath,road} from '../src/roads.js'
import {Vector3} from 'three'
import {strict as assert} from 'node:assert'
import {writeFile} from 'node:fs/promises'

const {period,at}=drivingPath()
let low=Infinity,high=0
const a=new Vector3(),b=new Vector3()
for(let t=0;t<period;t+=.025){
  const speed=at(t,a).distanceTo(at(t+.025,b))/.025
  low=Math.min(low,speed)
  high=Math.max(high,speed)
  assert(a.distanceTo(at(t+period,b))<1e-6)
}
console.log('Lap seconds, minimum and maximum metres per second',period,low,high)
assert(low>2.8&&high<14)
const {page,browser}=await studio(1220,840)
try{
  // Intersect the occupied height of each street section with static
  // geometry. A line test at the lane centre alone misses building corners.
  const blocks=await page.evaluate(tiles=>{
    const grid=new Map(),hits=new Map()
    const key=(x,z)=>Math.floor(x/12)*2000+Math.floor(z/12)
    for(const r of tiles){
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const k=key(r.x+i*12,r.z+j*12)
        if(!grid.has(k))grid.set(k,[])
        grid.get(k).push(r)
      }
    }
    stage.traverse(o=>{
      if(!o.isMesh||!['南明河街区','西湖路、翠微园与南明桥'].includes(o.name))return
      const pos=o.geometry.attributes.position.array,index=o.geometry.index.array
      for(let k=0;k<index.length;k+=3){
        const i=index[k]*3,j=index[k+1]*3,l=index[k+2]*3
        const y0=Math.min(pos[i+1],pos[j+1],pos[l+1]),y1=Math.max(pos[i+1],pos[j+1],pos[l+1])
        if(y0>9.6||y1<4.48)continue
        const x0=Math.min(pos[i],pos[j],pos[l]),x1=Math.max(pos[i],pos[j],pos[l])
        const z0=Math.min(pos[i+2],pos[j+2],pos[l+2]),z1=Math.max(pos[i+2],pos[j+2],pos[l+2])
        if(x1-x0>100||z1-z0>100)continue
        const visited=new Set()
        for(let x=Math.floor(x0/12);x<=Math.floor(x1/12);x++)
          for(let z=Math.floor(z0/12);z<=Math.floor(z1/12);z++){
            for(const r of grid.get(x*2000+z)||[]){
              if(y0>r.y+1.66||y1<r.y+.17||visited.has(r))continue
              visited.add(r)
              let line=[]
              for(const [a,b] of [[i,j],[j,l],[l,i]]){
                const p=pos[a+1]-r.y,q=pos[b+1]-r.y
                function add(t){
                  const X=pos[a]+(pos[b]-pos[a])*t-r.x,Z=pos[a+2]+(pos[b+2]-pos[a+2])*t-r.z
                  line.push([X*r.tx+Z*r.tz,Z*r.tx-X*r.tz])
                }
                if(p>=.17&&p<=1.66)add(0)
                for(const h of [.17,1.66])if((p-h)*(q-h)<0)add((h-p)/(q-p))
              }
              for(const s of [-1,1]){
                const cut=[]
                for(let n=0;n<line.length;n++){
                  const [u,v]=line[n],[U,V]=line[(n+1)%line.length]
                  if(u*s<=.93)cut.push([u,v])
                  if((u*s-.93)*(U*s-.93)<0)cut.push([s*.93,v+(V-v)*(s*.93-u)/(U-u)])
                }
                line=cut
              }
              if(!line.length)continue
              const ds=line.map(p=>p[1]),m=Math.min(...ds),M=Math.max(...ds)
              const clearance=Math.max(m,-M)
              if(clearance>r.w-.2)continue
              const label=o.name+' '+Math.round(r.x/10)*10+','+Math.round(r.z/10)*10
              if(!hits.has(label)||hits.get(label).d>clearance)hits.set(label,{label,d:clearance,x:pos[i],z:pos[i+2],y:pos[i+1],kind:o.geometry.attributes.kind.array[index[k]],col:Array.from(o.geometry.attributes.color.array.slice(i,i+3),v=>Math.round(255*v).toString(16)).join("")})
            }
          }
      }
    })
    return [...hits.values()].map(h=>h.label+' clearance '+h.d.toFixed(2)+' near '+h.x.toFixed(1)+','+h.z.toFixed(1)+' y='+h.y.toFixed(1)+' k='+h.kind+' c='+h.col)
  },road.map(({p,t,width})=>({...p,tx:t.x,tz:t.z,w:width})))
  console.log('Road obstructions',blocks)
  const view=[-65,74,-129,-95,12,25,49]
  let first
  for(const [name,time,pose] of [['traffic',3,view],['traffic-close',3,[-84,16,-22,-105,5,14,47]],['traffic-later',5,[-84,16,-22,-105,5,14,47]]]){
    const result=await page.evaluate(({time,pose})=>{
      shot(time,pose,[1,0,0])
      const cars=stage.getObjectByName('西湖路与南明桥车流')
      return {positions:Array.from(cars.instanceMatrix.array),image:document.querySelector('canvas').toDataURL()}
    },{time,pose})
    await writeFile('qa/'+name+'.png',Buffer.from(result.image.split(',')[1],'base64'))
    if(name==='traffic')first=result.positions
    if(name==='traffic-later'){
      for(let k=12;k<result.positions.length;k+=16)assert(Math.hypot(first[k]-result.positions[k],first[k+2]-result.positions[k+2])>4)
    }
  }
  assert.deepEqual(blocks,[])
}finally{await browser.close()}
