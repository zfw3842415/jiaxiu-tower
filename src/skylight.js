import {volumes,size} from '../materials/visibility.json'

// Blender stores the centre of each cell, as XZ tiles stacked by Y.
// Use the native bilinear filter across each tile, then interpolate the two
// neighbouring levels. The half-texel guard prevents leaking across slices.
function volume({origin,extent,dims,offset}){
  const vector=v=>'vec3('+v.map(n=>n.toFixed(6)).join(',')+')'
  return `{
    const vec3 lo=${vector(origin)},extent=${vector(extent)},dims=${vector(dims)};
    vec3 q=(p-lo)*dims/extent;
    vec3 border=min(q,dims-q);
    float fade=min(border.x,min(border.y,border.z));
    if(fade>0.){
      q=clamp(q-.5+.84*n,vec3(0.),dims-1.);
      vec2 pixel=q.xz+vec2(.5,${offset+.5});
      float base=floor(q.y);
      float s0=probeLayer(pixel,dims.xz,base);
      float s1=probeLayer(pixel,dims.xz,min(base+1.,dims.y-1.));
      float visibility=mix(s0,s1,fract(q.y));
      return mix(1.,.475+.535*smoothstep(.07,.667,visibility),smoothstep(0.,2.6,fade));
    }
  }`
}

export const skylightGLSL=`
uniform sampler2D visibilityMap;
uniform float visibilityWeight;
float probeLayer(vec2 pixel,vec2 tile,float layer){
  const float size=${size}.;
  float cols=size/tile.x;
  vec2 st=pixel+vec2(mod(layer,cols),floor(layer/cols))*tile;
  return texture2D(visibilityMap,st/size).r;
}
float skylight(vec3 p,vec3 n){
  if(visibilityWeight<.5)return 1.;
  ${Object.values(volumes).map(volume).join('\n')}
  return 1.;
}
`
