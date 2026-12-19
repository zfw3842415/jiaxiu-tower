import * as T from 'three'
import {phone} from './device.js'
import {TAU,PI,sin,cos,abs,rng,mix,tint,min,max} from './geometry.js'
import {clearOfStreet} from './roads.js'
import {deck} from './layout.js'

// Boughs occupy bowed, fixed patches at the actual forks of each tree.
// They retain parallax in orbit, from above and in the mirrored camera.
const groups=new Map(),brush=rng(55317)
function patch(anchor,width,height,angle,tilt,index,gain,shade=0,roll=0,live=false){
  const [x,y,z]=anchor,cell=live?224:94
  const id=(Math.floor(x/cell)*4096+Math.floor(z/cell))*2+(live?1:0)
  let group=groups.get(id)
  if(!group){
    group={anchors:[],span:[],style:[],bounds:new T.Box3(),live}
    groups.set(id,group)
  }
  const seed=brush()
  group.anchors.push(x,y,z,index)
  group.span.push(width,height,angle,tilt)
  group.style.push(gain,shade,roll,seed)
  const r=width*.68
  group.bounds.min.min(new T.Vector3(x-r,y-height*.92,z-r))
  group.bounds.max.max(new T.Vector3(x+r,y+height*.93,z+r))
}

export function shrub(b,x,y,z,w,h,light){
  const a=brush(0,TAU),u=b.base[5]
  const index=brush()>.61?3:1
  const p=b.xyz(x,y,z)
  for(let j=0;j<3;j++)
    patch(p,w*u*2.946,h*u*2.686,a+j*2.09,.28+j*.359,index,light,-.17,brush(-.212,.213))
}

function tresses(b,at,size,angle,reach=1,ivy=false){
  const r=brush
  const [x,y,z]=at
  const strands=ivy?3:phone?2:3
  for(let i=0;i<strands;i++){
    const a=angle+r(-1.31,1.31),depth=r(.033,.391)*size
    const origin=[x+depth*sin(a),y+r(-.096,.189)*size,z+depth*cos(a)]
    const [px,py,pz]=b.xyz(...origin)
    const cap=ivy?.232:clearOfStreet(px,pz,1.346*b.base[5])?.944:deck+2.941
    const h=min(reach*size*r(.751,1.407)*b.base[5],py-cap)
    if(h<.351)continue
    const L=h*.989,W=ivy?r(.15,.41)*size:r(.267,.534)*L
    const dense=ivy?false:i===0&&r()<.66
    patch([px,py-L*.494,pz],W,L,(i===0?angle:a)+r(-.372,.372),r(-.209,.058),
      dense?4:5,ivy?r(.617,.798):r(.686,.988),ivy?-.473:.036,r(-.139,.139),!ivy&&i===1&&abs(px)<86&&abs(pz)<102)
    if(ivy&&i===0){
      for(let j=0;j<h*7;j++){
        const v=r(0,.956)
        const w=r(.159,.59)*(.923-v*.57)
        patch([px+r(-.129,.139),py-v*h,pz+.088],w,w*r(.903,1.41),angle+r(-.811,.826),.159,1,r(.628,1.018),-.522,r(-.72,.72))
      }
    }
  }
}

export function wallVines(b){
  const r=rng(2338)
  // Water-facing lip and exposed side returns of the projecting bed.
  for(const d of [-1,1]){
    for(let i=0;i<(d<0?20:12);i++){
      const x=d*r(.06,7.389),z=13.731-abs(x)*.469
      const h=r(.335,.693)+1.37*(.494+.451*cos(x*1.263)+.211*sin(x*3.16))
      const a=d*.47
      tresses(b,[x,3.533,z],1.01,a,h,true)
      shrub(b,x,3.529,z-.125,.381,.397,.647)
    }
    for(let i=0;i<10;i++){
      const z=r(6.79,10.208)
      tresses(b,[d*7.548,3.531,z],.854,d*PI/2,r(1.16,3.557),true)
      shrub(b,d*7.378,3.542,z,r(.25,.483),.391,.692)
    }
    for(let i=0;i<9;i++){
      const x=d*r(.214,6.91)
      tresses(b,[x,5.654,7.232],.517,.31,r(.54,2.252),true)
      shrub(b,x,5.562,7.18,.142,.162,.725)
    }
  }
}

function fork(b,points,w1,w2,c,sides){
  for(let j=1;j<points.length;j++){
    const r1=mix(w1,w2,(j-1)/(points.length-1)),r2=mix(w1,w2,j/(points.length-1))
    b.rod(points[j-1],points[j],r1,r2,c,sides,9)
    if(j===points.length-1)continue
    const k=points[j]
    if(sides>=8)b.ball(...k,r2,r2,r2,c,7,4,9)
  }
}

