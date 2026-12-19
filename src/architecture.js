import {phone} from './device.js'
import * as T from 'three'
import {deck,bridgeZ,supports,axis,bridgeRise,heading,tingX,riverLeft,riverRight} from './layout.js'
import {archStone,revetment,paving,pierNose,parapet,postHead} from './masonry.js'
import {paintedPanel} from './painting.js'
import {paintLettering} from './lettering.js'
import {sweep} from './atelier.js'
import {ridgeRosette,eavesCorner,crown} from './roofcraft.js'
import {PI,TAU,cos,sin,mix,abs,clamp,pow,max,min,rand,pick,tint,blend} from './geometry.js'

const cinnabar=0x642e26,railRed=0x572524,verm=0x963621,walnut=0x382526,
      bronze=0xac6c30,gold=0xf5ba5d,teal=0x293e3b,agate=0x3c5650,jade=0x263a3f,
      ivory=0xdfd5bc,stone=0xaba69d,ash=0x696976

export function lantern(b,x,y,z,s=1,round=true){
  b.at(x,y,z,0,s,()=>{
    const w=round?.29:.20, c=round?0xff4615:0xff9634
    if(round){
      b.ball(0,0,0,w,.32,w,(u,v)=>blend(0xf53b0d,0xffae43,pow(sin(PI*v),3)*.48),14,8,4)
      for(let i=0;i<10;i++){
        const a=TAU*i/10
        const path=[-.246,-.142,0,.142,.246].map(k=>{
          const r=.293*Math.sqrt(1-(k/.32)**2)
          return [r*sin(a),k,r*cos(a)]
        })
        b.line(path,.007,0xc4561d,4)
      }
    }else{
      b.box(0,0,0,.4,.56,.4,c,4)
      for(const i of [-w,w])for(const j of [-w,w])b.box(i,0,j,.031,.59,.031,walnut)
      for(const h of [-.216,.216])b.box(0,h,0,.427,.027,.427,bronze)
      for(let d=0;d<4;d++)b.at(0,0,0,d*PI*.5,1,()=>{
        for(const s of [-1,1]){
          b.box(0,s*.169,.211,.37,.013,.012,walnut)
          for(const x of [-.132,0,.132])b.box(x,s*.189,.21,.017,.031,.016,walnut)
          b.beam([.159*s,-.079,.21],[0,.136,.21],.013,.013,bronze)
          b.beam([.159*s,-.079,.21],[0,-.141,.21],.012,.012,bronze)
          b.box(.149*s,0,.211,.011,.314,.018,walnut)
        }
        const roof=(u,t)=>[(2*u-1)*(.342-.309*t),.342+.221*t*t+.074*pow(abs(2*u-1),3)*(1-t),.342-.309*t]
        b.grid(10,4,roof,jade)
        b.line(Array.from({length:11},(_,i)=>roof(i/10,0)),.013,bronze,5)
        b.rod(roof(1,0),roof(.5,1),.023,.013,agate,6)
        b.pillar(.329,.392,.329,.021,.081,bronze,6,0,.005)
      })
      b.pillar(0,.551,0,.057,.108,bronze,8,0,.021)
      b.ball(0,.652,0,.038,.046,.038,gold,8,5)
    }
    for(const dir of [1,-1]){
      if(round)b.pillar(0,.27*dir-.04,0,.158,.08,walnut,12)
      else b.box(0,dir*.303,0,.51,.062,.51,walnut)
      b.pillar(0,.236*dir-.016,0,round?.201:.224,.032,gold,10,1)
    }
    if(round){
      b.pillar(0,-.47,0,.026,.15,gold,7)
      b.pillar(0,-.67,0,.057,.22,verm,7,0,.033)
      b.pillar(0,.31,0,.017,.33,walnut,5)
    }
    b.glow(0,0,0,1.97,round?0xff641c:0xff9924)
  })
}

