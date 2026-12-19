import {canopy} from './woodland.js'
import {retrofits} from './rooftops.js'
import {PI,TAU,sin,cos,tint,rng,min,max,abs,mix,clamp} from './geometry.js'
import {facade} from './facades.js'

const R=rng(200604),all=items=>items[Math.floor(R()*items.length)]
const shale=0x52575d,stone=0xaca9a2,white=0xe2e3dd,aluminium=0xb8c4c8,glass=0x436478
const colors=[0xc5c4bb,0xd9d9d0,0xd6d5cb,0xc6aa96,0xc18d75,0xdad8cb,0x496880,0xb79886,0x968f85,0xfaf9f0,0xa2aeb4,0xcba68a,0x2b545e,0xd6c8b9,0x4271a0,0xdbd6cb]
function pane(b,x,y,z,w,h,style,floors,bays,shade=1,start=0){
  facade(b,[[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z]],style,floors,bays,shade,start)
}
// The same atlas follows straight walls, angled faces and curved bays.
function shell(b,w,h,d,y,style,storeys,{shade=1,bays=0,origin=0,cap=0x86868a}={}){
  for(let side=0;side<4;side++)b.at(0,0,0,side*PI/2,1,()=>{
    const L=side%2?d:w,D=(side%2?w:d)*.5
    pane(b,0,y,D,L,h,style,storeys,bays||max(1,Math.round(L/3.063)),shade,origin)
  })
  b.quad([-w/2,y+h,d/2],[w/2,y+h,d/2],[w/2,y+h,-d/2],[-w/2,y+h,-d/2],cap)
}
function hip(b,x,y,z,w,d,h,roof=0x565b61){
  const r=min(w,d)*.382
  const A=[x-w*.5,y,z-d*.5],B=[x+w*.5,y,z-d*.5],C=[x+w*.5,y,z+d*.5],D=[x-w*.5,y,z+d*.5]
  const e=[x-w*.5+r,y+h,z],f=[x+w*.5-r,y+h,z]
  b.quad(D,C,f,e,roof);b.quad(B,A,e,f,tint(roof,.98))
  b.tri(A,D,e,tint(roof,.767));b.tri(C,B,f,tint(roof,.926))
  b.box(x,y+h,z,w-2*r+.629,.215,.289,0x888e88)
  b.box(x,y-.097,z,w+.081,.213,d+.091,0xd8d6c8)
  for(const [p,q] of [[A,e],[B,f],[C,f],[D,e]])b.beam(p,q,.099,.149,0xc8cbc5)
}
function roofGear(b,y,w,d,style){
  const dx=R(-.209,.193)*w,dz=R(-.28,.156)*d
  const h=R(1.91,3.271),L=R(.25,.491)*w
  b.box(dx,y+h*.5,dz,L,h,d*.448,colors[style])
  b.box(dx,y+h,dz,L+.598,.247,d*.465,0xe3e4da)
  b.box(dx,y+h*.48,dz+d*.229,L*.681,h*.519,.117,shale)
  for(let i=0;i<3;i++){
    b.box(dx+L*(i-1)*.232,y+h+.44,dz,L*.179,.797,1.426,0xa8aba8)
    b.box(dx+L*(i-1)*.232,y+h+.831,dz,L*.137,.036,1.133,0x5a666e)
  }
  if(R()>.45)b.pillar(dx-L*.416,y+h,dz,.058,R(2.07,5.11),0x656875,6)
}
function garden(b,w,d,y){
  for(let i=0;i<9;i++){
    const x=R(-.428,.428)*w,z=R(-.379,.379)*d
    b.ball(x,y+R(.283,.817),z,R(.64,1.694),R(.368,1.014),R(.769,1.377),all([0x718443,0x52673b,0x38532e,0x6a792b]),6,3,3)
  }
}