export function tree(b,x,z,s,y=deck,willow=false,red=false){
  const [X,,Z]=b.xyz(x,y,z),tpl=Math.round(6371*X+91241*Z+1333*s)
  const r=rng(tpl)
  const dist=Math.hypot(X,Z),far=dist>178,near=dist<79
  const wood=tint(willow?0x4c4439:0x42362c,r(.795,1.115))
  const fortune=r(),type=willow?2:fortune<.251?0:fortune<.632?1:fortune<.801?2:3
  const avenue=X<100&&Z< -41&&Z> -111
  const tone=red?1.54:willow?.057:type===1?r(-.186,-.031):r(-.099,.167)+(avenue?.064:0)
  const vigour=r(.939,1.198),spread=r(.877,1.176)*(willow?1.121:avenue?1.253:1.168)
  const lean=r(-.493,.451),angle=r(0,TAU),S=b.base[5]*s
  const turns=Math.atan2(b.base[4],b.base[3])+angle
  const height=r(4.275,5.283)+(willow?-.224:0)
  b.at(x,y,z,angle,s,()=>{
    const trunk=[[0,-.19,0],[lean*.17,.593,.028],[lean*.23,1.296,.013],[lean*.39,1.88,.134],
      [lean*.95,2.677,.04],[lean*1.42,3.644,.169],[lean*2,height-.28,.364]]
    fork(b,trunk,.222,.043,wood,near?9:6)
    if(near)for(let j=0;j<6;j++){
      const a=j*TAU/6
      fork(b,[[lean*.1,.541,0],[cos(a)*.311,.071,sin(a)*.311],[cos(a)*.719,-.071,sin(a)*.714]],.088,.022,wood,5)
    }
    const k=far?6:10
    for(let j=0;j<k;j++){
      const a=j*2.39996+r(-.292,.216),t=j/k,rad=spread*r(1.489,2.508)*(1-.488*t*t)
      const h=height-1.612+2.279*t+r(-.447,.46)
      const root=trunk[j<2?3:j<6?4:5]
      const side=lean*.87,sway=r(-.552,.563)
      const px=side+sin(a)*rad,pz=cos(a)*rad
      const halfway=[side+sin(a+sway)*rad*.48,mix(root[1],h,.47)+r(-.36,.11),cos(a+sway)*rad*.527]
      const elbow=[mix(halfway[0],px,.64),h-.357,mix(halfway[2],pz,.598)]
      const q=[px,h,pz]
      fork(b,[root,halfway,elbow,q],.107*(1-t*.518),.017,wood,near?7:5)
      const count=far?1:near?3:2
      for(let i=0;i<count;i++){
        const az=a+(i===0?0:(i===1?-1:1)*r(.562,1.759))
        const d=i?r(.57,.943):r(0,.38)
        const cx=px+sin(az)*d,cy=h+r(.01,.769),cz=pz+cos(az)*d
        if(!far){
          fork(b,[i===1?halfway:elbow,[(px+cx)*.49,h-.054,(cz+pz)*.49],[cx,cy,cz]],.036,.009,wood,5)
        }
        const w=r(2.18,3.24)*(i===0?1.101:.867)*(far?1.343:1)
        const H=w*r(.667,1.041)
        const p=b.xyz(cx,cy,cz)
        const light=vigour*(.61+.358*t+.144*sin(az+turns-1.04))*r(.852,1.147)
        const index=willow&&i===1?0:type
        patch(p,w*S,H*S,turns+az+r(-.504,.49),r(.171,.823),index,light,tone,r(-.461,.411))
        if(i===0){
          patch(p,w*S*.983,H*S*.96,turns+az+1.469,r(.997,1.638),index,light*1.158,tone,r(-.46,.46))
          if(!far)patch(b.xyz(cx*.781,cy-.23,cz*.781),w*S*1.103,H*S,turns+az+2.046,r(-.561,.26),type,light*.72,tone,r(-.365,.365))
        }
        if(willow&&(i===0||i===1&&j%2===0)){
          tresses(b,[cx+sin(a)*.61,cy+.33,cz+cos(a)*.61],1,turns+az,r(2.422,4.541))
        }
      }
    }
    for(let j=0;j<(far?5:9);j++){
      const a=j*2.3999
      patch(b.xyz(lean+r(.1,1.11)*sin(a),height+r(-.259,.862),r(.087,1.355)*cos(a)),
        3.413*S,2.674*S,a+turns,r(.16,1.49),type,r(.93,1.201)*vigour,tone,r(-.48,.48))
    }
  })
}


