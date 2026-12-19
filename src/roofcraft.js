import {phone} from './device.js'
import {PI,TAU,cos,sin,mix,abs,clamp,pow,max,min,tint,blend} from './geometry.js'
import {sweep} from './atelier.js'
import {relief} from './ornaments.js'

const jade=0x526e63,deep=0x25302e,umber=0x371f1b,russet=0x914729,patina=0x795135,
      clay=0xac663c,stone=0xd9ba79,brass=0xb68452,metal=0x443432,lead=0x352d29

// Tiles run down the slope. The triangular courses stop at the hip instead
// of converging into a single vertex behind the finial.
export function tileFace(b,{r,point,cut,run,kind='tower'}){
  const small=kind==='gate',pavilion=kind==='pavilion'
  const n=2*Math.round(r/(small?.187:pavilion?.198:.235))
  const pitch=2*r/n,rad=pitch*.262
  const cols=phone?4:6,groups=Math.ceil(run/(small?.199:.294))
  const color=small?0x62786f:pavilion?0x456256:0x456459
  for(let i=0;i<=n;i++){
    const x=(i-n/2)*pitch,end=cut(x)
    if(end<.004)continue
    const count=max(1,Math.ceil(groups*end)),m=3*count
    const glaze=tint(color,.936+.089*sin(17.81*i+r)+.047*cos(35.27*i+run))
    const M=(a,t)=>{
      const step=Math.round(t*m),k=step%3
      const v=min(end,(Math.floor(step/3)+[0,.069,.599][k])/groups)
      const radius=rad*(k===0?.918:k===1?1.058:.996)
      const [X,Y,Z]=point(x,v)
      return [X+cos(PI*a)*radius,Y+.019+sin(PI*a)*radius,Z]
    }
    b.grid(cols,m,M,(a,t)=>{
      const j=Math.round(t*m),g=Math.floor(j/3)
      const value=.847+.274*sin(PI*a)+.066*sin(g*2.48+i*3.472)+.071*cos(i*5.46+g*6.615)
      return tint(glaze,value*[.736,1.127,.973][j%3])
    },11)
    const [X,Y,Z]=point(x,0),tip=small?.059:.095
    b.rod([X,Y+.012,Z-.013],[X,Y-.018,Z+tip],rad*1.044,rad*1.203,jade,phone?7:10,11,true)
    relief(b,'drip',X,Y-.018,Z+tip+.004,rad*2.58,rad*2.58,'drip',1.113)
    if(i===n)continue
    const x1=x+pitch,stop=cut(x1)
    const pale=tint(glaze,.802+.088*cos(i*11.3))
    const plate=(u,v)=>{
      const step=Math.round(v*m),k=step%3
      const at=(Math.floor(step/3)+[0,.108,.619][k])/groups
      const [X,Y,Z]=point(x+u*pitch,min(mix(end,stop,u),at))
      const trough=.028*pow(sin(PI*u),1.13)
      return [X,Y+.012-trough+(k===1?.015:.0),Z]
    }
    b.grid(4,m,plate,(u,t)=>{
      const j=Math.round(t*m)
      return tint(pale,(.79+.17*sin(PI*u)+.067*sin(i*9.91+Math.floor(j/3)*2.73))*[.769,1.116,.927][j%3])
    },11)
    // Scalloped drip tiles project beyond the fascia. The light bevel is
    // visible from below and the trough itself is visible from above.
    const drip=(u,v)=>{
      const [X,Y,Z]=point(x+pitch*u,0)
      const droop=.049*pow(sin(PI*u),2)+.039*pow(sin(PI*u),5)
      return [X,Y+.017-.029*sin(PI*u)-v*(.039+droop),Z+(tip-.012)*(1-v*.113)]
    }
    b.grid(6,3,drip,(u,t)=>tint(t>.97?0x819285:glaze,.846+.191*cos(PI*u)),11)
    b.grid(5,1,(u,v)=>{const p=drip(u,0);p[2]-=v*tip;return p},pale,11)
  }
}