function lowRise(b,x,z,w,d,floors,angle,style=0,detail=1){
  b.at(x,4.197,z,angle,1,()=>{
    const h=floors*(style===8?2.82:2.745),axis=R(.858,1.164)*(style===1?1.141:style===8?.913:1.036)
    const N=max(2,Math.round(w/9.521))
    shell(b,w,h,d,0,style,floors,{shade:axis,origin:Math.floor(R()*6)})
    b.box(0,h,0,w+.453,.372,d+.381,white)
    b.box(0,h+.224,0,w-.326,.181,d-.573,0x797e7c)
    if(!detail)return
    if(detail===2)retrofits(b,x,z,w,d,h,floors,style)
    b.box(0,.531,0,w+.22,1.082,d+.33,0x66696a)
    // Enclosed bay windows project beyond the main slab, with a darker
    // recessed stairwell between staggered light-coloured sections.
    for(let j=0;j<N;j++){
      const W=w/N,X=-w/2+(j+.5)*W,ext=R(.662,.95),D=R(.638,1.273)
      if(j%3!==1){
        b.at(X,0,d*.5+D*.42,0,1,()=>{
          shell(b,W*ext,h-.208,D,0,style,floors,{origin:j,shade:axis,bays:3})
          if(detail>1){
            for(let k=1;k<floors;k++)b.box(0,k*h/floors,D*.469,W*ext+.063,.118,.303,0xd5d2c9)
          }
        })
      }else{
        b.box(X-W*.397,h*.5,d*.5+.093,.267,h+.203,.239,0xd2d3cf)
        b.box(X+W*.383,h*.5,d*.5+.093,.158,h+.203,.167,0x848889)
      }
      if(style===0&&R()<.84){
        hip(b,X,h+.257,d*.5-.669,W*1.011,4.679,R(1.106,1.529),all([0x50555c,0x646568,0x56585d]))
      }
    }
    if(style===8){
      hip(b,0,h+.14,0,w+.61,d+.681,2.412,0x515356)
      for(let k=0;k<2;k++)b.box(w*(k-.5)*.693,h*.5,d/2+.109,.859,h+1.23,.44,white)
    }else{
      if(R()>.39){
        const ww=w*R(.352,.722)
        b.at(R(-.088,.097)*w,h+.273,R(-.19,.074)*d,0,1,()=>{
          shell(b,ww,2.822,d*.576,0,all([0,1,13]),1)
          if(R()>.663)hip(b,0,2.88,0,ww+.663,d*.628,1.73,all([0x4c545c,0x4b6b60,0x626064]))
          else b.box(0,2.84,0,ww+.442,.231,d*.627,white)
        })
      }else roofGear(b,h+.117,w,d,style)
      if(R()>.239)garden(b,w,d,h+.321)
      b.box(0,h+.363,-d*.476,w,.514,.183,0xc0c0b2)
      for(const v of [-1,1])b.box(v*w*.474,h+.283,0,.154,.431,d,stone)
      if(R()>.4)b.at(-.097*w,h+.324,d*.129,.046,1,()=>{
        b.box(0,.334,0,5,.617,2.96,0xa2a3a4)
        for(let k=-1;k<=1;k++)b.box(k*1.51,.678,0,1.47,.076,2.695,0x365e7d)
      })
    }
  })
}

function arcBay(b,x,z,rx,rz,y,h,style,floors,from,to,n=12,bays=8,slabs=true){
  const p=(v,Y,s=1)=>[x+rx*s*sin(v),Y,z+rz*s*cos(v)]
  for(let i=0;i<n;i++){
    const a=mix(from,to,i/n),d=mix(from,to,(i+1)/n)
    const shade=.956+.051*cos((a+d)*.5)
    facade(b,[p(a,y),p(d,y),p(d,y+h),p(a,y+h)],style,floors,bays/n,shade,bays*i/n)
    b.tri(p(a,y+h),p(d,y+h),[x,y+h,z],0x7d888b)
    if(slabs)for(let j=1;j<=floors;j++){
      const k=y+h*j/floors,P=p(a,k,1.033),Q=p(d,k,1.033)
      b.quad(P,Q,p(d,k+.146,1.033),p(a,k+.146,1.033),0xe2e6e4)
      b.quad(p(a,k+.146,.996),p(d,k+.146,.996),p(d,k+.146,1.033),p(a,k+.146,1.033),0xb6bcc0)
    }
  }
}

