// The four tiles were baked by Blender. Use world-space metres and the
// face axes of the masonry, roof or joinery, keeping the grain fixed while
// the view moves. The stored normal is in the plane of the selected tile.
export const finishGLSL=`
uniform sampler2D surfaces,splitSum;
uniform float surfaceSize;
uniform bool hasLut;
uniform sampler2D patinaMap,riverside;
uniform float patinaWeight,riverWeight;

// Four independently mirrored swatches. Sample with the unwrapped
// derivatives: crossing a cell edge must not select the coarsest mip.
vec3 wearMap(vec2 uv,vec2 tile){
  if(patinaWeight<.5||quality<.5)return vec3(0.);
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  vec2 inset=clamp(.018+.66*(abs(dx)+abs(dy)),.024,.164);
  vec2 st=mix(inset,1.-inset,abs(fract(.5*uv)*2.-1.));
  vec3 col=textureGrad(patinaMap,.5*(tile+st),dx*.47,dy*.47).rgb;
  vec3 mean=tile.y<.5?(tile.x<.5?vec3(.369,.439,.241):vec3(.515,.288,.181)):
                          (tile.x<.5?vec3(.455,.202,.169):vec3(.726,.676,.61));
  vec3 diff=col-mean;
  return mix(vec3(dot(diff,vec3(.31,.536,.154))),diff,.418);
}

// A four-sided view captured at 14 m, covering 94 degrees per side.
// Overlap and mip guards keep the join clear of the next camera's image.
vec3 riverView(vec3 ray,vec3 fallback,float blur){
  if(riverWeight<.5||quality<.5)return fallback;
  vec3 d=normalize(ray);
  float width=max(abs(d.x),abs(d.z));
  if(width<.642)return fallback;
  vec2 side=abs(d.x)>abs(d.z)?(d.x>0.?vec2(1.,d.z):vec2(3.,-d.z)):
                               (d.z>0.?vec2(0.,-d.x):vec2(2.,d.x));
  vec2 st=clamp(.5+.46626*vec2(side.y,-d.y)/width,.029,.971);
  vec3 bank=textureLod(riverside,vec2((side.x+st.x)*.25,st.y),blur).rgb;
  return mix(fallback,bank,smoothstep(.642,.736,width));
}

vec4 materialMap(vec2 uv,vec2 tile){
  vec2 footprint=max(abs(dFdx(uv)),abs(dFdy(uv)));
  vec2 inset=clamp(footprint*1.45+1.5/surfaceSize,.002,.21);
  vec2 st=(tile+clamp(fract(uv),inset,1.-inset))*.5;
  return textureGrad(surfaces,st,dFdx(uv)*.5,dFdy(uv)*.5);
}

vec3 surfaceLight(vec3 original,vec3 base,vec3 p,vec3 n,vec3 eye,float dist,float vis,vec3 light){
  if(surfaceSize<1.||quality<.5||dist>128.)return original;
  bool stone=(vKind>7.5&&vKind<8.5)||(vKind>9.5&&vKind<10.5)||(vKind>11.5&&vKind<12.5);
  bool glaze=vKind>10.5&&vKind<11.5;
  bool trim=vKind<.5&&base.r>base.b*1.39&&abs(p.x)<72.&&abs(p.z)<44.;
  if(!stone&&!glaze&&!trim)return original;
  bool metal=trim&&base.g>base.r*.55&&base.r>.46;
  bool wood=trim&&!metal;
  vec2 tile=vec2((wood||metal)?1.:0.,(glaze||metal)?1.:0.);
  vec3 u=abs(n.x)>abs(n.z)?vec3(0.,0.,1.):vec3(1.,0.,0.);
  vec3 v=vec3(0.,1.,0.);
  if(abs(n.y)>.69||glaze){u=vec3(1.,0.,0.);v=vec3(0.,0.,1.);}
  vec2 uv=vec2(dot(u,p),dot(v,p))*(stone?.626:glaze?1.13:metal?2.4:1.24);
  vec4 m=materialMap(uv,tile);
  bool terra=trim&&base.r>.424&&base.g>.223&&base.g<base.r*.76;
  vec2 grainUV=uv;
  if(glaze)grainUV=p.xz*1.94+vec2(.121,.199)*p.y;
  if(wood)grainUV=vec2(p.x+p.z+.183*p.y,p.y-.087*(p.x-p.z))*1.153;
  vec2 finish=glaze?vec2(0.):stone?vec2(1.):terra?vec2(1.,0.):vec2(0.,1.);
  vec3 weather=wearMap(grainUV,finish);
  float roughGrain=dot(weather,vec3(.345,.475,.18));
  if(quality>2.5&&stone){
    // Small view-dependent relief on rough blocks, faded at grazing angles.
    vec2 shift=vec2(dot(u,eye),dot(v,eye))*(m.b-.5)*.017/max(.35,dot(n,eye));
    m=materialMap(uv+shift,tile);
  }
  float blend=1.-smoothstep(45.,128.,dist);
  vec3 bump=(u*(m.r-.5)+v*(m.g-.5))*2.;
  bump-=n*dot(bump,n);
  vec3 N=normalize(n+bump*(stone?.94:wood?.48:.62));
  float wet=stone?1.-smoothstep(.12,.86,p.y+.19*m.b):0.;
  float rough=clamp(m.a-wet*.37+.584*roughGrain+(terra?.143:0.),.18,.95);
  float nl=max(.0,dot(N,key)),nv=max(.035,dot(N,eye));
  vec3 H=normalize(key+eye);
  float nh=max(.0,dot(N,H)),vh=max(.0,dot(H,eye));
  vec3 f0=metal&&!terra?base*.438:vec3(glaze?.067:wood?.049:.038);
  vec3 F=f0+(1.-f0)*pow(max(0.,1.-vh),5.);
  float a=rough*rough,a2=a*a,d=nh*nh*(a2-1.)+1.;
  float k=(rough+1.)*(rough+1.)*.125;
  float ggx=a2/(3.141593*d*d*4.*mix(nl,1.,k)*mix(nv,1.,k));
  vec2 split=hasLut?texture2D(splitSum,vec2(nv,rough)).rg:
    vec2(1.-.56*rough,pow(1.-nv,5.)*(1.-.86*rough));
  vec3 ray=reflect(-eye,N);
  float sky=smoothstep(-.27,.62,ray.y);
  vec3 env=mix(vec3(.15,.136,.108),mist(),sky);
  vec3 res=original*(1.+(m.b-.5)*(stone?.62:wood?.59:.38));
  res*=max(vec3(.32),1.+weather*(glaze?2.07:wood?1.046:stone?.76:1.475));
  if(glaze){
    float worn=smoothstep(.049,.31,roughGrain+.027*(m.b-.5));
    res=mix(res,res*vec3(1.23,1.102,.971)+vec3(.071,.062,.036),worn);
    res*=vec3(.965,.983,1.012);
  }
  res+=base*(nl-max(.0,dot(n,key)))*light*vis*.78;
  res+=light*vis*nl*min(F*ggx,vec3(.54))*(metal&&!terra?1.14:.86);
  res+=env*(f0*split.x+split.y)*(.34+.55*vis)*(1.-.61*rough);
  if(stone)res*=1.-wet*.28;
  return mix(original,res,blend);
}
`
