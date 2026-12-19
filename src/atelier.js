import * as T from 'three'
import {TAU,sin,cos,abs,clamp} from './geometry.js'

export function pathOf(points){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'catmullrom',.48)
  return t=>path.getPoint(clamp(t)).toArray()
}

// Parallel transport keeps mouldings aligned along curved roof ridges.
export function sweep(b,points,radius,col,kind=10,n=6,m=points.length*2,squash=1,orient=null){
  const sample=typeof points==='function'?points:pathOf(points)
  const axes=[]
  let last=orient?new T.Vector3(...orient):null
  for(let j=0;j<=m;j++){
    const t=j/m,p=sample(t),a=sample(Math.max(0,t-.004)),d=sample(Math.min(1,t+.004))
    const v=new T.Vector3(d[0]-a[0],d[1]-a[1],d[2]-a[2]).normalize()
    if(!last||abs(last.dot(v))>.998)last=abs(v.z)<.96?new T.Vector3(0,0,1):new T.Vector3(0,1,0)
    const r=last.clone().addScaledVector(v,-last.dot(v)).normalize()
    const s=new T.Vector3().crossVectors(r,v).normalize()
    last=r
    axes.push([p,r.toArray(),s.toArray(),typeof radius==='function'?radius(t):radius])
  }
  b.grid(n,m,(u,t)=>{
    const [p,r,s,w]=axes[Math.round(t*m)]
    return p.map((a,j)=>a+w*(cos(TAU*u)*r[j]+sin(TAU*u)*s[j]*squash))
  },col,kind)
}

