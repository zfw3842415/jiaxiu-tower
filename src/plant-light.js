// Blade coordinates and occlusion come from the Blender library. Direct light
// is evaluated in world space, including the shadows of adjacent buildings.
export const branchVertex=`
  attribute vec4 anchor,span,style,blade;
  attribute float growth;
  uniform float time,blueHour;
  uniform sampler2D districtDepth;
  uniform bool districtReady;
  uniform mat4 districtVP;
  uniform vec3 key;
  varying vec4 sprig;
  varying vec4 light;
  varying vec4 type;
  varying vec3 facing,leafPoint;
  void main(){
    float a=span.z,t=span.w,f=style.z;
    float kind=floor(style.w),seed=fract(style.w);
    float rank=fract(growth+seed);
    if(anchor.w>=0.?rank>anchor.w:rank<=-anchor.w){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    vec3 right=vec3(cos(a),0.,-sin(a)),outward=vec3(sin(a),0.,cos(a));
    vec3 up=vec3(0.,1.,0.);
    vec3 flank=up*sin(t)-outward*cos(t);
    vec3 axis=up*cos(t)+outward*sin(t);
    mat3 turn=mat3(right*cos(f)+axis*sin(f),flank,axis*cos(f)-right*sin(f));
    vec3 size=vec3(span.x,span.x*(.78+.39*seed),span.y);
    vec3 p=anchor.xyz+turn*(position*size);
    if(kind>1.5){
      float v=.46-position.z;
      float bend=sin(6.4*v+seed*14.)-sin(seed*14.);
      p+=right*(.22*size.x*v*bend)+outward*(.27*size.x*sin(v*4.6));
    }
    #ifndef CAST
      if(kind==2.){
        float gust=time*1.49+seed*5.+dot(anchor.xz,vec2(.29,.17));
        float freeEnd=max(0.,.46-position.z);
        p.xz+=vec2(.043*sin(gust-.61*position.z),.026*sin(.68*gust))*freeEnd*freeEnd*size.z;
      }
    #endif
    sprig=blade;
    if(blade.w>=0.){
      vec2 cell=vec2(mod(blade.w,4.),floor(blade.w*.25));
      sprig.xy=(cell+.009+.982*blade.xy)*.25;
    }
    #ifndef CAST
      vec3 eye=cameraPosition-p;
      float d=max(.01,length(eye));
      vec3 n=normalize(turn*(normal/size));
      vec3 sc=(districtVP*vec4(p,1.)).xyz*.5+.5;
      float sun=.78;
      if(districtReady&&all(lessThan(abs(sc.xy-.5),vec2(.498)))){
        float dz=texture2D(districtDepth,sc.xy).r-sc.z;
        sun=smoothstep(-.00143,-.00011,dz);
      }
      float rim=smoothstep(.37,.99,-dot(eye/d,key));
      float haze=.369*smoothstep(84.,640.,d)+(.086+.127*blueHour)*smoothstep(64.,210.,d);
      float sky=clamp(.56+position.z*.95+.14*dot(n,up),.17,1.);
      light=vec4(sun,rim,haze,sky);
      type=vec4(style.xy,kind,seed);
      facing=vec3(dot(n,key),dot(n,normalize(eye/d+key)),dot(eye/d,n));
      leafPoint=p;
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`
export const branchFragment=`
  varying vec4 sprig,light,type;
  varying vec3 facing,leafPoint;
  uniform vec3 phase;
  uniform sampler2D flora,noiseMap;
  void main(){
    bool cluster=sprig.w>=0.;
    vec4 s=vec4(1.);
    if(cluster){
      s=texture2D(flora,sprig.xy,-.29);
      if(s.a<.336)discard;
    }
    #ifdef CAST
      gl_FragColor=vec4(1.);
    #else
      float tone=sprig.z*s.r;
      vec2 worldUV=leafPoint.xz+vec2(.55,-.93)*leafPoint.y;
      vec3 shade=texture2D(noiseMap,worldUV*.0071).rgb;
      float dapple=(shade.x-.5)*.38+.88;
      float surface=facing.x;
      if(cluster)surface=surface*.81+dot(s.gb-.5,vec2(-.66,.574));
      float through=light.y,sky=light.w;
      float sun=light.x*(.37+.69*abs(surface))*dapple;
      float warmth=clamp(type.y,-.19,.23)+.144*(type.w-.5)+.11*(shade.y-.5);
      float growth=smoothstep(.263,.845,tone);
      vec3 ambient=mix(vec3(.082,.134,.083),vec3(.258,.341,.164),growth);
      vec3 scatter=mix(vec3(.116,.138,.039),vec3(.404,.421,.176),growth);
      ambient*=.716+.407*sky;
      vec3 leaves=ambient+scatter*(sun+.19*through*light.x+.136*sky*sky);
      leaves*=vec3(1.+1.32*warmth,1.+.21*warmth,1.-1.38*warmth);
      leaves+=vec3(.059,.078,.106)*(1.-sun)*(.49+.49*sky);
      leaves*=.855+.235*shade.b;
      if(!cluster&&sprig.z>0.){
        float x=sprig.x-.5,v=sprig.y,side=abs(x)*2.;
        float w=max(fwidth(sprig.x),.004);
        // Curved lamina, secondary veins, a pale midrib and irregular
        // margins live only on the individual, geometrically folded blades.
        float vein=v*8.4-side*(1.36+.39*v)+.48*side*side+.19*sign(x);
        float edge=(sprig.w< -1.5?2.06:3.39)*v*(1.-v);
        if(type.z==1.)edge*=.97+.071*cos(17.*v);
        if(type.z==3.)edge*=1.06-.42*v+.14*sin(v*14.);
        if(side>edge+.011*sin(vein*17.))discard;
        float rib=1.-smoothstep(.002,.027+1.3*w,side+.009*v);
        float lines=1.-smoothstep(.004,.093+2.*w,abs(fract(vein)-.5));
        float close=1.-smoothstep(.026,.206,w);
        vec3 flecks=texture2D(noiseMap,worldUV*.473).rgb;
        leaves*=1.+(.163*(flecks.y-.5)+.11*(flecks.r-.5)-.114*side)*close;
        leaves+=vec3(.134,.136,.062)*(rib+.247*lines*(1.-side))*close;
        float sheen=pow(abs(facing.y),18.)*(.073+.138*growth);
        leaves+=light.x*vec3(.859,.973,1.)*(sheen+.036*pow(1.-abs(facing.z),3.));
      }
      if(type.y>1.)leaves*=vec3(1.42,.649,.31);
      if(type.z==2.)leaves*=vec3(1.12,1.09,.961);
      if(type.z>2.5)leaves*=vec3(.905,.99,.953);
      leaves*=clamp(type.x,.535,1.153);
      leaves=mix(leaves,vec3(dot(leaves,vec3(.266,.63,.104))),.114);
      if(sprig.z<.002)leaves=vec3(.285,.246,.18)*(.53+.61*sun+.207*sky+.14*shade.y);
      vec3 c=leaves*(phase.x*vec3(.981,1.,.975)+phase.y*vec3(.866,.662,.611)+phase.z*vec3(.208,.32,.476));
      vec3 mist=phase.x*vec3(.747,.851,.928)+phase.y*vec3(.796,.592,.597)+phase.z*vec3(.141,.227,.34);
      gl_FragColor=vec4(mix(c,mist,light.z),1.);
    #endif
  }
`
