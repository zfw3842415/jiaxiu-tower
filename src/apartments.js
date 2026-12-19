// The tile coordinates here are image-relative and top to bottom. One UV
// unit in the vertical direction always equals one real storey. Select runs
// of adjacent floors while keeping the structural columns aligned.
export const airGLSL=`
vec3 airlight(vec3 c,float distanceToEye,float height){
  float veil=1.-exp(-max(0.,distanceToEye-37.)*.00094);
  vec3 air=palette(vec3(.728,.824,.905),vec3(.82,.624,.617),vec3(.093,.16,.278));
  air=mix(air,vec3(.659,.736,.881),blueHour);
  float density=.838-.286*phase.z;
  veil+=blueHour*.473*smoothstep(74.,223.,distanceToEye);
  veil+=phase.x*.11*smoothstep(128.,461.,distanceToEye)*(1.-smoothstep(13.,56.,abs(cameraPosition.y)));
  return mix(c,air,density*(veil+.055*(1.-smoothstep(13.,67.,height))));
}
`
export const apartmentGLSL=`
uniform sampler2D balconies,westbank;
vec3 streetWindow(vec3 p,vec3 n,vec3 eye,float dist){
  float id=floor(vKind-109.5);
  vec2 cell=vec2(mod(id,2.),floor(id*.5)),size=vec2(.5,1./6.);
  vec2 uv=vColor.xy;
  vec2 dx=dFdx(uv)*size,dy=dFdy(uv)*size;
  vec2 pad=clamp((abs(dx)+abs(dy))*.837/size,vec2(.006,.019),vec2(.061,.19));
  vec3 albedo=textureGrad(westbank,(cell+mix(pad,1.-pad,uv))*size,dx,dy).rgb;
  float luma=dot(albedo,vec3(.24,.65,.11));
  float pane=1.-smoothstep(.292,.562,luma);
  float sun=streetSun(p+n*.217);
  vec3 ambient=palette(vec3(.691,.746,.817),vec3(.782,.638,.583),vec3(.117,.158,.222));
  vec3 keylight=palette(vec3(.712,.56,.463),vec3(.734,.353,.196),vec3(.116,.124,.184));
  vec3 c=albedo*vColor.b*(ambient+keylight*sun*max(.08,dot(key,n)));
  float row=hash(vec2(floor(vColor.b*219.),id));
  float glare=pow(1.-min(1.,abs(dot(eye,n))),2.43);
  vec3 ray=reflect(-eye,n);
  vec3 env=mix(vec3(.194,.236,.238),vec3(.46,.563,.664),smoothstep(-.156,.355,ray.y));
  c+=env*pane*(.079+.398*glare)*phase.x;
  float light=id<5.5?.851+.16*row:smoothstep(.66,.927,row);
  c+=albedo*vec3(1.37,1.088,.696)*(phase.z+.41*phase.y)*light*(id<5.5?.851:pane);
  return airlight(c,dist,p.y);
}
vec3 apartment(vec3 p,vec3 n,vec3 eye,float dist){
  float design=floor(vKind-39.5);
  int atlasID=int(mod(design,4.));
  int style=int(design*.25);
  // All four panels are cropped to level boundaries in their source tile.
  vec4 frame=atlasID==0?vec4(3.,6.,618.,104.9):
             atlasID==1?vec4(635.,5.,607.,116.4):
             atlasID==2?vec4(5.,630.,615.,123.5):vec4(640.,637.,607.,108.8);
  vec2 st=vColor.xy;
  float row=floor(st.y);
  float run=floor(row/3.);
  float floorID=mod(mod(row,3.)+floor(5.*hash(vec2(run,13.1+floor(vColor.b*37.)))),5.);
  vec2 uv=vec2(fract(st.x),floorID+fract(st.y));
  vec2 gradX=dFdx(st)*frame.zw/1254.,gradY=dFdy(st)*frame.zw/1254.;
  vec2 inset=clamp((abs(gradX)+abs(gradY))*.91*1254.,vec2(1.9),vec2(34.));
  vec2 samplePoint=frame.xy+clamp(uv*frame.zw,inset,frame.zw*vec2(1.,5.)-inset);
  vec3 albedo=textureGrad(balconies,samplePoint/1254.,gradX*.84,gradY*.84).rgb;
  float lum=dot(albedo,vec3(.27,.62,.11));
  float skyPane=smoothstep(-.019,.095,albedo.b-albedo.r);
  float transparentPart=1.-smoothstep(.394,.684,lum);
  float glass=max(skyPane,transparentPart*.85);
  // A different household pattern per bay. Broad colour remains continuous
  // across the masonry and unlit spandrels, even when a room lights up.
  vec2 cell=floor(st*vec2(5.95,1.));
  float home=floor(vColor.b*135.);
  float resident=hash(cell+vec2(home,21.713));
  float floorTint=hash(vec2(row,7.35+home));
  float blockTint=hash(vec2(vColor.b*37.,1.));
  vec3 paint=vec3(1.);
  if(style==7)paint=vec3(.978,.875,.823);
  if(style==4)paint=vec3(.917,.819,.847);
  if(style==1)paint=vec3(1.054,1.014,.974);
  if(style==8)paint=vec3(.802,.789,.771);
  if(style==5)paint=vec3(1.16,1.137,1.056);
  if(style==11)paint=vec3(1.246,1.13,1.011);
  if(style==3)paint=vec3(1.136,1.085,1.027);
  if(style==13)paint=vec3(1.206,1.123,.966);
  if(style==14)paint=vec3(1.121,1.111,1.062);
  paint*=mix(vec3(.925,.944,.962),vec3(1.064,1.036,.993),blockTint);
  // Drain staining at rooflines, warmer concrete and bevel shadows.
  float wash=texture2D(noiseMap,vec2((p.x+p.z)*.014,p.y*.0004)).g;
  vec3 plaster=mix(albedo,vec3(lum),.147)*paint*(.927+.134*wash);
  float edge=pow(1.-min(1.,abs(dot(eye,n))),3.);
  float facing=max(.0,dot(n,key));
  float sun=streetSun(p+n*.217);
  float base=mix(.69,1.,smoothstep(3.9,27.,p.y));
  float sky=.56+.44*smoothstep(9.,61.,p.y);
  vec3 bounce=palette(vec3(.48,.558,.665),vec3(.476,.443,.546),vec3(.096,.154,.253));
  vec3 keylight=palette(vec3(.729,.62,.478),vec3(.89,.457,.181),vec3(.081,.086,.107));
  vec3 light=bounce*(.811+.189*sky)+sun*keylight*(.202+1.069*facing);
  float cladding=1.-smoothstep(.3,.86,glass);
  float chalk=style==0||style==1||style==13?1.:.37;
  light+=vec3(.142,.125,.102)*cladding*chalk*phase.x*(.548+.45*sun);
  // The farther rows sit in the shade of the hillside. Keep the pale
  // riverfront sunlit and separate the buildings in the valley by depth.
  float valley=smoothstep(241.,373.,-p.z)*phase.x;
  vec3 rgb=plaster*base*vColor.b*light*mix(vec3(1.),vec3(.613,.687,.773),valley);
  // Recessed balconies darken at a graze. Panes pick up a moving strip of
  // sky and neighbouring towers, only on glass, never the whole storey.
  vec3 ray=reflect(-eye,n);
  float street=dot(p.xz,vec2(.087,.045))+dot(ray.xz,vec2(3.,5.));
  float ridge=.09+.541*hash(vec2(floor(street),8.));
  float roomSky=smoothstep(ridge-.035,ridge+.043,ray.y+p.y*.008+(floorTint-.5)*.116);
  vec3 reflection=palette(vec3(.574,.745,.899),vec3(1.,.617,.36),vec3(.083,.126,.212));
  float speck=pow(max(0.,dot(ray,key)),62.);
  rgb*=1.+glass*((resident-.5)*.513-.206*edge+(floorTint-.5)*.117);
  rgb+=reflection*glass*(roomSky*(.061+.137*edge)+.197*speck)*(.49+resident*.81);
  float available=smoothstep(.038,.23,lum)*(1.-smoothstep(.53,.715,lum));
  float occupied=smoothstep(.795,.94,resident)*available;
  float lamp=hash(cell+1.789);
  vec3 room=mix(vec3(.969,.67,.312),vec3(.608,.804,.983),smoothstep(.52,.75,lamp));
  rgb+=room*occupied*(.89*phase.z+.49*phase.y)*(.41+.66*lamp)*glass*(1.-.77*blueHour);
  rgb*=1.-.114*smoothstep(43.,83.,p.y)*phase.x;
  rgb=mix(rgb,(rgb-.441)*1.112+.448,.877*phase.x);
  return airlight(rgb,dist,p.y);
}
`
