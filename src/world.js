import {phone,device} from './device.js'
import {finishGLSL} from './finish.js'
import {airGLSL,apartmentGLSL} from './apartments.js'
import {splitFinishes} from './geometry.js'
import {carvedGLSL} from './ornaments.js'
import {skylightGLSL} from './skylight.js'
import {surfaces} from './surfaces.js'
import {resolvePass} from './resolve.js'
import {plaza} from './plaza.js'
import * as T from 'three'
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
uniform float blueHour;
uniform float quality;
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
  return mix(palette(vec3(.80,.907,.945),vec3(.792,.622,.661),vec3(.176,.249,.403)),vec3(.698,.792,.908),blueHour);
}
float hash(vec2 p) {
  vec3 h = fract(vec3(p.xyx)*.1031);
  h += dot(h, h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}
uniform vec3 moonDir,key;
uniform mat4 districtVP;
uniform sampler2D districtDepth;
uniform bool districtReady;
float streetSun(vec3 p) {
  if(!districtReady)return .837;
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
uniform sampler2D clouds,summer;
uniform float cloudMix,summerWeight;
// Use angular coordinates so the overhead clouds stay compact at wide
// apertures. Blend the two ends of the panorama in a narrow overlap.
vec3 summerSky(vec3 d){
  float a=atan(d.x,-d.z+.000001)+time*.00164;
  float az=a/3.14159265+.292+.026*sin(a);
  float latitude=asin(clamp(d.y,.0,1.));
  float height=latitude*(1.025+.049*sin(a-.81)+.168*latitude);
  float u=fract(az);
  vec2 uv=vec2(.933*u,1.-height);
  vec2 du=dFdx(uv),dv=dFdy(uv);
  du.x-=round(du.x/.933)*.933;
  dv.x-=round(dv.x/.933)*.933;
  vec3 c=textureGrad(summer,uv,du,dv).rgb;
  if(u<.072)c=mix(textureGrad(summer,uv+vec2(.933,0.),du,dv).rgb,c,smoothstep(.0,.0718,u));
  return mix(c,vec3(.086,.349,.689),smoothstep(.77,1.362,latitude));
}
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
  vec3 sunDir=normalize(mix(moonDir,key,phase.x));
  float dist=length(d-sunDir);
  float glow=exp(-dist*2.45);
  vec3 horizon=palette(vec3(.817,.885,.954),vec3(1.,.635,.48),vec3(.217,.397,.677));
  vec3 low=palette(vec3(.597,.752,.878),vec3(.86,.53,.544),vec3(.122,.31,.622));
  vec3 high=palette(vec3(.182,.491,.834),vec3(.221,.305,.555),vec3(.063,.172,.435));
  vec3 zenith=palette(vec3(.082,.315,.62),vec3(.041,.106,.28),vec3(.007,.019,.066));
  vec3 col=mix(horizon,low,smoothstep(-.02,.18,y));
  col=mix(col,high,smoothstep(.03,.40,y));
  col=mix(col,zenith,smoothstep(.32,.85,y));
  col+=palette(vec3(.25,.18,.08),vec3(.41,.245,.07),vec3(.075,.129,.183))*glow;
  // Two wind layers: thin high streaks behind a lower bank of cumulus.
  // Sample the approaching sun-facing side to distinguish a rim from a
  // shaded core, without marching a volume over the entire background.
  vec2 wind=vec2(.014,-.003)*time;
  vec2 uv=d.xz/(y+.095)*vec2(2.7,3.2)+wind;
  vec2 upper=d.xz/(y+.165)*vec2(3.87,9.6)+wind*1.83;
  float cirrus=fbm(upper+1.18*noise2(uv*.64));
  float veil=smoothstep(.012,.103,y)*(1.-.67*smoothstep(.316,.707,y));
  float haze=smoothstep(.495,.76,cirrus)*veil;
  col=mix(col,palette(vec3(.97,.98,1.),vec3(1.,.76,.616),vec3(.18,.31,.48)),haze*.34);
  vec2 tuft=uv+.235*(vec2(noise2(uv*1.82),noise2(uv*2.14+17.))-.5);
  float field=fbm(tuft);
  float cloud=smoothstep(.438,.711,field+(cirrus-.51)*.105);
  float sunward=field;
  if(quality>=1.){
    vec2 displaced=tuft+sunDir.xz*.155;
    sunward=noise2(displaced)*.54+noise2(displaced*2.03+1.8)*.31+noise2(displaced*4.14+3.7)*.15;
  }
  vec3 fluffy=palette(vec3(1.),vec3(1.,.761,.669),vec3(.217,.30,.43));
  vec3 shade=palette(vec3(.764,.841,.882),vec3(.449,.381,.568),vec3(.079,.135,.245));
  float core=smoothstep(.415,.741,sunward*.66+field*.34)*smoothstep(.015,.208,y);
  vec3 tint=mix(fluffy,shade,core);
  float rim=clamp(.4+3.3*(field-sunward),0.,1.)*(1.-core*.87);
  tint+=palette(vec3(.14,.112,.073),vec3(.49,.218,.086),vec3(.178,.248,.344))*rim*glow;
  float cover=cloud*veil;
  if(cloudMix>0.&&quality>0.){
    // Cylindrical azimuth and elevation. Explicit derivatives keep the
    // panorama join sharp when the lens straddles the antimeridian.
    vec2 skyUV=vec2(.5+atan(d.x,-d.z)/6.2831853+time*.00047,asin(clamp(y,0.,1.))/.91);
    vec2 dx=dFdx(skyUV),dy=dFdy(skyUV);
    dx.x-=round(dx.x);dy.x-=round(dy.x);
    vec3 field=textureGrad(clouds,skyUV,dx,dy).rgb;
    float fade=smoothstep(.035,.125,y)*(1.-smoothstep(.73,.90,skyUV.y))*cloudMix;
    vec2 scattering=clamp(field.gb/max(.035,field.r),0.,1.);
    float lit=smoothstep(.13,.976,.68*scattering.x+.54*scattering.y);
    vec3 cloudLight=mix(shade*vec3(.901,.93,.969),fluffy,lit)+scattering.x*glow*vec3(.165,.106,.056);
    tint=mix(tint,cloudLight,fade);
    cover=mix(cover,field.r*.938+.045*cover,fade);
  }
  col=mix(col,tint,cover*.947);
  vec3 cumulus=vec3(0.);
  if(summerWeight>.001&&quality>.5){
    cumulus=summerSky(d);
    float zen=smoothstep(.003,.162,y);
    vec3 air=mix(horizon,cumulus,zen);
    air+=vec3(.221,.186,.129)*glow;
    float scatter=.847+.085*smoothstep(.235,.634,y);
    col=mix(col,air,summerWeight*scatter*phase.x*(1.-blueHour));
  }
  if(phase.y+phase.z>.001){
    float stratus=fbm(d.xz*vec2(6.5,5.)+vec2(y*3.,y*55.)+time*.009);
    col+=smoothstep(.52,.77,stratus)*vec3(.21,.132,.083)*phase.y*(1.-smoothstep(.12,.4,y));
    vec2 cells=vec2(atan(d.x,d.z),asin(clamp(d.y,-.99999,.99999)))*380.;
    vec2 fl=fract(cells)-.5;
    float seed=hash(floor(cells));
    float stars=step(.994,seed)*exp(-dot(fl,fl)*22.)*(.71+.29*sin(5.6*seed+time*1.3+seed*5600.));
    vec3 lights=starlight(cells*.048)+.668*starlight(cells*.086+74.93);
    float visible=(1.-.83*cover-.13*haze)*smoothstep(.048,.23,dist);
    col+=stars*smoothstep(.08,.35,y)*(phase.z+.36*phase.y)*visible;
    col+=lights*smoothstep(.11,.276,y)*(phase.z+.57*phase.y)*visible;
  }
  vec3 light=palette(vec3(1.,.96,.78),vec3(1.,.83,.50),vec3(.59,.786,1.));
  float corona=.165*exp(-dist*7.)+.28*exp(-dist*27.)+.144*exp(-abs(dist-.032)*88.);
  col+=light*corona*(1.-.47*cover);
  float aa=clamp(fwidth(dist),.00065,.004);
  float radius=.024-.014*phase.x;
  float disk=1.-smoothstep(radius-aa,radius+aa,dist);
  vec3 moon=palette(vec3(1.,1.,.96),vec3(1.,.978,.824),vec3(.955,.976,1.));
  if(phase.x<.999)moon-=max(0.,fbm(d.xy*190.)-.44)*.23*vec3(.57,1.,1.36)*(1.-phase.x);
  col=mix(col,moon,disk*(1.-cover*.25));
  // At civil twilight the light is still diffuse, with a bright bank of
  // cloud below the blue overcast and no visible stars above the roofs.
  if(blueHour>.0001){
    vec3 blue=mix(vec3(.912,.942,.997),vec3(.388,.585,.797),smoothstep(.016,.228,y));
    blue=mix(blue,vec3(.153,.319,.577),smoothstep(.228,.971,y));
    float gap=smoothstep(.072,.193,y+.148*(field-.493));
    float layer=fbm(d.xz*4.41+vec2(y*6.8,y*18.4)+time*.009);
    float bank=(1.-gap)*smoothstep(.246,.536,layer);
    float sheen=.64*cover+.127*haze+.229*(layer-.41);
    vec3 vapor=mix(vec3(.961,.968,.992),vec3(.394,.575,.801),smoothstep(.061,.268,y+.061*(layer-.5)));
    blue=mix(blue,vapor,clamp(sheen+.41*bank,0.,1.));
    blue+=vec3(.051,.042,.035)*(layer+bank-.56);
    float cloud=smoothstep(.416,.884,cumulus.r);
    float basin=1.-smoothstep(.067,.244,y+.056*(field-.52));
    blue=mix(blue,vec3(.926,.95,.993),cloud*basin*summerWeight*.876);
    col=mix(col,blue,blueHour);
  }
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
  vec3 pos=position;
  #ifdef USE_INSTANCING_COLOR
    // Mix hatchbacks into the traffic without an extra car draw call.
    if(gl_InstanceID%5==1||gl_InstanceID%5==3){
      float lift=smoothstep(.93,1.39,pos.y);
      pos.x-=.46*lift*smoothstep(.16,.93,-pos.x);
      pos.y+=lift*.128;
    }
  #endif
  vec4 world=transform*vec4(pos,1.);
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

// Cars are the only instanced solids. Compiling the entire architectural
// material a second time for them can stall a cold mobile GL context.
const enamelFS=common+`
varying vec3 vColor,vW,vN;
varying float vKind;
void main(){
  vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);
  vec3 eye=normalize(cameraPosition-vW);
  vec3 ray=reflect(-eye,n);
  float vis=streetSun(vW+n*.163);
  float day=phase.x;
  vec3 light=palette(vec3(.506,.567,.642),vec3(.471,.402,.512),vec3(.16,.218,.339));
  vec3 sun=palette(vec3(.713,.639,.514),vec3(.91,.469,.154),vec3(.14,.208,.316));
  light=light*(.943+.256*n.y)+sun*vis*(.16+.884*max(0.,dot(n,key)));
  float rim=pow(1.-min(1.,abs(dot(n,eye))),3.);
  vec3 col=light*vColor;
  if(vKind>12.5){
    float spec=pow(max(0.,dot(ray,key)),48.);
    vec2 scene=ray.xz*4.94+vW.xz*.104;
    float roofLine=noise2(scene);
    float sky=smoothstep(-.06,.38,ray.y-roofLine*.521);
    float trees=noise2(scene*7.6+ray.y*3.4);
    vec3 gleam=mix(vec3(.177,.209,.219)*(.6*trees+.731*roofLine),
                   mist()*vec3(.665,.744,.885)*(.76+.28*trees),sky);
    if(vKind>16.5)col=mix(col,gleam,(.392+.518*rim)*(.52+.48*day));
    else col+=gleam*(.092+.254*rim);
    col+=sun*vis*spec*.69;
  }else if(vKind>.5)col=mix(col,vColor*1.37,1.-day);
  float air=1.-exp(-max(0.,distance(cameraPosition,vW)-37.)*.00096);
  gl_FragColor=vec4(mix(col,mist(),air),1.);
}
`

const surfaceHeader=common+`
varying vec3 vColor,vW,vN;
varying float vKind;
uniform mat4 shadowVP;
uniform sampler2D occlusion;
uniform float shadowStep;
uniform sampler2D atlas;
${finishGLSL}
${airGLSL}
${skylightGLSL}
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
`
const surfaceMain=`
void main(){
  if(vW.y<-.045)discard;
  vec3 p=vW;
  vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);
  vec3 eye=normalize(cameraPosition-p);
  float dist=length(cameraPosition-p);
`
// Split the two long paths so drivers can compile them concurrently.
const frontageFS=surfaceHeader+apartmentGLSL+carvedGLSL+surfaceMain+`
  if(vKind>127.5){
    vec2 st=vec2(p.x+p.z,p.y);
    vec3 grain=texture2D(noiseMap,st*vec2(.381,.483)).rgb;
    float patchiness=fbm(st*vec2(9.63,7.8));
    float glancing=pow(1.-min(1.,abs(dot(n,eye))),2.47);
    vec3 c;
    if(vKind>128.5){
      float leaf=.718+.286*patchiness+.217*grain.r;
      vec3 crinkle=normalize(n+(grain-.5)*.285);
      vec3 ray=reflect(-eye,crinkle);
      float gloss=pow(max(0.,dot(crinkle,normalize(eye+key))),26.);
      float sky=smoothstep(-.09,.46,ray.y);
      float face=.42+.395*max(abs(n.x),abs(n.z))+.173*max(0.,dot(n,key));
      c=vColor*leaf*(face+.146*sky);
      c+=vec3(.95,.865,.611)*(.417*gloss+.113*glancing+.053*sky);
      c+=vec3(.143,.062,.011)*(1.-phase.x);
    }else{
      bool cobalt=vColor.b>.342;
      c=vColor*(.894+.117*patchiness+.073*grain.g);
      c+=vec3(.046,.074,.115)*glancing;
      c+=phase.x*(cobalt?vec3(.016,.053,.082):vec3(.044,.075,.137))*smoothstep(.113,.49,reflect(-eye,n).y);
    }
    gl_FragColor=vec4(airlight(c,dist,p.y),1.);return;
  }
  if(vKind>109.5){
    gl_FragColor=vec4(streetWindow(p,n,eye,dist),1.);return;
  }
  if(vKind>99.5){
    gl_FragColor=vec4(ornament(p,eye,n,dist,shadow(n)),1.);return;
  }
  if(vKind>39.5){
    gl_FragColor=vec4(apartment(p,n,eye,dist),1.);return;
  }
  {
    float variant=floor(vKind-19.5);
    vec2 tile=vec2(mod(variant,4.),floor(variant/4.));
    vec2 st=vColor.xy;
    vec2 tex=(tile+clamp(fract(st),vec2(.001),vec2(.999)))*.25;
    vec4 surf=textureGrad(atlas,tex,dFdx(st)*.184,dFdy(st)*.184);
    float wall=max(0.,dot(n,key));
    float height=smoothstep(4.,33.,p.y);
    float ambient=(.779+.221*height)*(.687+.313*streetSun(p+n*.181));
    vec3 c=surf.rgb*vColor.b*ambient*palette(vec3(.712,.759,.841)+vec3(.514,.467,.382)*wall,vec3(.671,.568,.618)+wall*vec3(.519,.306,.139),vec3(.138,.197,.341)+wall*vec3(.146,.199,.284));
    float glass=smoothstep(.035,.115,surf.a);
    // Adjacent panes see a common skyline, offset slightly by mullion rows.
    vec3 reflected=reflect(-eye,n);
    float street=dot(p.xz,vec2(.057,.072));
    float block=floor(street+dot(reflected.xz,vec2(2.,4.)));
    float horizon=.08+.67*hash(vec2(block,8.));
    float heightRay=reflected.y+p.y*.012+.022*hash(floor(st*3.));
    float openSky=smoothstep(horizon-.061,horizon+.061,heightRay);
    float glancing=pow(1.-abs(dot(eye,n)),4.);
    vec3 skyGlass=palette(vec3(.64,.75,.84),vec3(.89,.564,.37),vec3(.046,.094,.17));
    vec3 panes=mix(skyGlass*vec3(.30,.342,.411),skyGlass,openSky);
    c=mix(c,panes,glass*(.17+.39*glancing)*(.62+.38*height));
    float room=smoothstep(.27,.84,surf.a);
    float evening=(.81*phase.y+phase.z)*(1.-.75*blueHour);
    c+=mix(vec3(.969,.679,.339),vec3(.694,.814,1.),smoothstep(.691,.892,surf.a))*room*evening;
    float depth=smoothstep(163.,437.,dist);
    c*=mix(vec3(1.012,.999,.95),vec3(.92,.938,.934),depth*phase.x);
    c=mix(c,(c-.487)*1.156+.49,phase.x*.87);
    gl_FragColor=vec4(airlight(c,dist,p.y),1.);return;
  }
}
`
const solidFS=surfaceHeader+surfaceMain+`
  if(vKind>5.5&&vKind<6.5){
    float ridge=vColor.r,top=vColor.g;
    vec3 far=palette(vec3(.044,.139,.188),vec3(.16,.174,.302),vec3(.009,.026,.083));
    vec2 duv=p.xz*.15+vec2(.042,.036)*p.y;
    float folds=fbm(duv+noise2(p.xz*.132)*.59);
    float slope=dot(n,key)*.063+(folds-.51)*.179;
    float treeLine=noise2(p.xz*1.39+p.y*.85);
    float atmosphere=(1.-smoothstep(.33,.99,top))*(.265+.36*fbm(p.xz*.052+vec2(.0,p.y*.14)));
    float crest=smoothstep(.975,1.,top);
    vec3 haze=palette(vec3(.744,.876,.929),vec3(.995,.717,.678),vec3(.223,.335,.538));
    vec3 land=mix(far,haze,clamp(.207+ridge*.534+slope*.66+.034*treeLine+atmosphere*.596,.0,.861));
    land+=vec3(.63,.768,.959)*crest*.026*(1.-phase.z)*max(.0,dot(n,key));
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
    float haze=clamp(.008+max(0.,dist-27.)*.00102+(.105-phase.z*.087)*(1.-smoothstep(4.,31.,p.y))+.246*blueHour*smoothstep(74.,223.,dist),.036,.783);
    float frame=smoothstep(.27,.31,cell.x)*(1.-smoothstep(.81,.86,cell.x));
    float reflection=.5+.5*sin(p.y*.128+sin(floor(uv.x)*4.3)*.96);
    float division=1.-smoothstep(.021,.046,abs(cell.x-.591));
    city*=1.-.181*win*division;
    city+=vec3(.062,.079,.118)*reflection*win*frame;
    city+=.064*vec3(.91,.66,.444)*phase.y*step(.967,cell.y);
    gl_FragColor=vec4(mix(city,mist(),haze),1.);return;
  }
  float upward=n.y*.5+.5;
  float lamps=min(1.,phase.y+phase.z+.386*blueHour);
  vec3 ambient=palette(vec3(.536,.588,.656),vec3(.51,.494,.587),vec3(.25,.322,.498));
  ambient*=.69+.47*upward;
  vec3 light=palette(vec3(.721,.637,.497),vec3(.697,.427,.175),vec3(.20,.232,.334));
  ambient=mix(ambient,vec3(.438,.49,.619)*(.832+.584*upward),blueHour);
  light=mix(light,vec3(.353,.322,.282),blueHour);
  float vis=shadow(n);
  float skyAccess=skylight(p,n);
  ambient*=skyAccess;
  float sun=max(0.,dot(key,n));
  float back=max(0.,dot(n,vec3(.713,.363,-.596)));
  vec3 shade=ambient+(sun*.85+.16)*light*vis;
  shade+=skyAccess*back*palette(vec3(.106,.154,.185),vec3(.372,.174,.117),vec3(.112,.168,.265));
  float edge=pow(max(0.,1.-abs(dot(n,eye))),3.);
  shade+=vec3(.136,.107,.087)*edge*(.3+upward);
  vec2 coord=p.xz+p.y*vec2(.593,1.153);
  vec3 grain=texture2D(noiseMap,coord*.058).rgb-.5;
  float mottling=1.+dot(grain,vec3(.084,.056,.053))+.091*(texture2D(noiseMap,coord*.010).r-.5);
  vec3 base=vColor;
  vec3 col=base*shade*mottling;
  if(vKind>18.5&&vKind<19.5){
    // Ink-wash landscapes on the paper faces of the hexagonal lanterns.
    vec2 st=base.xy;
    float x=st.x+base.z*6.;
    float hill=noise2(vec2(x*1.95,.34))*.39+noise2(vec2(x*6.38,7.1))*.096;
    float leaf=noise2(vec2(x,st.y)*22.)*.071;
    float ink=(1.-smoothstep(.0,.023,st.y+.084-hill-leaf))*.66+
      (1.-smoothstep(.0,.029,st.y-hill*.51+leaf))*.34;
    ink*=smoothstep(.023,.125,st.y);
    float frame=.72+.28*sin(3.14159265*st.x);
    vec3 paper=mix(vec3(.988,.864,.554),vec3(.153,.279,.194),ink);
    col=paper*mottling*frame*(shade+.182);
    col+=vec3(1.,.494,.084)*lamps*(.584+.491*frame)*(1.-.678*ink);
    col=mix(col,vec3(1.074,.763,.188)*(.61+.479*frame)*(.99-.453*ink),blueHour*.824);
    gl_FragColor=vec4(col,1.);return;
  }
  if(vKind>17.5&&vKind<18.5){
    float dirt=texture2D(noiseMap,vec2((p.x+p.z)*.017,p.y*.00076)).g;
    gl_FragColor=vec4(airlight(col*(.781+.183*dirt),dist,p.y),1.);return;
  }
  if(vKind>13.5&&vKind<15.5){
    float along=vColor.x,across=abs(vColor.y),width=vColor.z;
    float lateral=width-across;
    float grit=texture2D(noiseMap,p.xz*.164).r;
    float pools=mod(along+14.,28.)-14.;
    float lightPool=exp(-.023*pools*pools-.048*(lateral-1.16)*(lateral-1.16));
    vec3 lit=shade+vec3(.94,.684,.39)*lightPool*lamps;
    if(vKind<14.5){
      // Worn wheel paths, longitudinal repairs and storm drains.
      float wheel=abs(abs(across-width*.38)-.785);
      float track=1.-smoothstep(.024,.548,wheel);
      float run=noise2(vec2(along*.132,across*3.4));
      float dust=fbm(p.xz*.92);
      float value=.873+.23*dust+.12*(run-.5)+.327*(grit-.5);
      value*=1.-.135*track*(.55+run)-.31*(1.-smoothstep(.0,.39,lateral));
      float seam=abs(mod(along+grit*.039,21.74)-9.71);
      value*=1.-.245*(1.-smoothstep(.012,.066,seam));
      float grate=abs(mod(along+sign(vColor.y)*4.58,15.7)-6.);
      if(lateral<.239&&grate<.381)value*=.56-.31*step(.44,fract(along*13.));
      col=vec3(.302,.313,.332)*lit*value;
      col+=vis*light*(.049+.109*track)*pow(max(0.,dot(n,normalize(eye+key))),16.);
    }else{
      float x=-lateral;
      bool kerb=x<.196;
      vec2 uv=kerb?vec2(along*.88,.5):vec2(along*1.625,(x-.196)*3.268);
      uv.x+=.5*mod(floor(uv.y),2.);
      vec2 edgeUV=abs(fract(uv+.5)-.5);
      float bevel=1.-smoothstep(.006,.049+min(.09,fwidth(along)),min(edgeUV.x,edgeUV.y));
      float shadeTile=.83+.198*hash(floor(uv))+.19*(grit-.5)-.262*bevel;
      vec3 cement=kerb?vec3(.757,.73,.662):vec3(.578,.559,.515);
      col=cement*lit*shadeTile*(.81+.19*smoothstep(.19,.26,x));
    }
  }
  if(vKind>15.5&&vKind<16.5){
    float grit=texture2D(noiseMap,p.xz*.154).r;
    col*=.57+.36*grit+.16*noise2(p.xz*2.);
  }
  if(vKind>12.5&&vKind<13.5||vKind>16.5&&vKind<17.5){
    vec3 r=reflect(-eye,n);
    float pane=smoothstep(.03,.57,r.y);
    float gloss=pow(max(.0,dot(key,r)),39.);
    if(vKind>16.5)col=mix(col,mist()*(.37+.296*edge),pane*.8);
    else col+=mist()*(.063+.106*edge)*pane;
    col+=light*vis*gloss*.51;
  }
  if(vKind<.5&&base.r>base.b*1.43&&dist<70.){
    // Fine grain under the cinnabar lacquer on the lattice and posts.
    float side=mix(p.z,p.x,step(abs(n.x),abs(n.z)));
    vec2 st=mix(vec2(side,p.y),p.xz,step(.69,abs(n.y)));
    float wav=noise2(st*vec2(3.2,1.4));
    float fiber=noise2(vec2(st.x*89.+wav*3.,st.y*3.2));
    float patina=noise2(st*vec2(17.,.95));
    float gloss=pow(max(dot(normalize(key+eye),n),0.),36.);
    float local=1.-smoothstep(32.,70.,dist);
    col*=1.+local*(.108*(fiber-.5)+.12*(patina-.5)+.091*(wav-.5));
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
    vec2 surface=vec2(p.x*.81+p.z*1.22,p.y);
    surface.x+=.091*noise2(p.xz*3.41+p.y*.77);
    float furrow=fbm(surface*vec2(14.,1.67));
    float split=noise2(surface*vec2(54.,4.73)+furrow*vec2(4.,1.7));
    float pits=noise2((p.zy+p.x*.492)*72.);
    float moss=fbm((p.xz+vec2(.39,.26)*p.y)*5.74+furrow*.87);
    float scale=1.-smoothstep(21.,87.,dist);
    col*=.634+.764*furrow+scale*(.235*(pits-.5)-.291*smoothstep(.68,.824,split));
    col+=vec3(.046,.055,.029)*smoothstep(.542,.753,moss+.112*pits)*scale*(.27+.73*phase.x);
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
    col+=vec3(.16,.217,.25)*(.46*highlight+.18*edge)+vec3(.018,.028,.034)*upward;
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
  col=surfaceLight(col,base,p,n,eye,dist,vis,light);
  float tower=max(abs(p.x),abs(p.z));
  float y=p.y;
  if(vKind>9.5&&vKind<10.5&&y<5.58&&tower<14.42){
    // The dark runoff on the river side starts underneath the hanging
    // plants. Wide wet patches break into thin streaks on the stonework.
    vec2 st=vec2(p.x+.813*p.z,y);
    float stains=fbm(st*vec2(1.17,.236));
    float trails=fbm(st*vec2(5.62,.633)+.32*stains);
    float spray=noise2(st*vec2(13.14,9.33));
    float wet=smoothstep(.49,.74,.558*stains+.306*trails+.136*spray+.063*(1.-smoothstep(.31,2.6,y)));
    wet*=1.-smoothstep(2.91,5.42,y);
    float shaded=smoothstep(4.3,7.21,p.z);
    col*=1.-wet*(.389+.292*shaded);
    col+=phase.x*base*vec3(.134,.133,.117)*(1.-wet)*smoothstep(.14,1.71,y);
    col=mix(col,vec3(.131,.179,.101)*shade,shaded*wet*smoothstep(.447,.765,trails)*.5);
    col+=vec3(.047,.051,.057)*smoothstep(.585,.786,spray)*stains;
  }
  if(vKind>9.5&&vKind<10.5&&y>4.19){
    // Dressed marble on the portal and balustrades has considerably finer
    // grain than exposed revetment. Let runoff stain its lower edges.
    vec2 st=vec2(p.x+p.z,p.y);
    float streak=noise2(st*vec2(25.,1.87));
    float bath=smoothstep(.46,.68,fbm(st*vec2(3.8,1.17))*.65+.35*streak);
    float height=y-(tower<7.6?5.607:4.23);
    float foot=1.-smoothstep(.04,.41,height+streak*.07);
    float stone=1.019-.059*bath-.093*foot+.045*grain.x;
    vec3 colour=mix(base,vec3(dot(base,vec3(.29,.57,.14))),.397);
    vec3 l=mix(shade,min(shade,vec3(1.034,1.022,.984)),.91);
    vec2 project=abs(n.y)>.72?p.xz:vec2(st.x+.15*p.y,p.y);
    vec3 grainRock=wearMap(project*.864,vec2(1.));
    float old=smoothstep(.61,.872,streak*.616+.384*bath);
    col=mix(col,colour*l*stone,.817);
    col*=max(vec3(.71),vec3(.992)+grainRock*.649-vec3(.102,.089,.073)*old);
    col+=vec3(.074,.063,.048)*base*phase.x;
  }
  if(vKind>8.5&&vKind<9.5&&tower<4.36&&y>6.01){
    vec2 st=vec2(p.x+p.z,y);
    float wear=fbm(st*vec2(1.71,.762));
    float runs=noise2(st*vec2(9.24,1.46));
    float damp=1.-smoothstep(6.05,6.78,y-.74*wear);
    float chip=smoothstep(.69,.775,wear*.613+.324*runs+.063*grain.g)*damp;
    vec3 red=mix(vec3(.487,.215,.136),vec3(.791,.481,.332),.32+.41*wear);
    red*=.92+.096*runs+.117*wear-.135*damp;
    float edge=fract((y-6.012)*2.329);
    float joint=1.-smoothstep(.005,.017+fwidth(y)*2.,min(edge,1.-edge));
    vec3 wash=wearMap(st*vec2(.726,.571),vec2(0.,1.));
    red*=1.+.626*wash-.057*joint+.062*grain.b;
    col=mix(red,vec3(.849,.755,.609),chip)*shade*(.884+.229*(1.-smoothstep(6.2,9.6,y)));
  }
  float level=step(11.877,y)+step(16.627,y);
  float dy=y-(9.427+4.51*level);
  float radius=tower-(5.75-level*1.03);
  float warm=exp(-.49*radius*radius-.26*dy*dy)*step(3.7,y);
  float eave=exp(-.91*radius*radius-1.3*dy*dy);
  float curve=-9.299+8.63*smoothstep(10.,54.,-p.x)+2.035*smoothstep(8.,28.,p.x)+.626*smoothstep(51.,63.,-p.x);
  float vault=smoothstep(8.,9.48,abs(p.x))*(1.-smoothstep(62.7,64.,-p.x))*(1.-smoothstep(25.,27.,p.x));
  float under=exp(-1.22*pow(max(0.,abs(p.z-curve)-2.28),2.)-.277*abs(y-2.47))*vault*(1.-smoothstep(3.91,4.37,y));
  under*=1.-.794*smoothstep(3.164,3.36,abs(p.z-curve));
  float dz=abs(abs(p.z-curve)-3.23);
  float sconces=exp(-1.86*dz*dz-.824*(p.y-4.22)*(p.y-4.22))*vault;
  float foot=exp(-.362*(tower-4.9)*(tower-4.9)-.435*abs(y-5.987));
  vec3 amber=vec3(1.,.501,.166);
  float wood=1.-.32*smoothstep(10.5,17.,p.y);
  float post=(vKind>9.5&&vKind<10.5)? .519 : 1.;
  // Keep the sky reflection on the convex tiles separate from the
  // illumination underneath. The lanterns hang in pairs in each bay.
  float glaze=step(10.5,vKind)*(1.-step(11.5,vKind));
  float reflectSky=glaze*smoothstep(-.17,.74,n.y);
  float bounce=(1.-.942*glaze)*(1.-blueHour*.417);
  col+=lamps*(base+.14)*amber*(bounce*warm*wood*post*(.493+.707*max(-n.y,0.))+under*1.94+foot*.47*post+sconces*.745);
  col+=blueHour*(vec3(.24,.129,.026)*(eave*.29*bounce+foot*.391)+vec3(.162,.162,.173)*sconces);
  col+=lamps*vec3(1.,.61,.28)*(eave*.119*bounce+.154*under+.115*sconces);
  if(blueHour>.001&&tower<8.5&&y>5.45){
    float bay=abs(mod(min(abs(p.x),abs(p.z))+1.893,3.786)-1.893)-1.049;
    vec3 d=vec3(bay,y-8.981,tower-5.38);
    float paper=1./(1.+1.34*dot(d,d));
    float diffuse=.16+.54*max(0.,-n.y)+.43*max(0.,n.y);
    col+=vec3(1.,.61,.203)*blueHour*paper*diffuse*(.34+base);
    col=mix(col,col*vec3(.592,.832,1.19)+vec3(.024,.065,.106)*(.43+.53*edge),blueHour*reflectSky);
  }
  col*=.60+.40*smoothstep(-.4,1.05,y);
  if(vKind>.5&&vKind<1.5){
    col=mix(col*.35+vec3(.357,.324,.272)*shade,base*(1.24+.023*sin(p.y*1.3+time*1.4)),lamps);
  }else if(vKind>1.5&&vKind<2.5){
    float diffusion=noise2(vec2(dot(p.xz,vec2(.86,1.29)),p.y*.57));
    float sheen=pow(1.-abs(dot(eye,n)),3.);
    vec3 skyPane=vec3(.126,.171,.204)+base*(.091*shade)+(.035+.119*sheen)*diffusion;
    vec3 inside=base*(.54+.49*diffusion+.107*upward)+vec3(.15,.066,.018)*warm;
    col=mix(skyPane,inside,lamps*(1.-blueHour*.401));
    col+=blueHour*vec3(.139,.164,.209)*diffusion;
  }else if(vKind>2.5&&vKind<3.5){
    float dapple=fbm(p.xz*3.17+vec2(.73,1.19)*p.y);
    float leaves=texture2D(noiseMap,(p.xz+p.y*.777)*.081).r;
    col=mix(col,base*(ambient+.38*light),.21);
    float flecks=noise2(vec2(p.x+.84*p.y,p.z+.64*p.y)*9.197);
    col*=.403+.634*dapple+.31*leaves+.236*flecks;
    col+=base*light*vis*.38*smoothstep(.46,.71,dapple*.61+.39*flecks);
    col+=edge*.075*base;
    col=mix(col,col*vec3(.864,.891,.969)+vec3(.009,.024,.031),phase.x);
  }else if(vKind>3.5&&vKind<4.5){
    float facing=pow(abs(dot(n,eye)),1.63);
    col=mix(col,base*(.65+.48*facing)+vec3(.14,.26,.11)*facing,lamps);
    if(tower<6.1&&base.g>.38&&base.r>.62&&y>8.9){
      float soft=.61+.193*facing+.119*skyAccess+.047*noise2(vec2(p.x+p.z,y)*2.83);
      col=mix(base*(.27+.18*upward)*shade+base*.079,vec3(1.,.554,.193)*soft,lamps);
    }
  }else if(vKind>4.5&&vKind<5.5){
    col=base;
  }
  float farD=max(length(p.xz)*.5,dist-21.);
  float fog=1.-exp(-pow(max(farD-14.,0.)*.00143,1.18));
  if(vKind>2.5&&vKind<3.5){
    float hill=smoothstep(157.,266.,length(p.xz));
    float green=fbm(p.xz*1.66+vec2(.13,1.71)*p.y);
    col=mix(col,col*vec3(.573,.814,1.053)*(.674+.719*green),hill*phase.x);
    fog*=1.-.398*hill;
  }
  vec3 fogCol=mist()+vec3(.06,.072,.074)*phase.y*smoothstep(45.,152.,farD);
  fogCol*=1.-.128*smoothstep(233.,648.,farD);
  if(p.y>44.&&p.z< -374.){
    float ridge=smoothstep(43.,91.,p.y)*smoothstep(374.,516.,-p.z)*phase.x;
    fogCol=mix(fogCol,vec3(.38,.635,.836),ridge);
    fog*=1.-.35*ridge*step(112.,p.y);
  }
  fog+=.239*blueHour*smoothstep(73.,191.,dist);
  col=mix(col,fogCol,min(.917,fog*.83));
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
  vec2 crossStream=vec2(1.,0.);
  if(p.y<9.){
    vec2 centre=vec2(43.,9.)-p;
    if(p.x<43.){
      crossStream=centre/max(.01,length(centre));
      river=vec2(43.-length(centre),9.-64.*atan(centre.y,centre.x));
    }else{
      crossStream=vec2(0.,1.);
      river=vec2(34.+p.y,9.-100.530965-(p.x-43.));
    }
  }
  vec2 upstream=vec2(-crossStream.y,crossStream.x);
  vec2 q=river+vec2(.08*cos(river.y*.5+time),-flow*.47);
  float broad=noise2(q*vec2(.41,.69));
  float wh=wave(q+vec2(.2,broad*.32))-.5;
  // Filter the short cross-ripples at grazing angles before perturbing
  // the reflected ray. Fine waves below the pixel footprint shimmer.
  vec2 footprint=fwidth(q);
  float detail=(1.-smoothstep(28.,141.,dist))*(1.-smoothstep(.049,.53,max(footprint.x,footprint.y)));
  vec2 small=texture2D(noiseMap,(q*vec2(4.,13.)+vec2(.21*time,-flow*1.08))/256.).rg-.5;
  vec2 slope=vec2(.022*(broad-.5),.031*wh);
  if(quality>=1.){
    vec2 phaseAB=vec2(dot(q,vec2(.854,2.52)),dot(q,vec2(-2.87,4.36)));
    vec2 swell=cos(phaseAB+vec2(1.04,.83)*time+vec2(2.54,4.24)*broad);
    slope+=vec2(.00114,.00257)*swell.x+vec2(-.00106,.00166)*swell.y;
  }
  slope+=small*vec2(.005,.0076)*detail;
  vec2 wake=p-boat.xz;
  wake=mat2(cos(boat.y),sin(boat.y),-sin(boat.y),cos(boat.y))*wake;
  float away=length(wake*vec2(.65,1.38));
  float bow=.168*sin(away*11.-time*3.6)*smoothstep(1.1,1.8,away)*exp(-max(away-1.5,0.)*.79);
  float trail=abs(wake.y)+wake.x*.213;
  float stern=.112*sin(trail*17.-time*1.31)*exp(-abs(trail-.47)*1.64)*smoothstep(.9,3.,-wake.x)*(1.-smoothstep(3.,9.,-wake.x));
  vec2 wakeSlope=bow*vec2(.42,1.9)*wake/max(away,.01)+stern*vec2(.213,sign(wake.y));
  wakeSlope=mat2(cos(boat.y),-sin(boat.y),sin(boat.y),cos(boat.y))*wakeSlope;
  // In the blue-hour view the sheltered water off the prow is calm. The
  // bow wave still responds to the boat, independently of the breeze.
  vec2 gradient=(crossStream*slope.x+upstream*slope.y)*(1.-.837*blueHour)+.044*wakeSlope;
  vec3 normal=normalize(vec3(-gradient.x,1.,-gradient.y));
  vec3 ray=reflect(-view,normal);
  // Project both rays through the same lens. Their difference is also
  // valid for the asymmetric frustum used by the long-press detail view.
  vec3 baseRay=mat3(viewMatrix)*(-view);
  vec3 bentRay=mat3(viewMatrix)*(ray*vec3(1.,-1.,1.));
  vec2 delta=bentRay.xy/max(.1,-bentRay.z)-baseRay.xy/max(.1,-baseRay.z);
  float strength=clamp(49./dist,.16,1.);
  vec2 uv=projected.xy/projected.w*vec2(.5,-.5)+.5;
  vec2 ripple=clamp(delta*vec2(.5,-.5)/lens*strength,vec2(-.054),vec2(.054));
  vec2 st=clamp(reproject?reprojection(uv,ripple):uv+ripple,vec2(.002),vec2(.998));
  // A rippled patch can cover several texels of the reflected view. Sample
  // that footprint to keep small highlights stable as the camera moves.
  vec2 size=vec2(textureSize(mirror,0));
  vec2 stretch=fwidth(ripple)*size;
  float lod=clamp(.5*log2(max(1.,dot(stretch,stretch)))-.67,.0,2.8);
  vec2 spread=vec2(.68,1.22+1.5*detail)/size;
  vec3 ref=textureLod(mirror,st,lod).rgb*.592;
  ref+=textureLod(mirror,st+spread,lod).rgb*.204;
  ref+=textureLod(mirror,st-spread,lod).rgb*.204;
  vec3 deep=palette(vec3(.084,.184,.147),vec3(.057,.193,.267),vec3(.019,.087,.219));
  deep=mix(deep,vec3(.145,.258,.321),blueHour);
  // The riverbed is stationary. Refraction displaces our view of mineral
  // deposits without carrying the deposits downstream with the current.
  vec2 bottom=p-gradient*(8.5+11.*abs(view.y));
  float sand=fbm(bottom*.162);
  float shallows=(1.-smoothstep(9.,36.,length((p-vec2(2.,-7.))*vec2(1.13,.876))))*smoothstep(.27,.729,sand);
  float mineral=fbm(bottom*1.816);
  deep=mix(deep,vec3(.375,.319,.223)*(.739+mineral*.461),shallows*phase.x);
  // Schlick's reflectance for the air/water interface. The scene and
  // reflection texture are already in display space.
  float grazing=1.-clamp(dot(normal,view),0.,1.);
  float fresnel=.02037+.97963*grazing*grazing*grazing*grazing*grazing;
  float glint=max(0.,ref.r-ref.b)*.56;
  vec3 col=mix(deep,ref*vec3(.945,.985,1.),clamp(.238+.723*sqrt(fresnel)+glint,.0,.97));
  // The daytime river has a jade tint. At steep angles the limestone bed
  // shows through, especially in the shoulder of the bend and below the weir.
  float tide=phase.x*smoothstep(.056,.43,abs(view.y));
  float bed=fbm(bottom*.309)*.69+.31*mineral;
  vec3 silt=mix(vec3(.081,.141,.134),vec3(.353,.298,.199),smoothstep(.218,.714,bed));
  float shoal=smoothstep(.36,.81,sand+.22*shallows);
  col=mix(col,col*vec3(.91,.855,.738)+vec3(.023,.024,.008),phase.x*.84);
  col=mix(col,silt,tide*(.407+.413*shoal));
  col+=vec3(.037,.034,.028)*tide;
  float pool=blueHour*smoothstep(.029,.403,abs(view.y));
  vec3 stillWater=mix(vec3(.209,.342,.395),vec3(.253,.461,.57),grazing);
  col=mix(col,ref*vec3(.829,.889,.954)+vec3(.017,.032,.038),blueHour*.498);
  col=mix(col,stillWater,pool*.511);
  col=mix(col,col*vec3(.914,.924,.794)+vec3(.002,.042,.037),blueHour*smoothstep(.026,.32,abs(view.y)));
  float cap=wh+bow+stern+.16*small.y;
  float crest=smoothstep(.183,.383,cap)*detail;
  col+=crest*vec3(.134,.152,.156)*(.39+.61*fresnel)*(1.-.891*blueHour);
  col+=vec3(.078,.099,.12)*(cap+.04)*detail*(1.-.852*blueHour);
  if(quality>=2.){
    vec2 refraction=bottom*1.42+vec2(-.23,.374)*time;
    float focus=abs(noise2(refraction+wh)-noise2(refraction.yx*1.27-.24*time));
    float caustic=(1.-smoothstep(.012,.094,focus))*tide*detail*shallows;
    col+=vec3(.114,.109,.054)*caustic;
  }
  vec3 offAxis=ray-normalize(mix(moonDir,key,phase.x));
  float departure=dot(offAxis,offAxis);
  float glitter=exp(-departure*148.)*smoothstep(.036,.269,cap);
  float shine=glitter*.31+.49*exp(-departure*1420.);
  col+=shine*palette(vec3(1.,.96,.81),vec3(1.,.71,.34),vec3(.60,.84,1.));
  col+=max(vec3(0.),ref-vec3(.65,.55,.50))*.36;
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

export function makeWorld(renderer,invalidate){
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(40,1,.12,1940)
  const key=new T.Vector3(-.79,.93,.49).normalize()
  const phase=new T.Vector3(1,0,0),moon=new T.Vector3()
  const uni={phase:{value:phase},time:{value:0},noiseMap:{value:noiseTexture()},key:{value:key},boat:{value:moon},moonDir:{value:new T.Vector3()}}
  uni.quality={value:2}
  uni.blueHour={value:0}
  const {refine,districtReady,leaves}=surfaces(uni,invalidate)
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
  uni.districtDepth={value:null}
  uni.districtReady={value:false}
  const reflectPlaza=plaza(renderer,scene,uni,common)
  function bake(staticMeshes,leaves,defer=false){
    const temp=new T.Scene()
    // Panels and railings cast their actual cut-out silhouettes. The
    // uniform references also work with the embedded, lower-res atlas.
    const depth=new T.ShaderMaterial({
      side:T.DoubleSide,colorWrite:false,uniforms:{carvings:uni.carvings},
      vertexShader:`
        attribute float kind;
        attribute vec3 color;
        varying vec3 uvKind;
        void main(){
          uvKind=vec3(color.xy,kind);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform sampler2D carvings;
        varying vec3 uvKind;
        void main(){
          float k=uvKind.z;
          if((abs(k-101.5)<.9||abs(k-104.)<.49||abs(k-107.)<.49)
             &&texture2D(carvings,uvKind.xy).a<.33)discard;
          gl_FragColor=vec4(1.);
        }`
    })
    // Foliage, lights and the remaining signs are now ready. Queue their
    // programs before splitting the district meshes and drawing shadows.
    renderer.setRenderTarget(shadowMap)
    renderer.compile(scene,camera)
    staticMeshes.forEach(m=>{
      splitFinishes(m,frontage)
      m.layers.set(1)
      temp.add(new T.Mesh(m.geometry,depth))
      scene.add(m)
    })
    const cutouts=new T.Scene()
    leaves.forEach(m=>cutouts.add(m))
    const project=(target,cam)=>{
      const clear=renderer.autoClear
      renderer.setRenderTarget(target)
      renderer.render(temp,cam)
      renderer.autoClear=false
      renderer.render(cutouts,cam)
      renderer.autoClear=clear
      renderer.setRenderTarget(null)
    }
    project(shadowMap,sunCam)
    function district(){
      project(farMap,farSun)
      uni.districtDepth.value=farMap.depthTexture
      uni.districtReady.value=true
      leaves[0]?.material.dispose()
      depth.dispose()
      invalidate()
    }
    if(defer)return district
    district()
    return null
  }
  const solid=new T.ShaderMaterial({uniforms:uni,side:T.DoubleSide,vertexShader:vertex,fragmentShader:solidFS})
  const frontage=new T.ShaderMaterial({uniforms:uni,side:T.DoubleSide,vertexShader:vertex,fragmentShader:frontageFS})
  const enamel=new T.ShaderMaterial({uniforms:uni,side:T.DoubleSide,vertexShader:vertex,fragmentShader:enamelFS})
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
    uni.cloudMix.value=uni.clouds.value?min(1,uni.cloudMix.value+.028):0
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
      reflectPlaza(camera,interactive)
      pass(reflected,rt,mirror,moving)
      water.visible=true
      uni.lastVP.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      lastPos.copy(camera.position);lastAim.copy(camera.quaternion);lastSky.copy(phase)
      lastTime=t;lastLens=camera.fov;canReuse=!shifted&&moving&&interactive
    }
    const output=moving&&(!interactive||live.width*live.height<2940000)?direct:live
    pass(camera,output,direct,moving)
    present(output,phase,uni.quality.value)
    baked=!moving
  }
  function resize(w,h){
    camera.aspect=w/h;camera.updateProjectionMatrix()
    const k=min(1,max(0,(1.36-w/h)/.92))
    uni.moonDir.value.set(-.058+.285*k,.262+.001*k,-.974+.036*k).normalize()
    const q=uni.quality.value
    const scale=[.51,.66,.78,.97][q]
    rt.setSize(max(320,min(phone?1408:q===3?2880:2176,Math.round(w*scale))),max(270,min(phone?1152:q===3?1800:1440,Math.round(h*scale*1.08))))
    direct.setSize(w,h);live.setSize(w,h);mirror.setSize(rt.width,rt.height);baked=false;canReuse=false
  }
  // Queue shader compilation while the CPU prepares the city. Match the
  // offscreen colour space and vertex attributes used in the real pass.
  const sample=new T.Mesh(new T.BufferGeometry(),[solid,frontage])
  const vehicle=new T.InstancedMesh(sample.geometry,enamel,1)
  vehicle.setColorAt(0,new T.Color(1,1,1))
  scene.add(sample,vehicle)
  renderer.setRenderTarget(rt)
  renderer.compile(scene,camera)
  // Send the queued shader work to the GPU before the long synchronous
  // geometry pass. Otherwise the first draw may submit both at once.
  renderer.getContext().flush()
  renderer.setRenderTarget(null)
  scene.remove(sample,vehicle)
  vehicle.dispose()
  sample.geometry.dispose()
  return {scene,camera,uni,phase,solid,enamel,bake,draw,resize,refine,districtReady,leaves}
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
