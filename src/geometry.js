import {mix,rng} from './random.js'
import * as T from 'three'

export const PI = Math.PI, TAU = PI*2
export const {sin,cos,sqrt,abs,pow,max,min,exp} = Math
export const clamp = (x,a=0,b=1)=>max(a,min(b,x))
export {mix,rng}
export const rand=rng(1598)
export const pick=arr=>arr[Math.floor(rand(0,arr.length))]
export function rgb(value){
  return Array.isArray(value)?value:[(value>>16)/255,((value>>8)&255)/255,(value&255)/255]
}
export function tint(c,v){return rgb(c).map(q=>q*v)}
export function blend(c,d,v){const r=rgb(d);return rgb(c).map((q,i)=>mix(q,r[i],v))}
const axis = new T.Vector3(), across = new T.Vector3(), up = new T.Vector3(), other = new T.Vector3()
const identity = [0,0,0,1,0,1]

// Accumulate colored triangles per object. Districts share vertex buffers.
export class Batch {
  constructor(capacity=4096,indexCapacity=capacity*3){
    this.count=0;this.used=0
    this.p=new Float32Array(capacity*3)
    this.c=new Float32Array(capacity*3)
    this.f=new Float32Array(capacity)
    this.i=new Uint32Array(indexCapacity)
    this.base=identity
    this.halos=[]; this.signs=[]
  }
  xyz(x,y,z){
    const [a,b,c,k,l,s]=this.base
    return [a+x*k+z*l,b+y*s,c+z*k-x*l]
  }
  at(x,y,z,angle,s,fn){
    const t=this.base, a=cos(angle)*s, b=sin(angle)*s
    this.base=[...this.xyz(x,y,z), t[3]*a-t[4]*b,t[3]*b+t[4]*a,s*t[5]]
    fn(this)
    this.base=t
  }
  glow(x,y,z,size,c){
    this.halos.push([...this.xyz(x,y,z),size*this.base[5],...rgb(c)])
  }
  sign(x,y,z,w,h,text,vertical=false){
    this.signs.push({p:this.xyz(x,y,z),a:Math.atan2(this.base[4],this.base[3]),w:w*this.base[5],h:h*this.base[5],text,vertical})
  }
  grow(name){
    const old=this[name],next=new old.constructor(Math.ceil(old.length*1.375))
    next.set(old)
    this[name]=next
  }
  vertex(p,c,f){
    const n=this.count++,j=n*3,t=this.base
    if(n>=this.f.length){this.grow('p');this.grow('c');this.grow('f')}
    this.p[j]=t[0]+p[0]*t[3]+p[2]*t[4]
    this.p[j+1]=t[1]+p[1]*t[5]
    this.p[j+2]=t[2]+p[2]*t[3]-p[0]*t[4]
    if(typeof c==='number'){
      this.c[j]=((c>>16)&255)/255
      this.c[j+1]=((c>>8)&255)/255
      this.c[j+2]=(c&255)/255
    }else{
      this.c[j]=c[0];this.c[j+1]=c[1];this.c[j+2]=c[2]
    }
    this.f[n]=f
  }
  indices(a,b,c,d,e,f){
    const k=this.used
    if(k+6>this.i.length)this.grow('i')
    this.i[k]=a;this.i[k+1]=b;this.i[k+2]=c
    if(d===undefined){this.used=k+3;return}
    this.i[k+3]=d;this.i[k+4]=e;this.i[k+5]=f
    this.used=k+6
  }
  tri(a,b,c,col,f=0){
    const n=this.count
    this.vertex(a,col,f);this.vertex(b,col,f);this.vertex(c,col,f)
    this.indices(n,n+1,n+2)
  }
  quad(a,b,c,d,col,f=0,top=col){
    const n=this.count
    this.vertex(a,col,f); this.vertex(b,col,f); this.vertex(c,top,f);this.vertex(d,top,f)
    this.indices(n,n+1,n+2,n,n+2,n+3)
  }
  grid(nx,ny,fn,col,f=0){
    if(this.sampling){
      if(nx>=7)nx=Math.max(5,Math.ceil(nx*this.sampling))
      if(ny>=5)ny=Math.max(4,Math.ceil(ny*this.sampling))
    }
    const n=this.count
    for(let j=0;j<=ny;j++){
      for(let i=0;i<=nx;i++){
        const u=i/nx,v=j/ny
        this.vertex(fn(u,v),typeof col==='function'?col(u,v):col,f)
        if(i&&j){
          const e=n+j*(nx+1)+i
          this.indices(e-nx-2,e-nx-1,e,e-nx-2,e,e-1)
        }
      }
    }
  }
  box(x,y,z,w,h,d,c,f=0){
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,a=z-d/2,o=z+d/2
    const A=[l,b,a],B=[r,b,a],C=[r,b,o],D=[l,b,o],E=[l,t,a],F=[r,t,a],G=[r,t,o],H=[l,t,o]
    this.quad(D,C,G,H,c,f);this.quad(B,A,E,F,c,f)
    this.quad(A,D,H,E,c,f);this.quad(C,B,F,G,c,f)
    this.quad(H,G,F,E,c,f);this.quad(A,B,C,D,c,f)
  }
  beam(a,b,w,h,c,f=0){
    axis.fromArray(b).sub(other.fromArray(a)).normalize()
    if(abs(axis.y)>.99) up.set(0,0,1); else up.set(0,1,0)
    across.crossVectors(up,axis).normalize().multiplyScalar(w/2)
    up.crossVectors(axis,across).normalize().multiplyScalar(h/2)
    const p=[]
    for(const v of [a,b]){
      for(const [i,j] of [[1,1],[-1,1],[-1,-1],[1,-1]]){
        p.push(other.fromArray(v).addScaledVector(up,j).addScaledVector(across,i).toArray())
      }
    }
    for(let i=0;i<4;i++)this.quad(p[i],p[(i+1)%4],p[(i+1)%4+4],p[i+4],c,f)
    this.quad(p[0],p[3],p[2],p[1],c,f);this.quad(p[4],p[5],p[6],p[7],c,f)
  }
  rod(a,b,r1,r2,c,n=8,f=0,caps=false){
    axis.fromArray(b).sub(other.fromArray(a)).normalize()
    if(abs(axis.y)>.99) up.set(0,0,1);else up.set(0,1,0)
    across.crossVectors(up,axis).normalize()
    up.crossVectors(axis,across).normalize()
    const start=this.count
    for(let i=0;i<=n;i++){
      const t=TAU*i/n,co=cos(t),si=sin(t)
      const dx=co*across.x+si*up.x,dy=co*across.y+si*up.y,dz=co*across.z+si*up.z
      this.vertex([a[0]+dx*r1,a[1]+dy*r1,a[2]+dz*r1],c,f)
      this.vertex([b[0]+dx*r2,b[1]+dy*r2,b[2]+dz*r2],c,f)
      if(i){
        const j=start+i*2
        this.indices(j-2,j,j+1,j-2,j+1,j-1)
        if(caps&&i>1)this.indices(start,j,j-2,start+1,j-1,j+1)
      }
    }
  }
  pillar(x,y,z,r,h,c,n=12,f=0,top=r){
    this.rod([x,y,z],[x,y+h,z],r,top,c,n,f,true)
  }
  ball(x,y,z,rx,ry,rz,c,n=10,m=6,f=0){
    this.grid(n,m,(u,v)=>[x+rx*sin(TAU*u)*sin(PI*v),y-ry*cos(PI*v),z+rz*cos(TAU*u)*sin(PI*v)],c,f)
  }
  line(points,r,c,n=6,f=0){
    for(let i=1;i<points.length;i++)this.rod(points[i-1],points[i],r,r,c,n,f)
  }
  mesh(mat,{floatKind=false}={}){
    const g=new T.BufferGeometry()
    // Give Three.js views of the filled range without duplicating the mesh.
    const n=this.count
    g.setAttribute('position',new T.BufferAttribute(this.p.subarray(0,n*3),3))
    g.setAttribute('color',new T.BufferAttribute(this.c.subarray(0,n*3),3))
    const kind=this.f.subarray(0,n)
    g.setAttribute('kind',new T.BufferAttribute(floatKind?kind:new Uint8Array(kind),1))
    const idx=this.i.subarray(0,this.used)
    g.setIndex(new T.BufferAttribute(n<65535?new Uint16Array(idx):idx,1))
    g.setAttribute('normal',new T.BufferAttribute(smoothNormals(this.p,n,idx),3,true))
    const mesh=new T.Mesh(g,mat)
    this.p=this.c=this.f=this.i=null
    return mesh
  }
}


