import {layout,parts} from '../materials/carvings.json'
import {tint} from './geometry.js'

// The master uses XY with +Z pointing out of the panel. Keep the UVs in
// the top-origin row order of the bake. No additional vertex buffer.
const kind={stone:100,pierced:101,wood:102,window:103,drip:104,inlay:105,clay:106,rail:107}
export function relief(b,name,x,y,z,w,h,style='stone',shade=1){
  const [l,top,width,height]=layout[name],n=b.count
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
    b.vertex([x+(u-.5)*w,y+(v-.5)*h,z],[(l+width*u)/16,(top+height*(1-v))/16,shade],kind[style])
  }
  b.indices(n,n+1,n+2,n,n+2,n+3)
}

const library={}
const decode=data=>Uint8Array.from(atob(data),c=>c.charCodeAt(0))
export function carving(b,name,x,y,z,w,h,depth,color){
  if(!library[name]){
    const {vertices,triangles}=parts[name]
    library[name]={p:decode(vertices),indices:new Uint16Array(decode(triangles).buffer)}
  }
  const {p,indices}=library[name]
  const start=b.count,lion=name==='lion'
  const {min,size}=parts[name]
  const [left,top,,height]=layout[name]
  for(let i=0;i<p.length;i+=3){
    const a=p[i]/255,c=p[i+1]/255,d=p[i+2]/255
    // Keep the original high-poly bake registered to the reduced mask.
    // Gate normals face east or west, including on the reverse uprights.
    const ink=lion?[(left+min[0]+a*size[0])/16,(top+height-min[1]-c*size[1])/16,d]:tint(color,.694+.122*c+.246*d)
    b.vertex([x+(a-.5)*w,y+(c-.5)*h,z+(d-.5)*depth],ink,lion?(b.base[4]<0?108:109):0)
  }
  for(let i=0;i<indices.length;i+=3){
    const [a,c,d]=[indices[i],indices[i+1],indices[i+2]]
    if(w<0)b.indices(start+c,start+a,start+d)
    else b.indices(start+a,start+c,start+d)
  }
}

export const carvedGLSL=`
uniform sampler2D carvings;
vec3 ornament(vec3 p,vec3 eye,vec3 n,float dist,float vis){
  vec4 m=texture2D(carvings,vColor.xy);
  float role=vKind-100.;
  bool beast=role>7.5;
  bool openStone=abs(role-1.)<.5||abs(role-7.)<.5;
  bool joinery=abs(role-2.)<.5;
  bool pane=abs(role-3.)<.5;
  bool ceramic=abs(role-4.)<.5;
  bool paint=abs(role-5.)<.5;
  bool clay=abs(role-6.)<.5;
  float aa=clamp(fwidth(m.a)*.59,.037,.251);
  float mask=smoothstep(.393-aa,.393+aa,m.a);
  if((openStone||joinery||ceramic)&&m.a<.33)discard;
  vec3 face=beast?vec3(role>8.5?1.:-1.,0.,0.):n;
  vec3 right=normalize(vec3(face.z,0.,-face.x));
  vec3 up=normalize(cross(face,right));
  vec2 norm=(m.rg-.5)*2.;
  float strength=openStone||joinery?.84:pane?.63:ceramic?.61:.724;
  vec3 bump=right*norm.x+up*norm.y;
  vec3 N=normalize(n+strength*bump*mask);
  float cavity=mix(1.,clamp(1.19*m.b-.19,.08,1.),mask);
  if(beast){
    float weight=smoothstep(.024,.59,dot(n,face))*mask*smoothstep(.24,.63,vColor.b);
    vec3 full=normalize(bump+face*sqrt(max(.015,1.-dot(norm,norm))));
    N=normalize(mix(n,full,.816*weight));
    cavity=mix(.591+.409*vColor.b,cavity*cavity,weight);
  }
  float lit=max(0.,dot(key,N));
  vec2 coord=vec2(p.x+p.z,p.y);
  float patina=texture2D(noiseMap,coord*vec2(.22,.027)).r;
  float grain=texture2D(noiseMap,(coord+patina*.032)*.511).r;
  float wash=noise2(coord*vec2(14.,1.8));
  float day=phase.x,night=phase.z,lamps=1.-day;
  float rim=pow(1.-min(1.,abs(dot(eye,N))),3.);
  vec3 light=palette(vec3(.566,.612,.682),vec3(.55,.512,.584),vec3(.302,.346,.47));
  float access=skylight(p,n);
  light*=access*(1.+.31*N.y-.147*dot(right*norm.x*mask,key));
  light+=palette(vec3(.74,.64,.51),vec3(.88,.47,.21),vec3(.255,.252,.28))*vis*(.16+.93*lit);
  vec3 pigment=vec3(.892,.875,.828)*(.94+.108*wash+.074*(grain-.5));
  if(joinery||pane)pigment=mix(vec3(.194,.104,.085),vec3(.521,.293,.191),.11+.39*wash+.27*patina);
  if(ceramic)pigment=mix(vec3(.258,.332,.307),vec3(.59,.66,.583),.56*patina+.239*grain);
  if(clay)pigment=mix(vec3(.409,.173,.073),vec3(.724,.39,.167),.46*patina+.42*grain);
  if(paint)pigment=mix(vec3(.092,.184,.182),vec3(.434,.658,.573),mask*(.71+.28*patina));
  pigment*=beast?.702+.291*vColor.b:vColor.b;
  vec3 c=pigment*light*(.49+.51*cavity);
  c+=vec3(.106,.093,.078)*mask*pow(max(.0,dot(normalize(key+eye),N)),23.)*vis;
  c+=vec3(.077,.081,.085)*rim*(.61+.39*cavity);
  c+=lamps*pigment*vec3(.971,.43,.126)*(.666+.39*N.y);
  if(pane){
    vec3 ray=reflect(-eye,n);
    float frame=noise2(vec2(floor(coord.x*1.91),floor(coord.y*.287)));
    float glare=smoothstep(-.385,.372,ray.y+.43*(frame-.5));
    float reflection=noise2(vec2(17.*ray.x+11.*ray.z,ray.y*7.6)+coord*.24);
    vec3 glass=mix(vec3(.059,.052,.065),vec3(.443,.541,.613),.257+.69*glare+.296*rim);
    glass+=vec3(.133,.17,.19)*(reflection-.5)+vec3(.124,.113,.099)*(frame-.5);
    glass=mix(glass*(.482+.518*access),vec3(1.,.568,.211)*(.273+.48*frame+.174*reflection),lamps);
    c=mix(glass*vColor.b,c,mask);
  }
  return airlight(c,dist,p.y);
}
`
