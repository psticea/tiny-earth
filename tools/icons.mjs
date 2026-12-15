import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

const artwork=await readFile('tools/icon.svg','utf8')
// Android can crop to a circle with a diameter of only 80% of the tile.
const maskable=artwork.replace('viewBox="0 0 512 512"', 'viewBox="-68 -82 648 648"')
// A crossed linen grain, baked once so it softens away at small sizes.
const side=1024
const grain=Buffer.alloc(side*side)
let seed=145
for (let y=0;y<side;y++) for (let x=0;x<side;x++) {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const warp=Math.sin(x*1.64+.27*Math.cos(y*.21))
  const weft=Math.sin(y*1.64+.3*Math.sin(x*.18))
  grain[y*side+x]=128+6*(warp+weft)+19*(seed/4294967296-.5)
}
const cloth=await sharp(grain,{raw:{width:side,height:side,channels:1}}).png().toBuffer()
for (const [name,size,source] of [
  ['icon-192',192,artwork], ['icon-512',512,artwork],
  ['apple-touch-icon',180,artwork], ['icon-maskable',512,maskable],
]) {
  const tile=await sharp(Buffer.from(source),{density:144})
    .composite([{input:cloth,blend:'overlay'}]).png().toBuffer()
  await sharp(tile).resize(size,size).removeAlpha().png({palette:true,colours:256,dither:.4})
    .toFile(`public/${name}.png`)
}