function tower(b,x,z,w,d,top,angle,style,model='simple',bright=1){
  const h=top-4.154,rows=Math.round(h/3.01),c=colors[style]
  b.at(x,4.161,z,angle,1,()=>{
    shell(b,w,h,d,0,style,rows,{shade:bright})
    b.box(0,h,0,w+.663,.548,d+.554,tint(c,1.033))
    roofGear(b,h+.271,w,d,style)
    if(model==='simple')return
    for(let k=0;k<4;k++)b.at(0,0,0,k*PI*.5,1,()=>{
      const W=k%2?d:w,D=k%2?w:d
      const count=model==='slim'?2:3
      for(let j=0;j<count;j++){
        const X=W*((j+.5)/count-.5)
        const Wb=W/count*.78
        if(model==='round'&&j!==1&&k%2===0){
          arcBay(b,X,D/2-.03,Wb/2,1.791,0,h,style,rows,-PI*.5,PI*.5,6,3)
        }else if(model==='columns'||model==='slim'||j!==1){
          const dd=model==='columns'?1.229:.873
          b.at(X,0,D/2+dd*.41,0,1,()=>{
            shell(b,Wb,h+(j%2?.156:0),dd,0,style,rows,{origin:j*3,bays:3,shade:bright})
            if(k%2===0&&model!=='columns'){
              for(let f=1;f<rows;f++)b.box(0,f*h/rows,dd*.501,Wb+.108,.162,.197,0xdbdad4)
            }
          })
        }
        for(const sign of [-1,1]){
          const Z=D/2+.371,Y=model==='columns'?h+3.1:h+.014
          b.box(X+sign*Wb/2,Y/2,Z,.347,Y,1.387,tint(c,1.12))
        }
      }
      b.box(0,h-.771,D/2+.163,W+.752,.36,1.879,shale)
      b.box(0,h+.007,D/2+.166,W+.811,.553,2.01,white)
      if(model==='round'||model==='columns')b.box(0,h-.058,D/2+1.179,W+.66,.136,.171,0xfbd694,1)
    })
    if(model==='round'){
      b.box(0,h+1.607,0,w*.489,3.099,d*.817,tint(c,1.053))
      hip(b,0,h+3.147,0,w*.502,d*.83,1.482,0x797475)
      b.box(0,h+2.993,0,w*.532,.237,d*.863,white)
    }
  })
}

