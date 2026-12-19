import {build} from 'esbuild'
import {pageTemplate,mapPaths} from '../src/template.js'
import {readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'url'
import {resolve} from 'path'

export async function studio(width=1280,height=720){
  let code=await readFile('src/main.js','utf8')
  const last=code.lastIndexOf('requestAnimationFrame(step)')
  const instrument=`
    function shot(t,j,mode,pan){
      renderer.info.reset()
      boat(t);birds(t);drive(t)
      let [conf,light]=cameraPath(t)
      phase.set(...light)
      uni.blueHour.value=mode?.[3]||0
      if(j==='tour'){
        pose=presets()[0];dest={...pose}
        tour=false;pose.az=0;phase.set(0,1,0)
        select(3)
        updateCamera(1.7)
        updateCamera(t/.083)
        conf=null
      }
      if(Array.isArray(j)){conf=j;phase.set(...(mode??[1,0,0]))}
      if(conf){
        camera.position.fromArray(conf)
        camera.lookAt(...conf.slice(3,6))
        camera.fov=conf[6]
        camera.updateProjectionMatrix()
      }
      world.draw(t,true,true,Boolean(pan))
      const info=renderer.info.render
      return [camera.position.toArray(),info.triangles,info.calls,uni.reproject.value]
    }
    window.shot=shot
    window.cameraFloor=cameraFloor
    window.detailShot=t=>shot(t,...detailPath(t))
    // Fixed export dimensions independent of the interactive pixel budget.
    window.setPrintSize=(width,height)=>{
      if(Math.max(width,height)>maxSide)throw Error('Unsupported render size')
      renderer.setDrawingBufferSize(width,height,1)
      world.resize(canvas.width,canvas.height)
    }
    window.prepareArt=()=>{world.refine(3);uni.cloudMix.value=1}
    window.stage=scene
    window.views=photoPoses
    window.getAudio=score
  `
  code="import {cameraPath,detailPath} from '../qa/sequence.mjs'\nimport {score} from './music.js'\n"+code.slice(0,last)+instrument+code.slice(last+'requestAnimationFrame(step)'.length)
  const result=await build({define:await mapPaths(true),loader:{'.png':'dataurl','.webp':'dataurl'},stdin:{contents:code,resolveDir:resolve('src')},bundle:true,minify:true,write:false,format:'iife'})
  const html=(await pageTemplate()).replace('<!-- bundle -->',()=>'<script>'+result.outputFiles[0].text+'</script>')
  const path=resolve('qa/studio.html')
  await writeFile(path,html)
  const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
  const page=await browser.newPage({viewport:{width,height}})
  page.on('console',msg=>console.log(msg.type(),msg.text().slice(0,650)))
  page.on('pageerror',e=>console.error(e.stack))
  await page.goto(pathToFileURL(path).href)
  await page.waitForFunction(()=>typeof shot==='function')
  await page.evaluate(()=>window.prepareArt())
  await page.waitForSelector('body[data-maps=full][data-sky=volume][data-flora=full][data-balconies=full][data-leaves=models][data-carvings=full][data-visibility=full][data-patina=full][data-riverside=full][data-westbank=full][data-summer=full]')
  return {page,browser}
}
