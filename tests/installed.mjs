// Run after the production build. The dev server intentionally has no worker.
import assert from 'node:assert/strict'
import { readFile, readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { unzlibSync } from 'fflate'
import { earth } from '../src/world.ts'
import { placeAt } from '../src/geography.ts'
import { chromium } from '@playwright/test'
import { preview } from 'vite'

const files=await readdir('dist',{recursive:true,withFileTypes:true})
const sizes=await Promise.all(files.filter(file=>file.isFile()).map(file=>stat(join(file.parentPath,file.name))))
const packaged=sizes.reduce((total,file)=>total+file.size,0)
console.log('Packaged bytes',packaged)
assert.ok(packaged<=17000000,'Complete build exceeds 17 MB')
for (const file of Object.values(earth.assets).filter(file=>file.endsWith('.glb'))) {
  const original=await readFile(join('public',file))
  const packed=await readFile(join('dist',`${file}.zlib`))
  assert.ok(original.equals(unzlibSync(packed)),`${file} changed during packaging`)
}

const server=await preview({base:'/tiny-earth/',preview:{host:'127.0.0.1',port:0}})
let browser
try {
  browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:3})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('requestfailed',r=>errors.push(`${r.url()} ${r.failure()?.errorText}`))
  await page.addInitScript(()=>{
    const observer=new MutationObserver(()=>{
      if (!document.querySelector('main:not([inert])')) return
      performance.mark('playable')
      observer.disconnect()
    })
    observer.observe(document,{subtree:true,attributeFilter:['inert']})
  })
  let requests=0
  await page.route('**/birch.glb.zlib',route=>++requests===1
    ? route.fulfill({status:503}) : route.continue())
  await page.route('**/oak.glb.zlib',async route=>{
    const image=await page.locator('#opening img').boundingBox()
    assert.ok(image && Math.abs(image.y+image.height/2-852/2)<1,'Loading globe must align with the live globe')
    assert.ok(await page.locator('#settings').isHidden())
    await route.continue()
  })
  await page.goto(server.resolvedUrls.local[0],{waitUntil:'networkidle'})
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null,null,{timeout:30000})
  assert.ok(requests>=2,'A temporary model failure blocked the remaining encounters')
  const session=await page.context().newCDPSession(page)
  const {installabilityErrors}=await session.send('Page.getInstallabilityErrors')
  assert.deepEqual(installabilityErrors,[])
  const download=await page.evaluate(()=>{
    const requests=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
    const total=entries=>entries.reduce((sum,r)=>sum+r.transferSize,0)
    const ready=performance.getEntriesByName('playable','mark')[0].startTime
    return {
      first:total(requests.filter(r=>r.responseEnd<=ready)),
      full:total(requests),
      audioBeforeGesture:requests.filter(r=>r.name.endsWith('.mp3')).length,
    }
  })
  console.log('Transfer bytes',download)
  assert.ok(download.first>0 && download.first<8000000 && download.full<=17000000)
  assert.equal(download.audioBeforeGesture,0)
  const recentStarts=()=>page.evaluate(()=>localStorage.getItem('tiny-earth:recent-starts').split(',').map(Number))
  const online=await recentStarts()
  assert.equal(online.length,1)
  await page.locator('#settings').tap()
  assert.equal(await page.locator('#mice [value=digger]').getAttribute('aria-pressed'),'true')
  await page.getByRole('button',{name:'Stripes'}).tap()
  assert.equal(await page.locator('#mice [value=stripes]').getAttribute('aria-pressed'),'true')
  await page.locator('#mute').tap()
  const defaults=['#cycle','#explore-borders','#explore-names']
  for (const id of defaults) {
    assert.equal(await page.locator(id).getAttribute('aria-checked'),'true')
    await page.locator(id).tap()
  }
  await page.locator('#zoom-detail').tap()
  await page.getByRole('button',{name:'Română'}).tap()
  await page.context().setOffline(true)
  const response=await page.reload({waitUntil:'networkidle'})
  assert.equal(response.fromServiceWorker(),true)
  await page.locator('#settings').waitFor()
  assert.deepEqual(errors,[])
  assert.equal(await page.locator('#mute').getAttribute('aria-checked'),'false')
  for (const id of defaults) {
    assert.equal(await page.locator(id).getAttribute('aria-checked'),'false')
  }
  assert.equal(await page.locator('#mice [value=stripes]').getAttribute('aria-pressed'),'false')
  assert.equal(await page.locator('#mice [value=digger]').getAttribute('aria-pressed'),'true')
  assert.equal(await page.locator('#mice [value=stripes] span').textContent(),'Dungi')
  await page.locator('#settings').tap()
  await page.locator('#explore-names').tap()
  await page.getByRole('button',{name:'Dungi'}).tap()
  await page.getByRole('button',{name:'Excavator'}).tap()
  assert.ok(await page.locator('#mice [value=digger] img').evaluate(img=>img.naturalWidth>=48))
  assert.equal(await page.locator('#mice [value=digger]').getAttribute('aria-pressed'),'true')
  await page.getByRole('button',{name:'Fundiță'}).tap()
  await page.locator('#settings').tap()
  assert.equal(await page.locator('#zoom-detail').getAttribute('aria-pressed'),'true')
  const places=JSON.parse(await readFile('public/places.json','utf8'))
  const offline=await recentStarts()
  assert.equal(offline.length,2)
  assert.equal(offline[0],online[0])
  assert.notEqual(offline[1],online[0])
  const [lat,lon]=earth.starts[offline[1]]
  await page.locator('#place').waitFor()
  assert.equal(await page.locator('#place').textContent(),places.ro[placeAt(places,lat,lon)])
  assert.equal(await page.locator('html').getAttribute('lang'),'ro')
  assert.ok(await page.evaluate(async()=> (await document.fonts.load('900 16px Nunito','Română și Franța')).length>=2))
  const banks=await page.evaluate(async()=>{
    const audio=new OfflineAudioContext(2,1,44100)
    const durations={}
    for (const name of ['rainforest','surf','mountain','snow']) {
      const response=await fetch(`audio/${name}.mp3`)
      const buffer=await audio.decodeAudioData(await response.arrayBuffer())
      durations[name]=buffer.duration
    }
    return durations
  })
  for (const [name,duration] of Object.entries(banks)) {
    assert.ok(duration>=(name==='snow' ? 1.28 : 13)-.01,`Incomplete offline audio: ${name}`)
  }
  await page.locator('#globe').tap()
  await page.locator('#pin').waitFor({state:'visible'})
  await page.waitForTimeout(400)
  await page.locator('#globe').tap()
  await page.waitForTimeout(1300)
  await page.keyboard.down('ArrowUp')
  const fps=await page.evaluate(async()=>{
    const start=performance.now()
    let count=0
    while (performance.now()-start<6000) {
      await new Promise(requestAnimationFrame)
      count++
    }
    const gl=document.querySelector('canvas').getContext('webgl2')
    const debug=gl.getExtension('WEBGL_debug_renderer_info')
    return [count*1000/(performance.now()-start),debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)]
  })
  await page.keyboard.up('ArrowUp')
  console.log('Offline travel FPS, renderer',fps)
  assert.deepEqual(errors,[])
  assert.equal(await page.locator('output').isVisible(),false)
} finally {
  await browser?.close()
  await server.close()
}