// Across the bend, the long white arcade and its deep blue pitched coping,
// the narrow cream shaft with the full-height dark slit, and the flanking
// apartment stacks are the important silhouettes in the frontal photograph.
function blueArcade(b){
  b.at(-80.09,4.16,-128.07,.196,1,()=>{
    shell(b,43.91,10.97,24,0,13,3)
    b.box(0,11.29,0,46.17,.672,25.14,stone)
    b.box(0,11.748,0,44.689,.453,24.97,white)
    shell(b,41.721,24.66,22.11,11.907,9,9,{bays:8})
    b.box(0,36.71,0,43.037,.547,23.036,white)
    for(let j=0;j<4;j++)b.at(0,0,0,j*PI/2,1,()=>{
      const w=j%2?23.031:42.938,z=j%2?21.469:11.518
      b.quad([-w*.5,36.989,z],[w*.5,36.989,z],[w*.5-1.16,40.167,z-1.16],[-w*.5+1.16,40.167,z-1.16],0x1457a1)
      for(let x=-w*.5+.186;x<w*.5;x+=.934)b.beam([x,37.01,z+.063],[x*.941,40.167,z-1.139],.056,.092,0x629fca)
      b.box(0,37.034,z,w,.112,.154,0xdfecf1)
      for(let k=-4;k<=4;k++)b.box(k*(w-.585)/9,12.239,z-.11,(w-.585)/9-.316,.21,.872,0x366b9b)
      for(const sign of [-1,1])b.box((w/2-.826)*sign,24.246,z-.499,1.081,24.87,.741,0xece8de)
    })
    shell(b,40.53,4.218,20.676,40.079,14,1,{bays:16})
    b.box(0,44.443,0,41.23,.356,20.97,0x303f4e)
    b.at(-9.31,0,9.387,0,1,()=>{
      arcBay(b,0,0,6.41,5.634,10.776,34.123,6,10,-PI*.5,PI*.5,13,6)
      b.pillar(0,44.782,0,6.53,.361,0x638399,18)
    })
    for(let k=0;k<=6;k++){
      const x=(k-3)*5.73
      b.box(x,45.173,-3.783,3.821,1.393,3.84,0x96aab5)
      b.box(x,45.897,-3.783,3.534,.127,3.403,0x586978)
    }
    for(let j=0;j<2;j++)for(let k=0;k<5;k++){
      const X=-18.561+k*8.979
      const z=13.71+2.89*j,y=11.863-2.381*j
      b.quad([X-3.86,y,z],[X+3.86,y,z],[X+3.86,y+2.29,z-2.634],[X-3.86,y+2.29,z-2.634],0x246ba7)
      for(let t=-2;t<=2;t++)b.beam([X+t*1.72,y,z],[X+t*1.72,y+2.29,z-2.634],.158,.137,0xd4e3ee)
    }
  })
}
function whiteShaft(b){
  b.at(-36.077,4.16,-190.24,-.129,1,()=>{
    shell(b,18.028,52.11,18.716,0,2,17,{shade:1.12})
    b.box(0,54.631,-1.387,15.872,5.06,14.62,0xf0eee4)
    for(let k=0;k<2;k++)b.at(0,0,0,k*PI,1,()=>{
      b.box(0,27,9.496,18.17,54,1.263,0xe8e7df)
      for(const s of [-1,1]){
        b.box(s*4.053,28.318,10.621,4.898,56.633,1.724,0xf4f3ed)
        for(let j=0;j<18;j++)b.box(s*4.053,1.87+j*3.05,11.504,4.911,.063,.091,0xcfcaba)
        b.box(s*8.45,25.342,10.008,1.226,50.669,1.457,0xe9e5db)
      }
      for(const x of [-7.119,0]){
        const W=x===0?3.17:2.512,H=x===0?54.07:49.667
        b.box(x,H/2,10.169,W,H,.23,0x344c61)
        for(let j=0;j<15;j++)b.box(x,H*j/15,10.293,W,.17,.13,aluminium)
      }
      b.box(0,36.86,10.577,4.74,7.92,.891,0xe6e4da)
      for(let j=-1;j<=1;j++)for(let l=-1;l<=1;l++)b.box(j*1.143,36.98+l*2.138,11.057,.483,.697,.148,0x63747c)
    })
  })
}
function powerGrid(b){
  // Southern Power Grid complex, Xihu Road. The strip of smoked green
  // curtain wall and cantilevered pale coping face the river to the southeast.
  b.at(-117.636,4.2,119.067,PI*.5,1,()=>{
    shell(b,65.573,18.086,44.727,0,12,5)
    for(const d of [-1,1]){
      b.box(0,17.626,d*22.5,68.841,1.434,3.127,0xc8d3d4)
      b.box(0,17.116,d*24.05,68.93,.098,.229,0x91e8fa,1)
      b.box(0,3.064,d*23.234,66.68,.713,3.089,0x708786)
      for(let j=-6;j<=6;j++)b.box(j*5.257,10.441,d*22.492,.288,13.482,.294,0x6d9799)
    }
    b.at(4.663,0,-6.224,0,1,()=>shell(b,51.237,8.754,24.31,18.093,12,3))
    b.box(4.663,26.902,-6.224,51.957,.732,24.817,white)
    for(let i=0;i<10;i++)b.box(4*i-15,27.422,-2.11,2.57,1.453,3.099,0x738787)
    b.box(-10.467,18.215,12.774,16.719,.361,8.172,0x4d7b32)
    garden(b,42,19,18.5)
    b.at(21.938,0,1.47,0,1,()=>shell(b,14.386,20.912,28.64,12,6,6))
  })
  tower(b,-132.6,151,37,25.46,43.86,1.52,12,'slim')
  tower(b,-195.94,103,21.7,27.41,52.3,1.559,2,'columns',1.03)
}
function twins(b){
  // Upstream pair as seen from the tower: a silver cylinder with an open
  // elliptical crown and a slimmer blue spire behind it.
  b.at(-98.5,4.147,359.8,-.036,1,()=>{
    const H=99.84
    arcBay(b,0,0,18.376,15.814,0,H,10,29,0,TAU,44,36)
    for(let k=0;k<29;k++){
      const y=H*(k+.884)/29
      for(let j=0;j<28;j++){
        const pt=a=>[18.443*sin(a*TAU/28),y,15.934*cos(a*TAU/28)]
        const A=pt(j),B=pt(j+1)
        b.quad(A,B,[B[0],y+.847,B[2]],[A[0],y+.847,A[2]],0xd3d6d8)
      }
    }
    b.pillar(0,H,0,16.239,1.604,0x21394c,31)
    b.box(0,H+3.39,-3.96,15.93,4.721,14.942,0x394451)
    for(const s of [-1,1])b.box(16.293*s,H+2,0,2.743,5.726,7.446,0xd1d6db)
    const shell=(u,s=1,y=0)=>[19.3*s*sin(u*TAU),H+6.549+8.437*cos(u*TAU)+1.816*sin(u*TAU)+y,12.5*s*cos(u*TAU)]
    b.grid(56,1,(u,v)=>shell(u,mix(.506,1,v)),0x242d37)
    b.grid(56,1,(u,v)=>shell(u,1,-1.467*v),0x253945)
    b.grid(56,1,(u,v)=>shell(u,1,.17*v),0x9db4cb)
    b.grid(56,1,(u,v)=>shell(u,.507,-1.12*v),0x97a9b4)
  })
  b.at(-135.63,4.147,395.28,.061,1,()=>{
    arcBay(b,0,0,13.177,12.972,0,110.28,10,33,0,TAU,36,22)
    b.pillar(0,110.14,0,13.627,2.954,0xccd3d5,28,0,11.073)
    b.pillar(0,112.978,0,11.714,18.461,0x134885,24,0,.544)
    b.pillar(0,131.081,0,.208,8.724,stone,8)
    for(let k=0;k<12;k++)b.rod([11.78*sin(k*PI/6),112.929,11.78*cos(k*PI/6)],[0,131.742,0],.154,.084,0x789fbc,4)
  })
}