// A face spans a square in plan. Ridges curve in both the slope and hip directions.
export function roof(b,y,outer,inner,rise,lift,{top=false,simple=false,lights=true,tile=0x2d4b48}={}){
  const steps=simple?6:11, cols=simple?12:32
  const profile=(u,v)=>{
    const r=mix(outer,inner,v), a=abs(u)
    return [u*r, y+rise*(.33*v+.67*v*v)+lift*pow(a,3.35)*pow(1-v,1.7),r]
  }
  for(let side=0;side<4;side++)b.at(0,0,0,side*PI/2,1,()=>{
    const pt=(u,v,offset=0,z=0)=>{const p=profile(u,v);p[1]+=offset;p[2]+=z;return p}
    b.grid(cols,steps,(u,v)=>pt(u*2-1,v),(u,v)=>tint(tile,(1-.41*pow(v,3))*(.84+.39*u)),simple?0:11)
    b.grid(cols,steps,(u,v)=>pt(u*2-1,v,-.207),walnut)
    const rim=(a,d,c,mode=0,l=0,k=0)=>{
      b.grid(cols,1,(u,v)=>pt(u*2-1,0,mix(a,d,v),l+k*v),c,mode)
    }
    rim(-.27,.006,0x3a272a)
    rim(-.284,-.21,cinnabar,0,.02)
    rim(-.222,-.168,lights?0xffcc83:bronze,lights?1:0,.035)
    if(lights&&!simple){
      // A row of small lamps follows the fascia, including the curved ends.
      for(let j=0;j<cols;j++){
        const p=pt((j+.5)*2/cols-1,0,-.194,.082)
        b.glow(...p,.53,0xff942e)
      }
    }
    rim(-.17,-.071,teal,0,.022)
    rim(-.073,.005,0xab803d,0,.055)
    if(!simple){
      const count=2*Math.floor(outer/.239)
      // Courses overlap from the ridge towards the eave. Each barrel tile
      // opens out at its foot, with a narrow shadow line beneath the lip.
      const courses=Math.max(8,Math.round(Math.hypot(outer-inner,rise)/.319))
      const lip=v=>{
        const row=Math.round(v*courses*3)%3
        const profile=row===0?.91:row===1?1.073:1.014
        return profile
      }
      for(let i=0;i<=count;i++){
        const u=i/count*2-1
        const c=tint(blend(tile,0x82948c,.226),rand(.768,1.184))
        const cap=(a,v)=>{
          const row=Math.round(v*courses*3),unit=row%3
          const h=(Math.floor(row/3)+[0,.039,.514][unit])/courses
          const p=pt(u,h,.013)
          const r=min(.058*(top?1-.564*h:1),.879*p[2]/count)*lip(v)
          return [p[0]+r*cos(a*PI),p[1]+r*sin(a*PI),p[2]]
        }
        b.grid(phone?4:6,3*courses,cap,(a,v)=>{
          const n=Math.round(v*courses*3),j=Math.floor(n/3)
          const glaze=.982+.083*sin(j*34.716+i*15.772)+.049*cos(i*37.141+j*77.28)
          return tint(c,glaze*(n%3===0?.801:n%3===1?1.088:1))
        },11)
        const [x,h,z]=pt(u,0,.014)
        ridgeRosette(b,x,h,z)
        if(i%2===0){
          const A=pt(u,0,-.287),B=pt(u,.55,-.29),mid=pt(u,.275,-.287)
          b.beam(A,mid,.12,.115,railRed)
          b.beam(mid,B,.12,.115,railRed)
          b.box(A[0],A[1],A[2],.123,.1,.035,ivory)
        }
      }
      for(let i=0;i<courses;i++){
        const v=i/courses
        const base=tint(tile,.89+.061*sin(i*7.334))
        b.grid(2*count,2,(k,t)=>{
          const valley=Math.sin(k*count*PI)**2
          return pt(k*2-1,v+t/courses,.031-.011*valley+.014*(1-t))
        },(k,t)=>{
          const strip=Math.floor(k*count)
          return tint(base,(1-.139*t)*(.873+.092*cos(strip*4.824+i*2.618)+.244*sin(PI*k*count)**2))
        },11)
        b.grid(cols,1,(k,t)=>pt(k*2-1,v,.015+.032*t),0x1f3437)
      }
    }else{
      for(let i=0;i<=cols;i++)b.line(Array.from({length:5},(_,j)=>pt(2*i/cols-1,j/4,.019)),.042,agate,4)
    }
    // Raised hip and the turned-up swallowtail at each corner.
    const curve=Array.from({length:steps+1},(_,j)=>pt(1,1-j/steps,.101))
    const tip=curve.at(-1)
    const add=(a,h)=>[tip[0]+a,tip[1]+h,tip[2]+a]
    curve.push(add(.15,.225),add(.255,.449),add(.286,.67))
    if(simple)b.line(curve,.108,jade,8)
    else{
      sweep(b,curve,.147,jade,11,10,44)
      sweep(b,curve.map(([x,h,z])=>[x,h+.127,z]),.043,lights?0xffcb81:bronze,lights?1:0,7,45)
      sweep(b,curve.map(([x,h,z])=>[x,h-.113,z]),.049,teal,0,6,45)
      for(const d of [-1,1]){
        sweep(b,curve.map(([x,h,z])=>[x+d*.093,h+.045,z-d*.093]),.024,bronze,0,5,44)
      }
      eavesCorner(b,tip)
      for(const k of [.141,.273,.414,.551]){
        const [x,h,z]=pt(1,k,.182)
        b.at(x,h,z,PI/4,.88,()=>{
          b.ball(0,.101,0,.117,.128,.197,bronze,9,5)
          b.ball(0,.196,.149,.081,.107,.107,0xcd9757,8,5)
          b.rod([0,.125,-.082],[0,.244,-.266],.049,.016,gold,6)
          for(const d of [-1,1]){
            b.rod([d*.06,.225,.134],[d*.097,.343,.102],.034,.004,bronze,6)
            b.ball(d*.075,.21,.172,.017,.018,.016,jade,6,4)
          }
        })
      }
    }
    if(lights)b.glow(tip[0],tip[1]-.23,tip[2],.83,0xff8b24)
  })
  if(top){
    const t=y+rise
    if(!simple)crown(b,t)
    b.pillar(0,t-.17,0,.52,.32,jade,8,0,.37)
    b.pillar(0,t+.08,0,.388,.118,gold,12,lights?1:0)
    b.pillar(0,t+.16,0,.24,.52,bronze,10,0,.096)
    b.ball(0,t+.61,0,.238,.293,.238,0xe3a853,12,7)
    b.pillar(0,t+.75,0,.131,1.613,bronze,10,0,.019)
    b.ball(0,t+1.88,0,.087,.087,.087,gold,8,5,1)
  }
}
function dougong(b,x,y,z,s){
  b.at(x,y,z,0,s,()=>{
    b.box(0,0,0,.395,.198,.45,teal)
    for(let i=0;i<3;i++){
      const h=i*.177,w=.61+i*.31
      b.box(0,h+.154,i*.182,w,.121,.34,i%2?cinnabar:agate)
      b.box(0,h+.125,i*.221,.191,.143,.64,railRed)
      b.box(0,h+.125,i*.221+.332,.173,.117,.027,i===2?gold:teal)
      b.box(0,h+.217,i*.221+.297,.237,.045,.166,bronze)
      b.box(0,h+.091,i*.221+.364,.14,.047,.039,railRed)
      b.rod([0,h+.137,i*.221+.35],[0,h+.137,i*.221+.381],.054,.042,gold,8,0,true)
      for(const d of [-1,1]){
        b.box(d*(w*.5-.096),h+.20,i*.182,.18,.162,.282,railRed)
        b.box(d*(w*.5-.096),h+.22,i*.182+.15,.112,.073,.032,gold)
        b.box(d*(w*.5-.096),h+.302,i*.182,.241,.055,.313,teal)
        b.beam([d*(w*.5-.06),h+.16,i*.18],[d*(w*.5-.235),h+.015,i*.18],.172,.112,i===1?teal:railRed)
        b.rod([d*(w*.5-.095),h+.198,i*.182+.181],[d*(w*.5-.095),h+.198,i*.182+.203],.048,.032,bronze,7,0,true)
      }
    }
  })
}

