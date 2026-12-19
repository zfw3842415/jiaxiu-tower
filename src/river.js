import * as T from 'three'
import {Batch,PI,TAU,sin,cos,abs,pick,rng,rand,tint,blend} from './geometry.js'
import {lantern} from './architecture.js'
import {halos} from './world.js'

export function ferry(world){
  const {scene,solid,uni}=world
  const b=new Batch(25000,79000), plank=0x73422a,side=0x4d2d26,edge=0xc88c46,rib=0xa46d35
  const rim=(t,u,sign)=>{
    let v=t*2-1,y=-.199+.687*u+.394*v**4
    return [v*(2.969+u*.548),y,sign*(.592+.285*u)*(1-.757*v**4)]
  }
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      b.grid(32,1,(u,v)=>rim(u,(i+v)/5,s),tint(i%2?plank:side,.786+i*.074))
    }
    for(const h of [.553,.943])b.line(Array.from({length:25},(_,j)=>rim(j/24,h,s)),h>.8?.052:.022,edge,5)
    const p=Array.from({length:23},(_,j)=>{
      const u=j/22
      const [x,y,z]=rim(u*.78+.11,1,s)
      return [x,y+.173,z]
    })
    b.line(p,.036,side,6)
    for(let i=0;i<p.length;i+=2){
      const [x,y,z]=p[i];b.pillar(x,y-.225,z,.034,.235,edge,5)
    }
    b.grid(1,2,(a,v)=>rim(s>0?1:0,v,2*a-1),side)
  }
  for(let i=0;i<30;i++)b.grid(1,1,(u,v)=>rim((i+u)/30,1,2*v-1),tint(plank,rand(.80,1.19)))
  const canopy=(x,v,r=1)=>[x,.793+1.24*r*sin(PI*v),.855*r*cos(PI*v)]
  const left=-1.418,right=1.365
  for(const k of [-1,1])b.box(0,.694,k*.837,2.92,.42,.089,side)
  const arch=(x,r)=>Array.from({length:23},(_,i)=>canopy(x,i/22,r))
  for(let i=0;i<18;i++){
    const a=left+i*(right-left)/18
    const dark=tint(0x2a3c42,rand(.91,1.083))
    // Narrow strips of split bamboo follow the arched canopy. The raised
    // lashings are separate from the surface so their silhouettes hold up.
    b.grid(3,76,(u,v)=>canopy(a+u*(right-left)/18,v,1+.005*cos(76*PI*v)),
      (u,v)=>tint(dark,.978+.102*cos(76*PI*v)+.068*sin(v*911)),0)
    if(i%3===0){
      b.line(arch(a,1.016),.041,rib,7)
      for(const d of [-1,1])b.line(arch(a+d*.033,1.021),.009,0xe1b16a,5)
      for(const t of [.058,.161,.323,.677,.839,.942]){
        for(const dx of [-.014,.014])b.rod(canopy(a-.043,t+dx,1.052),canopy(a+.043,t-dx,1.052),.009,.009,side,5)
      }
    }
  }
  b.line(arch(right,1.016),.057,rib,6)
  for(const a of [left+.18,right-.18]){
    b.grid(1,22,(u,v)=>{
      const p=canopy(a,v,.968);p[1]=.52+u*(p[1]-.52)
      return p
    },0xff9d3e,2)
    for(let j=-4;j<=4;j++)b.box(a,.978,j*.172,.06,j===0?1.95:1.21,.043,side)
    b.box(a,1.28,0,.09,.054,1.47,side)
  }
  for(const s of [-1,1]){
    b.line(arch(s*1.41,1.019),.019,0xe7c182,6)
    lantern(b,s*1.542,1.235,.471,.79)
    b.pillar(s*2.96,.647,0,.063,.241,side,8)
    b.pillar(s*2.96,.848,0,.078,.032,edge,10)
    for(const v of [.806,.87])b.box(0,v,.891*s,2.889,.038,.057,rib)
    for(let k=-2;k<=2;k++){
      for(const d of [-1,1]){
        b.beam([k*.465,.688,.894*s],[k*.465+d*.12,.746,.894*s],.015,.018,edge)
        b.beam([k*.465,.688,.894*s],[k*.465+d*.12,.63,.894*s],.015,.018,edge)
      }
      b.ball(k*.465,.688,.899*s,.024,.024,.017,edge,8,4)
    }
    for(const level of [.272,.731]){
      b.line(Array.from({length:34},(_,i)=>rim(i/33,level,s)),.013,0x341f1d,5)
    }
    for(let i=0;i<23;i++){
      const [x,y,z]=rim(.055+.89*i/22,.723,s)
      b.ball(x,y,z,.019,.019,.018,0xd6a865,6,4)
    }
  }
  b.pillar(2.552,.55,-.197,.036,1.25,side,7)
  b.box(2.762,1.718,-.197,.536,.06,.065,side)
  lantern(b,2.946,1.369,-.197,.828)
  b.rod([2.562,1.403,-.197],[2.8,1.723,-.197],.018,.02,rib,6)
  b.pillar(2.945,1.59,-.197,.011,.127,edge,5)
  // A coiled mooring line sits on the afterdeck.
  const coil=Array.from({length:124},(_,j)=>{
    const a=TAU*j/23,r=.099+j*.0014
    const x=-2.236+cos(a)*r
    return [x,.518+.394*(x/3.517)**4+.008*sin(3*a),.132+sin(a)*r*.83]
  })
  coil.push([-2.382,.611,.27],[-2.735,.669,.235],[-2.923,.744,.044])
  b.line(coil,.017,0xe0b475,6)
  for(let j=0;j<3;j++)b.pillar(-2.96,.732+j*.032,0,.074,.03,0xd0a56b,10)
  const boat=b.mesh(solid)
  boat.name='南明河游船'
  boat.add(halos(b.halos,uni))
  scene.add(boat)
  return t=>{
    const a=t*.029+.057-.44*Math.max(0,Math.min(1,1.3-world.camera.aspect))
    const x=1.359+15.4*sin(a),z=28.11-5.368*cos(a)+4.46*sin(a)
    boat.position.set(x,.019*sin(t*1.37),z)
    boat.rotation.order='YXZ'
    boat.rotation.set(.017*sin(t*.815),-Math.atan2(5.368*sin(a)+4.46*cos(a),15.4*cos(a)),.009*sin(t*1.04))
    uni.boat.value.set(x,boat.rotation.y,z)
  }
}

