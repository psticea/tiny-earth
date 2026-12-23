// Natural Earth public-domain layers. Keep the source archives out of the app.
import { mkdir } from 'node:fs/promises'
import { source } from './source.mjs'
import { createCanvas } from '@napi-rs/canvas'
import { unzipSync } from 'fflate'
import sharp from 'sharp'

await mkdir('.cache', { recursive: true })
await mkdir('public', { recursive: true })
const width = 1536, height = width / 2
const size = { width, height }

async function raster(name, layer) {
  const zip = await source(name, `https://naturalearth.s3.amazonaws.com/10m_raster/${layer}.zip`)
  const [tiff] = Object.values(unzipSync(zip, { filter: file => file.name.endsWith('.tif') }))
  return sharp(tiff).resize(size).raw().toBuffer()
}

const canvas = createCanvas(width * 3, height * 3)
const ctx = canvas.getContext('2d')
ctx.scale(canvas.width / 360, canvas.height / 180)
async function draw(name, layer, color = 'white') {
  const geo = JSON.parse(await source(`${name}.json`,
    `https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_${layer}.geojson`))
  ctx.fillStyle = color
  for (const { geometry } of geo.features) {
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
    for (const rings of polygons) {
      ctx.beginPath()
      for (const ring of rings) {
        ring.forEach(([lon, lat], i) => {
          if (i === 0) ctx.moveTo(lon + 180, 90 - lat)
          else ctx.lineTo(lon + 180, 90 - lat)
        })
        ctx.closePath()
      }
      ctx.fill('evenodd')
    }
  }
}
async function mask(name, layer, blur) {
  ctx.fillStyle = 'black'
  ctx.fillRect(0,0,360,180)
  await draw(name,layer)
  if (name === 'land') await draw('lakes','50m_lakes','black')
  const input=sharp(canvas.toBuffer('image/png')).removeAlpha().greyscale().resize(size)
  const pixels=await input.clone().blur(blur).raw().toBuffer()
  if (name==='land') {
    // Keep the heel, toe and narrow straits of Italy from blurring together.
    const crisp=await input.blur(.46).raw().toBuffer()
    for (let j=0;j<height;j++) {
      const lat=90-(j+.5)*180/height
      if (lat<35 || lat>46) continue
      for (let i=0;i<width;i++) {
        const lon=(i+.5)*360/width-180
        const weight=Math.min(1,lon-6,21-lon,lat-35,46-lat)
        if (weight<=0) continue
        const k=j*width+i
        pixels[k]=Math.round(pixels[k]+weight*(crisp[k]-pixels[k]))
      }
    }
  }
  return pixels
}
const coast = await mask('land','50m_land',1.2)
const offshore = await mask('shelf','10m_bathymetry_K_200',3)
const deep = await mask('deep','10m_bathymetry_J_1000',.5)

