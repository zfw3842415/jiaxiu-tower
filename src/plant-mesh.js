import * as T from 'three'

// All meshes stay Z-up until the instance transform orients the woody fork.
// The branch frames also define a lighter, curved surface per small shoot.
const forms=__SPRAYS__
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const cache=new Map()
function decode([vertices,indices]){
  const v=bytes(vertices),view=new DataView(v.buffer)
  const data=[]
  for(let i=0;i<v.length;i+=12){
    const p=new T.Vector3(...[0,2,4].map(k=>view.getInt16(i+k,true)/20000))
    const n=new T.Vector3(...[6,7,8].map(k=>view.getInt8(i+k)/127))
    data.push({p,n,shade:v[i+9]/255,u:v[i+10]/255,v:v[i+11]/255})
  }
  return {data,index:new Uint16Array(bytes(indices).buffer)}
}

export function shootMesh(kind,level,library){
  const key=kind+4*level
  if(cache.has(key))return cache.get(key)
  const g=new T.InstancedBufferGeometry(),points=[],normals=[],blade=[],order=[],indices=[]
  let ordinal=0
  const m=new T.Matrix4(),nm=new T.Matrix3()
  const record=(p,n,u,v,shade,cell)=>{
    const i=points.length/3
    p.applyMatrix4(m).toArray(points,3*i)
    n.applyNormalMatrix(nm).toArray(normals,3*i)
    blade.push(u,v,shade,cell)
    order.push(ordinal)
  }
  function fan(cell,gain){
    // Pin the centre crease to the twig. The drooping sprays hang on a
    // different axis from the scalloped cushions of the broad-leaved trees.
    const first=points.length/3
    if(level===0){
      // Below a few pixels per spray, retain its position and a single
      // diagonal fold. Never rotate a branch to follow the viewer.
      for(let i=0;i<4;i++){
        const x=i%2,y=i>>1
        record(new T.Vector3(x-.5,y-.5,x===y?-.062:.148),new T.Vector3(x-.5,y-.5,1),x,y,gain,cell)
      }
      indices.push(first,first+1,first+2,first+1,first+3,first+2)
      return
    }
    for(let j=0;j<3;j++)for(let i=0;i<3;i++){
      const x=i*.5-.5,y=j*.5-.5,hang=kind>=2
      const z=hang?.11-.42*y*y-.10*x*x:.09-.58*(x*x+y*y)
      const n=hang?new T.Vector3(.2*x,.84*y,1):new T.Vector3(x,y,1)
      record(new T.Vector3(x,y,z),n,i*.5,j*.5,gain,cell)
      if(i<2&&j<2){
        const k=first+i+3*j
        indices.push(k,k+1,k+4,k,k+4,k+3)
      }
    }
  }
  function detail({data,index},gain){
    const start=points.length/3
    if(level===2){
      // Leave room for the curved blade margin inside two triangles.
      // Widen about the actual midrib so the leaf stays on the same twig.
      for(let i=0;i<data.length;){
        if(!data[i].shade){i+=6;continue}
        const k=points.length/3
        for(const j of [0,1,3,7]){
          const v=data[i+j],p=v.p.clone()
          if(j===1||j===3){
            p.lerp(data[i+j+3].p,.54)
            const rib=data[i+2].p.clone().lerp(data[i+5].p,.54)
            p.sub(rib).multiplyScalar(1.89).add(rib)
          }
          record(p,v.n.clone(),v.u,j===1||j===3?.5:v.v,v.shade*gain,-2)
        }
        indices.push(k,k+1,k+2,k+2,k+1,k+3)
        i+=8
      }
    }else{
      for(const v of data)record(v.p.clone(),v.n.clone(),v.u,v.v,v.shade*gain,-1)
      for(const i of index)indices.push(start+i)
    }
  }
  const blades=new Map()
  for(const frame of forms[kind]){
    ordinal=(ordinal+.61803399)%1
    const cell=frame[0],gain=frame[13]
    m.set(...frame.slice(1,13),0,0,0,1)
    nm.getNormalMatrix(m)
    if(level<=1)fan(cell,gain)
    else{
      if(!blades.has(cell))blades.set(cell,decode(library.sprays[cell]))
      detail(blades.get(cell),gain)
    }
  }
  if(level>1){
    ordinal=.5
    m.identity();nm.identity()
    const core=decode(library.forms[kind].wood)
    const n=points.length/3
    for(const v of core.data)record(v.p,v.n,0,0,0,-1)
    for(const i of core.index)indices.push(n+i)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('blade',new T.Float32BufferAttribute(blade,4))
  g.setAttribute('growth',new T.Float32BufferAttribute(order,1))
  g.setIndex(indices)
  cache.set(key,g)
  return g
}
