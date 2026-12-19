import {phone,device} from './device.js'
import {resolvePass} from './resolve.js'
import * as T from 'three'
import {facadeTexture} from './facades.js'
import {rng, PI,TAU,rand,cos,sin,max,min} from './geometry.js'

// A seamless, seeded noise atlas drives clouds, stone grain, and the river.
function noiseTexture(){
  const r=rng(1966),a=new Uint8Array(256*256*4)
  for(let i=0;i<a.length;i++)a[i]=r()*256
  const t=new T.DataTexture(a,256,256,T.RGBAFormat)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}

const common = `
uniform vec3 phase;
uniform float time;
uniform sampler2D noiseMap;
vec3 palette(vec3 a,vec3 b,vec3 c){return a*phase.x+b*phase.y+c*phase.z;}
float noise2(vec2 p){
  vec2 f=fract(p);
  return texture2D(noiseMap,(floor(p)+f*f*(3.-2.*f)+.5)/256.).x;
}
float fbm(vec2 p){
  return noise2(p)*.49+noise2(p*2.03+1.8)*.26+noise2(p*4.14+3.7)*.14+noise2(p*8.4)*.074+noise2(p*16.8)*.036;
}
vec3 mist(){
  return palette(vec3(.80,.907,.945),vec3(.792,.622,.661),vec3(.176,.249,.403));
}
float hash(vec2 p) {
  vec3 h = fract(vec3(p.xyx)*.1031);
  h += dot(h, h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}
uniform vec3 moonDir;
uniform mat4 districtVP;
uniform sampler2D districtDepth;
float streetSun(vec3 p) {
  vec3 q=(districtVP*vec4(p,1.)).xyz*.5+.5;
  if(any(greaterThan(abs(q.xy-.5),vec2(.498))))return 1.;
  float dim=float(textureSize(districtDepth,0).x);
  vec2 uv=q.xy*dim-.5;
  vec2 v=fract(uv),b=(floor(uv)+.5)/dim;
  float texel=1./dim;
  vec4 z=vec4(texture2D(districtDepth,b).r,texture2D(districtDepth,b+vec2(texel,0.)).r,
    texture2D(districtDepth,b+vec2(0.,texel)).r,texture2D(districtDepth,b+texel).r);
  vec4 l=step(vec4(q.z-.000312),z);
  return mix(mix(l.x,l.y,v.x),mix(l.z,l.w,v.x),v.y);
}
`
const skyFS = common+`
varying vec3 ray;
vec3 starlight(vec2 p){
  vec2 cell=floor(p);
  float seed=hash(cell+13.751);
  vec2 delta=fract(p)-.21-vec2(hash(cell+.64),hash(cell+.13))*.58;
  float pulse=.59+.325*sin(seed*97.+time*(1.32+seed))+.087*sin(time*3.77+cell.x);
  vec2 a=abs(delta)/(pulse*.69+.45);
  float core=exp(-dot(a,a)*1318.);
  float flare=exp(-a.x*169.-a.y*9.7)+exp(-a.y*167.-a.x*14.);
  float halo=exp(-length(a)*11.72);
  vec3 c=mix(vec3(.50,.76,1.),vec3(1.,.903,.595),hash(cell+4.1));
  return c*step(.832,seed)*(.89*core+.669*flare+.285*halo)*(.47+.56*pulse);
}
void main(){
  vec3 d=normalize(ray);
  float y=max(0.,d.y);
  float dist=length(d-moonDir);
  float glow=exp(-dist*2.45);
  vec3 horizon=palette(vec3(.817,.885,.954),vec3(1.,.635,.48),vec3(.217,.397,.677));
  vec3 low=palette(vec3(.499,.742,.93),vec3(.86,.53,.544),vec3(.122,.31,.622));
  vec3 high=palette(vec3(.182,.491,.834),vec3(.221,.305,.555),vec3(.063,.172,.435));
  vec3 zenith=palette(vec3(.082,.315,.62),vec3(.041,.106,.28),vec3(.007,.019,.066));
  vec3 col=mix(horizon,low,smoothstep(-.02,.18,y));
  col=mix(col,high,smoothstep(.03,.40,y));
  col=mix(col,zenith,smoothstep(.32,.85,y));
  col+=palette(vec3(.25,.18,.08),vec3(.41,.245,.07),vec3(.075,.129,.183))*glow;
  vec2 uv=d.xz/(y+.095)*vec2(2.7,3.2);
  uv.x+=time*.014;
  float field=fbm(uv);
  float cloud=smoothstep(.425,.735,field+fbm(uv*1.67)*.13-.085);
  float veil=smoothstep(.0,.09,y)*(1.-.61*smoothstep(.316,.677,y));
  vec3 fluffy=palette(vec3(1.),vec3(1.,.761,.669),vec3(.217,.30,.43));
  vec3 shade=palette(vec3(.764,.841,.882),vec3(.449,.381,.568),vec3(.079,.135,.245));
  vec3 tint=mix(fluffy,shade,smoothstep(.45,.78,field)*smoothstep(.01,.24,y));
  col=mix(col,tint,cloud*veil*.91);
  float stratus=fbm(d.xz*vec2(6.5,5.)+vec2(y*3.,y*55.)+time*.009);
  col+=smoothstep(.52,.77,stratus)*vec3(.21,.132,.083)*phase.y*(1.-smoothstep(.12,.4,y));
  vec2 cells=vec2(atan(d.x,d.z),asin(min(d.y,.99999)))*380.;
  vec2 fl=fract(cells)-.5;
  float seed=hash(floor(cells));
  float stars=step(.994,seed)*exp(-dot(fl,fl)*22.)*(.71+.29*sin(5.6*seed+time*1.3+seed*5600.));
  col+=stars*smoothstep(.08,.35,y)*(phase.z+.36*phase.y);
  vec3 lights=starlight(cells*.048)+.668*starlight(cells*.086+74.93);
  col+=lights*smoothstep(.11,.276,y)*(phase.z+.57*phase.y)*(1.-.53*cloud);
  vec3 light=palette(vec3(1.,.96,.78),vec3(1.,.83,.50),vec3(.59,.786,1.));
  col+=light*(.25*exp(-dist*12.)+.31*exp(-dist*33.));
  float disk=1.-smoothstep(.032,.0334,dist);
  vec3 moon=palette(vec3(1.,1.,.96),vec3(1.,.978,.824),vec3(.955,.976,1.));
  moon-=max(0.,fbm(d.xy*190.)-.44)*.23*vec3(.57,1.,1.36)*(1.-phase.x);
  col=mix(col,moon,disk);
  col+=(hash(gl_FragCoord.xy)-.5)/240.;
  gl_FragColor=vec4(col,1.);
}
`

