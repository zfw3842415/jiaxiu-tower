import {PI,TAU,sin,cos,min} from './geometry.js'
import {deck} from './layout.js'
import {relief} from './ornaments.js'
import {sweep} from './atelier.js'
import {hipRoof} from './roofcraft.js'
import {plaque} from './gilding.js'

const oak=0x502e25,brown=0x351f1c,seal=0x713428,timber=0x643a31,black=0x211b1c,
      dark=0x28201f,turquoise=0x274c48,aged=0x865336,gilt=0xbb904a,
      ivory=0xe7dfc8,grey=0xb5b0a2,plaster=0xab6247

// The hexagonal palace lanterns are suspended under the first eave.
function lantern(b,x,y,z){
  b.at(x,y,z,0,1,()=>{
    b.pillar(0,.387,0,.016,.323,black,7)
    for(const [base,r,h,t,c] of [[-.462,.148,.048,.195,brown],[-.414,.195,.044,.222,gilt],
      [-.371,.231,.091,.231,seal],[-.283,.244,.036,.244,aged],[.244,.245,.041,.233,aged],
      [.286,.217,.046,.252,seal],[.327,.259,.124,.24,gilt],[.444,.254,.037,.254,brown],[.473,.191,.036,.122,aged]]){
      b.at(0,0,0,PI/6,1,()=>b.pillar(0,base,0,r,h,c,6,0,t))
    }
    for(let i=0;i<6;i++)b.at(0,0,0,i*PI/3,1,()=>{
      const piece=(u,v)=>[(u-.5)*.23,v*.519-.261,.197]
      b.grid(1,1,piece,(u,v)=>[u,v,i/6],19)
      b.box(-.112,0,.194,.023,.594,.03,0x592519)
      b.box(-.111,.371,.203,.018,.139,.038,brown)
      b.box(0,.377,.224,.191,.071,.012,0xdda353,4)
      b.rod([0,.377,.222],[0,.377,.235],.024,.024,brown,8,0,true)
      b.box(0,-.325,.202,.18,.036,.015,gilt)
    })
    b.glow(0,.026,0,1.73,0xff9d35)
  })
}

function vertical(b,x,y,z,r,h,color,stone=false){
  if(!stone){
    b.pillar(x,y,z,r,h,color,16,0,r*.969)
    b.pillar(x,y,z,r*1.094,.087,black,16)
    b.pillar(x,y+h-.146,z,r*1.087,.144,brown,16)
    return
  }
  // Square dressed posts with a narrow chamfer on each arris.
  const profile=[[-1,-.878],[-.878,-1],[.878,-1],[1,-.878],[1,.878],[.878,1],[-.878,1],[-1,.878]]
  const at=(i,v)=>[x+profile[i][0]*r,y+v*h,z+profile[i][1]*r]
  for(let j=0;j<8;j++){
    const k=(j+1)%8
    b.quad(at(j,0),at(j,1),at(k,1),at(k,0),color,10)
  }
  b.box(x,y+.12,z,r*2.13,.226,r*2.13,grey,10)
  b.box(x,y+.267,z,r*2.07,.081,r*2.07,color,10)
  b.box(x,y+h-.183,z,r*2.052,.018,r*2.052,0x89725c)
  b.box(x,y+h-.026,z,r*2.182,.093,r*2.182,black)
}

// A recessed, chamfered octagon is set into the earth-red side wall.
function sideWindow(b,y,r){
  const h=1.821,w=1.091,pts=[[-.366,-.5],[.366,-.5],[.5,-.393],[.5,.393],[.366,.5],[-.366,.5],[-.5,.393],[-.5,-.393]]
  for(let k=0;k<8;k++){
    const j=(k+1)%8
    const p=(k,v=1,z=.139)=>[pts[k][0]*w*v,y+pts[k][1]*h*v,r+z]
    b.tri([0,y,r+.113],p(k,1,.115),p(j,1,.115),black)
    b.quad(p(k,1.063,.126),p(j,1.063,.126),p(j,.904,.19),p(k,.904,.19),brown)
    b.beam(p(k,.918,.194),p(j,.918,.194),.051,.051,oak)
  }
  b.box(0,y,r+.134,.043,1.59,.018,0x151414)
  for(let j=-2;j<=2;j++)b.box(0,y+j*.265,r+.144,.96,.027,.018,0x201a16)
}

