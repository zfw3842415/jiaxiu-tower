import sheetUrl from './lettering.png'
import {inscriptions} from './inscriptions.js'

const sheet=typeof Image!=='undefined'?new Image():null

// Only the 3D plaques need to wait for this sheet. The header is static HTML.
export async function prepareLettering(){
  await new Promise((resolve,reject)=>{
    sheet.onload=resolve
    sheet.onerror=()=>reject(new Error('Lettering sheet could not be decoded'))
    sheet.src=sheetUrl
  })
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
