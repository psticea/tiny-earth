import { test, expect } from '@playwright/test'
import { encounterId, encounters } from '../src/world.ts'
import { placeAt } from '../src/geography.ts'
import { readFile } from 'node:fs/promises'
import { Quaternion, Vector3 } from 'three'
import { capture, finishOpening } from './capture.mjs'

test.use({viewport:{width:390,height:844}})

// Cover each rig family, both surfaces and the three mouse replies on routine runs.
const representative=new Set([
  'tower','wall','niagara','bridge','peles','santa','colosseum',
  'elephant','penguin','dolphin','whale','kiwi','llama','lemur','camel','muskox','giraffe','otter',
])

test('steering into a bison starts one reaction and holding contact lets it finish',async ({page})=>{
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await page.goto('/?check=bison')
  const canvas=page.locator('canvas').first()
  const bison=async()=>JSON.parse(await canvas.getAttribute('data-frame')).targets.find(t=>t.name==='bison')
  await page.locator('#settings').waitFor()
  await expect(canvas).toHaveAttribute('data-frame',/bison/)
  await page.clock.pauseAt(new Date('2026-01-01T00:00:30Z'))
  const stick=await page.locator('.stick.left').boundingBox()
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
    {x:stick.x+stick.width/2+13,y:stick.y+stick.height/2-34},
  ]})
  for (let i=0;i<11;i++) await page.clock.fastForward(100)
  expect(await bison()).toMatchObject({active:true,variant:0})
  await capture(page,'bump')
  await page.clock.fastForward(2300)
  expect(await bison()).toMatchObject({active:false,variant:0})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
})

for (const site of encounters) {
  const name = encounterId(site)
  const tag=!representative.has(name) ? ['@extended'] : name==='santa'||name==='elephant' ? ['@smoke'] : []
  test(`tap and repeat ${name}`, {tag}, async ({page}) => {
    const errors = []
    page.on('pageerror',error=>errors.push(error.message))
    page.on('console',msg=>{ if (msg.type()==='error') errors.push(msg.text()) })
    await page.clock.install({time:new Date('2026-01-01T00:00:00Z')})
    await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'))
    await page.goto(`/?check=${name}`)
    const canvas = page.locator('main > canvas').first()
    const targets = async () => {
      const value=await canvas.getAttribute('data-frame')
      return value ? JSON.parse(value).targets : []
    }
    await finishOpening(page)
    await expect.poll(async ()=>{
      await page.clock.fastForward(100)
      return (await targets()).length
    },{timeout:20000}).toBe(encounters.length)
    const landing=JSON.parse(await canvas.getAttribute('data-frame'))
    const country={kiwi:'New Zealand',colosseum:'Italy',gastown:'Canada',peles:'Romania',beaver:'Canada',santa:'Arctic Ocean',
      muskox:'Russia',camel:'Mongolia',giraffe:'South Africa',otter:'Pacific Ocean'}[name]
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
    const gesture = async () => JSON.parse(await canvas.getAttribute('data-frame')).gesture
    expect(await active()).toEqual([name])
    if ('clearance' in site) expect(await gesture()).toBe(name==='santa' ? 'waveBack' : 'point')
    await capture(page,name)
    if (site.name==='dolphin') {
      await page.clock.fastForward(690)
      await capture(page,'splash')
    }
    await page.clock.fastForward(2300)
    expect(await active()).toEqual([])
    await tap()
    await page.clock.fastForward(290)
    expect(await active()).toEqual([name])
    expect((await targets()).find(t=>t.name===name).variant).toBe(1)
    if (site.name==='penguin') expect(await gesture()).toBe('waddle')
    if (site.name==='elephant') expect(await gesture()).toBe('shake')
    if ('clearance' in site) expect(await gesture()).toBe('clap')
    if (['tower','santa','peles','penguin','elephant','muskox','camel','giraffe','otter'].includes(name)) {
      await page.clock.fastForward(780)
      await capture(page,'second')
    }
    await tap()
    await page.clock.fastForward(720)
    expect((await targets()).find(t=>t.name===name).variant).toBe(2)
    if ('clearance' in site) expect(await gesture()).toBe('cheer')
    expect(await active()).toEqual([name])
    await capture(page,'variation')
    if (name==='tower') {
      await page.clock.fastForward(2000)
      const stick=await page.locator('.stick.left').boundingBox()
      const cdp=await page.context().newCDPSession(page)
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
        {x:stick.x+stick.width/2+13,y:stick.y+stick.height/2-34},
      ]})
      await page.clock.fastForward(1100)
      const tower=async()=> (await targets()).find(t=>t.name===name)
      expect(await tower()).toMatchObject({active:true,variant:3})
      await page.clock.fastForward(2300)
      expect(await tower()).toMatchObject({active:false,variant:3})
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }
    expect(errors).toEqual([])
  })
}