function roofTip(b,s){
  // Glazed tail / seated guardian, with the fine lightning strap returning
  // into the ridge. One ornament per corner, no procession along the hip.
  const c=(p,r,col,n=7,m=13)=>sweep(b,p,r,col,0,n,m)
  const body=[[-.038,.031,-.55],[-.026,.095,-.21],[0,.16,.025],[0,.348,.175],[0,.534,.195]]
  c(body,t=>(.17-.102*t)*s,clay)
  for(const d of [-1,1]){
    c([[d*.094,.101,-.352],[d*.117,.168,-.066],[d*.09,.284,.069],[d*.067,.467,.126]],.022*s,patina)
    c([[d*.041,.342,.174],[d*.097,.454,.141],[d*.067,.491,.009],[d*.037,.587,-.103]],t=>(.053-.044*t)*s,metal)
    c([[d*.054,.147,.123],[d*.081,.314,.289],[d*.059,.562,.293],[0,.679,.193]],t=>(.078-.069*t)*s,russet)
    b.ball(d*.08,.374,.085,.042,.043,.052,brass,7,4)
    b.ball(d*.106,.379,.077,.014,.017,.028,metal,6,4)
  }
  c([[0,.416,.219],[0,.522,.15],[0,.613,.205],[0,.67,.322]],t=>.056*s*(1-t*.941),patina)
  c([[0,.176,-.41],[0,.514,-.21],[0,.734,.082],[0,.736,.367],[0,.315,.491],[0,-.033,.242]],.0068,lead,4,15)
  for(const d of [-1,1])c([[d*.067,.119,-.415],[d*.103,.191,-.294],[d*.087,.159,-.144]],.019,stone)
}

function spire(b,base,scale){
  // Lathed copper shoulders, lotus collar, hollow-looking ring joints.
  b.at(0,base,0,0,scale,()=>{
    const rings=[[0,.91],[.063,1.002],[.118,.974],[.221,.842],[.44,.661],[.544,.453],
      [.585,.392],[.631,.411],[.691,.341],[.744,.357],[.779,.296],[1.43,.294],[1.472,.376],
      [1.538,.342],[1.637,.408],[1.79,.436],[1.921,.417],[2.047,.357],[2.138,.235],[2.19,.299],
      [2.244,.294],[2.277,.196],[2.497,.19],[2.554,.241],[2.615,.186],[2.678,.196],[2.899,.153],
      [2.968,.088],[3.024,.155],[3.093,.132],[3.181,.057],[3.373,.044],[3.41,.081],[3.488,.04],[3.548,.001]]
    const scallop=a=>.114*cos(4*a)+.023*cos(8*a)
    b.grid(48,rings.length-1,(u,v)=>{
      const [h,r]=rings[Math.round(v*(rings.length-1))]
      const a=u*TAU,t=1-clamp(h/.642)
      const w=r*(1+.095*t*cos(4*a))
      return [w*sin(a),h+scallop(a)*t+.032*t,w*cos(a)]
    },(u,v)=>{
      const j=Math.round(v*(rings.length-1)),h=rings[j][0]
      return tint(h<.58?0x80644c:h>2.66?0xa36a33:patina,(.919+.115*sin(u*TAU*8+v*14))*(j%4===1?1.184:.926))
    })
    for(let i=0;i<24;i++){
      b.at(0,0,0,i*TAU/24,1,()=>{
        const angle=i*TAU/24
        const petal=(a,t)=>{
          const h=.084+.46*t
          const r=.955-t*.493+.068*sin(PI*t)+.036*sin(PI*a)
          return [(a-.5)*(.037+.162*sin(PI*t)**.612),h+(scallop(angle)+.032)*(1-t),r*(1+.094*cos(4*angle)*(1-t))]
        }
        b.grid(6,6,petal,(a,t)=>blend(0x836747,0xe4c785,.32+.39*sin(PI*a)+.177*cos(i)))
        sweep(b,t=>petal(.5,t),.015,metal,0,4,7)
        sweep(b,t=>[0,1.56+t*.535,.353+.104*sin(t*PI)-.111*t*t],t=>.012+.017*sin(PI*t),brass,0,5,8)
      })
    }
    for(const [y,r,h] of [[.653,.406,.025],[.788,.341,.021],[1.401,.318,.03],[1.484,.39,.042],[2.129,.309,.021],[2.402,.201,.03],[2.577,.258,.022],[3.017,.157,.018]]){
      b.pillar(0,y,0,r,h,brass,32)
      b.pillar(0,y-.031,0,r*.969,.031,metal,32)
    }
    b.pillar(0,3.48,0,.012,.2,metal,6,0,.005)
    b.glow(0,1.83,0,.92,0xff9f43)
  })
}