const vertex = `
attribute vec3 color;
attribute float kind;
varying vec3 vColor,vW,vN;
varying float vKind;
uniform float time;
void main(){
  mat4 transform=modelMatrix;
  #ifdef USE_INSTANCING
    transform=modelMatrix*instanceMatrix;
  #endif
  vec4 world=transform*vec4(position,1.);
  if(kind==3.){
    world.x+=.084*sin(world.z*.65+time*.97+world.y*.4);
    world.z+=.048*sin(world.x*.7+time*1.12);
  }
  vColor=color; vKind=kind;
  #ifdef USE_INSTANCING_COLOR
    if(kind==13.)vColor*=instanceColor;
  #endif
  vW=world.xyz;
  vN=normalize(mat3(transform)*normal);
  gl_Position=projectionMatrix*viewMatrix*world;
}
`

const solidFS=common+`
varying vec3 vColor,vW,vN;
varying float vKind;
uniform mat4 shadowVP;
uniform sampler2D occlusion;
uniform float shadowStep;
uniform sampler2D atlas;
uniform vec3 key;
float shadow(vec3 n){
  vec3 at=(shadowVP*vec4(vW+n*.038,1.)).xyz*.5+.5;
  float outside=step(.498,max(abs(at.x-.5),abs(at.y-.5)));
  float bias=.00026+.00029*(1.-max(dot(n,key),0.));
  vec2 ts=vec2(shadowStep);
  vec2 st=at.xy/ts-.5, f=fract(st), base=(floor(st)+.5)*ts;
  vec4 depths=vec4(texture2D(occlusion,base).r,texture2D(occlusion,base+vec2(ts.x,0.)).r,
    texture2D(occlusion,base+vec2(0.,ts.y)).r,texture2D(occlusion,base+ts).r);
  vec4 l=step(vec4(at.z-bias),depths);
  float result=mix(mix(l.x,l.y,f.x),mix(l.z,l.w,f.x),f.y);
  if(outside>.5)result=streetSun(vW+n*.172);
  return result;
}
void main(){
  if(vW.y<-.045)discard;
  vec3 p=vW;
  vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);
  vec3 eye=normalize(cameraPosition-p);
  float dist=length(cameraPosition-p);
  if(vKind>19.5){
    float variant=floor(vKind-19.5);
    vec2 tile=vec2(mod(variant,4.),floor(variant/4.));
    vec2 st=vColor.xy;
    vec2 tex=(tile+clamp(fract(st),vec2(.001),vec2(.999)))*.25;
    vec4 surf=textureGrad(atlas,tex,dFdx(st)*.184,dFdy(st)*.184);
    float wall=max(0.,dot(n,key));
    float height=smoothstep(4.,33.,p.y);
    float ambient=(.779+.221*height)*(.687+.313*streetSun(p+n*.181));
    vec3 c=surf.rgb*vColor.b*ambient*palette(vec3(.712,.759,.841)+vec3(.514,.467,.382)*wall,vec3(.671,.568,.618)+wall*vec3(.519,.306,.139),vec3(.138,.197,.341)+wall*vec3(.146,.199,.284));
    float glass=step(.061,surf.a);
    float refl=fbm(vec2(dot(p.xz,vec2(.007,.015)),p.y*.033));
    c+=glass*refl*vec3(.048,.094,.157)*(.29+.71*phase.x);
    float room=smoothstep(.312,.82,surf.a);
    float evening=.81*phase.y+phase.z;
    c+=mix(vec3(.969,.679,.339),vec3(.694,.814,1.),smoothstep(.691,.892,surf.a))*room*evening;
    float depth=smoothstep(163.,437.,dist);
    c*=mix(vec3(1.012,.999,.95),vec3(.92,.938,.934),depth*phase.x);
    c=mix(c,(c-.487)*1.156+.49,phase.x*.87);
    float haze=clamp((1.-exp(-max(1.,dist-37.)*.000741))*(.72-.146*phase.z),.014,.553);
    gl_FragColor=vec4(mix(c,mist(),haze),1.);return;
  }
  if(vKind>5.5&&vKind<6.5){
    float ridge=vColor.r,top=vColor.g;
    vec3 far=palette(vec3(.044,.139,.188),vec3(.16,.174,.302),vec3(.009,.026,.083));
    vec2 duv=p.xz*.15+vec2(.042,.036)*p.y;
    float folds=fbm(duv+noise2(p.xz*.132)*.59);
    float slope=dot(n,key)*.144+(folds-.51)*.307;
    float treeLine=noise2(p.xz*1.39+p.y*.85);
    float atmosphere=(1.-smoothstep(.33,.99,top))*(.265+.36*fbm(p.xz*.052+vec2(.0,p.y*.14)));
    float crest=smoothstep(.975,1.,top);
    vec3 haze=palette(vec3(.744,.876,.929),vec3(.995,.717,.678),vec3(.223,.335,.538));
    vec3 land=mix(far,haze,clamp(.102+ridge*.581+slope*.69+.051*treeLine+atmosphere*.784,.0,.941));
    land+=vec3(1.,.79,.579)*crest*.069*(1.-phase.z)*max(.0,dot(n,key));
    gl_FragColor=vec4(land,1.);return;
  }
  if(vKind>6.5&&vKind<7.5){
    float side=step(abs(n.x),abs(n.z));
    vec2 uv=vec2(mix(p.z,p.x,side)*.511,p.y*.344);
    vec2 cell=fract(uv);
    float seed=hash(floor(uv)+floor(mix(p.x,p.z,side))*.01);
    float win=step(.206,cell.x)*step(.282,cell.y)*step(cell.y,.928)*(1.-step(.7,abs(n.y)));
    float lit=win*step(.728,seed)*(.98-phase.x*.94)*(.45+.67*hash(floor(uv)));
    vec3 city=vColor*palette(vec3(.83,.95,.979),vec3(.80,.656,.776),vec3(.226,.273,.401));
    city*=.82+max(dot(n,key),0.)*.38-.088*step(.85,fract(uv.x/4.))+.118*step(.91,cell.y);
    vec3 glass=palette(vec3(.212,.308,.426),vec3(.361,.28,.311),vec3(.051,.082,.123));
    city=mix(city,glass*(.64+seed*.93),win*.83);
    city+=mix(vec3(.887,.542,.245),vec3(.49,.675,.808),step(.968,seed))*lit;
    float haze=clamp(.008+max(0.,dist-27.)*.00102+(.105-phase.z*.087)*(1.-smoothstep(4.,31.,p.y)),.036,.783);
    float frame=smoothstep(.27,.31,cell.x)*(1.-smoothstep(.81,.86,cell.x));
    float reflection=.5+.5*sin(p.y*.128+sin(floor(uv.x)*4.3)*.96);
    float division=1.-smoothstep(.021,.046,abs(cell.x-.591));
    city*=1.-.181*win*division;
    city+=vec3(.062,.079,.118)*reflection*win*frame;
    city+=.064*vec3(.91,.66,.444)*phase.y*step(.967,cell.y);
    gl_FragColor=vec4(mix(city,mist(),haze),1.);return;
  }
  float upward=n.y*.5+.5;
  float lamps=phase.y+phase.z;
  vec3 ambient=palette(vec3(.579,.639,.700),vec3(.51,.494,.587),vec3(.25,.322,.498));
  ambient*=.69+.47*upward;
  vec3 light=palette(vec3(.64,.56,.423),vec3(.697,.427,.175),vec3(.20,.232,.334));
  float vis=shadow(n);
  float sun=max(0.,dot(key,n));
  float back=max(0.,dot(n,vec3(.713,.363,-.596)));
  vec3 shade=ambient+(sun*.85+.16)*light*vis;
  shade+=back*palette(vec3(.106,.154,.185),vec3(.372,.174,.117),vec3(.112,.168,.265));
  float edge=pow(max(0.,1.-abs(dot(n,eye))),3.);
  shade+=vec3(.136,.107,.087)*edge*(.3+upward);
  vec2 coord=p.xz+p.y*vec2(.593,1.153);
  vec3 grain=texture2D(noiseMap,coord*.058).rgb-.5;
  float mottling=1.+dot(grain,vec3(.084,.056,.053))+.091*(texture2D(noiseMap,coord*.010).r-.5);
  vec3 base=vColor;
  vec3 col=base*shade*mottling;
  if(vKind<.5&&base.r>base.b*1.43&&dist<70.){
    // Fine grain under the cinnabar lacquer on the lattice and posts.
    float side=mix(p.z,p.x,step(abs(n.x),abs(n.z)));
    vec2 st=mix(vec2(side,p.y),p.xz,step(.69,abs(n.y)));
    float wav=noise2(st*vec2(3.2,1.4));
    float fiber=noise2(vec2(st.x*89.+wav*3.,st.y*3.2));
    float patina=noise2(st*vec2(17.,.95));
    float gloss=pow(max(dot(normalize(key+eye),n),0.),36.);
    float local=1.-smoothstep(32.,70.,dist);
    col*=1.+local*(.201*(fiber-.5)+.18*(patina-.5)+.125*(wav-.5));
    col+=local*vec3(.111,.091,.069)*gloss*vis*(.47+patina);
  }
  if(vKind>7.5&&vKind<8.5){
    // Weathered limestone with eroded bedding planes, mineral streaks and a wet edge.
    vec2 uv=p.xz+vec2(.418,1.21)*p.y;
    float strata=fbm(uv*2.8);
    float speckle=fbm(uv*16.2);
    float age=fbm(p.xz*1.7+vec2(p.y*.35,p.y*3.1));
    float border=sin(18.*p.y+2.1*p.x-.45*p.z+age*4.3+strata*1.46);
    float fissure=smoothstep(.84,.986,border)*smoothstep(.347,.67,age);
    float pore=smoothstep(.647,.829,speckle);
    float lichen=smoothstep(.499,.645,age*.57+speckle*.32+strata*.34+n.y*.086-.136);
    vec3 stone=mix(base,vec3(.236,.356,.151),lichen);
    float dry=smoothstep(.031,.41,p.y+.136*strata);
    stone*=.623+.48*age+.288*strata-.41*fissure-.385*pore+.267*(speckle-.45);
    col=stone*shade*(.49+.51*dry);
    col+=vec3(.278,.24,.191)*smoothstep(.604,.77,strata)*speckle;
    col+=pow(max(dot(normalize(key+eye),n),0.),14.)*(.12+.331*(1.-dry));
  }
  if(vKind>8.5&&vKind<9.5){
    float vein=fbm(vec2(p.x*8.+p.z*13.,p.y*1.35));
    col*=.51+vein*.81+.18*noise2(p.zy*34.);
  }
  if(vKind>9.5&&vKind<10.5){
    // Cut stone, with hairline bedding veins, rain marks and mineral stains.
    vec2 st=mix(vec2(mix(p.z,p.x,step(abs(n.x),abs(n.z))),p.y),p.xz,step(.67,abs(n.y)));
    float aggregate=fbm(st*5.6);
    vec3 grit=texture2D(noiseMap,st*.307).rgb;
    float pits=smoothstep(.616,.794,grit.x)*smoothstep(.48,.73,aggregate);
    float specks=smoothstep(.718,.866,grit.y)*smoothstep(.413,.7,grit.z);
    float abrasion=noise2(st*vec2(8.651,27.218)+3.*aggregate);
    float runoff=fbm(vec2(7.3*(p.x+p.z),p.y*.72));
    float vein=abs(sin(3.4*p.x+2.9*p.z+19.*p.y+2.7*aggregate));
    float waterline=1.-smoothstep(.15,.74,p.y+.28*runoff);
    float age=(1.-smoothstep(1.,3.7,p.y))*smoothstep(.48,.75,runoff);
    col*=.83+.341*aggregate+.189*(runoff-.5)-.273*pits-.117*(1.-smoothstep(.015,.142,vein))*smoothstep(.43,.62,aggregate);
    col*=1.+.183*(grit.g-.5)+.176*(abrasion-.5)+.224*specks;
    col=mix(col,shade*vec3(.224,.263,.127),.631*age+.246*waterline);
    col+=shade*vec3(.088,.081,.069)*smoothstep(.564,.723,aggregate)*smoothstep(.41,.68,grit.z);
    col+=pow(max(dot(normalize(key+eye),n),0.),23.)*(.042+.14*waterline);
  }
  if(vKind>10.5&&vKind<11.5){
    vec2 uv=vec2(p.x+p.z,p.y);
    float grain=fbm(uv*vec2(7.,21.));
    float highlight=pow(max(dot(normalize(key+eye),n),0.),17.);
    col*=.793+.319*grain;
    col+=vec3(.24,.311,.35)*(.56*highlight+.25*edge)+vec3(.043,.053,.063)*upward;
  }
  if(vKind>11.5&&vKind<12.5){
    // Varied limestone courses at the exposed waterline of the quay.
    float horizontal=mix(p.z,p.x,step(abs(n.x),abs(n.z)));
    vec2 st=vec2(horizontal,p.y);
    float age=fbm(st*vec2(.87,2.12));
    float rust=fbm(st*vec2(6.4,.864));
    float chisel=texture2D(noiseMap,st*.247).y;
    float t=(p.y+.096)*3.033+.234*(age-.5)+.028*(chisel-.5);
    float course=floor(t);
    float u=horizontal*(1.112+.427*hash(vec2(course,3.)))+hash(vec2(course,.37))+.128*(rust-.5)+.028*(chisel-.5);
    vec2 f=fract(vec2(u,t)),gap=min(f,1.-f);
    float joint=min(gap.x*2.11,gap.y);
    float aa=clamp(max(fwidth(st.x),fwidth(st.y))*1.36,.004,.192);
    float line=1.-smoothstep(.003-aa,.053+aa,joint);
    float bevel=1.-smoothstep(.025-aa,.117+aa,joint);
    float rim=bevel*(1.-line)*mix(sign(.5-f.x)*.093,-sign(.5-f.y)*.23,step(gap.y,gap.x*2.11));
    float hue=hash(floor(vec2(u,t)));
    float calcium=smoothstep(.51,.714,age)*smoothstep(.413,.791,chisel);
    col*=mottling*(.741+.304*hue+.29*(age-.3)+.17*(chisel-.5)+.177*(rust-.5))*(1.-.524*line+rim);
    col*=mix(vec3(.912,.945,1.),vec3(1.067,1.031,.984),hue);
    col+=shade*vec3(.22,.199,.162)*calcium;
    float damp=1.-smoothstep(.225,.953,p.y+.64*(rust-.5));
    float moss=smoothstep(.497,.752,.614*age+.386*rust)*(1.-smoothstep(.401,2.443,p.y));
    col=mix(col,vec3(.134,.19,.057)*shade,.61*moss+.182*damp);
  }
  float tower=max(abs(p.x),abs(p.z));
  float y=p.y;
  float level=step(11.877,y)+step(16.627,y);
  float dy=y-(9.427+4.51*level);
  float radius=tower-(5.75-level*1.03);
  float warm=exp(-.49*radius*radius-.26*dy*dy)*step(3.7,y);
  float curve=-9.299+8.63*smoothstep(10.,54.,-p.x)+2.035*smoothstep(8.,28.,p.x)+.626*smoothstep(51.,63.,-p.x);
  float vault=smoothstep(8.,9.48,abs(p.x))*(1.-smoothstep(62.7,64.,-p.x))*(1.-smoothstep(25.,27.,p.x));
  float under=exp(-1.22*pow(max(0.,abs(p.z-curve)-2.28),2.)-.277*abs(y-2.47))*vault*(1.-smoothstep(3.91,4.37,y));
  under*=1.-.794*smoothstep(3.164,3.36,abs(p.z-curve));
  float dz=abs(abs(p.z-curve)-3.23);
  float sconces=exp(-1.86*dz*dz-.824*(p.y-4.22)*(p.y-4.22))*vault;
  float foot=exp(-.362*(tower-4.9)*(tower-4.9)-.435*abs(y-5.987));
  vec3 amber=vec3(1.,.501,.166);
  col+=lamps*(base+.19)*amber*(warm*(.57+.56*max(-n.y,0.))+under*1.616+foot*.54+sconces*.587);
  col*=.60+.40*smoothstep(-.4,1.05,y);
  if(vKind>.5&&vKind<1.5){
    col=mix(col*.35+vec3(.357,.324,.272)*shade,base*(1.05+.051*sin(p.y*1.3+time*1.4)),lamps);
  }else if(vKind>1.5&&vKind<2.5){
    col=mix(vec3(.124,.139,.161)+base*(.074*shade),base*(.877+.05*upward),lamps);
  }else if(vKind>2.5&&vKind<3.5){
    float dapple=fbm(p.xz*3.17+vec2(.73,1.19)*p.y);
    float leaves=texture2D(noiseMap,(p.xz+p.y*.777)*.081).r;
    col=mix(col,base*(ambient+.38*light),.21);
    col*=.612+.497*dapple+.248*leaves;
    col+=edge*.075*base;
  }else if(vKind>3.5&&vKind<4.5){
    float facing=pow(abs(dot(n,eye)),1.63);
    col=mix(col,base*(.65+.48*facing)+vec3(.14,.26,.11)*facing,lamps);
  }else if(vKind>4.5&&vKind<5.5){
    col=base;
  }
  float farD=max(length(p.xz)*.5,dist-21.);
  float fog=1.-exp(-pow(max(farD-14.,0.)*.00119,1.18));
  if(vKind>2.5&&vKind<3.5){
    float hill=smoothstep(157.,266.,length(p.xz));
    float green=fbm(p.xz*1.66+vec2(.13,1.71)*p.y);
    col=mix(col,col*vec3(.488,.781,.829)*(.591+.867*green),hill*phase.x);
    fog*=1.-.473*hill;
  }
  vec3 fogCol=mist()+vec3(.06,.072,.074)*phase.y*smoothstep(45.,152.,farD);
  fogCol*=1.-.128*smoothstep(233.,648.,farD);
  col=mix(col,fogCol,fog*.83);
  gl_FragColor=vec4(col,1.);
}
`
const waterFS=common+`
varying vec3 wp;
varying vec4 projected;
varying vec2 lens;
uniform sampler2D mirror,mirrorZ;
uniform mat4 lastVP;
uniform bool reproject;
uniform vec3 boat;
// A slow, steady camera move can share the previous reflection for one
// frame. The stored depth locates the reflected object along the new ray.
// Use the old projection only for that point, never for the water ripples.
vec2 reprojection(vec2 uv,vec2 ripple){
  // Bend the reflected ray before looking up depth. At low angles a ripple
  // can cross the silhouette of the tower and hit an entirely different wall.
  vec3 delta=vec3(2.*ripple*vec2(1.,-1.)*lens,0.)*mat3(viewMatrix);
  uv+=ripple;
  vec4 eye=lastVP*vec4(cameraPosition,1.);
  vec4 ray=lastVP*vec4((wp-cameraPosition)/projected.w+delta,0.);
  vec2 sampleAt=.5+vec2(.5,-.5)*ray.xy/max(.001,ray.w);
  for(int i=0;i<3;i++){
    float z=texture2D(mirrorZ,clamp(sampleAt,vec2(.001),vec2(.999))).r*2.-1.;
    float t=clamp((z*eye.w-eye.z)/max(.000001,ray.z-z*ray.w),projected.w,1940.);
    vec4 pt=eye+t*ray;
    sampleAt=.5+vec2(.5,-.5)*pt.xy/max(.001,pt.w);
  }
  return uv+clamp(sampleAt-uv,vec2(-.028),vec2(.028));
}
float wave(vec2 pos){
  vec2 t=vec2(time*.045,time*.34);
  float a=noise2(pos*vec2(.92,2.)+t);
  float b=noise2(pos*vec2(1.8,4.3)+1.72*t+vec2(24.,21.));
  float c=noise2(pos*vec2(3.8,9.1)-t.yx*.67);
  return a*.53+b*.31+c*.16;
}
void main(){
  vec3 view=cameraPosition-wp;
  float dist=length(view);
  view/=dist;
  vec2 p=wp.xz;
  float flow=-time*.62;
  // Unwrap the elbow of the river around the Cuiwei headland. The velocity
  // points from the weir to Fuyu Bridge and follows the downstream bend.
  vec2 river=p;
  if(p.y<9.){
    vec2 centre=vec2(43.,9.)-p;
    if(p.x<43.)river=vec2(43.-length(centre),9.-64.*atan(centre.y,centre.x));
    else river=vec2(34.+p.y,9.-100.530965-(p.x-43.));
  }
  vec2 q=river+vec2(.08*cos(river.y*.5+time),-flow*.47);
  float broad=noise2(q*vec2(.41,.69));
  float wh=wave(q+vec2(.2,broad*.32))-.5;
  float tiny=texture2D(noiseMap,(q*vec2(4.,13.)+vec2(0.,-flow*2.))*.00390625).r-.5;
  float detail=1.-smoothstep(24.,125.,dist);
  vec2 wake=p-boat.xz;
  wake=mat2(cos(boat.y),sin(boat.y),-sin(boat.y),cos(boat.y))*wake;
  float away=length(wake*vec2(.65,1.38));
  wh+=.168*sin(away*11.-time*3.6)*smoothstep(1.1,1.8,away)*exp(-max(away-1.5,0.)*.79);
  float trail=abs(wake.y)+wake.x*.213;
  wh+=.112*sin(trail*17.-time*1.31)*exp(-abs(trail-.47)*1.64)*smoothstep(.9,3.,-wake.x)*(1.-smoothstep(3.,9.,-wake.x));
  float h=wh+.23*tiny*detail;
  float strength=clamp(37./dist,.20,.858);
  vec2 uv=projected.xy/projected.w*vec2(.5,-.5)+.5;
  vec2 ripple=vec2((broad-.50)*.018+h*.016, h*.087+(broad-.5)*.015)*strength;
  vec2 st=clamp(reproject?reprojection(uv,ripple):uv+ripple,vec2(.002),vec2(.998));
  // A rippled patch can cover several texels of the reflected view. Sample
  // that footprint to keep small highlights stable as the camera moves.
  vec2 size=vec2(textureSize(mirror,0));
  vec2 stretch=fwidth(ripple)*size;
  float lod=clamp(.5*log2(max(1.,dot(stretch,stretch)))-.67,.0,2.8);
  vec2 spread=vec2(.00079,.0033*detail);
  vec3 ref=textureLod(mirror,st,lod).rgb*.592;
  ref+=textureLod(mirror,st+spread,lod).rgb*.204;
  ref+=textureLod(mirror,st-spread,lod).rgb*.204;
  vec3 deep=palette(vec3(.065,.294,.262),vec3(.057,.193,.267),vec3(.019,.087,.219));
  float sand=fbm(p*.162);
  float shallows=(1.-smoothstep(9.,36.,length((p-vec2(2.,-7.))*vec2(1.13,.876))))*smoothstep(.27,.729,sand);
  deep=mix(deep,vec3(.467,.415,.236)*(.739+fbm(p*1.816)*.461),shallows*phase.x);
  float fresnel=pow(1.-abs(view.y),2.);
  float glint=max(0.,ref.r-ref.b)*.6;
  vec3 col=mix(deep,ref*vec3(.943,.979,1.),clamp(.307+.613*fresnel+glint,.0,.966));
  // The daytime river has a jade tint. At steep angles the limestone bed
  // shows through, especially in the shoulder of the bend and below the weir.
  float tide=phase.x*smoothstep(.056,.43,abs(view.y));
  float bed=fbm(q*.309)*.69+.31*fbm(p*3.56);
  vec3 silt=mix(vec3(.071,.218,.211),vec3(.391,.361,.166),smoothstep(.314,.713,bed));
  float shoal=smoothstep(.36,.81,sand+.22*shallows);
  col=mix(col,col*vec3(.827,.739,.519)+vec3(.008,.061,.016),phase.x*.807);
  col=mix(col,silt,tide*(.297+.391*shoal));
  float caustic=smoothstep(.168,.365,wh+tiny*.11)*detail;
  col+=caustic*vec3(.16,.179,.188)*(.42+.58*fresnel);
  col+=vec3(.085,.12,.128)*(h+.04)*detail;
  float streak=length(view.xz+moonDir.xz);
  float shine=exp(-streak*streak*89.)*smoothstep(.065,.32,h)*.43;
  col+=shine*palette(vec3(.84,1.,1.),vec3(1.,.71,.34),vec3(.60,.84,1.));
  col+=max(vec3(0.),ref-vec3(.65,.55,.50))*.43;
  if(p.y>95.5&&p.y<104.9){
    float fromSill=103.6-p.y;
    float wake=exp(-.742*abs(fromSill-.59))*smoothstep(-.05,.793,fromSill);
    float eddy=fbm(vec2(p.x*1.37,p.y*2.73+time*1.118));
    float stream=pow(abs(sin((p.x+57.134)*.881+.163*fromSill)),3.);
    float froth=wake*(.31+.92*smoothstep(.39,.734,eddy))*(1.-.897*stream);
    col=mix(col,palette(vec3(.846,.914,.877),vec3(.891,.759,.694),vec3(.364,.496,.615)),clamp(froth,0.,.92));
  }
  float sun=streetSun(wp+vec3(.0,.1,.0));
  float band=.594*smoothstep(367.,997.,dist);
  col*=mix(vec3(.573,.638,.731),vec3(1.),1.-phase.x*(1.-sun));
  gl_FragColor=vec4(mix(col,mist()*.665,band),1.);
}
`

