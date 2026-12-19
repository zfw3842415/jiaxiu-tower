// The four tiles were baked by Blender. Use world-space metres and the
// face axes of the masonry, roof or joinery, keeping the grain fixed while
// the view moves. The stored normal is in the plane of the selected tile.
export const finishGLSL=`
uniform sampler2D surfaces,splitSum;
uniform float surfaceSize;
uniform bool hasLut;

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
  float rough=clamp(m.a-wet*.37,.18,.95);
  float nl=max(.0,dot(N,key)),nv=max(.035,dot(N,eye));
  vec3 H=normalize(key+eye);
  float nh=max(.0,dot(N,H)),vh=max(.0,dot(H,eye));
  vec3 f0=metal?base*.52:vec3(glaze?.071:wood?.049:.038);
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
  res+=base*(nl-max(.0,dot(n,key)))*light*vis*.78;
  res+=light*vis*nl*min(F*ggx,vec3(.58))*(metal?1.28:.87);
  res+=env*(f0*split.x+split.y)*(.34+.55*vis)*(1.-.61*rough);
  if(stone)res*=1.-wet*.28;
  return mix(original,res,blend);
}
`
