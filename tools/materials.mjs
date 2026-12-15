// node tools/materials.mjs — four independent, repeating masks, not a colour image.
import { createCanvas, Path2D } from '@napi-rs/canvas'
import sharp from 'sharp'

const size = 1024
const tau = Math.PI * 2
const { sin, cos } = Math
const canvas = createCanvas(size, size)
const ctx = canvas.getContext('2d')
const pixels = Buffer.alloc(size * size * 4)
let seed = 79341
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
const range = (a, b) => a + random() * (b - a)

// Paint every stroke crossing an edge with the same brush on the opposite edge.
function scatter(count, reach, paint) {
  for (let i = 0; i < count; i++) {
    const x = random() * size, y = random() * size
    const start = seed
    for (let u = x < reach ? x + size : x; u > -reach; u -= size) {
      for (let v = y < reach ? y + size : y; v > -reach; v -= size) {
        ctx.save()
        ctx.translate(u, v)
        seed = start
        paint(x, y)
        ctx.restore()
      }
    }
  }
}

function ink(strength) {
  ctx.globalAlpha = Math.abs(strength)
  ctx.fillStyle = strength > 0 ? 'white' : 'black'
}

function dab(x, y, rx, ry, strength) {
  ink(strength)
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, tau)
  ctx.fill()
}

function ground() {
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, size, size)
  scatter(650, 98, () => {
    ctx.rotate(range(-1, 1))
    dab(0, 0, range(14, 94), range(8, 40), range(-.085, .085))
  })
}

function pack(channel, field) {
  const data = ctx.getImageData(0, 0, size, size).data
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      const tone = data[i] + field(x * tau / size, y * tau / size)
      pixels[i + channel] = Math.max(4, Math.min(252, 4 * Math.round(tone / 4)))
    }
  }
}

// Sand: wind-cut lips, interrupted by little seams of coarse and fine quartz.
ground()
scatter(1800, 38, () => {
  ctx.rotate(range(-.55, .45))
  const scale = range(.55, 1.75)
  for (let i = 0; i < 9; i++) {
    const r = range(.6, 1.55) * scale
    const x = range(-26, 26), y = range(-7, 7)
    dab(x, y, r * 1.28, r, range(-.6, -.16))
    dab(x - r * .4, y - r * .6, r, r * .73, range(.25, .87))
  }
})
pack(0, (x, y) => {
  const bend = .085 * sin(3*x + 2*y) + .06 * cos(4*x - y) + .018 * sin(8*x + 3*y)
  const phase = 13 * (y + bend) - 2*x + .37 * sin(7*y - x)
  const lip = sin(phase + .65 * sin(phase))
  return (23 * lip + 7 * sin(phase * 2)) * (.7 + .3 * cos(3*y - x))
    + 6 * cos(7*x + 9*y + 11*bend)
})

// Meadow: little pools of stippled moss and groups of bent, tapered blades.
ground()
scatter(380, 60, () => {
  const tone = range(-.36, .29)
  ctx.rotate(random() * tau)
  for (let i = 0; i < 32; i++) {
    const r = range(1.3, 6)
    const x = range(-39, 39), y = range(-20, 20)
    dab(x, y, r, r * .8, tone)
    if (i % 3 === 0) dab(x - 1, y - 2, r * .62, r * .46, .24)
  }
})
scatter(530, 54, (x, y) => {
  ctx.rotate(.55 * sin((x + 2*y) * tau / size) + range(-.68, .68))
  const spread = range(.53, 1.24)
  ctx.scale(spread, spread)
  dab(0, 1, 11, 4, -.15)
  const blades = Math.floor(range(3, 7))
  for (let j = 0; j < blades; j++) {
    const s = j / (blades - 1) - .5
    const h = range(9, 23) * (1 - .55 * s * s), w = range(2, 4.6)
    ctx.save()
    ctx.translate(11 * s, range(-2, 2))
    ctx.rotate(1.65 * s + range(-.18, .18))
    const blade = new Path2D()
    blade.moveTo(0, 0)
    blade.quadraticCurveTo(-w, -h * .52, 4, -h)
    blade.quadraticCurveTo(w + 1, -h * .35, 0, 0)
    ink(range(-.61, -.32))
    ctx.fill(blade)
    ink(range(.39, .79))
    ctx.translate(-1.3, -2.3)
    ctx.fill(blade)
    ctx.restore()
  }
})
pack(1, (x, y) => 8 * sin(5*x + 4*y + 2*cos(3*y)) + 5 * cos(7*y - 3*x))

