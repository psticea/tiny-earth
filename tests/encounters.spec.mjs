import { test, expect } from '@playwright/test'
import { encounterId, encounters } from '../src/world.ts'
import { placeAt } from '../src/geography.ts'
import { readFile } from 'node:fs/promises'
import { Quaternion, Vector3 } from 'three'
import { capture, finishOpening } from './capture.mjs'
import { facts } from '../src/facts.ts'

test.use({viewport:{width:390,height:844}})

// Cover each rig family, both surfaces and the three mouse replies on routine runs.
const representative=new Set([
  'tower','wall','niagara','bridge','peles','santa','colosseum',
  'elephant','penguin','dolphin','whale','kiwi','llama','lemur','camel','muskox','giraffe','otter',
])

test('two-second hold opens a rotatable landmark and returns to Digger without a tap or time jump',async ({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('tiny-earth:language','ro')
    localStorage.setItem('tiny-earth:mouse','digger')
  })
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'))
  await page.goto('/?check=peles')
  await finishOpening(page)
  const frame=()=>page.locator('canvas[data-frame]').evaluate(c=>JSON.parse(c.dataset.frame))
  const tick=ms=>page.clock.fastForward(ms)
  const cdp=await page.context().newCDPSession(page)
  const touch=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{
    type,touchPoints:points.map(([x,y],id)=>({x,y,id})),
  })
  const start=await frame()
  expect(start.mouse).toBe('digger')
  const {x,y}=start.targets.find(t=>t.name==='peles')
  const dialog=page.locator('#study')
  await touch('touchStart',[x,y])
  await tick(1999)
  await expect(dialog).toBeHidden()
  await expect(page.locator('#study-hold')).toBeVisible()
  await tick(1)
  await expect(dialog).toBeVisible()
  await touch('touchEnd')
  await tick(100)
  await expect(dialog).toHaveAccessibleName(facts.peles.ro[0])
  await expect(page.locator('#study-fact')).toHaveText(facts.peles.ro[1])
  const panel=page.locator('#study-return')
  expect(await panel.boundingBox()).toEqual({x:0,y:422,width:390,height:422})
  const view=page.locator('#study-view canvas')
  const image=await view.screenshot()
  await touch('touchStart',[90,316])
  await touch('touchMove',[290,140])
  await touch('touchEnd')
  await tick(80)
  expect((await view.screenshot()).equals(image)).toBe(false)
  await capture(page,'study-turned')
  await page.setViewportSize({width:844,height:390})
  await tick(100)
  expect(await page.locator('#study-view').boundingBox()).toEqual({x:0,y:0,width:422,height:390})
  expect(await panel.boundingBox()).toEqual({x:422,y:0,width:422,height:390})
  await expect(page.locator('#study-fact')).toHaveText(facts.peles.ro[1])
  expect(await panel.evaluate(p=>p.scrollHeight<=p.clientHeight && p.scrollWidth<=p.clientWidth)).toBe(true)
  await capture(page,'study-landscape')
  await tick(30000)
  await expect(dialog).toBeVisible()
  await page.touchscreen.tap(810,50)
  await tick(80)
  await expect(dialog).toBeHidden()
  await page.setViewportSize({width:390,height:844})
  await tick(100)
  const restored=await frame()
  expect(restored).toMatchObject({pose:start.pose,world:start.world,lens:start.lens,mouse:start.mouse,moving:false})
  expect(restored.targets.find(t=>t.name==='peles').variant).toBe(-1)
  await page.touchscreen.tap(x,y)
  await tick(100)
  expect((await frame()).targets.find(t=>t.name==='peles').variant).toBe(0)
})

test('drag, pinch, cancellation and Globe cannot open an animal study',async ({page})=>{
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'))
  await page.goto('/?check=elephant')
  await finishOpening(page)
  const tick=ms=>page.clock.fastForward(ms)
  const {x,y}=await page.locator('canvas[data-frame]').evaluate(c=>JSON.parse(c.dataset.frame).targets.find(t=>t.name==='elephant'))
  const cdp=await page.context().newCDPSession(page)
  const touch=(type,...xs)=>cdp.send('Input.dispatchTouchEvent',{
    type,touchPoints:xs.map((x,id)=>({x,y,id})),
  })
  const dialog=page.locator('#study')
  await touch('touchStart',x)
  await tick(400)
  await touch('touchCancel')
  await tick(3300)
  await expect(dialog).toBeHidden()
  await touch('touchStart',x)
  await touch('touchStart',x,60)
  await tick(3100)
  await touch('touchEnd')
  await expect(dialog).toBeHidden()
  await touch('touchStart',x)
  await touch('touchMove',x-52)
  await tick(3100)
  await expect(dialog).toBeHidden()
  await touch('touchEnd')
  await page.locator('#globe').tap()
  await tick(1000)
  await touch('touchStart',x)
  await tick(3100)
  await expect(dialog).toBeHidden()
  await touch('touchCancel')
})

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
    await page.mouse.move(target.x,target.y)
    await page.mouse.down()
    await page.clock.fastForward(2050)
    await page.mouse.up()
    await expect(page.locator('#study')).toHaveAccessibleName(facts[site.name].en[0])
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('Escape')
    await page.clock.fastForward(60)
    await expect(page.locator('#study')).toBeHidden()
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
