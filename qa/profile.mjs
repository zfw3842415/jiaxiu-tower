// Create an instrumented page for qa/startup.mjs without changing releases.
import {build} from 'esbuild'
import {pageTemplate,mapPaths} from '../src/template.js'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
let code=await readFile('src/main.js','utf8')
for(const [label,needle] of [
  ['load','installMenus(menuInk)'],['app','const atlas=facadeTexture()'],
  ['renderer','const world=makeWorld'],['models','for(const part of await models)'],
  ['island',"collect('鳌矶'"],['trees',"collect('庭树与柳'"],['bank',"collect('西湖路"],
  ['city','const buildings=new Batch'],['district','const district=buildings.mesh'],
  ['materials','await world.districtReady'],['bake','let finishShadows=world.bake(sets'],['atlas','uni.atlas.value=await atlas'],
  ['hills','woodland(world)'],['river','const boat=ferry'],['resize','window.addEventListener(\'resize\''],
  ['init','canvas.addEventListener(\'webglcontextlost\''],['draw','  world.draw(elapsed,dirty'],
  ['done','    el(\'loader\').hidden=true\n    document.body']
]){
  if(!code.includes(needle))throw Error(needle)
  code=code.replace(needle,(label==='draw'?'if(frame===0)':'')+"performance.mark('"+label+"')\n"+needle)
}
const probe={
  name:'measure-draw',
  setup(builder){
    builder.onLoad({filter:/world\.js$/},async ({path})=>{
      let source=await readFile(path,'utf8')
      for(const [name,match] of [
        ['compile','scene.add(sample,vehicle)'],['queued','renderer.getContext().flush()'],
        ['plaza','reflectPlaza(camera,interactive)'],['mirror','pass(reflected,rt,mirror,moving)'],
        ['direct','pass(camera,output,direct,moving)'],['present','present(output,phase,uni.quality.value)']
      ]){
        if(!source.includes(match))throw Error(match)
        source=source.replace(match,"if(!document.body.classList.contains('ready'))performance.mark('"+name+"')\n"+match)
      }
      source=source.replace('project(shadowMap,sunCam)','for(const p of renderer.info.programs)performance.mark("pre-shadow "+p.id+" "+p.isReady());project(shadowMap,sunCam)')
      return {contents:source}
    })
  }
}
const buildOptions={define:await mapPaths(false),plugins:[probe],loader:{'.png':'dataurl','.webp':'dataurl'},
  stdin:{contents:code,resolveDir:resolve('src')},bundle:true,minify:true,write:false,format:'iife'}
const result=await build(buildOptions)
await writeFile('qa/profile.html',(await pageTemplate()).replace('<!-- bundle -->',()=>'<script>'+result.outputFiles[0].text+'</script>'))
