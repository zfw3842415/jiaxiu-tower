// Cut on groups of eight beats from 南明晚渡. Each move runs continuously
// across the whole shot. Light varies over the last bars of the piece.
export const shotLength=480/76,shotCount=8
// Four beats per shot in the companion close-up film. Use camera moves in
// world metres, including the approach to the gate and the lateral track
// across the gilded calligraphy. Never move a crop across a still.
export const detailLength=240/76
const details=[
  [[-16.71,7.42,63.72,-3.74,10.11,0,35.98],[-24.86,6.38,53.76,-3.76,10.61,0,36.24]],
  [[-83.64,6.29,-1.17,-64.71,7.13,-.09,42.74],[-79.78,5.94,.38,-64.69,7.87,.03,42.74]],
  [[-74.72,6.71,2.24,-64.33,9.574,.24,35.67],[-73.97,6.34,-.57,-64.44,10.17,-.18,35.67]],
  [[-25.29,6.52,-6.82,0,13.19,-.66,53.96],[-23.21,7.57,-1.73,0,13.74,.31,53.96]],
  [[-11.02,12.61,12.18,-1.47,15.217,2.54,38.47],[-6.37,14.83,14.38,-1.07,15.76,2.37,38.47]],
  [[-1.32,16.54,10.38,.063,16.72,2.76,31.22],[1.58,17.93,10.18,.17,16.91,2.71,31.22]],
  [[11.47,28.71,33.82,-3.23,14.86,-1.23,42.96],[1.41,37.38,43.62,-4.67,13.81,-2.16,42.96]],
  [[-36.19,4.17,41.57,-.14,10.82,.32,34.48],[-42.45,2.53,48.12,-.36,7.91,.36,35.04]]
]
export function detailPath(t){
  const f=t/detailLength,i=Math.min(details.length-1,Math.floor(f+1e-10)),u=Math.max(0,f-i)
  const s=u-.066*Math.sin(2*Math.PI*u)
  const [a,b]=details[i]
  const light=i===7?[.381,.064,.555,1]:i===6?[.76,.24,0]:[1,0,0]
  return [a.map((v,k)=>v+(b[k]-v)*s),light]
}

export function cameraPath(t){
  const f=t/shotLength,i=Math.min(shotCount-1,Math.floor(f)),u=f-i
  const {sin,cos,PI}=Math
  const drift=u-.051*sin(2*PI*u)
  const at=(a,b)=>a+(b-a)*drift
  const line=(a,b)=>a.map((v,k)=>at(v,b[k]))
  const day=[1,0,0],dusk=[0,1,0],night=[0,0,1]
  switch(i){
    case 0:
      return [line([-19.232,70.627,152.7,-1.14,30.45,-.45,42.182],[-43.36,55.828,122.763,-5.166,22.733,-3.261,42.24]),day]
    case 1:
      return [line([-76.95,38.484,55.022,-16.015,11.499,-11.712,42.837],[-58.213,26.332,31.991,-13.841,10.982,-8.196,43.521]),day]
    case 2:
      return [line([-33.47,5.917,-3.702,-49.268,7.894,-.685,42.684],[-38.776,6.151,-1.837,-49.268,7.861,-.685,49.431]),day]
    case 3:{
      const theta=at(.601,-.216),d=at(20.746,17.37)
      return [[d*sin(theta),at(15.863,21.06),d*cos(theta),.01,at(16.148,17.593),1.929,at(37.782,35.184)],day]
    }
    case 4:
      return [line([9.431,30.214,-66.728,-14.53,5.973,-3.416,44.833],[-8.814,36.456,-55.015,-16.933,4.41,-4.286,48.627]),day]
    case 5:{
      const a=.029*t+.057,X=1.359+15.4*sin(a),Z=28.11-5.368*cos(a)+4.46*sin(a)
      return [[X-at(9.46,6.362),at(2.312,1.474),Z+at(9.38,10.61),X-.632,at(1.533,1.192),Z+.54,at(31.275,28.134)],dusk]
    }
    case 6:{
      const v=Math.max(0,Math.min(1,(u-.12)*1.271)),glow=v*v*(3-2*v)
      return [line([-44.873,7.851,52.177,-3.039,9.432,.18,38.15],[-25.66,4.296,50.41,-2.663,9.031,.213,40.786]),[0,1-glow,glow]]
    }
    default:
      return [line([-39.872,5.547,-48.797,-1.927,5.776,-2.256,45.877],[-26.368,3.236,-53.636,-.135,5.849,-2.295,45.738]),night]
  }
}
