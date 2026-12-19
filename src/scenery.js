import {phone} from './device.js'
import {canopy} from './woodland.js'
import {PI,TAU,cos,sin,mix,abs,pow,max,min,rand,pick,tint,blend,clamp,rng} from './geometry.js'
import {riverLeft,riverRight,bridgeZ,deck,lantern,pavilion} from './architecture.js'
import * as T from 'three'
import {riverfront} from './riverfront.js'
import {clearOfStreet} from './roads.js'
import {supports,axis} from './layout.js'
const leaves=[]
const willowSeed=rng(382907)

export function background(b){
  // Layered, irregular limestone ridgelines, visible through a veil of river mist.
  for(let layer=0;layer<4;layer++){
    const n=phone?880:1584,R=[1240,1070,923,785][layer],peaks=[],shape=rng(7808+layer*533)
    for(let i=0;i<49;i++){
      peaks.push([shape(0,TAU),shape(.022,.072),shape(.032,.084)])
    }
    const heights=[]
    for(let i=0;i<=n;i++){
      const a=i*TAU/n
      let dy=0
      for(let [x,w,h] of peaks){
        const d=min(abs(a-x),TAU-abs(a-x))/w
        dy=Math.max(dy,h/(1+pow(d,2.67)))
      }
      const serrations=.007*sin(83*a+layer)+.004*sin(151*a)+.0021*cos(313*a+layer)+shape(-.0028,.0028)
      const valley=1-.25*Math.exp(-(((a-3.25)/.086)**2))
      const H=.114-layer*.024+.021*sin(12*a+1.2*layer)+.021*cos(7*a+layer)+.008*sin(34*a+layer)+dy*.769
      heights.push(R*(H*valley+serrations)*(.855-.19*Math.pow(abs(cos(a)),6)))
    }
    heights[n]=heights[0]
    b.grid(n,10,(u,v)=>{
      const a=u*TAU,P=a+.021*sin(a*19+layer)*(1-v)
      const r=R*(1+v*.091+.039*sin(a*7+layer)+.017*sin(59*a+v)+.004*cos(175*a+v*4))
      return [r*sin(P),mix(-9,heights[Math.round(n*u)],v),r*cos(P)]
    },(u,v)=>[.635-layer*.168,v,0],6)
  }
}
function house(b,w,h,d,simple=false){
  const wall=pick([0xb6a88e,0xc7bfa7,0xb49a7c,0xe1d1b0]),wood=pick([0x672f23,0x763429,0x4b2925])
  b.box(0,h*.5,0,w,h,d,wall)
  b.box(0,.31,0,w+.13,.621,d+.16,0x746761)
  const floors=h>4.4?2:1
  for(let f=0;f<floors;f++){
    const y=h*(f+.06)/floors,step=h/floors
    b.box(0,y,d*.5+.082,w,.21,.15,wood)
    for(let i=0;i<5;i++){
      const x=(i-2)*w*.20
      b.box(x,y+step*.519,d*.5+.051,w*.161,step*.57,.106,wood)
      b.box(x,y+step*.522,d*.5+.109,w*.134,step*.482,.03,tint(0xffb551,rand(.39,.99)),2)
      for(let j=-1;j<2;j++)b.box(x+j*.029*w,y+step*.522,d*.5+.145,.052,step*.483,.037,wood)
      if(!simple){
        for(const v of [.347,.51,.68])b.box(x,y+step*v,d*.5+.16,w*.147,.045,.027,wood)
        b.box(x,y+step*.226,d*.5+.116,w*.179,.116,.32,0x71412c)
        b.box(x,y+step*.825,d*.5+.127,w*.19,.137,.351,0x582925)
      }
    }
    if(f===1){
      b.box(0,y+.061,d*.5+.56,w+.65,.245,1.43,wood)
      b.box(0,y+.89,d*.5+1.11,w,.089,.13,wood)
      for(let i=-11;i<12;i++)b.box(i*w/23,y+.42,d*.5+1.11,.075,.851,.122,wood)
    }
    for(const i of [-1,1])b.box(i*(w*.5-.166),y+step*.47,d*.5+.28,.249,step,.26,wood)
    if(!simple){
      b.box(0,y+step*.91,d*.5+.105,w+.65,.114,.36,0x2b4643)
      for(let i=-2;i<=2;i++){
        b.box(i*w/5,y+step*.966,d*.5+.384,.163,.217,.634,0x854524)
        b.box(i*w/5,y+step*.966,d*.5+.711,.139,.173,.04,0xcdb672)
      }
    }
  }
  b.box(0,h-.176,d*.5+.316,w+.41,.295,.881,wood)
  for(const i of [-1,1]){
    const pt=(u,v)=>[(u-.5)*(w+1.95-v*1.314),h+.17+v*v*1.563+v*.625+.627*pow(abs(u*2-1),3),i*(d*.5+1.28)*(1-v)]
    b.grid(10,6,pt,0x263e43)
    b.line(Array.from({length:11},(_,j)=>pt(j/10,0)),.105,0x674439,5)
    for(let j=1;j<7;j++){
      if(!simple)b.grid(10,1,(u,v)=>{const p=pt(u,j/7+.021*v);p[1]+=.026;return p},0x58656b)
    }
    if(!simple)for(const t of [0,1]){
      const e=pt(t,1)
      b.rod(e,[e[0]+(t-.5)*.51,e[1]+.423,e[2]],.171,.061,0x37595b,6)
    }
    if(i>0){
      b.line(Array.from({length:11},(_,j)=>pt(j/10,1)),.147,0x1a373e,5)
      if(!simple)for(let j=1;j<24;j++){
        b.line(Array.from({length:5},(_,k)=>pt(j/24,k*.25)),.045,0x52636a,4)
      }
    }
  }
  if(!simple)for(const k of [-1,1])lantern(b,k*(w*.5-.72),h-.884,d*.5+.904,.964,false)
}