function hill(b,x,z,rx,rz,top,seed,pagoda=false){
  const rand=rng(seed)
  const H=(t,k)=>{
    const rock=.116*cos(t*3+2.7*k)+.103*sin(t*6-3*k)+.049*sin(t*23+k*15)+.058*cos(17*t-k*6)
    return 2.81+(top-2.81)*max(0,1-k*k)**1.04*(1+rock*k)
  }
  const q=(t,k)=>[x+rx*sin(t)*k,H(t,k),z+rz*cos(t)*k]
  b.grid(112,47,(u,v)=>q(u*TAU,1-v),(u,v)=>tint(0x214d2a,rand(.56,1.298)),3)
  const crown=rng(seed+74133)
  for(let j=0;j<(pagoda?1971:1641);j++){
    const t=rand(0,TAU),k=Math.sqrt(rand(.006,.972)),p=q(t,k),r=rand(1.57,4.273)
    const c=all([0x254628,0x31592a,0x174830,0x1f4729,0x51632a,0x295333])
    b.ball(...p,r*.74,r*.71,r*.681,tint(c,.847),5,3,3)
    for(let i=0;i<4;i++){
      const theta=t+crown(-.068,.068),dist=clamp(k+crown(-.066,.068),.024,.994)
      const [X,Y,Z]=q(theta,dist)
      const w=(rx>90?1.27:1)*crown(1.736,3.771)
      if(pagoda&&dist<.106)continue
      canopy([X,Y+w*.457,Z],w,tint(c,crown(.696,1.31)))
    }
  }
  if(pagoda)b.at(x,top,z,0,1,()=>{
    b.box(0,.54,0,36.119,6.378,25.71,0xc6bd9b)
    for(let j=0;j<6;j++){
      const width=12.424-1.236*j,h=j*4.691+3.012
      b.pillar(0,h,0,width*.754,4.765,0x5a352c,8)
      for(let k=0;k<8;k++)b.at(0,0,0,k*PI/4,1,()=>{
        for(const s of [-1,0,1])b.box(s*width*.202,h+2.2,width*.71,.322,3.849,.4,0xbaa77b)
        const face=(u,v)=>{
          const r=width*(1.-v*.425)
          return [(2*u-1)*.416*r,h+3.315+1.89*v*v+1.118*(2*u-1)**4,r]
        }
        b.grid(6,3,face,0x193940)
        b.line(Array.from({length:7},(_,k)=>face(k/6,0)),.163,0xedb459,4,1)
      })
    }
    b.pillar(0,31.074,0,4.766,4.77,0x193940,8,0,.327)
    b.pillar(0,35.811,0,.328,6.21,0xb3864f,8)
  })
}
// Short blocks between the older streets and high-rise housing.
function backstreets(b){
  const r=rng(44776)
  const rows=[
    [-135,-119,27,13,5,.41,13],[-105,-102,15,13,6,.527,1],[-114,-74,17,13,5,.611,13],
    [-63,-102,11,9,6,.499,1],[-37,-116,11,10,7,.353,13],[-16,-124,14,8,6,.299,13],
    [6.12,-132.3,13,11,8,.291,1],[28,-138,18,8,6,.227,8],[51,-141,20,8,6,.157,1],
    [72,-141,16,8,8,.05,4],[99.7,-162.7,13,18,10,-.188,13],[118,-169.3,17,13,8,.023,1],
    [-127,-178,19,16,6,.166,1],[-94,-186,21,15,8,.176,13],[-63,-189,20,13,7,.1,13],
    [-3,-191,27,15,10,.031,1],[29,-195,21,19,10,.032,4],[52,-190,14,13,8,.017,11],
    [81,-186,21,15,10,.039,0],[141,-166,17,17,11,.039,1],[164,-162,17,15,8,-.099,1],
    [188,-163,21,15,9,-.18,0],[212,-157,20,16,11,-.196,13],[234,-151,19,17,8,-.18,1]
  ]
  for(const [x,z,w,d,n,angle,style] of rows)b.at(x,4.17,z,angle,1,()=>{
    const h=n*r(2.71,3.18)
    shell(b,w,h,d,0,style,n,{shade:r(.93,1.167),origin:Math.floor(r(0,5))})
    b.box(0,h,0,w+.421,.311,d+.379,0xc6c4ae)
    b.at(.13*w,h+.15,0,.041,1,()=>shell(b,w*.483,2.764,d*.548,0,1,1))
    b.box(.13*w,h+3,0,w*.509,.173,d*.57,r()>.433?0x467262:0xaca995)
    retrofits(b,x,z,w,d,h,n,style)
  })
}
function rearDistrict(b){
  blueArcade(b);whiteShaft(b);backstreets(b)
  // Older stepped blocks stand in front of the towers. The nearest row
  // traces Xihu Road and the lower parts have continuous horizontal glazing.
  for(const [x,z,w,d,f,a,style] of [
    [-89,-68,20,14,5,.766,13],[-67,-83,18,12,6,.569,0],[-48,-94,19,12,6,.477,0],
    [-28.1,-106,19,14,6,.343,0],[-5,-117,17,12,5,.366,0],[17,-125,15,11,7,.105,0],
    [35,-127,14,14,6,.118,13],[57,-126,19,16,7,-.09,1],[78,-124,16,14,6,.099,1],
    [99,-128,18.55,16,9,.012,8],[120,-128,22.1,16,9,.012,8],[142,-128,21.955,16,9,.012,8],[161,-128,15.75,16,9,.012,8],
    [184,-115,24,13,7,-.118,0],[209,-108,22,13,6,-.37,1],[236,-99,29,14,7,-.316,13],
    [-49,-122,17,15,7,.39,1],[-30,-137,19,14,8,.436,1],[-7,-141,18,13,7,.14,1],
    [13,-153,19,14,9,.193,1],[38,-152,19,13,7,.217,1],[62,-153,21,16,9,-.02,13],[84,-154,19,18,8,-.047,0],
    [-59,-154,23,12,8,.473,13],[-32,-157,22,14,9,.106,1],[-8,-167,17,14,8,.026,1],
    [15,-173,23,17,8,.063,0],[41,-176,24,16,10,.024,1]
  ])lowRise(b,x,z,w,d,f,a,style,2)
  const landmarks=[
    [-53.51,-327.93,22,21,89.11,.293,3,'slim'],[-32.69,-362.4,19.811,19,83.96,.033,4,'slim'],
    [24.916,-268.25,21.11,22.81,91.004,-.225,7,'round'],[46.2,-335.67,18.071,21,80.956,-.035,3,'slim'],
    [64.14,-306.71,22.9,23.53,88.911,-.149,7,'round'],[75.03,-224.38,17.947,19,72.477,.133,5,'slim'],
    [-85.76,-168.42,19.116,22.115,58.317,.223,11,'simple'],[-105,-146,25,19,34.61,.51,13,'simple'],
    [-26.982,-243.73,33.42,19.227,38.147,.128,2,'simple'],[124.147,-364.84,31.107,22.431,76.317,-.386,15,'columns'],
    [94.21,-342.181,24.331,22.778,80.184,-.091,14,'slim'],[144.09,-284.002,24.377,22.711,74.794,-.109,15,'slim']
  ]
  for(const params of landmarks)tower(b,...params)
  // Long landscaped residential frontage beyond Cuiwei Garden.
  for(let i=0;i<10;i++){
    lowRise(b,120+i*18.34,-10.03+i*5.257,18,12.41,5+i%3,PI-.28,i%2,1)
  }
  for(let j=0;j<3;j++){
    for(let i=0;i<12;i++){
      const x=-143+i*32.991+R(-2.1,3.189),z=-207-j*33.277+R(-4,4)
      if(x>-65&&x<-14&&j===0||x>9&&x<45&&j===2||x>58&&x<91||x>115)continue
      lowRise(b,x,z,R(20,28),R(15,21),Math.round(R(6,11)),R(-.247,.348),all([0,1,8,13]),1)
    }
  }
  hill(b,-249,-663,176,134,101.39,449,true)
  hill(b,221,-258,77,81,64.981,2384)
  hill(b,-30,-548,166,104,101.411,2287)
}

