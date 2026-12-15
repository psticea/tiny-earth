import { test } from '@playwright/test'

// Passing frames are only needed when reviewing the artwork.
export async function capture(page,name) {
  if (process.env.TINY_EARTH_SHOTS==='1') {
    await page.screenshot({path:test.info().outputPath(`${name}.png`)})
  }
}
