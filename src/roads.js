import {Vector3,QuadraticBezierCurve3,LineCurve3} from 'three'
import {clamp,mix,PI} from './geometry.js'
import {deck,smooth} from './layout.js'

// Local metres, following the Xihu Road bend, Dananmen, Nanming Bridge
// and the upstream stretch of Cuiwei Lane. The turning bays close the
// simulated trips within the model instead of respawning cars in view.
const north=deck+.086,south=north+.62,bridge=7.89
const knots=[
  [390,-18,north],[293,-58,north],[197,-96,north],[173,-101,north],
  [97,-106,north],[68,-110,north],[47,-109,north],[21,-103,north],
  [-5,-91,north],[-47,-69,north],[-67,-52,north],[-80,-29,north],
  [-98,2,north],[-108,18,north],[-131,55,north],[-161,105,north],
  [-172,128,north],[-172,155,north],[-164,193,north],[-148,259,north],
  [-123,271,5.72],[-109,276,6.7],[-83,301.48,bridge],[-61,301.48,bridge],
  [24,301.48,bridge],[55,301.48,bridge],[55,277,7.3],[52,241,south],
  [47,190,south],[44,138,south],[44,113,south],[44,94,south]
].map(([x,z,y])=>new Vector3(x,y,z))

// Round the surveyed corners before offsetting either the kerbs or the
// tyres. Both use these same cross sections, including the bridge grades.
function sections(){
  const samples=[knots[0]]
  function append(curve){
    const n=Math.ceil(curve.getLength()/1.8)
    for(let i=1;i<=n;i++)samples.push(curve.getPoint(i/n))
  }
  for(let i=1;i<knots.length-1;i++){
    const p=knots[i],prev=knots[i-1],next=knots[i+1]
    const a=p.distanceTo(prev),b=p.distanceTo(next)
    const r=Math.min(21,a*.48,b*.48)
    const start=p.clone().lerp(prev,r/a),end=p.clone().lerp(next,r/b)
    append(new LineCurve3(samples.at(-1),start))
    append(new QuadraticBezierCurve3(start,p,end))
  }
  append(new LineCurve3(samples.at(-1),knots.at(-1)))
  let dist=0
  return samples.map((p,i)=>{
    const prev=samples[i-1]||p,next=samples[i+1]||p
    dist+=prev.distanceTo(p)
    const t=next.clone().sub(prev).setY(0).normalize()
    const onBridge=smooth((p.x+105)/30)*smooth((44-p.x)/18)*smooth((p.z-275)/20)
    const narrow=smooth((283-p.z)/32)*smooth((p.z-60)/25)*smooth((p.x-24)/12)*smooth((74-p.x)/15)
    const turn=1-smooth(Math.min(dist,p.distanceTo(knots.at(-1)))/22)
    const lane=mix(2.19+onBridge*1.19-narrow*.49,5.8,turn)
    const width=mix(5.79+onBridge*4.7-narrow*2.26,8.15,turn)
    const speed=mix(9.7+onBridge*1.6-narrow*2.85-3.2*Math.exp(-((p.x+98)**2+p.z**2)/550),3.55,turn)
    const offset=(d,y=0)=>[p.x-t.z*d,p.y+y,p.z+t.x*d]
    return {p,t,dist,width,lane,turn,speed,offset}
  })
}
export const road=sections()
export function clearOfStreet(x,z,margin){
  return !road.some(k=>{
    const dx=x-k.p.x,dz=z-k.p.z,r=k.width+margin
    return dx*dx+dz*dz<r*r
  })
}
export const crossing=road.reduce((a,b)=>Math.abs(a.p.z)<Math.abs(b.p.z)?a:b)
const ends=[road[0],road.at(-1)]
function arc(end,sign,u,r,h=0){
  const a=PI*u,s=Math.sin(a)*sign*r,c=Math.cos(a)*sign*r
  const [x,y,z]=end.offset(c,h)
  return [x+end.t.x*s,y,z+end.t.z*s]
}