// Stone: flattened chips with a broken mineral lip and a soft, inset shadow.
ground()
scatter(280, 72, () => {
  ctx.rotate(range(-1, 1))
  for (let i = 0; i < 8; i++) {
    const r = i ? range(1.2, 6) : range(6, 17)
    ctx.save()
    ctx.translate(range(-31, 31), range(-23, 23))
    ctx.scale(r, r * range(.49, .94))
    dab(.1, .22, 1.13, 1, -.15)
    const chip = new Path2D()
    chip.moveTo(-1, 0)
    chip.quadraticCurveTo(-.88, -.97, range(-.4, .32), -.91)
    chip.quadraticCurveTo(1.05, range(-.85, -.42), 1, .13)
    chip.quadraticCurveTo(.91, .96, range(0, .53), .93)
    chip.quadraticCurveTo(-1.07, .87, -1, 0)
    ink(range(-.68, -.35))
    ctx.fill(chip)
    ctx.translate(-.11, -.26)
    ink(range(.1, .56))
    ctx.fill(chip)
    dab(-.32, -.57, .45, .16, range(.32, .72))
    ctx.restore()
  }
})
pack(2, (x, y) => {
  const seam = 9*y - 4*x + 1.4 * cos(3*x - 2*y) + .38 * sin(9*x + 11*y)
  return 10 * sin(seam) + 5 * cos(2*seam) + 6 * sin(5*x + 4*y)
})

// Pool light: bend a periodic net, varying both the width and focus of its rays.
// Keep alpha well above zero to preserve RGB precision on premultiplied decoders.
const cells = 14
const sites = Array.from({ length: cells * cells }, () => [range(.12, .88), range(.12, .88)])
function pool(x, y) {
  const u = x * cells / tau + .18 * sin(5*y + 2*x) + .085 * cos(11*x - 5*y)
  const v = y * cells / tau + .26 * cos(4*x - 3*y) + .085 * sin(9*x + 7*y)
  let a = Infinity, b = Infinity
  for (let j = Math.floor(v) - 2; j <= Math.floor(v) + 2; j++) {
    for (let i = Math.floor(u) - 2; i <= Math.floor(u) + 2; i++) {
      const [dx, dy] = sites[(j + cells) % cells * cells + (i + cells) % cells]
      const d = (i + dx - u)**2 + (j + dy - v)**2
      if (d < a) { b = a; a = d }
      else if (d < b) b = d
    }
  }
  const focus = .5 + .26 * sin(4*x + 6*y) + .23 * cos(7*x - 3*y)
  const edge = (Math.sqrt(b) - Math.sqrt(a)) / (.065 + .14 * (1 - focus))
  return (36 + 86 * focus) / (1 + edge * edge) - 5 * cos(3*x - 4*y)
}
ctx.fillStyle = '#808080'
ctx.fillRect(0, 0, size, size)
pack(3, pool)

await sharp(pixels, { raw: { width: size, height: size, channels: 4 } })
  .webp({ lossless: true, effort: 6 }).toFile('public/materials.webp')

// One tile, three fabrics: plain weave, diagonal denim twill and soft felt.
const loom=192
const threads=Buffer.alloc(loom*loom*3)
const yarn=Array.from({length:48},()=>range(-16,16))
for(let y=0;y<loom;y++) for(let x=0;x<loom;x++) {
  const i=3*(x+loom*y)
  const u=tau*x/loom, v=tau*y/loom
  const warp=48*u+.36*sin(5*v+u), weft=48*v+.28*cos(3*u-2*v)
  const over=sin(warp/2)*sin(weft/2)
  const dye=8*cos(7*u+3*v)+5*sin(4*v-5*u)+range(-32,32)
  const slub=yarn[x>>2]+yarn[y>>2]
  threads[i]=128+dye+slub*.6-21*(cos(warp)+cos(weft))+18*over
  threads[i+1]=128+dye+slub+17*cos((warp-weft)/3)-21*cos(warp)
  threads[i+2]=128+dye+range(-42,42)+12*cos(19*u+13*v)
}
await sharp(threads,{raw:{width:loom,height:loom,channels:3}}).png().toFile('src/cloth.png')
