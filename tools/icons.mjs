import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

const artwork=await readFile('tools/icon.svg','utf8')
// Android can crop to a circle with a diameter of only 80% of the tile.
const maskable=artwork.replace('viewBox="0 0 512 512"', 'viewBox="-68 -82 648 648"')
for (const [name,size,source] of [
  ['icon-192',192,artwork], ['icon-512',512,artwork],
  ['apple-touch-icon',180,artwork], ['icon-maskable',512,maskable],
]) {
  await sharp(Buffer.from(source),{density:288}).resize(size,size).removeAlpha()
    .png({compressionLevel:9}).toFile(`public/${name}.png`)
}