// Area-weighted normals, directly in typed arrays. Normalized signed shorts
// halve GPU transfer and keep three-component normals for sloped eaves.
function smoothNormals(p,count,index){
  const n=new Float32Array(count*3)
  for(let j=0;j<index.length;j+=3){
    const a=index[j]*3,b=index[j+1]*3,c=index[j+2]*3
    const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2]
    const vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2]
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
    n[a]+=x;n[a+1]+=y;n[a+2]+=z
    n[b]+=x;n[b+1]+=y;n[b+2]+=z
    n[c]+=x;n[c+1]+=y;n[c+2]+=z
  }
  const out=new Int16Array(n.length)
  for(let j=0;j<n.length;j+=3){
    const x=n[j],y=n[j+1],z=n[j+2]
    const k=32767/(Math.sqrt(x*x+y*y+z*z)||1)
    out[j]=Math.round(k*x);out[j+1]=Math.round(k*y);out[j+2]=Math.round(k*z)
  }
  return out
}

// Partition indexed triangles in place, preserving order within each pass.
// Kind is constant across a triangle. The second pass uses the facade and
// relief shader. Both share vertex attributes and cast one unbroken shadow.
export function splitFinishes(mesh,frontage){
  const g=mesh.geometry,ix=g.index.array,k=g.attributes.kind.array
  let high=0
  for(let i=0;i<ix.length;i+=3)if(k[ix[i]]>=20)high+=3
  if(!high)return
  if(high===ix.length){mesh.material=frontage;return}
  const pending=new ix.constructor(high)
  let a=0,b=0
  for(let i=0;i<ix.length;i+=3){
    const x=ix[i],y=ix[i+1],z=ix[i+2]
    if(k[x]>=20){pending[b++]=x;pending[b++]=y;pending[b++]=z}
    else {ix[a++]=x;ix[a++]=y;ix[a++]=z}
  }
  ix.set(pending,a)
  g.addGroup(0,a,0)
  g.addGroup(a,b,1)
  mesh.material=[mesh.material,frontage]
}