function windowWall(b,r,h,y,level){
  const n=level===0?12:10, w=(2*r-.34)/n
  b.box(0,y+h/2,r,2*r,h,.21,walnut)
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*w,clr=tint(pick([0xffad57,0xffcb74,0xffe39c,0xffb854]),rand(.71,1.02))
    const z=r+.126,a=y+.74,t=y+h-.42
    b.quad([x-w*.47,a,z],[x+w*.47,a,z],[x+w*.47,t,z],[x-w*.47,t,z],tint(clr,1.09),2,tint(clr,.68))
    b.box(x,y+.43,z,w*.91,.65,.062,railRed)
    b.box(x,y+.435,z+.036,w*.68,.437,.035,walnut)
    b.box(x,y+.435,z+.058,w*.58,.359,.027,cinnabar)
    b.sign(x,y+.435,z+.074,w*.571,.348,'@panel')
    const mid=(a+t)*.5
    if(i===n/2||i===n/2-1){
      const k=x+(i===n/2?-1:1)*w*.355
      b.rod([k,a+.374,z+.096],[k,a+.374,z+.127],.071,.061,bronze,10,0,true)
      b.ball(k,a+.386,z+.151,.031,.031,.044,gold,7,5)
      sweep(b,v=>[k+.066*sin(TAU*v),a+.326+.073*cos(TAU*v),z+.171],.01,gold,0,6,18)
    }
    const slat=(a,h,d,k,c=walnut)=>b.quad([a-d/2,h,z+.091],[a+d/2,h,z+.091],[a+d/2,h+k,z+.091],[a-d/2,h+k,z+.091],c)
    for(const j of [-1,0,1])slat(x+w*j*.219,a,.033,t-a)
    for(let j=0;j<=6;j++){
      const u=mix(a,t,j/6)
      slat(x,u,w,.041)
      if(j===1||j===5)slat(x,u-.072,w,.026)
    }
    // Stopped diamond fretwork between the long mullions.
    for(const y0 of [a+(t-a)*.081,mid,t-(t-a)*.078]){
      const h=min(.177,(t-a)*.071)
      for(const j of [-1,1]){
        for(const d of [-1,1]){
          const V=(x0,y1)=>[x+x0*w*j,y0+d*h*y1,z+.106]
          b.quad(V(.015,.938),V(.015,.762),V(.318,0),V(.382,0),railRed)
          b.quad(V(.22,.701),V(.22,.552),V(.412,.052),V(.412,.205),walnut)
          if(y0===mid)b.quad(V(.028,.491),V(.028,.331),V(.149,0),V(.204,0),bronze)
        }
      }
    }
    for(const k of [-1,1])b.box(x+k*w*.465,y+h/2,z+.043,.058,h,.108,cinnabar)
    for(const k of [a,t])b.box(x,k,z+.089,w,.093,.105,railRed)
  }
  b.box(0,y+h-.212,r+.107,r*2,.32,.245,teal)
  for(let i=0;i<6;i++){
    const x=(i-2.5)*r/3
    b.box(x,y+h-.196,r+.251,r*.27,.162,.064,jade)
    b.sign(x,y+h-.196,r+.288,r*.287,.213,'@frieze')
  }
}
function plaque(b,x,y,z,w,h,text,vertical=false){
  b.box(x,y,z,w+.15,h+.15,.17,0x36161b)
  b.box(x,y,z+.1,w+.03,h+.03,.093,gold)
  b.box(x,y,z+.159,w-.026,h-.037,.06,0x102126)
  b.sign(x,y,z+.199,w-.048,h-.064,text,vertical)
}

export function balustrade(b,x1,x2,z,y,{stonework=true,spacing=1.61,lamps=false,scale=1}={}){
  const length=x2-x1,n=Math.ceil(length/spacing),step=length/n
  const col=stonework?ivory:verm,base=stonework?stone:railRed
  b.at(x1,y,z,0,scale,()=>{
    const w=length/scale,l=step/scale


    for(let i=0;i<=n;i++){
      const x=l*i
      b.box(x,.472,0,.205,.94,.205,col,stonework?10:0)
      b.box(x,.176,0,.292,.244,.30,base,stonework?10:0)
      b.box(x,.88,0,.267,.083,.267,col)
      if(stonework)postHead(b,x)
      else{
        b.pillar(x,.921,0,.131,.106,col,8,0,.08)
        b.ball(x,1.032,0,.088,.093,.088,col,7,4)
        b.box(x,.694,0,.225,.037,.225,bronze)
      }
      if(i<n){
        b.box(x+l*.5,.094,0,l,.187,.268,base)
        b.box(x+l*.5,.805,0,l,.119,.17,col)
        if(lamps)b.box(x+l*.5,.046,0,l,.041,.308,0xffd38b,1)
        if(stonework)parapet(b,x,l)
        else for(let j=1;j<=5;j++)b.box(x+l*j/6,.452,0,.052,.578,.071,col)
      }
    }
  })
}