function doorway(b,y,r){
  const w=.718,h=2.538
  b.box(0,y+h/2,r+.099,3.216,h,.158,black)
  for(let j=0;j<4;j++){
    const x=(j-1.5)*w
    b.box(x,y+.427,r+.188,w-.025,.787,.087,oak)
    b.box(x,y+.427,r+.235,w-.151,.657,.022,brown)
    b.sign(x,y+.427,r+.249,w-.196,.604,'@panel')
    relief(b,'glass',x,y+1.584,r+.204,w-.093,1.473,'window',.51)
    for(const d of [-1,1])b.box(x+w*.464*d,y+1.231,r+.233,.061,2.48,.1,seal)
    for(const t of [.066,.816,2.352])b.box(x,y+t,r+.244,w,.083,.083,timber)
  }
  for(const d of [-1,1]){
    b.box(1.514*d,y+1.238,r+.211,.159,2.495,.214,brown)
    b.rod([d*.099,y+1.104,r+.244],[d*.099,y+1.104,r+.299],.065,.067,gilt,12,0,true)
    sweep(b,t=>[d*.099+.05*sin(TAU*t),y+1.067+.066*cos(TAU*t),r+.312],.011,aged,0,6,16)
  }
  relief(b,'key',0,y+2.598,r+.184,2.878,.34,'window',.489)
  b.box(0,y+2.417,r+.24,3.196,.131,.139,oak)
  b.box(0,y+2.812,r+.191,3.387,.129,.257,seal)
}

function ground(b,side,y,h,r,z){
  b.box(0,y+h*.5,r-.005,r*2+.081,h,.213,plaster,9)
  b.box(0,y+.122,r+.036,r*2+.143,.246,.211,0x85503d)
  if(side%2)sideWindow(b,y+1.588,r)
  else doorway(b,y,r)
  const span=z*2/3
  for(let i=0;i<3;i++){
    const x=(i-1)*span
    vertical(b,x-.5*span,y,z,.186,h-.173,ivory,true)
    if(side%2===0&&i!==1)b.sign(x*.5,y+1.638,z+.196,.252,2.796,i?'五百年穩占鰲磯':'數千仞高凌牛渡',true)
    for(const d of [-1,1]){
      lantern(b,x+d*span*.277,y+h-.924,z-.299)
      const x0=x+d*span*.5
      b.beam([x0,y+h-.938,z],[x0-.766*d,y+h-.291,z],.149,.217,brown)
      sweep(b,[[x0,y+h-.968,z+.093],[x0-d*.199,y+h-.751,z+.093],
        [x0-d*.556,y+h-.698,z+.093],[x0-d*.774,y+h-.336,z+.093]],.047,turquoise,0,7,15)
      b.box(x0,y+h-.216,z,.452,.234,.68,brown)
    }
    beamPanel(b,x,y+h-.299,z+.199,span-.334,.344)
  }
  b.box(0,y+h-.33,z,2*z+.322,.383,.374,brown)
  b.box(0,y+h-.046,z,z*2+.589,.173,.652,black)
}

function beamPanel(b,x,y,z,w,h){
  b.box(x,y,z,w+.024,h+.031,.072,turquoise)
  b.box(x,y+h*.479,z+.039,w,.016,.024,0x8da897)
  b.box(x,y-h*.479,z+.039,w,.016,.024,0x567a68)
  const side=w*.288
  for(const s of [-1,1]){
    relief(b,'tendril',x+s*(w-side)*.5,y,z+.041,side,h*.937,'inlay')
    for(let j=0;j<2;j++){
      const a=x+s*(w*.194+j*.029*w)
      for(const d of [-1,1])b.beam([a,y,z+.057],[a+s*h*.265,y+d*h*.441,z+.057],.018,.018,0x679183)
    }
  }
  b.box(x,y,z+.042,.361*w,h*.647,.014,0x143733)
  for(let i=-3;i<=3;i++){
    const a=x+i*w*.043
    for(const d of [-1,1])b.beam([a-w*.021,y+d*h*.262,z+.057],[a+w*.021,y-d*h*.262,z+.057],.008,.008,0x65907b)
  }
}

function middle(b,y,h,r,side){
  const sill=y+.078,top=y+h-.694
  const cut=r*.493
  const bars=[-r,-cut,cut,r]
  for(let i=0;i<3;i++){
    const a=bars[i],d=bars[i+1],count=i===1?6:3
    const pitch=(d-a-.224)/count
    for(let j=0;j<count;j++){
      const x=a+.112+(j+.5)*pitch
      const level=.878+.088*cos(i*41+j*6.68+side*.76)
      const mid=(sill+top)/2,H=top-sill
      relief(b,side%2?'glass':'sash',x,mid,r+.111,pitch-.037,H,'window',level)
      for(const s of [-1,1]){
        b.box(x+s*(pitch*.5-.016),mid,r+.139,.044,H+.05,.077,timber)
        b.box(x+s*(pitch*.5-.047),mid,r+.165,.013,H,.027,aged)
        b.box(x+s*pitch*.135,mid,r+.133,.011,.338*H,.024,oak)
      }
    }
    vertical(b,a,y,r+.087,.119,h,0x362827)
    const z=r+.127,w=d-a-.204
    for(const [k,t,g,c] of [[sill,.094,.106,oak],[top,.125,.139,brown],[top+.499,.096,.134,dark]]){
      b.box((a+d)/2,k,z,w+.121,t,g,c)
    }
    const n=i===1?2:1
    for(let j=0;j<n;j++){
      const x=a+.102+(j+.5)*w/n
      relief(b,side%2?'transom':'key',x,top+.252,z+.005,w/n-.028,.399,'window',1.152)
      if(j)b.box(x-.5*w/n,top+.252,z,.051,.388,.079,brown)
    }
    beamPanel(b,(a+d)/2,top+.614,z+.028,w,.164)
  }
  for(const d of [-1,1])b.box(0,y+d*.041,r+.117,r*2+.224,.078,.143,d<0?aged:0xb58d4e)
}

