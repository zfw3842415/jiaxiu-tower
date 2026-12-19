import * as T from 'three'
import {phone} from './device.js'
import {TAU,PI,sin,cos,abs,rng,mix,tint,min,max} from './geometry.js'
import {clearOfStreet} from './roads.js'
import {deck} from './layout.js'

import {shootMesh} from './plant-mesh.js'
import {branchVertex,branchFragment} from './plant-light.js'

// Each record locates a complete 3D bough. Its shoots retain their positions
// when switching between the folded leaf meshes and the coarser branch.
const groups=[[],[],[],[]],brush=rng(55317)
const crowns=new Map()
function plant(kind,p,w,h,yaw,tilt,gain,tone,roll){
  groups[kind].push(...p,1,w,h,yaw,tilt,gain,tone,roll,kind+brush()*.999)
  if(kind<2&&p[1]>6&&w>1.31&&Math.hypot(p[0],p[2])<295){
    const id=Math.floor(p[0]/24)*1024+Math.floor(p[2]/24)
    if(!crowns.has(id))crowns.set(id,[])
    crowns.get(id).push(p[0],p[2],.56*w+1.99,p[1]+max(w,h)*.416+3.65)
  }
}

// Pulling back from the tower can put the orbit inside a bank-side crown.
// Ease the eye above those specific branches and retain the original target.
export function canopyHeight(x,z){
  const cell=Math.floor(x/24)*1024+Math.floor(z/24)
  let y=0
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
    const records=crowns.get(cell+1024*u+v)
    if(!records)continue
    for(let i=0;i<records.length;i+=4){
      const dx=x-records[i],dz=z-records[i+1]
      const k=max(0,(Math.sqrt(dx*dx+dz*dz)-records[i+2])*.101)
      if(k<1)y=max(y,records[i+3]*(1-k*k*(3-2*k)))
    }
  }
  return y
}

export function shrub(b,x,y,z,w,h,light){
  const s=b.base[5]
  plant(brush()>.61?0:1,b.xyz(x,y,z),w*s*2.29,h*s*2.83,brush(0,TAU),
    brush(-.41,.41),light,-.097,brush(-.31,.31))
}

function tresses(b,at,size,angle,reach=1,ivy=false){
  const r=brush,[x,y,z]=at
  for(let i=0;i<(ivy?2:3);i++){
    const a=angle+r(-1.31,1.31),depth=r(.033,ivy?.241:.391)*size
    const [px,py,pz]=b.xyz(x+depth*sin(a),y+r(-.096,.189)*size,z+depth*cos(a))
    const cap=ivy?.232:clearOfStreet(px,pz,1.346*b.base[5])?.944:deck+2.941
    const h=min(reach*size*r(.75,1.34)*b.base[5],py-cap)
    if(h<.32)continue
    const w=ivy?r(.277,.733)*size:r(.156,.304)*h
    // The exported model hangs from a common fork at local Z = .46.
    plant(ivy?3:2,[px,py-.456*h,pz],w,h,a,r(-.106,.04),
      ivy?r(.708,1.041):r(.769,1.155),ivy?r(-.137,.035):.13,r(-.143,.145))
    if(ivy&&i===0){
      // Short, outward-facing clusters break the long vertical rhythm.
      for(let j=0;j<h*3.4;j++){
        const f=r(.06,.89),d=w*(.85-.43*f)*r(.46,1.33)
        const skew=r(-.39,.39)*w
        plant(0,[px+skew*cos(a)+.095*sin(angle),py-h*f,pz-skew*sin(a)+.095*cos(angle)],
          d,d*r(.88,1.6),a,r(.13,1.11),r(.657,.922),r(-.14,.05),r(-.94,.89))
      }
    }
  }
}

export function creepingIvy(b,x,y,z,h,w,face){
  // Even the isolated vines on the bridge use the folded ivy shoots.
  // Avoid stretching the same blade over the height of a long drop.
  const r=rng(Math.round(27427*x+z*6221))
  const turn=face>0?0:PI
  const n=Math.ceil(h/.84),length=h/n
  let px=x,pz=z
  for(let i=0;i<n;i++){
    const end=r(-.092,.092)
    plant(3,b.xyz(px,y-(i+.446)*length,pz),w*(1.23-.41*i/n),length*1.159,
      turn+r(-.519,.587),-.048,r(.694,.951),r(-.132,.026),end)
    px+=end*length
    pz+=face*.031
  }
}

