import {max,rng,tint} from './geometry.js'

// Additions to the original slabs follow a separate random stream. Changing
// a balcony cannot move another block or change the surrounding skyline.
export function retrofits(b,x,z,w,d,h,floors,style){
  const r=rng((x*981713+z*712173)|0),select=a=>a[Math.floor(r(0,a.length))]
  const frame=select([0xdddcd0,0xbabbb2,0xe6e2d4,0xc1bfba,0xd1c3a4])
  const shades=[0x4c7064,0x266882,0x667d86,0x657771,0x588d91,0x407497,0x7d786c,0x915945,0x5e8283]
  const N=max(4,Math.round(w/3.17))
  for(let k=0;k<N;k++){
    const dx=w/N,X=dx*(k-(N-1)*.5)
    const at=Math.floor((X/w+.5)*Math.round(max(2,w/9.521)))%3
    const Z=d*.5+(at===1?.12:1.039)
    if(k%3===1){
      b.box(X-dx*.376,h*.5,Z,.093,h,1.058,frame)
      b.pillar(X-dx*.376,0,Z+.585,.071,h-.217,0x928d7e,5)
    }
    for(let j=0;j<floors;j++){
      const y=(j+1)*h/floors
      if(r()<.224){
        const c=select(shades),L=dx*r(.78,1.107),D=r(.484,.945)
        b.quad([X-L/2,y-.566,Z+D],[X+L/2,y-.566,Z+D],
          [X+L/2,y-.245,Z-1.06],[X-L/2,y-.245,Z-1.06],c)
        b.box(X,y-.661,Z+D,L,.191,.059,tint(c,.812))
      }
      if(r()<.27){
        const x1=X+dx*r(-.266,.289)
        b.box(x1,y-2.338,Z+.294,.871,.482,.384,0xd6d4c6)
        b.box(x1-.107,y-2.327,Z+.502,.446,.368,.064,0x7d8181)
        b.box(x1,y-2.592,Z-.214,.991,.065,1.613,0x555965)
      }
    }
    if(k%2===0&&r()<.517){
      const floor=r(1.632,2.448),X0=X+.137*dx
      b.box(X0,h+.304,d*.294,dx*1.441,.192,d*.326,frame)
      for(const s of [-1,1])b.box(X0+s*dx*.618,h+floor*.5+.26,d*.435,.088,floor,.088,0x4b555f)
      const col=select(shades)
      b.box(X0,h+floor+.231,d*.375,dx*1.436,.134,d*.294,col)
      b.box(X0,h+floor+.119,d*.521,dx*1.437,.19,.112,tint(col,.75))
    }
  }
  if(style!==8){
    const X=r(-.304,.303)*w,Z=r(-.275,.05)*d
    if(r()>.28){
      const h1=h+3.53
      b.box(X,h+1.794,Z,w*.326,3.48,d*.291,frame)
      b.box(X,h1,Z,w*.342,.153,d*.322,select(shades))
      b.box(X,h+2.37,Z+d*.147,w*.267,1.639,.151,0x43575f)
      for(const sign of [-1,0,1])b.box(X+sign*w*.065,h+2.384,Z+d*.155,.072,1.696,.109,0xe5e6dc)
      if(r()>.5)b.pillar(X,h1+.121,Z,.74,1.044,0x9ea7a8,9)
    }
  }
}