const vertexShader=`
  attribute vec4 anchor,span,style;
  varying vec2 st;
  varying vec4 tint;
  uniform float time,blueHour;
  uniform sampler2D districtDepth;
  uniform bool districtReady;
  uniform mat4 districtVP;
  uniform vec3 key;
  varying vec3 lighting;
  void main(){
    float a=span.z,t=span.w,f=style.z;
    vec3 right=vec3(cos(a),0.,-sin(a)),outward=vec3(sin(a),0.,cos(a));
    vec3 up=vec3(0.,1.,0.);
    vec3 flank=up*cos(t)-outward*sin(t);
    vec3 normal=up*sin(t)+outward*cos(t);
    vec2 q=uv-.5;
    vec2 r=mat2(cos(f),sin(f),-sin(f),cos(f))*(q*span.xy);
    float arc=.144-.542*dot(q,q);
    vec3 p=anchor.xyz+r.x*right+r.y*flank+normal*arc*min(span.x,span.y);
    if(anchor.w>=4.){
      p+=outward*span.x*(.319*sin(uv.y*3.14159)-.079);
      #ifdef BREEZE
        float gust=time*1.73+style.w*8.+dot(p.xz,vec2(.39,.18));
        p.xz+=vec2(.091*sin(gust+.517*uv.y),.046*sin(gust*.69-uv.y))*pow(1.-uv.y,1.9)*span.y*.52;
      #endif
    }
    st=vec2(style.w>.5?uv.x:1.-uv.x,uv.y);
    tint=vec4(style.xy,anchor.w,style.w);
    #ifndef CAST
      vec3 sc=(districtVP*vec4(p,1.)).xyz*.5+.5;
      float light=districtReady?1.:.732;
      if(districtReady&&all(lessThan(abs(sc.xy-.5),vec2(.498)))){
        light=step(sc.z-.000683,texture2D(districtDepth,sc.xy).r);
      }
      vec3 eye=cameraPosition-p;
      float d=length(eye);
      float side=dot(normalize(normal+right*q.x+flank*q.y),key);
      float rim=smoothstep(.54,1.,-dot(eye/d,key));
      float haze=.363*smoothstep(89.,678.,d)+.063*smoothstep(78.,213.,d);
      lighting=vec3(light*(.81+.223*abs(side)),rim,haze+blueHour*.153*smoothstep(66.,194.,d));
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`
const fragmentShader=`
  varying vec2 st;
  varying vec4 tint;
  varying vec3 lighting;
  uniform vec3 phase;
  uniform sampler2D boughs,willow;
  void main(){
    float id=tint.z;
    vec2 q=vec2(st.x,1.-st.y);
    vec2 cell=vec2(mod(id,2.),floor(id*.5));
    bool hangs=id>3.5;
    vec4 sprig=hangs?texture2D(willow,vec2((cell.x+q.x)*.5,q.y),-.24)
                    :texture2D(boughs,(cell+q)*.5,-.231);
    vec2 edge=min(st,1.-st);
    float mask=sprig.a*smoothstep(.001,.035,min(edge.x,edge.y));
    #ifdef CAST
      if(mask<.426)discard;
      gl_FragColor=vec4(1.);
    #else
      if(mask<.335)discard;
      float luma=dot(sprig.rgb,vec3(.27,.61,.12));
      float exposure=.899+st.y*.314;
      vec3 leaf=mix(sprig.rgb,vec3(luma),hangs?.316:.175);
      leaf*=vec3(.969,1.,1.054)+clamp(tint.y,-.3,.32)*vec3(.852,.14,-1.142);
      if(tint.y>1.)leaf=luma*vec3(1.59,.716,.272);
      if(tint.y<-.45)leaf*=vec3(.75,.97,1.01);
      float sun=lighting.x;
      vec3 day=mix(vec3(.641,.737,.853),vec3(1.117,1.083,.878),sun);
      vec3 brightness=phase.x*day+phase.y*vec3(.827,.626,.606)+phase.z*vec3(.196,.274,.46);
      vec3 c=(leaf+vec3(.038,.066,.039)*(1.-luma))*brightness*tint.x*exposure;
      c+=lighting.y*sun*leaf*(phase.x*vec3(.241,.174,.037)+phase.y*vec3(.42,.124,.017));
      c*=1.-.167*smoothstep(.348,.837,luma)*phase.x;
      c+=vec3(.017,.024,.032)*phase.x*(1.-luma);
      vec3 mist=phase.x*vec3(.747,.851,.928)+phase.y*vec3(.796,.592,.597)+phase.z*vec3(.141,.227,.34);
      gl_FragColor=vec4(mix(c,mist,lighting.z),1.);
    #endif
  }
`

export function foliage(world){
  const params={uniforms:world.uni,side:T.DoubleSide,vertexShader,fragmentShader}
  const still=new T.ShaderMaterial(params)
  const moving=new T.ShaderMaterial({...params,defines:{BREEZE:1}})
  const depth=new T.ShaderMaterial({...params,defines:{CAST:1},colorWrite:false})
  const shadows=[]
  for(const {anchors,span,style,bounds,live} of groups.values()){
    const g=new T.InstancedBufferGeometry()
    const segments=live||!phone?3:2
    g.copy(new T.PlaneGeometry(1,1,segments,segments))
    const vec=(name,list)=>g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(list),4))
    vec('anchor',anchors);vec('span',span);vec('style',style)
    g.instanceCount=anchors.length/4
    g.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
    const mesh=new T.Mesh(g,live?moving:still)
    mesh.name=live?'柳丝':'枝叶'
    if(!live)mesh.layers.set(1)
    world.scene.add(mesh)
    shadows.push(new T.Mesh(g,depth))
  }
  groups.clear()
  return shadows
}