// Flood from the mid-Pacific through deep water only. Enclosed basins,
// lakes and narrow seas separated by a shallow sill are wading water.
const connected = Buffer.alloc(width * height)
const queue = new Int32Array(connected.length)
let count = 0
function visit(p) {
  if (deep[p] > 127 && coast[p] < 100 && !connected[p]) {
    connected[p] = 255
    queue[count++] = p
  }
}
visit(width*(height/2) + Math.round(width/12))
if (!count) throw new Error('Pacific seed not within bathymetry mask')
for (let i = 0; i < count; i++) {
  const p = queue[i]
  visit(p-width)
  visit(p+width)
  visit(p%width === 0 ? p+width-1 : p-1)
  visit(p%width === width-1 ? p-width+1 : p+1)
}
const ocean = await sharp(connected,{raw:{...size,channels:1}}).greyscale().blur(5).raw().toBuffer()
const hyp = await raster('relief.zip', 'HYP_LR')
const cover = await raster('vegetation.zip', 'NE2_LR_LC')
const data = Buffer.alloc(width * height * 3)
const clamp = v => Math.max(0, Math.min(1, v))
// Regional emphasis amplifies the measured hypsometric bands, rather than
// placing separate mountain meshes on top of the ground.
const ranges = [
  [57,-126,7,5,.32], [51,-117,5,4,.42], [43,-110,6,4,.38], [38,-106,4,4,.29],
  [5,-75,6,3,.35], [-8,-76,7,3,.44], [-16,-70,6,4,.47], [-29,-70,8,3,.51],
  [-42,-72,9,3,.36], [31,-6,2.8,5,.34], [46.25,9,1.35,5,.39],
  [29,80,2.2,5,.31], [28,87,2.4,7,.58], [28,95,2.3,4,.29],
  [-19,146,6,2.6,.22], [-29,152,6,2.8,.25], [-36,148,3,3.4,.27],
]
for (let j = 0; j < height; j++) {
  const lat = 90 - (j + .5) * 180 / height
  const nearby = ranges.filter(([y,,ry])=>Math.abs(lat-y)<ry*3)
  for (let i = 0; i < width; i++) {
    const lon = (i + .5) * 360 / width - 180
    const p = j * width + i, k = 3 * p
    const [r, g, b] = hyp.subarray(k, k + 3)
    const [red, green, blue] = cover.subarray(k, k + 3)
    // The hypsometric ramp progresses from green through ochre to grey/white.
    const upland = clamp((r - 139) / 74)
    const rock = clamp((190 - g) / 10 + (b - 170) / 32)
    const high = clamp((b - 192) / 30) * clamp((232 - r) / 6)
    let ridge = 0
    for (const [y,x,ry,rx,weight] of nearby) {
      if (Math.abs(lon-x) > rx*3) continue
      ridge = Math.max(ridge,weight*Math.exp(-(((lat-y)/ry)**2+((lon-x)/rx)**2)))
    }
    const heightBand = upland * (.065 + .13 * rock + .32 * high + ridge) * (1-.72*clamp((Math.abs(lat)-56)/8))
    const frost = clamp((blue - 209) / 24)
    const dry = clamp((red - green + 6) / 28)
    const vegetation = clamp((green - red - 10) / 46)
    // Red 0..100 encodes depth below sea level; 100..255 is the dry beach ramp.
    const depth = (.19 + .13 * offshore[p]/255 + .68 * ocean[p]/255) * clamp(1-coast[p]/120)
    data[k] = coast[p] < 120 ? Math.round(100*(1-depth)) : Math.round(100+155*(coast[p]-120)/135)
    data[k + 1] = Math.round(255 * clamp(heightBand) * clamp((coast[p] - 145) / 105))
    let biome = 80 - vegetation * 75 + dry * 100
    function tint(y,x,ry,rx,tone) {
      const d = ((lat-y)/ry)**2 + ((lon-x)/rx)**2
      const amount = clamp((1.28-d + .13*(vegetation-dry)) * 1.5)
      biome += (tone-biome) * amount
    }
    if (lat>50 && (lon<-50 || lon>25)) {
      biome += (44-vegetation*18-biome)*clamp((lat-50)/7)
    }
    if (lat>33) tint(43,104,6,15,184 + dry*9)
    // Keep the sand around the Gobi fossil distinct from the surrounding gravel.
    if (lat>39 && lat<53 && lon>99 && lon<120) {
      const d=((lat-46.1)/5.5)**2+((lon-109.4)/8.2)**2
      biome+=(128+dry*8-biome)*clamp((1.26-d)*2.5)
    }
    if (lat<-10) {
      tint(-24,132,10,15,151 + dry*13)
      tint(-23,-70,6,2.2,180 + dry*10)
    }
    if (lat>9 && lat<36) {
      tint(23,10,10,30,120 + dry*17)
      tint(23,46,9,12,148 + dry*17)
    }
    if (Math.abs(lat)<20) {
      tint(-5,-61,11,15,25-vegetation*20)
      tint(-1,21,9,12,31-vegetation*20)
      tint(2,119,13,25,29-vegetation*20)
    }
    if (lat < -60 || (lat>59 && lon>-74 && lon<-12 && frost>.36)) biome = 255
    data[k + 2] = coast[p] < 120 ? 80 : Math.round(biome)
  }
}
const bands = Buffer.alloc(width*height)
for (let p=0;p<bands.length;p++) bands[p] = data[3*p+1]
const relief = await sharp(bands,{raw:{...size,channels:1}}).greyscale().blur(2.2).raw().toBuffer()
for (let p=0;p<bands.length;p++) bands[p] = data[3*p+2]
const biome = await sharp(bands,{raw:{...size,channels:1}}).greyscale().blur(1.6).raw().toBuffer()
for (let p=0; p<relief.length; p++) {
  data[3*p+1] = Math.round(relief[p] * clamp((coast[p]-120)/105))
  data[3*p+2] = biome[p]
  // The solid Arctic cap is traversable ice, not a deep-water swim zone.
  const lat = 90 - (Math.floor(p/width)+.5)*180/height
  const lon = (p%width)*2*Math.PI/width
  if (lat < -84) {
    const fade = clamp((-84-lat)/3)
    data[3*p+1] = Math.round(data[3*p+1]*(1-fade) + 25*fade)
  }
  const ice = clamp((lat-77+.95*Math.cos(7*lon)+.64*Math.sin(13*lon))/1.2)
  if (ice > 0) {
    data[3*p] = Math.max(data[3*p],Math.round(255*ice))
    data[3*p+2] = 255
  }
}
// Continuous longitude seam, and one common sample at each pole.
for (let j = 0; j < height; j++) {
  const first = j * width * 3, last = first + (width - 1) * 3
  for (let c = 0; c < 3; c++) data[first + c] = data[last + c] = (data[first + c] + data[last + c]) / 2
  if (j === 0 || j === height - 1) {
    for (let i = first; i <= last; i += 3) data.copy(data, i, first, first + 3)
  }
}
// A separate river mask keeps the water at local ground height, not sea level.
// The Nile and Amazon are widened to remain visible on a phone.
const rivers = JSON.parse(await source('rivers.json',
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_rivers_lake_centerlines.geojson'))
ctx.fillStyle = 'white'
ctx.fillRect(0,0,360,180)
ctx.lineJoin = ctx.lineCap = 'round'
const channels = new Set(['Nile','White Nile','Mountain Nile','Albert Nile','Victoria Nile',
  'Rosetta Branch','Damietta Branch','Amazonas','Marañón'])
for (const {geometry,properties} of rivers.features) {
  if (!channels.has(properties.name_en)) continue
  ctx.beginPath()
  for (const line of geometry.coordinates) {
    line.forEach(([lon,lat],i)=>{
      if (i===0) ctx.moveTo(lon+180,90-lat)
      else ctx.lineTo(lon+180,90-lat)
    })
  }
  ctx.strokeStyle = '#808080'
  ctx.lineWidth = properties.name_en==='Amazonas' ? .88 : .66
  ctx.stroke()
}
// Natural Earth's river line stops at the delta. Join it to the northern
// outlet at Macapa, which disappears when the island channels are simplified.
ctx.beginPath()
ctx.moveTo(180-52.66417,90+1.551791)
ctx.bezierCurveTo(180-52.1,90+1.6,180-51.4,90+.78,180-51.05,90+.15)
ctx.quadraticCurveTo(180-50.85,90-.35,180-49.6,90-.68)
ctx.lineWidth = 1.05
ctx.stroke()
const water = await sharp(canvas.toBuffer('image/png')).removeAlpha().greyscale().resize(size).blur(.6).raw().toBuffer()
await sharp(data, { raw: { ...size, channels: 3 } })
  .joinChannel(water,{raw:{...size,channels:1}}).png().toFile('public/earth.png')
