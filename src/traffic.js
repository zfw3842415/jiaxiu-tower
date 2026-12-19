import * as T from 'three'
import {Batch,rng} from './geometry.js'
import {drivingPath} from './roads.js'

// Local +X points towards the headlights. Only the enamel takes the
// per-instance colour. Glass, tyres, trim and lights keep their own finish.
function sedan(material){
  const b=new Batch(900)
  const enamel=13,glass=0x344654,rubber=0x20232a
  const ring=(y,x,X,w)=>[[x,y,-w],[X,y,-w],[X,y,w],[x,y,w]]
  const skirt=ring(.234,-1.98,2.018,.815),belt=ring(.78,-2.103,2.13,.912)
  const sill=ring(.903,-1.913,1.8,.849),base=ring(.903,-1.602,1.323,.833)
  const roof=ring(1.436,-1.019,.613,.685)
  function shell(a,c,col,f=0){
    for(let i=0;i<4;i++){const j=(i+1)%4;b.quad(a[i],a[j],c[j],c[i],col,f)}
  }
  shell(skirt,belt,0xdbdbdb,enamel)
  shell(belt,sill,0xffffff,enamel)
  b.quad(...sill,0xffffff,enamel)
  shell(base,roof,glass,17)
  b.quad(...roof,0xffffff,enamel)
  b.box(2.088,.474,0,.066,.227,.931,rubber)
  b.box(-2.051,.524,0,.101,.137,.455,0x467caa)
  b.box(-2.04,.309,0,.118,.078,1.452,rubber)
  b.box(-2.117,.619,0,.026,.022,1.474,0xa4acaf)
  b.box(2.143,.523,0,.028,.136,.426,0x3773a6)
  for(const s of [-1,1]){
    for(const i of s===1?[2,3]:[0,1])b.beam(base[i],roof[i],.077,.067,0xffffff,enamel)
    b.beam([-.185,.91,s*.838],[-.185,1.432,s*.695],.082,.044,rubber)
    b.beam([-1.65,.898,s*.853],[1.4,.898,s*.853],.025,.025,0xbfc5be)
    for(const x of [-1.153,.044])b.box(x,.754,s*.912,.164,.037,.026,0xa5acb2)
    b.box(2.111,.716,s*.606,.071,.164,.454,0xfff6d2,1)
    b.box(-2.082,.732,s*.574,.087,.188,.526,0xff2616,1)
    b.box(.936,.972,s*.922,.177,.142,.226,0xe9e9e9,enamel)
    for(const x of [-1.327,1.361]){
      b.rod([x,.333,s*.725],[x,.333,s*.933],.331,.331,rubber,12,0,true)
      b.rod([x,.333,s*.934],[x,.333,s*.949],.196,.196,0xa4a8a9,10,0,true)
    }
  }
  return b.mesh(material).geometry
}

// Keep moving shadows and light pools out of the baked street texture.
function lighting(world,cars){
  const g=new T.PlaneGeometry(13,5).rotateX(-Math.PI/2).translate(2,.048,0)
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    uniforms:{phase:world.uni.phase},
    vertexShader:`varying vec2 local;
      void main(){
        local=position.xz;
        gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 local;
      uniform vec3 phase;
      void main(){
        vec2 p=vec2(local.x,abs(local.y));
        float shade=1.-smoothstep(.78,1.27,length(max(vec2(0.),vec2(abs(p.x)-1.35,p.y-.10))));
        float front=smoothstep(1.9,2.34,p.x)*(1.-smoothstep(2.5,8.4,p.x))
          *exp(-pow(abs(p.y-.58)/(.14+p.x*.114),2.));
        float rear=exp(-4.*length(vec2(p.x+2.17,p.y-.55)));
        float night=phase.z+.45*phase.y;
        float spill=night*(front*.50+rear*.68);
        gl_FragColor=vec4(mix(vec3(.012,.015,.032),p.x>0.?vec3(1.,.93,.69):vec3(1.,.09,.03),smoothstep(.002,.08,spill)),
          max(shade*.56,spill));
      }`
  })
  const pool=new T.InstancedMesh(g,mat,cars.count)
  pool.instanceMatrix=cars.instanceMatrix
  pool.frustumCulled=false
  pool.name='车灯与车底阴影'
  world.scene.add(pool)
}

export function traffic(world){
  const {period,at}=drivingPath(),random=rng(519)
  const count=Math.floor(period/2.95),gap=period/count
  const cars=new T.InstancedMesh(sedan(world.solid),world.solid,count)
  cars.instanceMatrix.setUsage(T.DynamicDrawUsage)
  cars.frustumCulled=false
  cars.name='西湖路与南明桥车流'
  const paint=[0xf3f4f1,0xc6d0d5,0x424c5b,0x406b83,0x862f30,0xfff7df,0x35424d,0xdcdad7,0x2f867e]
  const fleet=Array.from({length:count},(_,i)=>{
    cars.setColorAt(i,new T.Color().setHex(paint[Math.floor(random()*paint.length)],T.LinearSRGBColorSpace))
    return {start:(i+random(-.172,.172))*gap,length:random(.923,1.095),height:random(.96,1.116)}
  })
  world.scene.add(cars)
  lighting(world,cars)
  const a=new T.Vector3(),f=new T.Vector3(),up=new T.Vector3(),z=new T.Vector3(),y=new T.Vector3()
  const m=new T.Matrix4(),scale=new T.Vector3()
  up.set(0,1,0)
  return t=>{
    for(let i=0;i<count;i++){
      const car=fleet[i],time=t+car.start
      at(time-.164,a)
      at(time+.164,f).sub(a).normalize()
      z.crossVectors(f,up).normalize()
      y.crossVectors(z,f)
      m.makeBasis(f,y,z).scale(scale.set(car.length,car.height,1))
      cars.setMatrixAt(i,m.setPosition(at(time,a)))
    }
    cars.instanceMatrix.needsUpdate=true
  }
}
