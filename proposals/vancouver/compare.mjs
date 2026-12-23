import { fileURLToPath } from 'node:url'
import { writeFile } from 'node:fs/promises'
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas'

const local = path => fileURLToPath(new URL(path, import.meta.url))
GlobalFonts.registerFromPath(local('../../public/nunito/nunito-latin-wght-normal.woff2'), 'Nunito')
const columns = [
  ['original', 'Original', 'Gastown from the water'],
  ['a', 'A  /  Ridge air', 'Look at the trees behind the clock'],
  ['b', 'B  /  Inlet wash', 'Follow the water along the shore'],
]
const width = 780, top = 180, height = 1060
const sheet = createCanvas(width * 3 + 128, height + 216)
const ctx = sheet.getContext('2d')
ctx.fillStyle = '#fff7e4'
ctx.fillRect(0, 0, sheet.width, sheet.height)
for (const [i, [name, title, cue]] of columns.entries()) {
  const image = await loadImage(local(`./images/${name}.png`))
  if (image.width !== width || image.height !== 1688) throw new Error(`Unexpected size: ${name}`)
  const x = 40 + i * (width + 24)
  ctx.fillStyle = '#174c61'
  ctx.font = 'bold 48px Nunito'
  ctx.fillText(title, x, 62)
  ctx.font = '34px Nunito'
  ctx.fillText(cue, x, 108)
  ctx.drawImage(image, 0, top, width, height, x, 136, width, height)
}
ctx.font = 'bold 32px Nunito'
ctx.fillText('Tiny Earth   /   Vancouver, Canada', 40, sheet.height - 29)
ctx.textAlign = 'right'
ctx.font = '32px Nunito'
ctx.fillText('Same phone crop, 60° bearing, Normal zoom, daylight', sheet.width - 40, sheet.height - 29)
await writeFile(local('./comparison.png'), await sheet.encode('png'))