export function hipRoof(b,y,r,inner,rise,lift,{top=false,pavilion=false}={}){
  const diff=r-inner,steps=phone?14:24,cols=48
  const eave=x=>lift*(.19*abs(x)**2.45+.81*abs(x)**5.04)
  const pt=(x,v)=>{
    const width=r-v*diff,X=x*(1-.057*v)
    return [X,y+rise*(.246*v+.754*v*v)+eave(X/width)*pow(1-v,1.83),width]
  }
  const cut=x=>min(1,(r-abs(x))/(diff-.057*abs(x)))
  const regular=(u,v,h=0,l=0)=>{
    const width=r-v*diff
    const p=pt(width*(2*u-1)/(1-.057*v),v)
    return [p[0],p[1]+h,p[2]+l]
  }
  for(let face=0;face<4;face++)b.at(0,0,0,face*PI*.5,1,()=>{
    b.grid(cols,steps,(u,v)=>regular(u,v,-.028),deep,11)
    b.grid(cols,steps,(u,v)=>regular(u,v,-.246),(u,v)=>tint(umber,.64+.29*(1-v)))
    tileFace(b,{r,point:pt,cut,run:Math.hypot(diff,rise),kind:pavilion?'pavilion':'tower'})
    const edge=(h,k,z,c,mode=0)=>b.grid(cols,1,(u,v)=>regular(u,0,mix(h,k,v),z),c,mode)
    edge(-.273,-.022,-.018,0x312122)
    edge(-.26,-.192,.002,0x452726)
    edge(-.198,-.17,.003,0x995531)
    edge(-.163,-.083,-.026,0x21171b)
    edge(-.293,-.257,-.032,0xebb76b,1)
    const number=Math.round(2*r/.264)
    for(let j=1;j<number;j++){
      const u=j/number
      const p=regular(u,0,-.314,-.031),q=regular(u,.061,-.289),s=regular(u,.43,-.317)
      b.beam(p,q,.084,.105,0x36211a)
      b.beam(q,s,.079,.102,0x402720)
      b.box(p[0],p[1],p[2],.084,.085,.035,0x795540)
      if(j%3===1)b.glow(...regular(u,0,-.293,.038),.776,0xff9b32)
    }
    // Continuous lime fillet, weathered terracotta cap and inset side
    // mouldings. Maintain the tangent all the way through the raised tip.
    const hip=(t,h=0,offset=0)=>{
      const p=regular(1,1-t,h)
      return [p[0]+offset,p[1],p[2]-offset]
    }
    const base=(t,h)=>hip(t,h+.051)
    const strip=(d,k,z,w,col)=>{
      b.grid(steps,1,(t,v)=>hip(t,mix(d,k,v),mix(z,w,v)),(t,v)=>{
        const hue=.943+.067*sin(34.1*t)+.069*cos(45*t+r)
        return tint(col,hue*(.846+.196*v))
      })
    }
    for(const sign of [-1,1]){
      strip(-.061,.154,sign*.138,sign*.105,stone)
      strip(.154,.291,sign*.105,sign*.076,clay)
      sweep(b,t=>hip(t,.164,sign*.104),.022,patina,0,5,steps)
      sweep(b,t=>hip(t,.294,sign*.069),.021,russet,0,5,steps)
      for(let j=1;j<steps;j+=2)b.rod(hip(j/steps,.027,sign*.126),hip(j/steps,.273,sign*.082),.009,.009,0xd8ae7d,5)
    }
    b.grid(steps,2,(t,v)=>hip(t,.291+.023*sin(PI*v),.078*(v*2-1)),0x8e4a2f)
    b.quad(hip(1,-.052,.14),hip(1,-.052,-.14),hip(1,.15,-.108),hip(1,.15,.108),stone)
    b.quad(hip(1,.15,.108),hip(1,.15,-.108),hip(1,.3,-.075),hip(1,.3,.075),patina)
    const cable=t=>hip(t,.422+.248*t**7+.093*cos(t*TAU*1.98))
    sweep(b,cable,.0064,lead,0,4,32)
    for(let j=1;j<7;j++)b.rod(hip(j/7,.284),cable(j/7),.009,.006,metal,4)
    const tip=base(1,.187)
    b.at(...tip,PI/4,pavilion?.67:top?.729:.895,()=>roofTip(b,1))
    b.glow(tip[0],tip[1]-.46,tip[2],.771,0xff8b24)
  })
  if(top)spire(b,y+rise-.033,pavilion?.451:1)
}