function upper(b,side,y,h,r){
  const lower=y+.1,top=y+h-.269,H=top-lower,mid=(top+lower)/2
  for(const k of [lower,top])b.box(0,k,r+.113,r*2,.103,.145,brown)
  vertical(b,-r,y,r+.042,.132,h,0x322422)
  const round=side%2===1,W=round?min(H*1.032,r*1.23):r*1.394
  if(round)relief(b,'longevity',0,mid,r+.13,W,H,'window',1.228)
  else{
    b.box(0,mid,r+.118,W+.127,H+.085,.145,brown)
    plaque(b,'hall',0,mid+.011,r+.199,W,H-.074)
  }
  for(const d of [-1,1]){
    const start=W/2+.035
    b.box(d*start,mid,r+.145,.093,H+.09,.094,oak)
    const num=round?2:1,step=(r-.149-start)/num
    for(let i=0;i<num;i++){
      const x=d*(start+(i+.5)*step)
      for(const k of [-1,1])relief(b,round?'octagon':'key',x,mid+k*H*.25,r+.127,step-.036,H/2-.027,'window',round?1.154:.962)
      b.box(x,mid,r+.159,step,.043,.074,oak)
      if(i)b.box(x-d*step*.5,mid,r+.159,.062,H,.081,timber)
    }
  }
  beamPanel(b,0,top+.154,r+.154,r*2-.21,.193)
}

function soffit(b,level,r,y){
  // Low amber transom band with closely spaced dark rafters. The interior
  // of the eave is deliberately a separate painted surface.
  const n=[28,25,17][level],front=r+.142,z=front+.544
  b.box(0,y-.572,front,2*r+.346,.557,.146,0xb57835,4)
  const soffitPoint=(x,v)=>[x*(1+v*.088),y-.728+.402*v,front+.094+v*(z-front-.094)]
  b.quad(soffitPoint(-r,0),soffitPoint(r,0),soffitPoint(r,1),soffitPoint(-r,1),0xb6762c,4,0xd39641)
  for(let i=0;i<=n;i++){
    const x=r*(i*2/n-1)
    b.box(x,y-.567,front+.087,.039,.603,.072,dark)
    b.beam([x,y-.754,front+.116],[x*1.088,y-.357,z],.049,.077,brown)
    b.box(x*1.088,y-.361,z+.044,.059,.084,.097,oak)
  }
  for(const d of [-1,1]){
    b.box(d*r,y-.552,front,.221,.69,.49,black)
    b.beam([d*r,y-.967,front],[d*r,y-.322,r+.902],.137,.196,brown)
    for(let i=0;i<3;i++){
      const k=r+.327+i*.141
      b.box(d*r,y-.713+i*.161,k,.211+i*.197,.121,.417,oak)
      b.box(d*r,y-.693+i*.161,k+.169,.162,.138,.265,black)
    }
  }
  b.box(0,y-.794,front,2*r+.166,.059,.263,oak)
  b.box(0,y-.32,z,2*r+.876,.129,.234,brown)
  b.box(0,y-.231,z,2*r+.816,.254,.292,dark)
}

export function tower(b){
  const floor=deck+1.377
  for(let j=0;j<3;j++){
    const w=12.445-.218*j
    b.box(0,floor+.085+j*.155,0,w,.158,w,j===1?grey:ivory,10)
  }
  // Floor, eave, enclosure radius, radius of posts, outer end, upper edge,
  // rise, and lift of each of the three roofs, in local metres.
  const levels=[
    [floor+.465,10.324,4.013,5.679,7.589,4.031,1.194,1.32],
    [11.498,14.773,4.048,4.048,5.609,2.53,1.313,1.19],
    [16.085,19.286,2.529,2.529,4.269,.142,3.316,1.017]
  ]
  for(let i=0;i<levels.length;i++){
    const [y,eave,r,z,outer,inner,rise,lift]=levels[i]
    const h=eave-y-(i?.796:.411)
    b.box(0,y+h*.5,0,2*r,h,2*r,black)
    b.box(0,eave-.406,0,z*2+.19,.349,z*2+.19,black)
    for(let side=0;side<4;side++)b.at(0,0,0,side*PI/2,1,()=>{
      if(i===0)ground(b,side,y,h,r,z)
      else if(i===1)middle(b,y,h,r,side)
      else upper(b,side,y,h,r)
      soffit(b,i,z,eave)
    })
    hipRoof(b,eave,outer,inner,rise,lift,{top:i===2})
  }
}