export function makeWorld(renderer){
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(40,1,.12,1940)
  const key=new T.Vector3(-.79,.93,.49).normalize()
  const phase=new T.Vector3(1,0,0),moon=new T.Vector3()
  const uni={phase:{value:phase},time:{value:0},noiseMap:{value:noiseTexture()},key:{value:key},boat:{value:moon},moonDir:{value:new T.Vector3()}}
  const dome=new T.Mesh(new T.SphereGeometry(1496,36,18),new T.ShaderMaterial({
    uniforms:uni,side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}`,
    fragmentShader:skyFS
  }))
  dome.name='云霞与月'; dome.frustumCulled=false;dome.renderOrder=4;scene.add(dome)
  const sunCam=new T.OrthographicCamera(-54,54,48,-48,1,224)
  sunCam.position.copy(key).multiplyScalar(100); sunCam.lookAt(0,0,0);sunCam.updateMatrixWorld()
  const size=device==='desktop'?3072:2048
  uni.shadowStep={value:1/size}
  const shadowMap=new T.WebGLRenderTarget(size,size,{depthTexture:new T.DepthTexture(size,size,T.UnsignedIntType)})
  uni.shadowVP={value:new T.Matrix4().multiplyMatrices(sunCam.projectionMatrix,sunCam.matrixWorldInverse)}
  uni.occlusion={value:shadowMap.depthTexture}
  uni.atlas={value:null}
  const farSun=new T.OrthographicCamera(-355,355,363,-363,1,1240)
  farSun.position.copy(key).multiplyScalar(616);farSun.lookAt(0,0,0);farSun.updateMatrixWorld()
  const farSize=phone?1536:3072
  const farMap=new T.WebGLRenderTarget(farSize,farSize,{depthTexture:new T.DepthTexture(farSize,farSize,T.UnsignedIntType)})
  uni.districtVP={value:new T.Matrix4().multiplyMatrices(farSun.projectionMatrix,farSun.matrixWorldInverse)}
  uni.districtDepth={value:farMap.depthTexture}
  function bake(staticMeshes){
    const temp=new T.Scene()
    temp.overrideMaterial=new T.MeshDepthMaterial({side:T.DoubleSide})
    staticMeshes.forEach(m=>temp.add(m))
    renderer.setRenderTarget(shadowMap);renderer.render(temp,sunCam)
    renderer.setRenderTarget(farMap);renderer.render(temp,farSun);renderer.setRenderTarget(null)
    staticMeshes.forEach(m=>scene.add(m));temp.overrideMaterial.dispose()
  }
  const solid=new T.ShaderMaterial({uniforms:uni,side:T.DoubleSide,vertexShader:vertex,fragmentShader:solidFS})
  const rt=new T.WebGLRenderTarget(1200,720,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,depthTexture:new T.DepthTexture(1200,720,T.UnsignedIntType)})
  const lastPos=new T.Vector3(),lastAim=new T.Quaternion(),lastSky=new T.Vector3()
  let lastTime=-1,lastLens=0,canReuse=false
  uni.mirror={value:rt.texture}
  uni.mirrorZ={value:rt.depthTexture}
  uni.lastVP={value:new T.Matrix4()}
  uni.reproject={value:false}
  const water=new T.Mesh(new T.PlaneGeometry(1610,1610),new T.ShaderMaterial({
    uniforms:uni,vertexShader:`varying vec3 wp;varying vec4 projected;varying vec2 lens;void main(){
      lens=1./vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
      vec4 point=modelMatrix*vec4(position,1.);
      wp=point.xyz; projected=projectionMatrix*viewMatrix*point;gl_Position=projected;
    }`,fragmentShader:waterFS
  }))
  water.rotation.x=-PI/2;water.name='南明河';water.renderOrder=2;scene.add(water)
  const reflected=new T.PerspectiveCamera(),target=new T.Vector3()
  // Keep opaque geometry and its resolved depth while the camera rests.
  // The scene is still drawn in 3D, with live water, sky, swallows and boat passes.
  const makeCache=samples=>new T.WebGLRenderTarget(1,1,{
    samples,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    minFilter:T.NearestFilter,magFilter:T.NearestFilter
  })
  const direct=makeCache(4),mirror=makeCache(0),live=makeCache(0)
  const present=resolvePass(renderer,camera)
  let baked=false
  const copy=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{rgba:{value:null},zMap:{value:null}},
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D rgba,zMap;varying vec2 st;
      void main(){float z=texture2D(zMap,st).r;
        if(z>=.99999994)discard;
        gl_FragDepth=z;gl_FragColor=texture2D(rgba,st);}`
  }))
  copy.renderOrder=-50;copy.frustumCulled=false;copy.visible=false;scene.add(copy)
  function pass(cam,output,cache,moving){
    if(moving){
      cam.layers.enable(1)
    }else{
      if(!baked){
        cam.layers.set(1);renderer.setRenderTarget(cache)
        renderer.render(scene,cam)
      }
      cam.layers.set(0)
      copy.material.uniforms.rgba.value=cache.texture
      copy.material.uniforms.zMap.value=cache.depthTexture
      copy.visible=true
    }
    renderer.setRenderTarget(output)
    renderer.render(scene,cam)
    copy.visible=false
    cam.layers.set(0)
  }
  function draw(t,refresh=true,moving=true,interactive=false){
    uni.time.value=t
    const shifted=camera.view?.enabled
    const reproject=!shifted&&interactive&&moving&&canReuse&&t>lastTime&&t-lastTime<.059
      &&camera.position.distanceToSquared(lastPos)<.098&&camera.quaternion.angleTo(lastAim)<.011
      &&Math.abs(camera.fov-lastLens)<.084&&lastSky.distanceToSquared(phase)<.000009
    uni.reproject.value=reproject
    canReuse=false
    if(!reproject&&(refresh||!baked)){
      reflected.position.copy(camera.position);reflected.position.y*=-1
      camera.getWorldDirection(target);target.y*=-1;target.add(reflected.position)
      reflected.lookAt(target);reflected.projectionMatrix.copy(camera.projectionMatrix)
      // The asymmetric frustum of the detail lens also mirrors vertically.
      if(shifted)reflected.projectionMatrix.elements[9]*=-1
      reflected.projectionMatrixInverse.copy(reflected.projectionMatrix).invert()
      water.visible=false
      pass(reflected,rt,mirror,moving)
      water.visible=true
      uni.lastVP.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      lastPos.copy(camera.position);lastAim.copy(camera.quaternion);lastSky.copy(phase)
      lastTime=t;lastLens=camera.fov;canReuse=!shifted&&moving&&interactive
    }
    const output=moving&&(!interactive||live.width*live.height<2940000)?direct:live
    pass(camera,output,direct,moving)
    present(output,phase)
    baked=!moving
  }
  function resize(w,h){
    camera.aspect=w/h;camera.updateProjectionMatrix()
    const k=min(1,max(0,(1.36-w/h)/.92))
    uni.moonDir.value.set(.10+.127*k,.206+.057*k,-.9734+.036*k).normalize()
    rt.setSize(max(360,min(phone?1408:2176,Math.round(w*.78))),max(300,min(phone?1152:1440,Math.round(h*.844))))
    direct.setSize(w,h);live.setSize(w,h);mirror.setSize(rt.width,rt.height);baked=false;canReuse=false
  }
  // Queue shader compilation while the CPU prepares the city. Match the
  // offscreen colour space and vertex attributes used in the real pass.
  const sample=new T.Mesh(new T.BufferGeometry(),solid)
  scene.add(sample)
  renderer.setRenderTarget(rt)
  renderer.compile(scene,camera)
  renderer.setRenderTarget(null)
  scene.remove(sample)
  sample.geometry.dispose()
  uni.atlas.value=facadeTexture()
  return {scene,camera,uni,phase,solid,bake,draw,resize}
}

// Additive billboards for the translucent penumbra of each lantern.
export function halos(data,uni){
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  g.setIndex([0,1,2,0,2,3])
  g.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(data.flatMap(p=>p.slice(0,4))),4))
  g.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(data.flatMap(p=>p.slice(4,7))),3))
  g.instanceCount=data.length
  const m=new T.ShaderMaterial({uniforms:uni,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute vec4 anchor;attribute vec3 tint;varying vec2 q;varying vec3 c;uniform vec3 phase; uniform float time;
      void main(){q=position.xy;vec4 pos=modelViewMatrix*vec4(anchor.xyz,1.);
      pos.xy+=q*anchor.w;pos.z+=anchor.w*.19;
      c=tint*(1.-phase.x*.976)*(.95+.054*sin(anchor.x*12.234+time*2.43));
      gl_Position=projectionMatrix*pos;}`,
    fragmentShader:`varying vec2 q;varying vec3 c;void main(){float d=length(q);
       gl_FragColor=vec4(c,(1.-smoothstep(.0,1.,d))*(.18*exp(-d*2.)+.46*exp(-9.*d)));}`})
  const obj=new T.Mesh(g,m);obj.frustumCulled=false;obj.renderOrder=5
  return obj
}