export function wallVines(b){
  const r=rng(2338)
  // Water-facing lip and exposed side returns of the projecting bed.
  for(const d of [-1,1]){
    for(let i=0;i<(d<0?20:12);i++){
      const x=d*r(.06,7.389),z=13.731-abs(x)*.469
      const h=r(.335,.693)+1.37*(.494+.451*cos(x*1.263)+.211*sin(x*3.16))
      const a=d*.47
      tresses(b,[x,3.533,z],1.01,a,h,true)
      shrub(b,x,3.529,z-.125,.381,.397,.647)
    }
    for(let i=0;i<10;i++){
      const z=r(6.79,10.208)
      tresses(b,[d*7.548,3.531,z],.854,d*PI/2,r(1.16,3.557),true)
      shrub(b,d*7.378,3.542,z,r(.25,.483),.391,.692)
    }
    for(let i=0;i<9;i++){
      const x=d*r(.214,6.91)
      tresses(b,[x,5.654,7.232],.517,.31,r(.54,2.252),true)
      shrub(b,x,5.562,7.18,.142,.162,.725)
    }
  }
}

// Carry the same ring of bark around each bend, without an open joint or
// a ball at the elbow. Only the thickest forks need intermediate sections.
function fork(b,points,w1,w2,c,sides){
  if(w1<.05){
    for(let j=1;j<points.length;j++){
      b.rod(points[j-1],points[j],mix(w1,w2,(j-1)/(points.length-1)),mix(w1,w2,j/(points.length-1)),c,sides,9)
    }
    return
  }
  if(sides>5){
    const path=[points[0]]
    for(let j=1;j<points.length;j++){
      const a=points[j-2]||points[0],d=points[j+1]||points[j]
      path.push(points[j].map((x,i)=>(9*(points[j-1][i]+x)-a[i]-d[i])/16),points[j])
    }
    points=path
  }
  const u=new T.Vector3(),v=new T.Vector3(),axis=new T.Vector3()
  const seed=points[1][0]*8.7+points[1][2]*16.1
  for(let j=0;j<points.length;j++){
    const p=points[j],t=j/(points.length-1)
    axis.fromArray(points[j+1]||p).sub(v.fromArray(points[j-1]||p)).normalize()
    if(!j||abs(u.dot(axis))>.996){
      if(abs(axis.z)<.86)u.set(0,0,1)
      else u.set(1,0,0)
    }
    u.addScaledVector(axis,-u.dot(axis)).normalize()
    v.crossVectors(axis,u)
    const radius=mix(w1,w2,t)*(.98+.052*sin(seed+13*t)+(w1>.18?.42*(1-t)**9:0))
    const start=b.count
    for(let i=0;i<sides;i++){
      const a=i*TAU/sides,r=radius*(1+.078*cos(a*3+t*1.45+seed)+.046*sin(4*a+4*t))
      const dx=cos(a)*r,dy=sin(a)*r
      b.vertex([p[0]+dx*u.x+dy*v.x,p[1]+dx*u.y+dy*v.y,p[2]+dx*u.z+dy*v.z],c,9)
      if(j){
        const k=start+i,l=start+(i+1)%sides
        b.indices(k-sides,l-sides,l,k-sides,l,k)
      }
    }
  }
}

