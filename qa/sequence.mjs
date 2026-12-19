// Cut on groups of eight beats from 南明晚渡. Each move runs continuously
// across the whole shot. Light varies over the last bars of the piece.
export const shotLength=480/76,shotCount=8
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