// The long gallery just upstream of Cuiwei Garden has clear storey-height
// windows, heavy timber mullions and overhanging brown roofs, unlike the
// concrete apartments along the opposite bank.
function riverGallery(b){
  const wood=0x71402c,brown=0x755b48,coping=0x9b7860,plaster=0xdfdaca
  b.at(50.116,4.81,65.681,-1.646,1,()=>{
    const w=25.91,d=14.173,D=d/2
    b.box(0,.634,0,w+1.453,1.317,d+2.88,0x908575,12)
    b.box(0,1.319,0,w+1.618,.226,d+3.181,plaster,10)
    for(let k=0;k<3;k++){
      const h=1.37+k*4.18
      shell(b,w,4.18,d,h,k?12:13,1,{bays:11,shade:k?.877:1.031})
      b.box(0,h+.082,0,w+.672,.204,d+.84,k?wood:0xe2d5c1)
      b.box(0,h+3.883,0,w+.665,.582,d+.694,k?brown:plaster)
      for(let f=0;f<4;f++)b.at(0,0,0,f*PI/2,1,()=>{
        const W=f%2?d:w,front=f%2?w/2:D,n=f%2?7:12
        for(let j=0;j<=n;j++){
          const X=W*(j/n-.5)
          b.box(X,h+2.061,front+.145,.163,4.176,.317,k?wood:0xa99f8d)
          if(j%3===0){
            b.box(X,h+2.048,front+.327,.282,4.162,.31,k?wood:plaster)
            b.box(X,h+3.511,front+.423,.397,.131,.416,coping)
          }
        }
        b.box(0,h+2.771,front+.253,W,.094,.131,0x937667)
        b.box(0,h+3.744,front+.428,W,.084,.102,0xe5b787,1)
      })
      if(k<2){
        b.box(0,h+4.08,D+.612,w+1.061,.198,1.612,0x72533a)
        b.box(0,h+4.191,D+1.367,w+1.183,.107,.193,coping)
        for(let i=0;i<=60;i++)b.box(w*(i/60-.5),h+4.751,D+1.12,.044,1.096,.044,0x704438)
        b.box(0,h+5.308,D+1.12,w+.27,.094,.115,wood)
      }
    }
    hip(b,0,13.972,0,w+3.026,d+3.313,3.448,brown)
    b.box(0,13.665,0,w+2.638,.459,d+2.905,wood)
    const count=102
    for(const sign of [-1,1])for(let i=0;i<=count;i++){
      const x=(i/count-.5)*(w+2.931),limit=1.-Math.max(0,(Math.abs(x)-7.811)/6.55)
      b.beam([x,14.006,sign*(D+1.655)],[x,14.006+3.445*limit,sign*(D+1.655)*(1-limit)],.04,.052,0xa28a76)
    }
    for(let i=0;i<8;i++)b.box(-4.459,.711-i*.116,D+1.371+i*.353,4.098,1.432-i*.167,.383,0xb7ae9c,10)
    b.at(.167,0,-12.731,0,1,()=>{
      shell(b,24.237,10.53,10.961,0,1,3)
      hip(b,0,10.551,0,25.12,12.448,2.393,0x777474)
    })
  })
}

