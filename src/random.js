export const mix = (a,b,k)=>a+(b-a)*k
export function rng(seed){
  let v=seed|0
  return (a=0,b=1)=>{v=(Math.imul(v,1664525)+1013904223)>>>0; return mix(a,b,v/4294967296)}
}
