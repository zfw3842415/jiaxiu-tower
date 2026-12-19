// Use the short edge for touch devices so turning the phone does not
// switch profiles. Resizing a desktop browser alone never makes it a phone.
export function identifyDevice({mobile,ua,touch,coarse,shortEdge}){
  if(mobile||/iPhone|iPod|Android.+Mobile|Windows Phone|Mobile.+Firefox/i.test(ua))return 'phone'
  if(touch&&coarse)return shortEdge<=600?'phone':'tablet'
  return 'desktop'
}
const offThread=typeof document==='undefined'
export const device=offThread?globalThis.name:identifyDevice({
  mobile:navigator.userAgentData?.mobile,ua:navigator.userAgent,
  touch:navigator.maxTouchPoints>0,coarse:matchMedia('(pointer:coarse)').matches,
  shortEdge:Math.min(screen.width||innerWidth,screen.height||innerHeight)
})
export const phone=device==='phone'
if(!offThread)document.body.dataset.device=device