export function tree(b,x,z,s,y=deck,willow=false,red=false){
  const [X,,Z]=b.xyz(x,y,z),tpl=Math.round(6371*X+91241*Z+1333*s)
  const r=rng(tpl)
  const dist=Math.hypot(X,Z),far=dist>178,near=dist<79
  const wood=tint(willow?0x4c4439:0x42362c,r(.795,1.115))
  const fortune=r(),type=willow?2:fortune<.251?0:fortune<.632?1:fortune<.801?2:3
  const avenue=X<100&&Z< -41&&Z> -111
  const tone=red?1.54:willow?.126:type===1?r(-.122,.013):r(-.064,.16)+(avenue?.048:0)
  const vigour=r(.939,1.198),spread=r(.877,1.176)*(willow?1.121:avenue?1.253:1.168)
  const lean=r(-.493,.451),angle=r(0,TAU),S=b.base[5]*s
  const turns=Math.atan2(b.base[4],b.base[3])+angle
  const shape=rng(tpl^529576),tall=shape(-.61,.83)
  const height=r(4.275,5.283)+(willow?-.224:0)+tall*.398
  b.at(x,y,z,angle,s,()=>{
    const trunk=[[0,-.19,0],[lean*.17,.593,.028],[lean*.23,1.296,.013],[lean*.39,1.88,.134],
      [lean*.95,2.677,.04],[lean*1.42,3.644,.169],[lean*2,height-.28,.364]]
    fork(b,trunk,.222,.043,wood,near?9:6)
    if(near)for(let j=0;j<6;j++){
      const a=j*TAU/6
      fork(b,[[lean*.1,.541,0],[cos(a)*.311,.071,sin(a)*.311],[cos(a)*.719,-.071,sin(a)*.714]],.088,.022,wood,5)
    }
    const k=far?6:10
    for(let j=0;j<k;j++){
      const a=j*2.39996+r(-.305,.291),t=j/k,rad=spread*r(1.419,2.689)*(1-.488*t*t)*(1-.141*tall)
      const h=height-1.612+(2.279+tall)*t+r(-.633,.619)+.234*sin(2*a+angle)
      const root=trunk[j<2?3:j<6?4:5]
      const side=lean*.87,sway=r(-.552,.563)
      const px=side+sin(a)*rad,pz=cos(a)*rad
      const halfway=[side+sin(a+sway)*rad*.48,mix(root[1],h,.47)+r(-.36,.11),cos(a+sway)*rad*.527]
      const elbow=[mix(halfway[0],px,.64),h-.357,mix(halfway[2],pz,.598)]
      const q=[px,h,pz]
      fork(b,[root,halfway,elbow,q],.107*(1-t*.518),.017,wood,near?7:5)
      const count=far?1:near?3:2
      for(let i=0;i<count;i++){
        const az=a+(i===0?0:(i===1?-1:1)*r(.562,1.759))
        const d=i?r(.586,1.164):r(0,.44)
        const cx=px+sin(az)*d,cy=h+r(-.112,.94),cz=pz+cos(az)*d
        if(!far){
          fork(b,[i===1?halfway:elbow,[(px+cx)*.49,h-.054,(cz+pz)*.49],[cx,cy,cz]],.036,.009,wood,5)
        }
        const w=r(2.078,3.193)*(i===0?1.081:.814)*(far?1.46:1)
        const H=w*r(.676,1.04)*(1+.195*tall)
        const p=b.xyz(cx,cy,cz)
        const light=vigour*(.675+.368*t+.104*sin(az+turns-1.04))*r(.876,1.151)
        const kind=willow||type===1||type===3?0:1
        const size=w*S*(i===0?.861:.748)
        plant(kind,p,size,H*S*1.062,turns+az+r(-.834,.83),r(.014,.691),
          light,tone+shape(-.066,.065),r(-.391,.368))
        if(willow&&(i===0||i===1&&j%2===0)){
          tresses(b,[cx+sin(a)*.88,cy+.246,cz+cos(a)*.88],1,turns+az,r(2.6,4.832))
        }
      }
    }
    const centre=far?5:shape(5,9)
    for(let j=0;j<centre;j++){
      const a=j*2.3999
      plant(type===0||type===2?1:0,
        b.xyz(lean+r(.1,1.54)*sin(a),height+r(-.419,1.14)+.64*tall,r(.087,1.473)*cos(a)),
        shape(2.15,2.92)*S,shape(2.44,3.277)*S,a+turns,r(-.34,.61),r(.874,1.17)*vigour,tone,r(-.45,.45))
    }
  })
}

function instances(shape,buffer){
  const g=new T.InstancedBufferGeometry()
  g.setIndex(shape.index)
  for(const name in shape.attributes)g.setAttribute(name,shape.attributes[name])
  for(const [i,key] of ['anchor','span','style'].entries())
    g.setAttribute(key,new T.InterleavedBufferAttribute(buffer,4,i*4))
  g.instanceCount=buffer.count
  return g
}

