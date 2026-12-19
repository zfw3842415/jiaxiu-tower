import {phone} from './device.js'
import {tree,shrub,wallVines} from './branches.js'
export {foliage} from './branches.js'
import {PI,TAU,cos,sin,mix,abs,pow,max,min,rand,pick,tint,blend,clamp,rng} from './geometry.js'
import {riverLeft,riverRight,bridgeZ,deck,lantern,pavilion} from './architecture.js'
import {riverfront} from './riverfront.js'
import {supports,axis} from './layout.js'

export function background(b){
  // Layered, irregular limestone ridgelines, visible through a veil of river mist.
  for(let layer=0;layer<4;layer++){
    const n=phone?880:1584,R=[1240,1070,923,785][layer],peaks=[],shape=rng(7808+layer*533)
    for(let i=0;i<49;i++){
      peaks.push([shape(0,TAU),shape(.052,.162),shape(.018,.061)])
    }
    const heights=[]
    for(let i=0;i<=n;i++){
      const a=i*TAU/n
      let dy=0
      for(let [x,w,h] of peaks){
        const d=min(abs(a-x),TAU-abs(a-x))/w
        dy=Math.max(dy,h/(1+pow(d,2.67)))
      }
      const serrations=.0023*sin(83*a+layer)+.0013*sin(151*a)+.0011*cos(313*a+layer)+shape(-.0015,.0015)
      const valley=1-.337*Math.exp(-(((a-3.25)/.157)**2))
      const H=.094-layer*.017+.013*sin(12*a+1.2*layer)+.019*cos(7*a+layer)+.004*sin(34*a+layer)+dy*.709
      heights.push(R*(H*valley+serrations)*(.946-.21*Math.pow(abs(cos(a)),6)))
    }
    heights[n]=heights[0]
    b.grid(n,10,(u,v)=>{
      const a=u*TAU,P=a+.021*sin(a*19+layer)*(1-v)
      const r=R*(1+v*.091+.043*sin(a*7+layer)+.011*sin(37*a+v)+.002*cos(101*a+v*4))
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
const undergrowth=rng(3322445)
function bush(b,x,y,z,r,c,count=1){
  for(let i=0;i<count;i++){
    const d=undergrowth(.31,.88)*r,a=undergrowth(0,TAU),w=r*undergrowth(.548,.895)
    const px=x+cos(a)*d,pz=z+sin(a)*d,py=y+undergrowth(-.332,.401)*r
    const light=undergrowth(.618,1.171)*(.664+((c>>8)&255)*.0031)
    shrub(b,px,py,pz,w,w*undergrowth(.737,.986),light)
  }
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
  wallVines(b)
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
  tree(b,x,z,scale,height,willow)
  for(let j=0;j<17;j++){
    const a=botanical(0,TAU),w=botanical(.228,1.194)*scale
    fern(b,x+cos(a)*w,height,z+sin(a)*w,botanical(.126,.381)*scale)
  }
}
export function garden(b){
  specimen(b,-4.311,-13.932,.947,false,deck-.313)
  specimen(b,4.157,-13.938,1.027,false,deck-.313)
  specimen(b,29,13.36,1.491,true,4.85)
  specimen(b,-33.72,-64.56,1.739,true,deck)
}
