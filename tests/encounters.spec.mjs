import { test, expect } from '@playwright/test'
import { encounterId, encounters } from '../src/world.ts'

test.use({viewport:{width:390,height:844}})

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
    await expect.poll(async ()=>(await targets()).length,{timeout:15000}).toBe(31)
    await page.clock.pauseAt(new Date('2026-01-01T00:00:30Z'))
    const landing=JSON.parse(await canvas.getAttribute('data-frame'))
    if (site.name==='dolphin'||site.name==='turtle') expect(landing.swim).toBeGreaterThan(.95)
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