function upstreamDistrict(b){
  riverGallery(b)
  powerGrid(b);twins(b)
  const tall=[
    [77,205,24,21,75,-1.36,7,'round'],[106,203,17.758,21,69.418,.126,4,'columns'],
    [79,239,21.991,22,83.28,-1.496,3,'slim'],[93,273,19.31,21,81.159,1.493,4,'slim'],
    [66.663,329,33,25,98.1,1.59,10,'columns'],[96,341,20,23,88.349,.09,15,'columns'],
    [111,301,21.812,19,69.765,1.428,14,'slim'],[45,395,23.41,19,53.218,.017,6,'simple'],
    [-119.11,237.89,31.47,25.98,33.558,.22,12,'slim'],[-102.17,197.57,22.783,18.1,29.1,1.549,8,'simple'],
    [-195.67,225.613,25,33.88,47,.561,4,'columns'],[-137.337,388.703,17.57,20.258,74.472,.176,2,'slim'],
    [-174.148,414.715,27.051,29.85,80.11,-.225,7,'round'],[-201.34,470.878,36.37,34.222,125.734,.635,6,'columns'],
    [-180.239,50.08,23.555,20.26,68.508,.59,10,'slim'],[-182.273,22.585,26.041,21.78,64.675,.975,4,'slim'],
    [-167.764,-12.7,29.118,19.671,59.416,.32,15,'columns'],[-146.711,-68.002,21.291,20.87,78.611,.54,14,'slim'],
    [-194.19,-55.952,23.615,23.244,83.213,.974,7,'round'],[-130.932,-114.73,17.76,25.32,48.018,.171,2,'simple'],
    [-424,-177,35.72,32.912,228.031,.31,6,'columns'],[-474,-79,44.613,39.56,218,.295,10,'columns']
  ]
  for(const p of tall)tower(b,...p)
  for(const [x,z,w,d,floors,a,style] of [
    [63.671,89.297,21.163,16,6,-1.551,0],
    [63.34,116.18,28.547,17.427,6,-1.498,1],[65.787,145.614,27,18.1,6,-1.512,1],[67.87,174,26.82,16.711,7,-1.543,0],
    [71.778,233,24.19,14.353,6,-1.481,1],[76.467,260,23.916,17.762,8,-1.447,8],[79.416,283.914,23,19.331,8,-1.509,8],
    [-138.18,190.723,29.634,16.877,8,1.441,13],[-98.82,39.573,24.517,15.416,5,1.143,1],
    [-131.16,-14.319,17.619,14.95,5,1.07,0],[-119.34,-48.338,25.318,15.334,7,.514,0]
  ])lowRise(b,x,z,w,d,floors,a,style,2)
  for(let i=0;i<8;i++){
    lowRise(b,101+R(-1,3),36+i*21.498,20.342,16.899,Math.round(R(5,8)),-PI/2,all([0,1,13]),1)
    lowRise(b,-210-R(3,17),i*23.02+36,20.581,16.422,Math.round(R(6,11)),PI/2,all([0,1,13]),1)
  }
}