const geology=rng(139)
export function rock(b,x,y,z,w,h,d,col=0x6b6961,n=8){
  const a=rand(),s=rand(-.225,.225),p=[]
  for(let i=0;i<n;i++)p.push(rand(.71,1.18))
  const local=Math.hypot(...b.xyz(x,0,z))<22
  const r=geology,theta=r(-1,1),tilt=r(-.25,.25),scale=r(.85,1.21)
  const e=(x,k)=>Math.sign(x)*pow(abs(x),k)
  const rings=local?13:6,N=local?26:12,ridge=r(-.13,.14)
  function geo(u,v){
    const t=TAU*u+a,o=(v-.5)*PI,q=e(sin(o),.73)
    const t1=sin(t*3+theta)+.413*cos(t*6.1+theta*2.1)+.275*sin(t*11)
    let dx=e(sin(t),.698)*e(cos(o),.629),dz=e(cos(t),.70)*e(cos(o),.66)
    const gap=1+.086*t1+.039*sin(18*q+2.9*dx+theta)+.022*cos(dx*16+dz*13+q*8+theta)
    const height=.77*q+tilt*dz+.061*t1*abs(dz)+.125*dx+ridge*cos(7*dx+3*dz)*.36
    return [x+w*(dx*gap+s*q),y+h*height*scale,z+d*dz*gap]
  }
  b.grid(N,rings,geo,(u,v)=>tint(col,.487+.536*v+.081*sin(18*u+v*7)),8)
  if(local){
    for(let i=0;i<3;i++){
      const [X,Y,Z]=geo(r(0,1),r(.418,.75)),k=r(.09,.28)
      b.ball(X,.012,Z,w*k,h*k*.69,d*k,tint(col,r(.557,.86)),7,4,8)
    }
    const [X,Y,Z]=geo(r(0,1),r(.71,.886))
    if(Y>.22&&r()>.48)fern(b,X,Y-.045,Z,r(.18,.44))
  }
}
function fern(b,x,y,z,s){
  const r=geology
  for(let i=0;i<12;i++){
    const a=r(0,TAU),L=r(.56,1.28)*s,ax=cos(a)*L,az=sin(a)*L
    const point=(v,side)=>[x+v*ax-side*az,y+L*(1.672*v-v*v)+side*.095,z+v*az+side*ax]
    b.rod(point(0,0),point(1,0),.005,.001,0x8f9b52,4,3)
    const c=tint(0x729943,r(.61,1.31))
    for(let j=0;j<9;j++)for(const k of [-1,1]){
      const v=.073+j*.098
      b.tri(point(v,0),point(v+.181,k*.129*(1.-v*.53)),point(v+.087,0),c,3)
    }
  }
}
const greens=[0x415f33,0x758e45,0x2c5531,0x476934,0x6e883c,0x8b9d46]
const reds=[0xbc4830,0xd0712f,0x902b23,0xa93620,0xcd5531]
function bush(b,x,y,z,r,c,count=1){
  for(let i=0;i<count;i++){
    const d=rand(.38,.91)*r,a=rand(0,TAU),w=r*rand(.563,.872)
    const px=x+cos(a)*d,pz=z+sin(a)*d,py=y+rand(-.332,.415)*r
    const color=tint(c,rand(.76,1.23))
    const H=w*rand(.66,.91),phase=px*5.124+pz*2.634+py*.722
    b.grid(6,4,(u,v)=>{
      const a=u*TAU,l=(v-.5)*PI,k=cos(l)
      const bulge=1+.173*sin(3*a+phase)*k+.138*cos(a*2+phase+l*9)*k
      return [px+w*k*bulge*cos(a)*.83,py+H*bulge*sin(l)*.84,pz+w*k*bulge*sin(a)*.83]
    },(u,v)=>tint(color,rand(.557,1.181)*(.26+.927*v)),3)
    for(let j=0;j<29;j++){
      const k=rand(0,TAU),l=rand(-.4,1.46)
      const X=px+w*cos(k)*cos(l),Y=py+w*sin(l)*.715,Z=pz+w*sin(k)*cos(l)
      const m=rand(.08,.31)*w,q=m*rand(.52,1.01)
      const tone=tint(color,rand(.73,1.27)*(.83+.26*sin(l)))
      if(j%2===0&&r>.43){
        leaves.push([...b.xyz(X,Y,Z),Math.min(1.823,w*b.base[5]*.798),...tone])
      }else if(r<.43){
        b.tri([X-m,Y-q,Z],[X+m,Y-q*.26,Z+q],[X-m*.36,Y+q,Z+q],tone,3)
      }
    }
  }
}
function tree(b,x,z,s,y=deck,willow=false,red=false){
  const bark=0x4b3b2e, color=pick(red?reds:greens)
  const large=s>1.33
  const loc=b.xyz(x,y,z)
  const distant=phone&&Math.hypot(loc[0],loc[2])>140
  const clump=distant?(b,X,Y,Z,R,C,count)=>{
    canopy(b.xyz(X,Y,Z),b.base[5]*R*(count>1?1.91:1.43),tint(C,1.05))
    // Advance past the same procedural draws as the full canopy.
    for(let n=0;n<186*count;n++)rand()
  }:bush
  b.at(x,y,z,rand(0,TAU),s,()=>{
    b.rod([0,-.21,0],[.29,2.74,.14],.224,.123,bark,8,9)
    b.rod([.29,2.74,.14],[0,5.04,0],.132,.035,bark,6,9)
    const count=willow?7:5
    for(let j=0;j<count;j++){
      const a=j*TAU/count+rand(0,.35),r=rand(1.13,2.075)
      const X=r*sin(a),Z=r*cos(a),Y=rand(3.48,5.06)
      const split=[X*.57,2.621,Z*.61]
      b.rod([.18,1.58,.076],split,.107,.092,bark,6,9)
      b.rod(split,[X,Y,Z],.096,.031,bark,6,9)
      if(!distant)for(const d of [-1,1]){
        const end=[X+.85*d*cos(a),Y-.287,Z-.8*d*sin(a)]
        b.rod(split,end,.062,.024,bark,6,9)
        b.rod(end,[X+.31*d*cos(a),Y+.59,Z-.37*d*sin(a)],.027,.014,bark,5,9)
      }
      clump(b,X,Y,Z,rand(1.04,1.487),tint(color,rand(.76,1.19)),willow?2:3)
      if(large)clump(b,X*.793,Y-.934,Z*.793,rand(.996,1.52),tint(color,rand(.568,.91)),1)
      if(willow){
        for(let k=0;k<13;k++){
          const t=rand(-.85,.85)+a,w=rand(.65,1.64),length=rand(1.7,4.99)
          const sx=X+w*sin(t),sz=Z+w*cos(t),tilt=rand(.11,.49)
          // Trim only the hanging tips above the road, leaving the river
          // side of each willow free to trail towards the water.
          const [tx,,tz]=b.xyz(sx,0,sz)
          const l=clearOfStreet(tx,tz,1.45*s)?length:min(length,Y-2.74/s)
          const c=tint(0x75833a,rand(.695,1.36))
          // The main twig bows away from the crown, then hangs nearly
          // vertical. Lanceolate leaves alternate along its spiral.
          const r=willowSeed,twist=r(-.523,.523),lean=r(-.073,.073)
          const branch=v=>{
            const offset=v*tilt+.176*sin(v*4.31)
            const sway=twist*v*v+.044*sin(v*6.7+k)*v
            return [sx+offset*sin(t)+sway*cos(t),Y+.128-l*v,sz+offset*cos(t)-sway*sin(t)]
          }
          const visible=!phone||k%3!==1
          if(visible)b.grid(1,phone?6:8,(u,v)=>{
            const P=branch(v),w=.025*(u-.5)*(1.2-.91*v)
            P[0]+=w;P[2]+=w*.574
            return P
          },tint(c,.73),3)
          const n=Math.floor(7.368*l)+5
          for(let ii=0;ii<n;ii++){
            if(!visible||(phone&&ii%3===1)){r();r();r();r();r();continue}
            const v=(ii+r(.02,.889))/n,[x1,y1,z1]=branch(v)
            const az=t+ii*2.571+lean*ii
            const dx=sin(az),dz=cos(az)
            const length=r(.138,.259)*(.96-v*.267)
            const open=r(.347,.89),width=r(.015,.028)*(phone?1.38:1)
            const A=[x1,y1,z1],B=[x1+dx*length*open,y1-length,z1+dz*length*open]
            const mid=[x1+dx*length*open*.697,y1-length*.368,z1+dz*length*open*.697]
            const left=[mid[0]-dz*width,mid[1]+.016,mid[2]+dx*width]
            const right=[mid[0]+dz*width,mid[1]-.013,mid[2]-dx*width]
            const tone=tint(c,r(.824,1.357)*(.748+.454*v))
            b.tri(A,left,B,tone,3)
            b.tri(A,B,right,tint(tone,.79),3)
          }
        }
      }
    }
    clump(b,0,5.25,0,1.532,color,4)
  })
}
export function banks(b){
  riverfront(b,{tree,bush,house})
}
export function island(b){
  // Small shoal just below the viewing platform. Sand is visible around the
  // planted rim at low water. Nothing projects into the main river channel.
  const r=geology
  const bank=(u,v)=>{
    const a=u*TAU,rad=1+.06*sin(3*a)+.054*cos(5*a)
    return [1.13+8.79*rad*v*cos(a),.51-.673*v**4+.041*sin(21*a)*v,-18.5+11.8*v*rad*sin(a)]
  }
  b.grid(94,19,bank,(u,v)=>tint(v>.847?0xc2a476:0x567631,rand(.86,1.1)),8)
  for(let j=0;j<134;j++){
    const u=r(.067,1),v=r(.657,.871)
    const [x,y,z]=bank(u,v)
    if(z>-13.2||abs(x)<6.68&&z>-23.76)continue
    if(j%6===0)rock(b,x,.12,z,.41,.27,.38,0x7f7565)
    bush(b,x,y,z,r(.34,.614),pick(greens),2)
  }
  for(let j=0;j<64;j++){
    const [x,y,z]=bank(r(.07,.98),r(.85,1))
    if(z>-12.2)continue
    const d=r(.081,.325)
    rock(b,x,y-.02,z,d,d*.56,d*.847,tint(0xac9473,r(.77,1.1)))
  }
  for(const d of [-1,1]){
    bush(b,d*4.375,4.091,-13.672,.837,pick(greens),5)
    for(let j=0;j<11;j++)bush(b,d*r(2.4,5.85),3.68,r(-14.82,-13.1),r(.223,.51),pick(greens),3)
    const x=d*2.45
    b.pillar(x,3.447,9.451,.098,.874,0x534732,7,9,.056)
    bush(b,x,4.443,9.451,.896,0x537526,7)
    for(let j=0;j<18;j++){
      const X=d*r(.13,6.57),z=r(7.32,12.49-.47*abs(X))
      bush(b,X,3.624,z,r(.189,.485),pick(greens),2)
      fern(b,X,3.532,z,r(.12,.397))
    }
  }
  // Vines along the masonry and the cutwaters are deliberately intermittent.
  const creeper=(x,y,z,n,drop)=>{
    for(let k=0;k<n;k++){
      const a=r(-.53,.53),l=r(.22,drop),o=r(.032,.142)
      const c=pick(greens)
      sprig(b,[x+a,y,z+o],PI/2,-l,r(.051,.185),c,true)
      if(k%3===0)bush(b,x+a,y,z,.208,c,2)
    }
  }
  for(const x of supports.slice(1,6)){
    for(const d of [-1,1])if(r()>.23)creeper(x,3.858,axis(x)+d*3.49,13,r(.671,2.39))
  }
  for(const d of [-1,1])for(let k=0;k<5;k++){
    const X=d*r(.21,7.023)
    creeper(X,3.422,13.557-.471*abs(X),9,r(.443,1.294))
  }
}
export function foliage(world){
  // Billboards carry only the outermost sprays. The shaded inner canopy is solid geometry.
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=160
  const ctx=canvas.getContext('2d'),r=rng(388)
  for(let i=0;i<184;i++){
    const a=r(0,TAU),d=r(1,66)
    const x=80+cos(a)*d,y=80+sin(a)*d
    const l=r(4,15.7),fade=r(.36,.92)
    ctx.save()
    ctx.translate(x,y);ctx.rotate(a+r(-.76,.76))
    ctx.fillStyle='rgb('+[1,1,1].map(()=>Math.floor(fade*255)).join(',')+')'
    ctx.beginPath();ctx.moveTo(-l*.481,0)
    ctx.quadraticCurveTo(l*.11,-l*.55,l,0);ctx.quadraticCurveTo(l*.154,l*.682,-l*.481,0)
    ctx.fill()
    ctx.strokeStyle='rgba(244,248,205,.47)'
    ctx.lineWidth=.68
    ctx.beginPath();ctx.moveTo(-l*.43,0);ctx.lineTo(l*.82,0);ctx.stroke()
    ctx.restore()
  }
  const tex=new T.CanvasTexture(canvas)
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  g.setIndex([0,1,2,0,2,3])
  g.setAttribute('spray',new T.InstancedBufferAttribute(new Float32Array(leaves.flatMap(v=>v.slice(0,4))),4))
  g.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(leaves.flatMap(v=>v.slice(4))),3))
  g.instanceCount=leaves.length;leaves.length=0
  const mat=new T.ShaderMaterial({uniforms:{...world.uni,leaf:{value:tex}},
    vertexShader:`attribute vec4 spray;attribute vec3 tint;
      varying vec2 uvV;varying vec3 colorV;varying float fogV;
      uniform vec3 phase;uniform float time;
      void main(){
        vec3 at=spray.xyz;
        at.x+=.084*sin(at.z*.65+time*.97+at.y*.4);
        at.z+=.048*sin(at.x*.7+time*1.12);
        float f=sin(at.x*3.07+at.y*11.)*2.9+.058*sin(time*1.78+at.x);
        vec4 pos=viewMatrix*vec4(at,1.);
        uvV=position.xy*.5+.5;
        vec2 q=mat2(cos(f),sin(f),-sin(f),cos(f))*position.xy;
        pos.xy+=q*spray.w;
        float fog=max(length(at.xz)*.5,length(cameraPosition-at)-21.);
        fogV=.83*(1.-exp(-pow(max(fog-14.,0.)*.00149,1.18)));
        float sun=.68+.32*smoothstep(5.,16.,at.y);
        colorV=tint*(vec3(.91,.972,.979)*phase.x+vec3(.876,.657,.552)*phase.y+vec3(.316,.396,.576)*phase.z)*(.95+.29*q.y)*sun;
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:`varying vec2 uvV;varying vec3 colorV;varying float fogV;
      uniform sampler2D leaf;uniform vec3 phase;
      void main(){
        vec4 t=texture2D(leaf,uvV);
        if(t.a<.275)discard;
        vec3 haze=vec3(.80,.907,.945)*phase.x+vec3(.823,.662,.69)*phase.y+vec3(.176,.249,.403)*phase.z;
        gl_FragColor=vec4(mix(colorV*(.29+.978*t.r),haze,fogV),1.);
      }`})
  const trees=new T.Mesh(g,mat)
  trees.frustumCulled=false;trees.name='树梢'
  world.scene.add(trees)
}
const botanical=rng(6413)
function sprig(b,origin,angle,h,w,leaf,down=false){
  const r=botanical
  const [x,y,z]=origin
  const pt=(v,u)=>{
    const a=angle+.4*v
    return [x+w*v*cos(a)-u*sin(a),y+h*v-(down?.133:.091)*v*v,z+w*v*sin(a)+u*cos(a)]
  }
  const n=down?18:7
  b.grid(1,n,(u,v)=>pt(v,(u-.5)*.012*(1-v)),0x807241,3)
  for(let i=1;i<=n;i++){
    const t=i/n,s=i%2?1:-1,d=r(.092,.154)*s
    const a=pt(t,0),X=a[0]-sin(angle)*d,Y=a[1]+(down?-.151:r(.041,.117)),Z=a[2]+cos(angle)*d
    const mid=[mix(a[0],X,.433),mix(a[1],Y,.381)+.033,mix(a[2],Z,.433)]
    const k=down?.017:.036,dx=cos(angle)*k,dz=sin(angle)*k
    const tone=tint(leaf,r(.649,1.428))
    b.quad(a,[mid[0]+dx,mid[1],mid[2]+dz],[X,Y,Z],[mid[0]-dx,mid[1]-.022,mid[2]-dz],tone,3)
  }
}

function specimen(b,x,z,scale,willow,height=deck){
  const r=botanical
  b.at(x,height,z,willow?3.2:0,scale,()=>{
    const bark=willow?0x574631:0x53332b
    const tube=(path,w1,w2)=>{
      for(let j=1;j<path.length;j++){
        const a=(j-1)/(path.length-1),c=j/(path.length-1)
        b.rod(path[j-1],path[j],mix(w1,w2,a),mix(w1,w2,c),bark,9,9)
        if(j+1<path.length){
          const radius=mix(w1,w2,c)
          b.ball(...path[j],radius,radius,radius,bark,9,6,9)
        }
      }
    }
    const trunk=[[0,-.026,0],[-.08,.63,.057],[.05,1.131,.18],[.319,1.697,.073],[.46,2.473,.281],[.82,3.237,.374],[.53,4.34,.304],[.247,5.47,.484]]
    tube(trunk,.223,.044)
    for(let j=0;j<9;j++){
      const a=j*TAU/9
      tube([[0,.34,0],[.255*cos(a),.104,.255*sin(a)],[.781*cos(a),-.08,.681*sin(a)]],.099,.038)
    }
    for(let j=0;j<14;j++){
      const a=j*2.399,h=2.09+(j/14)*3.704,radius=1.56+r(0,.99)-.741*(j/14)
      const ox=radius*cos(a),oz=radius*sin(a)
      const start=trunk[Math.min(6,2+Math.floor(j*.347))]
      const joint=[ox*.63+.39,h-.58,oz*.614]
      const branch=[start,[ox*.474+.28,h-.973,oz*.326],joint,[ox+.39,h,oz]]
      tube(branch,.076,.022)
      for(let k=0;k<5;k++){
        const l=a+r(-1.08,1.08)
        const end=[ox+.36+r(.21,1.03)*cos(l),h+r(.27,.87),oz+r(.26,1.13)*sin(l)]
        tube([k%2?joint:branch[3],[(end[0]+ox+.47)*.5,h+.023,(end[2]+oz)*.5],end],.021,.006)
        const shade=willow?[0x667b37,0x82933c,0x455f2f,0x91a644]:[0x2a582c,0x76953d,0x446333,0x5e8034,0x6e973d,0x40652b]
        const C=shade[Math.floor(r()*shade.length)]
        for(let p=0;p<14;p++){
          const t=r(0,TAU),size=r(.238,.536)
          const tip=[end[0]+cos(t)*r(.08,.674),end[1]+r(-.151,.24),end[2]+sin(t)*r(.08,.672)]
          leaves.push([...b.xyz(...tip),size*b.base[5],...tint(C,r(.79,1.297))])
          if(p%3===1)sprig(b,end,t,r(.028,.29),r(.229,.728),C)
        }
        if(willow){
          for(let q=0;q<4;q++){
            const drop=[end[0]+r(-.27,.27),end[1]+r(-.05,.04),end[2]+r(-.29,.29)]
            sprig(b,drop,r(0,TAU),-min(end[1]-.38,r(1.23,4.79)),r(.084,.43),C,true)
          }
        }
      }
    }
    for(let j=0;j<42;j++){
      const a=r(0,TAU)
      sprig(b,[cos(a)*r(.126,.94),.165,sin(a)*r(.17,.975)],a,r(.219,.869),r(.114,.588),0x73934d)
    }
  })
}

export function garden(b){
  specimen(b,-4.311,-13.932,.947,false,deck-.313)
  specimen(b,4.157,-13.938,1.027,false,deck-.313)
  specimen(b,29,13.36,1.491,true,4.85)
  specimen(b,-33.72,-64.56,1.739,true,deck)
}