export function floatingLeaves(world){
  const b=new Batch(6200,16000),r=rng(668),curl=rng(1038)
  for(let i=0;i<407;i++){
    const x=r(-36,46),z=r(-58,58),s=r(.039,.115)
    const c=pick([0xffce6c,0xfa8e29,0xdb5331,0xebae5e,0xfcdeab,0xa7bd6b])
    b.at(x,.032,z,r(0,TAU),s,()=>{
      // The keel touches the river. Two asymmetric margins curl upwards.
      const offset=curl(-.16,.16),bend=curl(.064,.157),w=curl(.229,.456)
      const root=b.count
      b.vertex([0,0,-.63],tint(c,.66),z)
      b.vertex([offset,.114,.86],c,z)
      for(let j=0;j<3;j++){
        const k=b.count,t=(j+1)*.25,h=bend*(1.42*t-.474),d=w*[.827,1,.604][j]
        const u=offset*t*t,l=1.49*t-.63
        b.vertex([u-d,h+bend,l],tint(c,.73),z)
        b.vertex([u,h,l],tint(c,1.068),z)
        b.vertex([u+d*.918,h+.561*bend,l+.043],tint(c,.912),z)
        if(j===0)b.indices(root,k,k+1,root,k+1,k+2)
        else for(const e of [k,k+1])b.indices(e-3,e,e+1,e-3,e+1,e-2)
        if(j===2)b.indices(k,root+1,k+1,k+1,root+1,k+2)
      }
      b.tri([0,.009,-.571],[-.039,0,-.65],[-.052,.031,-.902],tint(c,.447),z)
    })
  }
  const mat=new T.ShaderMaterial({uniforms:world.uni,side:T.DoubleSide,
    vertexShader:`attribute vec3 color;attribute float kind;varying vec3 c;uniform float time;uniform vec3 phase;
      void main(){vec3 p=position;
      float speed=.537+.145*sin(kind*.521);
      p.z+=mod(kind+58.-time*speed,116.)-58.-kind;
      p.x+=.209*sin(p.z*.39+time*.718);
      p.y+=.018*sin(p.z*2.+time*2.14);
      c=color*(phase.x*vec3(.923,.952,.939)+phase.y*vec3(.874,.634,.488)+phase.z*vec3(.24,.33,.49));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}`
  })
  // Floating leaves carry their signed starting Z coordinate in this slot.
  const obj=b.mesh(mat,{floatKind:true});obj.frustumCulled=false;obj.renderOrder=3
  world.scene.add(obj)
}

export function swallows(world){
  const wing=new Batch(),c=0x30313c
  wing.tri([0,0,-.071],[.235,.058,-.116],[.011,.013,.103],c)
  wing.tri([.235,.058,-.116],[.281,.058,.024],[.011,.013,.103],c)
  wing.tri([.235,.058,-.116],[.506,-.009,.106],[.281,.058,.024],c)
  const wings=wing.mesh(world.solid)
  const body=new Batch()
  body.ball(0,0,.002,.049,.039,.174,c,8,4)
  for(const s of [-1,1])body.tri([-.047,0,.086],[.047,0,.086],[s*.134,-.023,.29],c)
  const shape=body.mesh(world.solid)
  const flock=Array.from({length:7},(_,i)=>{
    const bird=shape.clone(),l=wings.clone(),r=wings.clone()
    r.scale.x=-1
    bird.add(l,r)
    const offset=[-i*1.81,rand(-.59,.712),rand(-1,1)+Math.sin(i*1.4)*2.46]
    bird.scale.setScalar(rand(.79,1.37))
    world.scene.add(bird)
    return {bird,l,r,offset}
  })
  return t=>{
    const k=t*.091
    flock.forEach(({bird,l,r,offset:[x,y,z]},i)=>{
      const a=k+x*.034+.39
      bird.position.set((38+z)*sin(a),17.53+y+sin(a*3.34+i*.38)*1.64,-(47+z)*cos(a))
      bird.rotation.y=-a-PI/2;bird.rotation.z=Math.sin(a*2)*.32
      l.rotation.z=.177+sin(t*10.55+i*1.37)*.539*(.68+.322*sin(t*2.6+i))
      r.rotation.z=-l.rotation.z
    })
  }
}