// Static districts can share their vertex data. Only the indices and a
// tight bounding sphere are local to each tile. Split after computing the
// normals so a roof ridge or an arch has no visible seam at a cell boundary.
export function tiles(mesh,cell){
  if(!cell)return [mesh]
  const source=mesh.geometry,indices=source.index.array,verts=source.attributes.position.array
  const cells=new Map(),length=indices.length
  const ids=new Uint16Array(length/3)
  for(let k=0;k<length;k+=3){
    const v=indices[k]*3
    const key=Math.floor(verts[v]/cell)+2048*Math.floor(verts[v+2]/cell)
    let box=cells.get(key)
    if(!box){
      box={id:cells.size,size:0,lo:new T.Vector3(Infinity,Infinity,Infinity),hi:new T.Vector3(-Infinity,-Infinity,-Infinity)}
      cells.set(key,box)
    }
    box.size+=3;ids[k/3]=box.id
  }
  const list=Array.from(cells.values())
  for(const tile of list){
    tile.buffer=new indices.constructor(tile.size)
    tile.offset=0
  }
  for(let i=0;i<length;i+=3){
    const box=list[ids[i/3]],a=box.lo,b=box.hi
    for(let j=i;j<i+3;j++){
      const idx=indices[j],v=idx*3,x=verts[v],y=verts[v+1],z=verts[v+2]
      if(x<a.x)a.x=x;if(x>b.x)b.x=x
      if(y<a.y)a.y=y;if(y>b.y)b.y=y
      if(z<a.z)a.z=z;if(z>b.z)b.z=z
      box.buffer[box.offset++]=idx
    }
  }
  return list.map(({lo,hi,buffer})=>{
    const geo=new T.BufferGeometry()
    for(const [name,attribute] of Object.entries(source.attributes))geo.setAttribute(name,attribute)
    geo.setIndex(new T.BufferAttribute(buffer,1))
    geo.boundingBox=new T.Box3(lo,hi).expandByScalar(.224)
    geo.boundingSphere=geo.boundingBox.getBoundingSphere(new T.Sphere())
    const obj=new T.Mesh(geo,mesh.material)
    obj.name=mesh.name
    return obj
  })
}
