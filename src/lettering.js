import sheetUrl from './lettering.png'
import {inscriptions} from './inscriptions.js'

const sheet=new Image()

// Always finish decoding before the first WebGL frame. The page and scene
// use the same artwork even on devices with no local calligraphy fonts.
export async function prepareLettering(){
  await new Promise((resolve,reject)=>{
    sheet.onload=resolve
    sheet.onerror=()=>reject(new Error('Lettering sheet could not be decoded'))
    sheet.src=sheetUrl
  })
  for(const label of document.querySelectorAll('h1 [data-ink]')){
    const text=label.textContent
    const [x,y,w,h]=inscriptions[text]
    const ink=document.createElement('canvas')
    ink.setAttribute('aria-hidden','true')
    label.append(ink)
    label.classList.add('inked')
    function paint(){
      const box=ink.getBoundingClientRect()
      ink.width=Math.max(1,Math.round(box.width*devicePixelRatio))
      ink.height=Math.max(1,Math.round(box.height*devicePixelRatio))
      const ctx=ink.getContext('2d')
      ctx.imageSmoothingQuality='high'
      ctx.drawImage(sheet,x,y,w,h,0,0,ink.width,ink.height)
    }
    paint()
    window.addEventListener('resize',paint)
  }
}

export function paintLettering(ctx,text,gradient){
  const region=inscriptions[text]
  if(!region||!sheet.naturalWidth)return false
  const [, ,w,h]=region
  const ink=document.createElement('canvas')
  ink.width=w;ink.height=h
  const pen=ink.getContext('2d')
  pen.drawImage(sheet,...region,0,0,w,h)
  pen.globalCompositeOperation='source-in'
  pen.fillStyle=gradient
  pen.fillRect(0,0,w,h)
  ctx.drawImage(ink,0,0,ctx.canvas.width,ctx.canvas.height)
  return true
}
