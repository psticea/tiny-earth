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
    const targets = async () => JSON.parse(await canvas.getAttribute('data-frame')).targets
    await expect(canvas).toHaveAttribute('data-frame',/targets/)
    await expect.poll(async ()=>(await targets()).length).toBe(16)
    await page.clock.pauseAt(new Date('2026-01-01T00:00:30Z'))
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
