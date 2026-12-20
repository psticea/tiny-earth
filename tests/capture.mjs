import { test } from '@playwright/test'

// A paused Playwright clock needs a first frame before it can advance the flight.
export async function finishOpening(page) {
  await page.locator('canvas[data-frame]').waitFor()
  await page.clock.fastForward(20)
  await page.clock.fastForward(900)
  await page.locator('#settings').waitFor()
}

export async function selectBow(page) {
  const menu=page.locator('#settings')
  await menu.click()
  await page.getByRole('button',{name:'Bow',exact:true}).click()
  await menu.click()
}

// Passing frames are only needed when reviewing the artwork.
export async function capture(page,name) {
  if (process.env.TINY_EARTH_SHOTS==='1') {
    await page.screenshot({path:test.info().outputPath(`${name}.png`)})
  }
}