export {deck,bridgeZ,riverLeft,riverRight} from './layout.js'
export function tower(b){
  b.at(0,1.377,0,0,1,()=>towerAbove(b))
}
function towerAbove(b){
  const foot=deck+.47
  for(let i=0;i<3;i++){
    const r=5.98-i*.169
    b.box(0,deck+.09+i*.15,0,r*2,.18,r*2,i===1?stone:ivory)
  }
  const levels=[
    [foot,9.21,4.57,5.47,7.44,4.24,1.48,1.27],
    [10.44,13.60,3.79,4.21,5.917,3.45,1.51,1.06],
    [14.88,17.96,3.18,3.52,4.797,.104,4.45,1.21]
  ]
  for(let i=0;i<3;i++){
    const [y,eaves,r,posts,outer,inner,rise,lift]=levels[i]
    const h=eaves-y-.30
    b.box(0,y+h*.5,0,r*2,h,r*2,walnut)
    b.box(0,eaves-.31,0,posts*2+.443,.196,posts*2+.443,railRed)
    if(i){
      b.box(0,y+.22,0,posts*2+.43,.498,posts*2+.43,cinnabar)
      b.box(0,y+.45,0,posts*2+.53,.104,posts*2+.53,bronze)
    }
    for(let side=0;side<4;side++)b.at(0,0,0,PI*side/2,1,()=>{
      windowWall(b,r,h,y,i)
      for(let j=0;j<3;j++){
        const x=posts*(j*2/3-1),w=i?.164:.218,c=i?cinnabar:ivory
        b.pillar(x,y,posts,w,h,c,14,0,w*.94)
        b.pillar(x,y,posts,w*1.49,.16,stone,10)
        b.pillar(x,y+.14,posts,w*1.36,.182,i?railRed:ivory,10,0,w*1.09)
        for(const k of [h-.704,h-.419,.33])b.pillar(x,y+k,posts,w*1.087,.081,bronze,12)
        if(!i){
          b.pillar(x,y+h-.59,posts,w*1.06,.53,railRed,12)
          b.at(x,y+h-.66,posts,0,1,()=>{
            for(const d of [-1,1])b.beam([0,-.35,0],[d*.694,.18,0],.137,.175,teal)
          })
        }
      }
      for(let j=0;j<6;j++)dougong(b,(j/3-1)*posts,eaves-.961,posts,.92)
      b.box(0,eaves-.784,posts,posts*2+.45,.254,.38,cinnabar)
      b.box(0,eaves-.614,posts+.146,posts*2+.52,.057,.198,bronze)
      b.box(0,eaves-.368,posts+.517,posts*2+1.23,.187,.357,teal)
      b.box(0,eaves-.478,posts+.67,posts*2+1.19,.055,.105,gold,1)
      for(let j=0;j<6;j++){
        const x=posts*((j+.5)/3-1)
        b.box(x,eaves-.798,posts+.266,posts/3-.211,.241,.096,railRed)
        b.sign(x,eaves-.798,posts+.317,posts/3-.247,.219,'@frieze')
        b.sign(x,eaves-.367,posts+.699,posts/3-.18,.171,'@frieze')
      }
      if(i===0){
        balustrade(b,-5.56,-1.86,5.66,y,{spacing:1.26,scale:.95})
        balustrade(b,1.86,5.56,5.66,y,{spacing:1.26,scale:.95})
        if(side%2===0)for(const d of [-1,1])lantern(b,d*1.28,eaves-1.25,posts+.39,.756)
        for(const d of [-1,1]){
          lantern(b,d*3.65,eaves-1.365,posts+.482,.845)
          plaque(b,d*1.824,y+1.84,posts+.192,.278,2.80,d===1?'五百年穩占鰲磯':'數千仞高凌牛渡',true)
        }
      }else{
        if(i===2&&side%2===0)plaque(b,0,eaves-1.297,posts+.528,4.406,1.712,'樓秀甲')
        if(i===1)balustrade(b,-posts,posts,posts+.193,y+.441,{stonework:false,spacing:1.42,scale:.734})

      }
    })
    roof(b,eaves,outer,inner,rise,lift,{top:i===2})
  }
}

