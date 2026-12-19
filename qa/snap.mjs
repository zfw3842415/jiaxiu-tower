import {chromium} from 'playwright-core'
import {pathToFileURL} from 'url'
import {resolve} from 'path'
const [name='a',keys='',width='1440',height='900',...more]=process.argv.slice(2)
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
try{
const page=await browser.newPage({viewport:{width:+width,height:+height},deviceScaleFactor:1,acceptDownloads:true})
page.on('console',m=>console.log(m.type(),m.text().slice(0,1300)))
page.on('pageerror',e=>console.error(e.stack))
await page.goto(pathToFileURL(resolve('index.html')).href)
await page.waitForTimeout(950)
async function shot(n,k){
  for(const key of k)await page.keyboard.press(key)
  if(k.length)await page.waitForTimeout(2400)
  await page.screenshot({path:'qa/'+n+'.png',timeout:30000})
  console.log(n,await page.evaluate(()=>({width:document.querySelector('canvas').width,err:document.getElementById('err').textContent,time:performance.now().toFixed()})))
}
await shot(name,keys)
for(let k=0;k<more.length;k++)await shot(name+(k+1),more[k])
}finally{await browser.close()}
