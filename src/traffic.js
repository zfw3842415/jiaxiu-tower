import * as T from 'three'
import {Batch,rng} from './geometry.js'
import {drivingPath} from './roads.js'

// Local +X points towards the headlights. Only the enamel takes the
// per-instance colour. Glass, tyres, trim and lights keep their own finish.
function sedan(material){
  const b=new Batch(1750)
  const enamel=13,glass=0x24313e,rubber=0x1b1d21,steel=0xa6a8ab
  // A common indexed perimeter keeps the corners of the hood, pillars,
  // windshield and roof lined up as the profile narrows towards the crown.
  function ring(y,rear,front,w,r,drop=0){
    const half=[
      [rear,y,-w+r],[rear+r*.247,y,-w+.31*r],[rear+r,y,-w],
      [front-r,y-drop*.43,-w],[front-.257*r,y-drop*.86,-w+.312*r],[front,y-drop,-w+r]
    ]
    return half.concat(half.slice().reverse().map(([x,h,z])=>[x,h,-z]))
  }
  function shell(a,c,col,f=0,cap=false){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      b.quad(a[i],a[j],c[j],c[i],col,f)
      if(cap)b.tri(c[i],c[j],[-.14,c[2][1]+.016,0],col,f)
    }
  }
  const skirt=ring(.183,-1.961,1.953,.805,.29)
  const bumper=ring(.376,-2.123,2.151,.889,.328)
  const belt=ring(.765,-2.116,2.153,.915,.334,.067)
  const sill=ring(.922,-1.977,1.916,.864,.233,.086)
  const base=ring(.927,-1.67,1.298,.846,.187,.042)
  const roof=ring(1.406,-1.022,.592,.699,.17)
  const crown=ring(1.468,-.883,.518,.597,.183)
  shell(skirt,bumper,0x44494f)
  shell(bumper,belt,0xe5e5e5,enamel)
  shell(belt,sill,0xffffff,enamel)
  shell(sill,base,0xf5f5f5,enamel)
  shell(base,roof,glass,17)
  shell(roof,crown,0xf9f9f9,enamel,true)
  // Wrap-around lamps, recessed air intake and a low chrome strip.
  b.box(2.151,.487,0,.032,.242,1.091,rubber)
  b.box(2.175,.57,0,.019,.018,1.109,steel)
  b.box(2.182,.496,0,.021,.131,.413,0x366794)
  b.box(-2.105,.473,0,.076,.129,.426,0x48779d)
  b.box(-2.123,.645,0,.018,.017,1.22,steel)
  for(const s of [-1,1]){
    for(const i of s===1?[8,9]:[3,2])b.beam(base[i],roof[i],i===9||i===2?.149:.064,.051,0xffffff,enamel)
    b.beam([-.185,.922,s*.853],[-.185,1.414,s*.706],.097,.035,rubber)
    b.beam([-1.501,.939,s*.851],[1.135,.9,s*.851],.022,.021,steel)
    for(const x of [-1.128,.037])b.box(x,.795,s*.904,.17,.037,.024,steel)
    for(const [x,y,z,w,c] of [[2.099,.704,.623,.457,0xfff5cc],[-2.095,.732,.614,.492,0xef2618]]){
      const edge=Math.sign(x)
      b.beam([x+edge*.058,y,s*(z-w*.5)],[x+edge*.025,y+.02,s*(z+.098)],.074,.119,c,1)
      b.beam([x+edge*.025,y+.02,s*(z+.098)],[x-edge*.178,y+.058,s*(z+w*.53)],.069,.095,c,1)
    }
    b.beam([.852,.968,s*.796],[.978,1.015,s*1.016],.148,.102,0xeeeeee,enamel)
    for(const x of [-1.327,1.361]){
      b.rod([x,.333,s*.725],[x,.333,s*.928],.331,.331,rubber,12,0,true)
      b.rod([x,.333,s*.928],[x,.333,s*.947],.216,.179,steel,12,0,true)
      b.rod([x,.333,s*.949],[x,.333,s*.953],.121,.111,0x59616a,6,0,true)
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
  const cars=new T.InstancedMesh(sedan(world.enamel),world.enamel,count)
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
