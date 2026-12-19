import {paintFacades} from './paint.js'

self.onmessage=({data:phone})=>{
  const atlas=paintFacades(phone)
  self.postMessage(atlas,[atlas.pixels.buffer])
}
