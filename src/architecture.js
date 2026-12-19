import {phone} from './device.js'
import * as T from 'three'
import {deck,bridgeZ,supports,axis,bridgeRise,heading,tingX,riverLeft,riverRight} from './layout.js'
import {archStone,revetment,paving,pierNose,parapet,postHead} from './masonry.js'
import {paintedPanel} from './painting.js'
import {paintLettering} from './lettering.js'
import {sweep} from './atelier.js'
import {hipRoof} from './roofcraft.js'
export {tower} from './tower.js'
import {PI,TAU,cos,sin,mix,abs,clamp,pow,max,min,rng,pick,tint,blend} from './geometry.js'

const rand=rng(1598)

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
  if(!simple)return hipRoof(b,y,outer,inner,rise,lift,{top,pavilion:true})
  const steps=6,cols=12
  const profile=(u,v)=>{
    const r=mix(outer,inner,v), a=abs(u)
    return [u*r, y+rise*(.33*v+.67*v*v)+lift*pow(a,3.35)*pow(1-v,1.7),r]
  }
  for(let side=0;side<4;side++)b.at(0,0,0,side*PI/2,1,()=>{
    const pt=(u,v,offset=0,z=0)=>{const p=profile(u,v);p[1]+=offset;p[2]+=z;return p}
    b.grid(cols,steps,(u,v)=>pt(u*2-1,v),(u,v)=>tint(tile,(1-.41*pow(v,3))*(.84+.39*u)),11)
    b.grid(cols,steps,(u,v)=>pt(u*2-1,v,-.207),walnut)
    const rim=(a,d,c,mode=0,l=0,k=0)=>{
      b.grid(cols,1,(u,v)=>pt(u*2-1,0,mix(a,d,v),l+k*v),c,mode)
    }
    rim(-.27,.006,0x3a272a)
    rim(-.284,-.21,cinnabar,0,.02)
    rim(-.222,-.168,lights?0xffcc83:bronze,lights?1:0,.035)
    rim(-.17,-.071,teal,0,.022)
    rim(-.073,.005,0xab803d,0,.055)
    for(let i=0;i<=cols;i++)b.line(Array.from({length:5},(_,j)=>pt(2*i/cols-1,j/4,.019)),.042,agate,4)
    // Raised hip and the turned-up swallowtail at each corner.
    const curve=Array.from({length:steps+1},(_,j)=>pt(1,1-j/steps,.101))
    const tip=curve.at(-1)
    const add=(a,h)=>[tip[0]+a,tip[1]+h,tip[2]+a]
    curve.push(add(.15,.225),add(.255,.449),add(.286,.67))
    b.line(curve,.108,jade,8)
    if(lights)b.glow(tip[0],tip[1]-.23,tip[2],.83,0xff8b24)
  })
  if(top){
    const t=y+rise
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
        const gate=text==='蹟勝南城',hall=text==='樓秀甲'
        const lacquer=c.createLinearGradient(0,0,0,cn.height)
        lacquer.addColorStop(0,gate?'#10264c':hall?'#10111b':'#0c2225')
        lacquer.addColorStop(.138,gate?'#19447e':hall?'#1c1c28':'#0c2427')
        lacquer.addColorStop(1,gate?'#3375c1':hall?'#2b2b35':'#132629')
        c.fillStyle=lacquer;c.fillRect(0,0,cn.width,cn.height)
        if(hall)for(let j=1;j<3;j++){
          c.fillStyle='#120e0f';c.fillRect(j*cn.width/3,0,3,cn.height)
          c.fillStyle='#373030';c.fillRect(j*cn.width/3+3,0,2,cn.height)
        }
        if(vertical){
          c.strokeStyle='#977545';c.lineWidth=4
          c.strokeRect(8,8,cn.width-16,cn.height-16)
        }
        const gradient=c.createLinearGradient(0,0,0,cn.height)
        gradient.addColorStop(0,'#af6826');gradient.addColorStop(.25,'#e6ad57')
        gradient.addColorStop(.48,'#ffdb81');gradient.addColorStop(.68,'#e3a447')
        gradient.addColorStop(.91,'#f1c267')
        c.fillStyle=gradient;c.font= 'bold '+(vertical?121:277)+'px STXingkai,"华文行楷",KaiTi,STKaiti,serif'
        c.textAlign='center';c.textBaseline='middle'
        c.shadowColor='#130909';c.shadowOffsetY=8;c.shadowOffsetX=4;c.shadowBlur=4
        if(gate||hall){
          c.save()
          c.translate(0,hall?cn.height*.022:cn.height*.085)
          c.scale(1,hall?.934:.86)
          paintLettering(c,text,'#915729')
          c.shadowColor='#f7d681';c.shadowBlur=2
          c.translate(-3,-6)
          c.shadowOffsetY=-2;c.shadowOffsetX=-2
        }
        if(!paintLettering(c,text,gradient)){
          Array.from(text).forEach((ch,i)=>c.fillText(ch,vertical?cn.width/2:step*(i+.5),vertical?step*(i+.5):cn.height*.552,vertical?125:288))
        }
        if(gate||hall)c.restore()
      }
      const tex=new T.CanvasTexture(cn);tex.anisotropy=8
      const mat=new T.ShaderMaterial({
          uniforms:{board:{value:tex},phase:uni.phase,key:uni.key,art:{value:pattern?1:0},noiseMap:uni.noiseMap},
          vertexShader:'varying vec2 uvV;varying vec3 pos;void main(){uvV=uv;pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}',
          fragmentShader:`varying vec2 uvV;varying vec3 pos;uniform sampler2D board,noiseMap;uniform vec3 phase,key;uniform float art;
        void main(){
          vec3 c=texture2D(board,uvV).rgb;
            float gilding=(1.-art)*smoothstep(.322,.712,c.r);
          float fleck=texture2D(noiseMap,uvV*vec2(1.96,.98)).r;
          vec2 st=min(uvV,1.-uvV);
          float edge=smoothstep(.0,.09,min(st.x*1.91,st.y));
          vec3 lit=mix(vec3(.962,.974,.982),vec3(.694,.674,.653),art);
          lit+=phase.y*vec3(.13,.04,-.09)+phase.z*vec3(.112,-.093,-.218);
          lit*=.811+.189*edge+(.11+.14*gilding)*(fleck-.5);
            if(art<.5){
              vec3 normal=normalize(cross(dFdx(pos),dFdy(pos)));
              vec3 across=vec3(normal.z,0.,-normal.x);
              vec2 du=vec2(.0025,0.),dv=vec2(0.,.0064);
              float dx=texture2D(board,uvV-du).r-texture2D(board,uvV+du).r;
              float dy=texture2D(board,uvV-dv).r-texture2D(board,uvV+dv).r;
              vec3 N=normalize(normal+across*(1.283*dx+.14*(fleck-.5))+vec3(0.,1.317*dy,0.));
              vec3 eye=normalize(cameraPosition-pos);
              float shine=pow(max(0.,dot(N,normalize(eye+key))),18.);
              float foil=texture2D(noiseMap,uvV*vec2(12.86,4.8)).r;
              c*=1.+gilding*(.284*(foil-.5)+.186*(fleck-.5)-.1+.29*dy-.14*dx);
              c+=gilding*vec3(.41,.394,.266)*shine*(.814+.42*foil);
              c+=vec3(.19,.26,.351)*(1.-gilding)*pow(1.-max(.0,dot(normal,eye)),3.)*phase.x;
            }
          gl_FragColor=vec4(c*lit+gilding*vec3(.114,.079,.031)*(phase.y+phase.z),1.);
        }`})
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

export {gate} from './gate.js'