export function city(b){
  rearDistrict(b)
  upstreamDistrict(b)
  // Secondary buildings sit *behind* the identified silhouettes. No polar
  // ring of towers and no development on the water or across the valley.
  const clusters=[
    [-266,-175,5,4,0,34,55],[-364,0,4,7,.19,37,85],[-268,248,5,4,0,41,78],
    [-296,389,4,4,0,43,85],[-149,511,4,4,0,33,61],[98,456,5,3,-.13,43,67],
    [210,247,5,4,.31,39,55],[161,125,4,3,.23,28,37],[311,135,4,4,.41,31,56],
    [361,-114,4,3,.324,49,68],[309,-223,4,3,.19,43,76],[218,-391,5,3,.25,51,87],
    [30,-453,5,3,0,56,87],[-164,-392,4,4,0,39,69],[-190,-236,4,3,0,31,56],
    [98,615,7,3,0,48,67],[-237,634,6,3,.2,43,91],[469,-197,5,6,.32,42,81],
    [179,-545,8,3,0,33,71],[-512,232,4,4,0,29,82]
  ]
  for(const [x,z,w,d,H,angle,style] of [
    [-74,481,19,22,39,-.3,8],[-79,525,23,26,38,.1,4],[77,536,33,21,43,.31,8],
    [25,649,34,23,49,.05,2],[-9,703,26,31,47,.1,2],[-46,730,29,23,38,.43,4],
    [-81,773,31,27,72,.54,13],[-157,803,28,28,65,.4,4],[-108,816,28,27,86,.573,8],
    [57,617,22,21,69,.2,3],[46,709,28,32,79,.5,5],[-54,836,18,22,57,.1,11],
    [-89,329,25,16,35,-.208,13],[-119,331,27,18,36,-.131,8],[76,309,26,19,35,1.528,13],
    [63,371,28,19,29,1.475,4],[47,426,19,17,44,1.498,2]
  ])tower(b,x,z,w,d,H,angle,style,'simple')
  for(const [x,z,m,n,a,l,h] of clusters){
    for(let i=0;i<m;i++)for(let j=0;j<n;j++){
      const u=(i-(m-1)*.5)*36.67+R(-4.95,4.95),v=(j-(n-1)*.5)*35.09+R(-3.9,3.9)
      const X=x+u*cos(a)+v*sin(a),Z=z-u*sin(a)+v*cos(a)
      if((X>-84&&X<56&&Z>0&&Z<583)||(Z>=583&&X<17&&X>-302)||(X>118&&Z>X*.44-132&&Z<X*.64-100)||(X>155&&Z>-106&&Z<105))continue
      const style=all([0,1,3,4,5,7,8,11,15]),w=R(15,27.721),d=R(13.123,24.943)
      const H=R(l,h)*(i%2===0?1.031:.923)
      b.at(X,3.61,Z,a+R(-.103,.118),1,()=>{
        shell(b,w,H,d,0,style,Math.round(H/3.14),{shade:R(.827,1.073)})
        b.box(0,H+.288,0,w+.486,.583,d+.497,0x9da3a8)
        b.box(w*.098,H+1.976,d*.143,w*.519,3.211,d*.58,colors[style])
        for(let s of [-1,1])b.box(w*.442*s,H*.5,0,.439,H+1.391,d+.517,tint(colors[style],1.131))
      })
    }
  }
}
