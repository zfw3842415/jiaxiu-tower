import {readFile} from 'node:fs/promises'
import {build} from 'esbuild'

export async function mapPaths(inline){
  const painter=await build({entryPoints:['src/paint-worker.js'],write:false,bundle:true,format:'iife',minify:true,target:'es2020'})
  const {sha256}=JSON.parse(await readFile('materials/recipe.json','utf8'))
  const url=async name=>JSON.stringify(inline
    ? 'data:image/webp;base64,'+await readFile('materials/'+name,'base64')
    : './materials/'+name+'?v='+sha256[name].slice(0,10))
  return {__PAINTER__:JSON.stringify(painter.outputFiles[0].text),__INLINE_HD__:String(inline),__STONE__:await url('jiaxiu.webp'),__CLOUDS__:await url('clouds.webp')}
}

// Keep the loading screen self-contained ahead of the Three.js bundle.
export async function pageTemplate(){
  let html=await readFile('src/index.html','utf8')
  for(const file of ['title.png','seal.png','loading.png']){
    const data=await readFile('src/'+file,'base64')
    html=html.replace('src="./'+file+'"','src="data:image/png;base64,'+data+'"')
  }
  return html
}