export function streets(b){
  const asphalt=0x505461,paint=0xe2decf,yellow=0xe4b957,stone=0xada799
  for(let i=1;i<road.length;i++){
    const a=road[i-1],c=road[i]
    function ribbon(left,right,h,col,top=h){
      const points=[a.offset(left(a),h),c.offset(left(c),h),c.offset(right(c),top),a.offset(right(a),top)]
      if(col===asphalt||col===stone){
        // Store chainage and offsets in metres so wear tracks and paving
        // turn with the street and stay continuous across mesh boundaries.
        const j=b.count
        for(const [i,k,d] of [[0,a,left(a)],[1,c,left(c)],[2,c,right(c)],[3,a,right(a)]]){
          b.vertex(points[i],[k.dist,d,k.width],col===asphalt?14:15)
        }
        b.indices(j,j+1,j+2,j,j+2,j+3)
      }else b.quad(...points,col,col===paint||col===yellow?16:0)
    }
    ribbon(k=>-k.width,k=>k.width,0,asphalt)
    for(const s of [-1,1]){
      const edge=(k,d=0)=>s*(k.width+d)
      const gap=k=>s*(.15+3.73*k.turn)
      ribbon(gap,k=>gap(k)+s*.097,.022,yellow)
      if(a.turn>0)ribbon(()=>0,gap,.016,0x557045)
      ribbon(k=>edge(k,-.39),k=>edge(k,-.25),.021,paint)
      if(a.width>5.1&&a.turn===0&&i%5<2&&Math.abs(a.dist-crossing.dist)>4)
        ribbon(k=>s*k.width*.669,k=>s*(k.width*.669+.127),.022,paint)
      ribbon(k=>edge(k),k=>edge(k,1.42),.134,stone)
      ribbon(k=>edge(k),k=>edge(k),.134,0x989183,-.12)
      ribbon(k=>edge(k,1.42),k=>edge(k,1.42),.134,0x797775,-.36)
      if(Math.floor(a.dist/28)!==Math.floor(c.dist/28)&&!c.turn){
        const [x,y,z]=c.offset(edge(c,.37),.134)
        b.at(x,y,z,-Math.atan2(c.t.z,c.t.x),1,()=>{
          const iron=0x414e53
          b.rod([0,0,0],[0,.68,0],.164,.118,iron,8)
          b.rod([0,.68,0],[0,6.57,0],.085,.054,iron,7)
          b.rod([0,.51,0],[0,.58,0],.136,.132,0xe5be62,8)
          b.beam([0,6.16,0],[0,6.77,-s*1.34],.09,.095,iron)
          b.beam([0,6.55,0],[0,6.77,-s*1.34],.074,.07,iron)
          b.box(0,6.77,-s*1.52,.312,.114,.748,iron)
          b.box(0,6.705,-s*1.52,.255,.054,.658,0xffedcc,1)
          b.glow(0,6.65,-s*1.52,1.42,0xffdda2)
        })
      }
      if(a.p.y>5||c.p.y>5){
        const wall=k=>{const v=k.offset(edge(k,1.42));v[1]=3.91;return v}
        if(a.p.x< -61||a.p.x>24)b.quad(a.offset(edge(a,1.42)),c.offset(edge(c,1.42)),wall(c),wall(a),0x88827a,12)
        if(a.p.x< -62||a.p.x>25){
          ribbon(k=>edge(k,1.32),k=>edge(k,1.32),.13,0xa29783,.65)
          ribbon(k=>edge(k,1.23),k=>edge(k,1.43),.68,0xe2c69c)
        }
      }
    }
  }
  for(const [i,end] of ends.entries()){
    const s=i?1:-1
    for(let j=0;j<32;j++){
      const band=(r,R,h,color)=>b.quad(arc(end,s,j/32,r,h),arc(end,s,(j+1)/32,r,h),arc(end,s,(j+1)/32,R,h),arc(end,s,j/32,R,h),color)
      band(.01,8.15,0,asphalt)
      band(.01,3.8,.017,0x557045)
      band(3.82,3.96,.022,yellow)
      band(7.76,7.90,.021,paint)
      band(8.15,9.57,.134,stone)
    }
  }
  const {p,t}=crossing
  b.at(p.x,p.y,p.z,-Math.atan2(t.z,t.x),1,()=>{
    for(let j=-6;j<=6;j++)b.box(0,.034,j*.78,4.43,.014,.357,paint,16)
    for(const s of [-1,1])b.box(-s*3.36,.034,s*2.85,.255,.014,5.14,paint,16)
  })
}

// Parameterize by travel time. A shared speed profile slows the entire
// queue at corners, so even after many laps the cars cannot catch up.
export function drivingPath(){
  const points=[]
  for(const s of [1,-1]){
    const line=s===1?road:road.slice().reverse()
    for(const k of line){
      const bend=Math.abs(k.t.x)*Math.abs(k.t.z)
      const turn=k.p.z>251&&k.p.x<75?bend*9:0
      points.push({p:new Vector3(...k.offset(s*k.lane)),speed:k.speed-turn})
    }
    const end=line.at(-1)
    for(let j=1;j<32;j++)points.push({p:new Vector3(...arc(end,s,j/32,end.lane)),speed:end.speed})
  }
  let period=0
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length]
    a.time=period
    period+=a.p.distanceTo(b.p)*2/(a.speed+b.speed)
  }
  points.push({p:points[0].p,time:period})
  function at(t,out){
    t=(t%period+period)%period
    let lo=0,hi=points.length-1
    while(lo+1<hi){
      const mid=(lo+hi)>>1
      if(points[mid].time<=t)lo=mid
      else hi=mid
    }
    const a=points[lo],b=points[lo+1]
    return out.copy(a.p).lerp(b.p,clamp((t-a.time)/(b.time-a.time)))
  }
  return {period,at}
}
