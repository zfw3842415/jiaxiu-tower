import {readFile} from 'node:fs/promises'
import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {heritage} from './vantages.js'

export async function mapPaths(inline){
  const painter=await build({entryPoints:['src/paint-worker.js'],write:false,bundle:true,format:'iife',minify:true,target:'es2020'})
  const {sha256}=JSON.parse(await readFile('materials/recipe.json','utf8'))
  Object.assign(sha256,JSON.parse(await readFile('materials/carvings.json','utf8')).sha256)
  Object.assign(sha256,JSON.parse(await readFile('materials/visibility.json','utf8')).sha256)
  const flora=JSON.parse(await readFile('materials/flora.json','utf8'))
  Object.assign(sha256,flora.sha256)
  async function url(name){
    const file=await readFile('materials/'+name)
    const hash=createHash('sha256').update(file).digest('hex')
    if(sha256[name]&&hash!==sha256[name])throw Error('Stale material recipe: '+name)
    const mime=name.endsWith('.json')?'application/json':'image/webp'
    return JSON.stringify(inline?'data:'+mime+';base64,'+file.toString('base64'):'./materials/'+name+'?v='+hash.slice(0,10))
  }
  await url('flora.webp') // The small visibility atlas is embedded in both editions.
  return {__PAINTER__:JSON.stringify(painter.outputFiles[0].text),__INLINE_HD__:String(inline),
    __STONE__:await url('jiaxiu.webp'),__CLOUDS__:await url('clouds.webp'),__SUMMER__:await url('summer.webp'),
    __CARVINGS__:await url('carvings.webp'),__VISIBILITY__:await url('visibility.webp'),
    __PATINA__:await url('patina.webp'),__RIVERSIDE__:await url('riverside.webp'),__WESTBANK__:await url('westbank.webp'),
    __SPRAYS__:JSON.stringify(flora.forms.map(f=>f.sprays)),
    __BUDS__:await url('flora.json'),__BALCONIES__:await url('balconies.webp')}
}

// Keep the loading screen self-contained ahead of the Three.js bundle.
export async function pageTemplate(){
  let html=await readFile('src/index.html','utf8')
  html=html.replace('<!-- closeups -->',heritage.map(({label,slug})=>
    '<button data-spot="'+slug+'">'+label+'</button>').join(''))
  for(const file of ['title.png','seal.png','loading.png']){
    const data=await readFile('src/'+file,'base64')
    html=html.replace('src="./'+file+'"','src="data:image/png;base64,'+data+'"')
  }
  return html
}