export function foliage(world){
  const params={uniforms:world.uni,side:T.DoubleSide,vertexShader:branchVertex,fragmentShader:branchFragment}
  const green=new T.ShaderMaterial(params)
  const depth=new T.ShaderMaterial({...params,defines:{CAST:1},colorWrite:false})
  const shadows=[],batches=[]
  const plants=groups.map((group,kind)=>{
    const records=new Float32Array(group)
    group.length=0
    const buffer=new T.InstancedInterleavedBuffer(records,12)
    const g=instances(shootMesh(kind,0),buffer)
    const shadow=new T.Mesh(g,depth)
    shadow.frustumCulled=false
    shadows.push(shadow)
    return {records,levels:[]}
  })
  function batch(kind,level,library){
    const {records,levels}=plants[kind]
    if(levels[level])return levels[level]
    const buffer=new T.InstancedInterleavedBuffer(new Float32Array(records.length),12)
    buffer.setUsage(T.DynamicDrawUsage)
    const g=instances(shootMesh(kind,level,library),buffer)
    const mesh=new T.Mesh(g,green)
    mesh.name=['阔叶','悬铃木','垂柳','常春藤'][kind]+' · '+['远枝','枝簇','叶片','折叶'][level]
    mesh.frustumCulled=false
    if(kind!==2)mesh.layers.set(1)
    world.scene.add(mesh)
    const slot={buffer,mesh,g,used:0}
    batches.push(slot)
    return levels[level]=slot
  }
  function append(slot,src,i,blend){
    const out=slot.buffer.array,n=slot.used
    for(let k=0;k<12;k++)out[n+k]=src[i+k]
    out[n+3]=blend
    slot.used+=12
  }
  // Queue the common leaf shader with the architecture before the first
  // frame. The remaining geometries are allocated only if a view needs them.
  batch(0,0).g.instanceCount=0
  const clip=new T.Matrix4(),frustum=new T.Frustum(),bounds=new T.Sphere()
  // The river and wet plaza have independent frusta and smaller render
  // targets. Cull from each real camera instead of drawing their union.
  world.scene.onBeforeRender=(_renderer,_scene,camera)=>{
    const {library}=world.leaves
    const mirror=camera!==world.camera
    const layers=camera.layers
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const q=world.uni.quality.value
    const zoom=min(6,camera.projectionMatrix.elements[5])*(phone?.76:1)*[.46,.72,1,1.24][q]*(mirror?.39:1)
    for(const slot of batches)if(layers.test(slot.mesh.layers))slot.used=0
    for(let kind=0;kind<plants.length;kind++){
      if(!layers.isEnabled(kind===2?0:1))continue
      const {records:src}=plants[kind]
      for(let i=0;i<src.length;i+=12){
        const size=max(src[i+4],src[i+5])
        const p=bounds.center.fromArray(src,i)
        bounds.radius=size*.79
        if(!frustum.intersectsSphere(bounds))continue
        const distance=camera.position.distanceTo(p)
        const projected=size*zoom*(.89+.23*(src[i+11]-kind))/max(distance,.1)
        const detail=library?projected:min(.42,projected)
        // Replace whole sprays in a stable order so changing the lens never
        // fades a tree into transparent layers or turns it toward the eye.
        const level=detail>1.18?3:detail>.474?2:detail>.102?1:0
        const fade=level===3?(detail-1.18)*2.5:level===2?(detail-.474)*5.1:level===1?(detail-.102)*24:1
        append(batch(kind,level,library),src,i,min(1,fade))
        if(fade<1)append(batch(kind,level-1,library),src,i,-fade)
      }
    }
    for(const {mesh,g,buffer,used} of batches){
      if(!layers.test(mesh.layers))continue
      mesh.visible=used>0
      g.instanceCount=used/12
      if(used){
        buffer.clearUpdateRanges()
        buffer.addUpdateRange(0,used)
        buffer.needsUpdate=true
      }
    }
  }
  return shadows
}