export function buildSigns(b,uni){
  const group=new T.Group(),sheets=new Map()
  for(const {p,a,w,h,text,vertical} of b.signs){
    const pattern=text.startsWith('@'),tag=text.slice(1)
    if(!sheets.has(text)){
      const cn=document.createElement('canvas')
      cn.width=pattern?(tag==='frieze'?1280:tag==='coffer'?512:384):vertical?164:1024
      cn.height=pattern?(tag==='frieze'?256:tag==='coffer'?512:278):vertical?1664:388
      const c=cn.getContext('2d'),m=vertical?cn.height:cn.width,step=m/text.length
      if(pattern)paintedPanel(c,tag,cn.width,cn.height)
      else{
        c.fillStyle='#0c2427';c.fillRect(0,0,cn.width,cn.height)
        c.strokeStyle='#d99638';c.lineWidth=vertical?4:7
        c.strokeRect(8,8,cn.width-16,cn.height-16)
        c.strokeStyle='#ffe29b';c.lineWidth=vertical?2:3
        c.strokeRect(16,16,cn.width-32,cn.height-32)
        const gradient=c.createLinearGradient(0,0,0,cn.height)
        gradient.addColorStop(0,'#ffd068');gradient.addColorStop(.46,'#fff4af');gradient.addColorStop(.88,'#f5ba58')
        c.fillStyle=gradient;c.font= 'bold '+(vertical?121:277)+'px STXingkai,"华文行楷",KaiTi,STKaiti,serif'
        c.textAlign='center';c.textBaseline='middle'
        c.shadowColor='#63380f';c.shadowOffsetY=6;c.shadowBlur=2
        if(!paintLettering(c,text,gradient)){
          Array.from(text).forEach((ch,i)=>c.fillText(ch,vertical?cn.width/2:step*(i+.5),vertical?step*(i+.5):cn.height*.552,vertical?125:288))
        }
      }
      const tex=new T.CanvasTexture(cn);tex.anisotropy=8
      const mat=new T.ShaderMaterial({
        uniforms:{board:{value:tex},phase:uni.phase,art:{value:pattern?1:0}},
        vertexShader:'varying vec2 uvV;void main(){uvV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:'varying vec2 uvV;uniform sampler2D board;uniform vec3 phase;uniform float art;void main(){vec3 c=texture2D(board,uvV).rgb;vec3 lit=mix(vec3(1.),vec3(.785,.717,.673)+phase.y*vec3(.211,.113,.011)-phase.z*vec3(.068,.157,.104),art);gl_FragColor=vec4(c*lit,1.);}'})
      sheets.set(text,{mat,position:[],uv:[],index:[]})
    }
    const {position,uv,index}=sheets.get(text),start=position.length/3
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const q=(u-.5)*w,r=(v-.5)*h
      position.push(p[0]+cos(a)*q+(tag==='coffer'?sin(a)*r:0),p[1]+(tag==='coffer'?0:r),p[2]-sin(a)*q+(tag==='coffer'?cos(a)*r:0))
      uv.push(u,v)
    }
    index.push(start,start+1,start+2,start,start+2,start+3)
  }
  for(const {mat,position,uv,index} of sheets.values()){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(position,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
    group.add(new T.Mesh(g,mat))
  }
  return group
}
function span(b,left,right){
  const start=b.count*3,lights=b.halos.length,x=(left+right)/2
  const width=5.08,r=4.21,rise=3.05,base=.24,high=left>0
  const arch=(t,d=0,z=width/2)=>[(r+d)*cos(PI*t),base+(rise+d)*sin(PI*t),z]
  archStone(b,arch,width*.5,deck)
  for(const s of [-1,1]){
    // Solid backing between the arch stones, to keep their joints opaque.
    const z=s*width*.5
    b.grid(44,2,(u,v)=>{
      const [x,y]=arch(u,0,z)
      return [x,mix(y,deck-.19,v),z]
    },0x6b6257,10)
    for(const d of [-1,1]){
      const a=d*4.2,c=d*5
      b.quad([a,-.07,z],[c,-.07,z],[c,deck-.22,z],[a,deck-.22,z],0x766858,10)
    }
    balustrade(b,-5,5,s*(width*.5-.059),deck,{spacing:high?1:1.675,lamps:true,scale:1.12})
  }
  const pieces=high?32:12
  for(let i=0;i<pieces;i++){
    const u=-5+(i+.5)*10/pieces
    b.box(u,deck-.131,0,10/pieces+.001,.232,width+.27,0x696762,10)
  }
  for(let j=0;j<7;j++){
    const lane=j===1||j===5,row=(j-3)*.742,n=high?(lane?32:24):lane?15:8
    for(let i=0;i<n;i++){
      const p=tint(lane?0x868680:0xa5a7a5,.936+.063*sin(x*.786+i*17+j*74))
      const X=-5+(i+.5)*10/n
      paving(b,X,deck,row,10/n-.006,.735,p)
      if(lane)for(const k of [-1,1])b.box(X,deck+.002,row+k*.306,10/n,.003,.029,0xd5c3a2,10)
    }
  }
  // Fit the vault, parapets and joints to the same gently curving centreline.
  // Low springers remain at water level even on the humpback span.
  const factor=(right-left)/10,sag=high?0:.555*(1-(x-riverLeft)/55)
  const align=(points,i)=>{
    const local=points[i],dy=points[i+1]
    const pinch=high?0:.611*clamp((deck-.07-dy)/.74)
    const X=x+(local-Math.sign(local)*pinch*clamp(abs(local)/3.3)*clamp((5-abs(local))/.792))*factor
    points[i]=X
    if(dy>0&&dy<deck-.3)points[i+1]-=sag*min(1,dy/2,(deck-.3-dy)/.31)
    if(high)points[i+1]+=bridgeRise(X)*clamp((dy-.24)/3.58)
    points[i+2]=axis(X)+points[i+2]*1.305
  }
  for(let k=start;k<b.count*3;k+=3)align(b.p,k)
  for(let k=lights;k<b.halos.length;k++)align(b.halos[k],0)
}

// The metal standard carries two glass lanterns. Each has a little pagoda cap,
// a pair of red silk globes and a loose gold tassel.
export function standard(b,x,y,z,a=0,s=1,festive=true){
  const metal=0x293f43,patina=0x455f5d
  b.at(x,y,z,a,s,()=>{
    b.pillar(0,0,0,.179,.22,metal,8,0,.152)
    b.pillar(0,.207,0,.113,.57,patina,8,0,.084)
    b.pillar(0,.776,0,.058,2.901,metal,8,0,.046)
    for(const h of [.24,.72,1.016,2.96,3.317,3.497])b.pillar(0,h,0,h<1?.121:.078,.053,metal,8)
    b.box(0,3.379,0,1.456,.086,.082,metal)
    b.pillar(0,3.646,0,.098,.193,patina,6,0,.012)
    for(const d of [-1,1]){
      const v=.578*d
      b.line([[0,3.01,0],[v*.44,3.159,0],[v*.81,3.391,0]],.029,patina,5)
      b.box(v,3.469,0,.329,.092,.317,metal)
      b.box(v,3.68,0,.267,.355,.267,0xd8eddb,4)
      for(const q of [-1,1])for(const k of [-1,1])b.box(v+.139*q,3.679,.139*k,.023,.364,.023,metal)
      b.box(v,3.864,0,.376,.058,.376,metal)
      b.at(v,3.893,0,PI/4,1,()=>b.pillar(0,0,0,.308,.164,patina,4,0,.068))
      b.pillar(v,4.026,0,.054,.116,metal,7,0,.02)
      b.glow(v,3.696,0,1.43,0xffca73)
      if(festive){
        b.pillar(v,2.267,0,.012,1.125,bronze,5)
        for(const h of [2.594,3.012]){
          b.ball(v,h,0,.17,.173,.17,(u,t)=>blend(0xa41912,0xff471c,.46*pow(sin(PI*t),3)),phone?12:16,phone?6:8,4)
          for(let k=0;k<8;k+=phone?2:1){
            const theta=k*PI*.25
            const strand=[-.137,-.075,0,.075,.137].map(offset=>{
              const r=.173*Math.sqrt(1-(offset/.175)**2)
              return [v+r*cos(theta),h+offset,r*sin(theta)]
            })
            b.line(strand,.00295,0xea8c42,4)
          }
          for(const i of [-1,1])b.pillar(v,h+i*.168-.022,0,.073,.044,gold,8)
        }
        b.pillar(v,2.194,0,.038,.169,verm,6,0,.021)
        b.glow(v,2.816,0,1.22,0xfc4524)
      }
    }
  })
}

export function bridges(b){
  for(let i=0;i<supports.length-1;i++)if(i!==6)span(b,supports[i],supports[i+1])
  for(const x of supports.slice(1,6)){
    const z=axis(x)
    b.box(x,1.727,z,1.363,4.068,6.613,0x807767,12)
    for(const d of [-1,1]){
      b.at(x,0,z+d*3.129,heading(x)+(d>0?0:PI),1,()=>pierNose(b,1.936+(x+56)*.011,d>0?4.621:3.715))
    }
  }
  for(const x of [-59.76,-43.46,-34.83,-25.67,-15.387,-8.55,8.1,24.818]){
    for(const d of [-1,1])standard(b,x,deck+bridgeRise(x),axis(x)+d*2.967,heading(x),.983)
  }
  plinth(b)
}


// Stone platforms are separate from the bridge deck. Each polygon is convex.
// On the viewing side the low pointed planter extends beyond the main plinth.
export function waterfrontBlock(b,polygon,bottom,top,color,cap,detail=true){
  const h=top-bottom
  const side=polygon.reduce((a,[x,z],i)=>{const [u,v]=polygon[(i+1)%polygon.length];return a+x*v-u*z},0)>0?-1:1
  for(let i=0;i<polygon.length;i++){
    const [x,z]=polygon[i],[u,v]=polygon[(i+1)%polygon.length]
    const w=Math.hypot(u-x,v-z),angle=-Math.atan2(v-z,u-x)
    b.at(x,bottom,z,angle,1,()=>{
      b.quad([0,0,0],[w,0,0],[w,h,0],[0,h,0],tint(color,detail?.41:.72),detail?10:12,tint(color,detail?.537:1))
      if(detail){
        const rows=Math.ceil((h-.198)/.392),dh=(h-.198)/rows
        for(let k=0;k<rows;k++){
          const y=k*dh,widths=[]
          for(let left=0;left<w-.021;){
            let d=Math.min(w-left,rand(.62,1.441))
            if(w-left-d<.32)d=w-left
            widths.push([left,d]);left+=d
          }
          for(const [a,d] of widths){
            const depth=rand(.061,.138)
            const shade=tint(color,rand(.865,1.164)*(.714+.317*k/rows))
            if(d>1.12&&(k+Math.round(a*3))%3!==0){
              const m=d*(.477+.09*sin(k+a))
              revetment(b,a,y,m,dh,depth,shade,side,k)
              revetment(b,a+m,y,d-m,dh,depth*.907,tint(shade,1+.137*sin(a*5+k)),side,k)
            }else revetment(b,a,y,d,dh,depth,shade,side,k)
          }
        }
        b.box(w/2,h-.121,0,w+.036,.193,.276,0xbfb7a9,10)
        b.box(w/2,h-.049,0,w+.079,.098,.336,0xd7cbb5,10)
        if(bottom<.02){
          b.box(w/2,.591-bottom,0,w+.117,.17,.298,0x897965,10)
          b.box(w/2,.453-bottom,0,w+.237,.145,.526,0xab9b87,10)
        }
      }
    })
    if(i&&i<polygon.length-1)b.tri([polygon[0][0],top,polygon[0][1]],[x,top,z],[u,top,v],cap,10)
  }
}
export function edgeRail(b,a,c,y,opts={}){
  const [x,z]=a,[u,v]=c
  b.at(x,0,z,-Math.atan2(v-z,u-x),1,()=>balustrade(b,0,Math.hypot(u-x,v-z),0,y,{scale:1.075,...opts}))
}
function plinth(b){
  const x0=supports[6],x1=supports[7],back=bridgeZ-3.317,front=bridgeZ+3.317
  const wall=0xc1b4a0,walk=0xa5a7a3,tip=3.403,lower=2.63
  const body=[[x0,back],[x1,back],[x1,3.744],[7.131,6.723],[-7.131,6.723],[x0,3.744]]
  waterfrontBlock(b,body,-.64,deck-.012,wall,walk)
  // Threshold and paving through the island. Keep the passage behind the hall
  // free between the two bridges.
  for(let j=0;j<7;j++)for(let i=0;i<16;i++)
    paving(b,x0+(i+.5)*(x1-x0)/16,deck,bridgeZ+(j-3)*.933,(x1-x0)/16-.009,.927,tint(0xa4a49d,rand(.94,1.037)))
  const prow=[[-7.29,4.93],[7.29,4.93],[7.478,10.03],[.03,13.55],[-7.478,10.03]]
  waterfrontBlock(b,prow,-.59,tip,0xbab09d,0x596143)
  const small=[[-6.461,7.231],[6.461,7.231],[6.68,9.53],[0,12.8],[-6.68,9.53]]
  waterfrontBlock(b,small,tip-.07,tip+.117,0x80814e,0x73813d,false)
  // Raise the hall above the bridge. The steps sit against its rear wall
  // and the side galleries overlook the river.
  const terrace=deck+1.377
  waterfrontBlock(b,[[-7.279,-5.47],[7.277,-5.47],[7.277,7.118],[-7.279,7.118]],deck-.237,terrace,0xc6bba9,0xb5ad9d)
  b.box(0,4.487,6.953,14.18,2.232,.492,0xb8ae98,12)
  b.box(0,terrace-.044,7.09,14.49,.118,.563,0xd8c9b1,10)
  for(let i=0;i<9;i++){
    const height=(9-i)*1.377/9
    b.box(0,deck+height*.5,-5.445-i*.245,3.878,height,.257,0xa99f90,10)
    b.box(0,deck+height-.023,-5.562-i*.245,3.911,.047,.073,0xe1d8cd,10)
  }
  for(const d of [-1,1]){
    edgeRail(b,[d*7.185,-5.39],[d*7.185,6.918],terrace,{lamps:true})
    edgeRail(b,[d*7.185,-5.39],[d*2.239,-5.39],terrace,{lamps:true})
    b.beam([d*2.082,terrace+.111,-5.449],[d*2.082,deck+.113,-7.512],.367,.311,0xd6cbb9,10)
  }
  const apron=[[-6.63,back+.22],[-6.63,-20.14],[-4.52,-23.76],[4.52,-23.76],[6.63,-20.14],[6.63,back+.22]]
  waterfrontBlock(b,apron,-.555,lower,0xbbafa0,walk)
  for(let j=0;j<12;j++){
    const z=back-.456-j*.88,w=j>8?4.56:6.53
    for(let i=0;i<10;i++)paving(b,-w+(i+.5)*w/5,lower+.004,z,w/5-.007,.87,tint(walk,rand(.9,1.047)))
  }
  for(let j=0;j<5;j++)edgeRail(b,apron[j],apron[j+1],lower,{spacing:1.89,lamps:true})
  for(let j=0;j<11;j++){
    const h=mix(deck,lower,(j+1)/11)
    b.box(0,(h+lower)/2,back-.177-j*.322,3.63,h-lower+.055,.325,0x9a968e,10)
    b.box(0,h+.018,back-.335-j*.322,3.67,.041,.062,0xd6cabb,10)
  }
  for(const d of [-1,1]){
    const x=d<0?x0:x1
    edgeRail(b,[x,front+.035],[x,3.744],deck,{lamps:true})
    edgeRail(b,[x,3.744],[d*7.131,6.723],deck,{lamps:true})
    edgeRail(b,[x,back+.048],[d*1.95,back+.048],deck)
    edgeRail(b,[d*7.14,6.813],[d*.045,6.813],terrace,{lamps:true})
    const bed=[[d*2.112,back],[d*6.513,back],[d*6.513,back-2.59],[d*2.112,back-2.59]]
    waterfrontBlock(b,bed,lower-.173,deck-.324,0x9a927e,0x656c46,false)
    b.beam([d*1.991,deck+.303,back],[d*1.991,lower+.384,back-3.739],.305,.591,0xc7bda8,10)
    for(const z of [-16.618,-20.018])standard(b,5.946*d,lower,z,PI/2,.958)
    standard(b,3.922*d,lower,-23.219,0,.953)
    standard(b,6.574*d,terrace,4.528,PI/2,.96)
    b.box(d*7.108,deck+.006,.18,.944,.033,11.718,0x999b97,10)
  }
}

export function pavilion(b,x,z,y,s=1,sign=false){
  b.at(x,y,z,sign?heading(x):0,s,()=>{
    b.box(0,.096,0,5.5,.192,5.23,0xb9ab96)
    b.box(0,3.63,0,4.59,.21,4.59,walnut)
    if(sign){
      b.sign(0,3.514,0,3.592,3.592,'@coffer')
      for(let j=0;j<7;j++)for(let k=0;k<7;k++)
        paving(b,(k-3)*.782,.196,(j-3)*.738,.771,.726,tint(0xbba98f,.937+.065*cos(j*13+k*54)))
      for(const d of [-1,1]){
        b.box(d*2.968,.054,0,.436,.108,4.526,ivory,10)
        b.box(d*2.748,.139,0,.152,.081,4.556,stone,10)
      }
    }
    for(let i=0;i<4;i++)b.at(0,0,0,i*PI/2,1,()=>{
      b.pillar(-2,.2,2,.165,3.51,sign?ivory:cinnabar)
      b.pillar(-2,.2,2,.248,.36,stone,8,0,.167)
      b.box(0,3.11,2,4.12,.24,.27,teal)
      b.box(0,3.244,2,4.41,.066,.31,bronze)
      b.box(0,3.51,2.367,5.08,.149,.19,cinnabar)
      for(const a of [-1,1])b.beam([1.97*a,2.41,2],[1.27*a,3.11,2],.15,.164,railRed)
      dougong(b,-2,2.99,2,.81)
      if(sign){
        for(const y of [.226,.389,.581,.678,2.374,2.442,2.871])b.pillar(-2,y,2,y<.56?.247:.161,.043,y<.56?ivory:bronze,16)
        b.pillar(-2,.284,2,.279,.104,ivory,12,10,.242)
        b.pillar(-2,.952,2,.148,.035,bronze,16)
        b.box(0,3.111,2.164,3.849,.271,.041,walnut)
        for(const x of [-1.324,0,1.324]){
          b.sign(x,3.11,2.192,1.28,.245,'@frieze')
          b.sign(x,3.11,-1.859,1.238,.224,'@frieze')
        }
        b.box(0,3.423,1.773,3.79,.168,.139,teal)
        b.box(0,3.373,1.735,3.767,.034,.169,gold)
        b.box(0,3.418,2.282,4.897,.044,.284,bronze)
        b.box(0,3.323,2.092,4.485,.062,.429,cinnabar)
        b.box(0,3.552,2.31,4.896,.08,.341,teal)
        for(const d of [-1,1]){
          dougong(b,d*.747,2.997,2,.782)
          const pts=[[1.867,2.287],[1.784,2.458],[1.62,2.609],[1.351,2.722],[1.216,2.87],[1.067,2.933],[.81,2.967]]
          const arc=(y,z)=>pts.map(([a,h])=>[d*a,h+y,z])
          sweep(b,arc(0,2.049),.053,teal,0,7,18)
          sweep(b,arc(.027,2.094),.017,gold,0,6,18)
          for(let j=0;j<4;j++){
            const y=pts[j+1][1]
            b.box(pts[j+1][0]*d,(y+3.067)/2,2.02,.058,3.067-y,.093,railRed)
          }
          b.rod([1.665*d,2.83,2],[1.665*d,2.83,2.132],.133,.115,bronze,10,0,true)
          b.rod([1.665*d,2.83,2.134],[1.665*d,2.83,2.16],.081,.063,teal,9,0,true)
          b.box(d*1.472,3.52,2.432,1.137,.2,.105,teal)
          b.sign(d*1.472,3.52,2.488,1.112,.173,'@frieze')
        }
      }
      if(!sign)lantern(b,-2.27,2.87,2.27,.867)
      if(i%2===0){
        if(sign){
          plaque(b,0,2.963,2.18,1.875,.619,'涵碧亭')
          for(const d of [-1,1])plaque(b,d*2,1.657,2.144,.206,1.783,d>0?'水从碧玉环中出':'人在青莲瓣里行',true)
        }
        b.box(0,.54,2,3.96,.167,.497,cinnabar)
        for(const a of [-1,1])b.box(a*1.464,.343,2,.24,.31,.365,walnut)
        if(sign){
          b.box(0,.627,2,3.866,.053,.509,verm)
          b.box(0,1.239,2.16,3.86,.102,.167,railRed)
          b.box(0,1.171,2.16,3.86,.028,.165,bronze)
          for(let k=0;k<=12;k++){
            const x=(k-6)*.296
            b.beam([x,.603,2],[x,1.198,2.16],.061,.069,cinnabar)
            if(k<12)for(const d of [-1,1]){
              b.beam([x+.148,1.087,2.136],[x+.148+d*.139,.919,2.087],.037,.034,verm)
              b.beam([x+.148,.734,2.044],[x+.148+d*.139,.919,2.087],.037,.034,verm)
            }
          }
        }
      }
    })
    roof(b,3.91,3.432,.052,2.329,.816,{simple:!sign,top:true,tile:0x455947})
  })
}

export function gate(b,x,z){
  b.at(x,deck,z,PI*.5,1.134,()=>{
    for(const i of [-1,1])for(const r of [1.93,3.94]){
      const h=r>3?4.36:5.64
      b.box(i*r,h/2,0,.357,h,.371,ivory)
      b.box(i*r,.621,0,.62,1.25,.65,stone)
      b.box(i*r,h-.22,0,.656,.457,.587,stone)
    }
    for(const k of [-1,0,1]){
      const y=k?4.22:5.58,w=k?2.328:4.70,x=k*3.09
      b.box(x,y-.61,0,w,1.13,.34,ivory,10)
      b.box(x,y-.135,0,w+.24,.22,.478,stone)
      if(!k){
        b.at(0,0,0,PI,1,()=>plaque(b,0,y-.65,.195,3.251,.70,'城南胜迹'))
        plaque(b,0,y-.65,.195,3.251,.70,'城南胜迹')
      }
      for(const side of [-1,1]){
        const pt=(u,v)=>[x+(u-.5)*(w+1.09),y+.94*v*v+.516*pow(abs(u*2-1),4)*(1.-v*.669),side*1.103*(1-v)]
        b.grid(22,7,pt,0x487485,11)
        for(let k=0;k<=23;k++)b.line(Array.from({length:7},(_,i)=>pt(k/23,i/6)),.034,0x688786,5)
        b.line(Array.from({length:17},(_,i)=>pt(i/16,0)),.074,gold,6,1)
        b.line(Array.from({length:17},(_,i)=>pt(i/16,1)),.11,bronze)
      }
    }
  })
}
