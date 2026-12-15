import { test, expect } from '@playwright/test'
import { encounterId, encounters } from '../src/world.ts'
import { placeAt } from '../src/geography.ts'
import { readFile } from 'node:fs/promises'
import { Quaternion, Vector3 } from 'three'

test.use({viewport:{width:390,height:844}})

test('steering into a bison starts one reaction and holding contact lets it finish',async ({page},info)=>{
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await page.goto('/?check=bison')
  const canvas=page.locator('canvas').first()
  const bison=async()=>JSON.parse(await canvas.getAttribute('data-frame')).targets.find(t=>t.name==='bison')
  await expect(canvas).toHaveAttribute('data-frame',/bison/)
  await page.clock.pauseAt(new Date('2026-01-01T00:00:30Z'))
  const stick=await page.locator('.stick.left').boundingBox()
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
    {x:stick.x+stick.width/2+13,y:stick.y+stick.height/2-34},
  ]})
  for (let i=0;i<11;i++) await page.clock.fastForward(100)
  expect(await bison()).toMatchObject({active:true,variant:0})
  await page.screenshot({path:info.outputPath('bump.png')})
  await page.clock.fastForward(2300)
  expect(await bison()).toMatchObject({active:false,variant:0})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
})

for (const site of encounters) {
  const name = encounterId(site)
  test(`tap and repeat ${name}`, async ({page},info) => {
    const errors = []
    page.on('pageerror',error=>errors.push(error.message))
    page.on('console',msg=>{ if (msg.type()==='error') errors.push(msg.text()) })
    await page.clock.install({time:new Date('2026-01-01T00:00:00Z')})
    await page.goto(`/?check=${name}`)
    const canvas = page.locator('main > canvas').first()
    const targets = async () => {
      const value=await canvas.getAttribute('data-frame')
      return value ? JSON.parse(value).targets : []
    }
    await expect(canvas).toHaveAttribute('data-frame',/targets/)
    await expect.poll(async ()=>(await targets()).length,{timeout:20000}).toBe(encounters.length)
    await page.clock.pauseAt(new Date('2026-01-01T00:00:30Z'))
    const landing=JSON.parse(await canvas.getAttribute('data-frame'))
    const country={kiwi:'New Zealand',colosseum:'Italy',gastown:'Canada',peles:'Romania',beaver:'Canada',santa:'Arctic Ocean'}[name]
    if (country) {
      const places=JSON.parse(await readFile('public/places.json','utf8'))
      const p=new Vector3(0,1,0).applyQuaternion(new Quaternion().fromArray(landing.pose))
      expect(placeAt(places,Math.asin(p.y)*180/Math.PI,Math.atan2(p.x,p.z)*180/Math.PI))
        .toBe(country)
      expect(placeAt(places,site.lat,site.lon)).toBe(country)
    }
    if ('immersion' in site) expect(landing.swim).toBeGreaterThan(.95)
    else expect(landing.depth).toBe(0)
    const target = (await targets()).find(site=>site.name===name)
    const tap = () => page.touchscreen.tap(target.x,target.y)
    await tap()
    await page.clock.fastForward(site.name==='dolphin' ? 690 : 840)
    const active = async () => (await targets()).filter(site=>site.active).map(site=>site.name)
    expect(await active()).toEqual([name])
    await page.screenshot({path:info.outputPath(`${name}.png`)})
    if (site.name==='dolphin') {
      await page.clock.fastForward(690)
      await page.screenshot({path:info.outputPath('splash.png')})
    }
    await page.clock.fastForward(2300)
    expect(await active()).toEqual([])
    await tap()
    await page.clock.fastForward(290)
    expect(await active()).toEqual([name])
    if ('height' in site) {
      expect((await targets()).find(t=>t.name===name).variant).toBe(1)
      await tap()
      await page.clock.fastForward(720)
      expect((await targets()).find(t=>t.name===name).variant).toBe(2)
      expect(await active()).toEqual([name])
      await page.screenshot({path:info.outputPath('variation.png')})
    }
    expect(errors).toEqual([])
  })
}
