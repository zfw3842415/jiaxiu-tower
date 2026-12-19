import {heritage} from './vantages.js'
// One transparent strip per complete label. Keep the original text in the
// button for screen readers, keyboard access, and platforms without masking.
export const labels=[
  '临水观楼','浮玉桥上','实景机位','自动环游',
  '桥上望楼','涵碧亭','桥拱石砌','飞檐彩绘','楼前望河','顺流远眺',
  ...heritage.map(v=>v.label),'初灯',
  '灯映浮玉','河湾全景','隔河望楼','远望南明桥','涵碧亭上空','回望北岸','临水塔影','航拍俯视',
  '超清','流畅','自动','高清','极致','晴昼','暮色','月夜','古风音乐','南明晚渡','调弦中…',
  '拖动旋转','滚轮缩放','按住看细节','单指旋转 · 双指缩放 · 长按看细节'
]
export const units=text=>Array.from(text).reduce((sum,ch)=>sum+(ch===' '?.25:ch==='·'?.5:1),0)
export const columns=Math.max(...labels.map(units))

export function caption(el,text){
  if(el.textContent!==text)el.textContent=text
  const i=labels.indexOf(text)
  if(i<0){el.classList.remove('caption');return}
  const n=units(text)
  el.style.setProperty('--ink-width',n+'em')
  el.style.setProperty('--ink-size',(columns/n*100)+'% '+(labels.length*100)+'%')
  el.style.setProperty('--ink-y',100*i/(labels.length-1)+'%')
  el.classList.add('caption')
}

export function installMenus(ink){
  // Load this sheet with the bundle, after the title and loading message.
  document.getElementById('ui').style.setProperty('--menu','url("'+ink+'")')
  for(const button of document.querySelectorAll('#riverbar button,#locations button,#details button,#quality button')){
    const text=button.lastChild
    const span=document.createElement('span')
    caption(span,text.textContent.trim())
    text.replaceWith(span)
  }
  for(const el of document.querySelectorAll('.tools .label,#tips span'))caption(el,el.textContent)
}
