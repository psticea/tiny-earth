import { mkdir, writeFile } from 'node:fs/promises'
import { deflateSync } from 'node:zlib'
import { createCanvas } from '@napi-rs/canvas'
import { source } from './source.mjs'
import { romanian } from './romanian.mjs'

await mkdir('.cache',{recursive:true})
async function layer(name, file) {
  const base='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson'
  return JSON.parse(await source(`${name}.json`,`${base}/ne_${file}.geojson`)).features
}
const [borders,countries,seas] = await Promise.all([
  layer('boundaries','50m_admin_0_boundary_lines_land'),
  layer('countries','110m_admin_0_countries'), layer('seas','50m_geography_marine_polys'),
])
const [,areas]=JSON.parse(await source('area-2022.json',
  'https://api.worldbank.org/v2/country/all/indicator/AG.SRF.TOTL.K2?date=2022&format=json&per_page=400'))
const area=new Map(areas.map(row=>[row.countryiso3code,row.value]))
const minLabelAreaKm2=55_000
// The World Bank's 2022 outlier puts the Dominican Republic above the cutoff.
// Use the UN surface area instead: https://data.un.org/legacy/en/iso/do.html
area.set('DOM',48_671)
// Western Sahara has no World Bank entry. Keep its label on the Natural Earth map.
area.set('ESH',266000)
const labels=[]
const anchors={NZL:[-43,171.7], RUS:[61,88], CAN:[57,-107], IDN:[-2,116], AUS:[-23,134]}

// One texture, aligned with earth.png. Separate ink channels let coast, country
// and continent lines read differently without adding geometry to the globe.
const canvas=createCanvas(2048,1024)
const ctx=canvas.getContext('2d')
ctx.fillStyle='black'
ctx.fillRect(0,0,canvas.width,canvas.height)
ctx.scale(canvas.width/360, canvas.height/180)
ctx.translate(180,90)
ctx.scale(1,-1)
ctx.lineCap=ctx.lineJoin='round'

// The overview uses filtered ink. At high magnification draw the actual
// segments instead, looking up only the ones near this half-degree cell.
const columns=720, rowsOfInk=360
const cells=new Map()
function indexLine([lon,lat],[endLon,endLat],divide) {
  const x=(lon+180)*2, y=(90-lat)*2
  const dx=(endLon-lon)*2, dy=(lat-endLat)*2
  const steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy)))
  for(let i=0;i<steps;i++) {
    const a=x+dx*i/steps, b=y+dy*i/steps
    const c=x+dx*(i+1)/steps, d=y+dy*(i+1)/steps
    // Pad both sides for the stroke and its antialiased edge at cell seams.
    for(let v=Math.floor(Math.min(b,d)-.45);v<=Math.max(b,d)+.45;v++) {
      for(let u=Math.floor(Math.min(a,c)-.45);u<=Math.max(a,c)+.45;u++) {
        if (u<0 || u>=columns || v<0 || v>=rowsOfInk) continue
        const key=v*columns+u
        if (!cells.has(key)) cells.set(key,{segments:[],countries:0})
        const cell=cells.get(key)
        cell.segments.push(a,b,c,d)
        if (!divide) cell.countries++
      }
    }
  }
}
function line(points,divide=false) {
  ctx.beginPath()
  points.forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y))
  ctx.stroke()
  for (let i=1;i<points.length;i++) indexLine(points[i-1],points[i],divide)
}
ctx.strokeStyle='red'
ctx.lineWidth=.18
for (const {geometry} of borders) {
  if (geometry.type==='LineString') line(geometry.coordinates)
  else for (const points of geometry.coordinates) line(points)
}
// Approximate conventional land divides: Urals / Ural River / Caucasus,
// Turkish Straits, Suez, and the Panama–Colombia isthmus.
ctx.strokeStyle='#00ff00'
ctx.lineWidth=.38
line([[66,69],[65,67],[60,63],[59,59],[60,55],[59,53],[58.5,51],[55,51.7],[51.4,51.2],[51.9,47],[51.5,46]],true)
line([[47.9,41.8],[44.5,42.7],[42,43.3],[39,43.8],[36.7,44.5]],true)
line([[29.2,41.4],[29,41],[27.6,40.6],[26.2,40]],true)
line([[32.3,31.4],[32.35,30.6],[32.56,30],[32.55,29.8]],true)
line([[-77.4,8.7],[-77.25,8.2],[-77.75,7.6],[-77.9,7.2]],true)

await writeFile('public/map.png',canvas.toBuffer('image/png'))

// One RGBA texel per cell header and one per segment. The country paths
// precede the continental divides in each list, as on the overview.
let offset=columns*rowsOfInk
const count=Array.from(cells.values()).reduce((n,c)=>n+c.segments.length/4,0)
const lines=new Float32Array(Math.ceil((offset+count)/columns)*columns*4)
for (const [key,{segments,countries}] of cells) {
  lines.set([offset,countries,segments.length/4,0],key*4)
  lines.set(segments,offset*4)
  offset+=segments.length/4
}
await writeFile('public/borders.zlib',deflateSync(new Uint8Array(lines.buffer)))

// Scan polygons offline into half-degree rows. At runtime only the row under
// the mouse is searched; no point-in-polygon work or GeoJSON downloads.
const names=['']
const regions=new Intl.DisplayNames('ro',{type:'region',fallback:'none'})
const rows=Array.from({length:360},()=>new Uint16Array(720))
for (const {properties:p,geometry:g} of [...seas,...countries]) {
  const name=({CHN:'China',USA:'United States',COD:'DR Congo'})[p.ADM0_A3] ?? p.NAME_EN ?? p.name_en
  if (!name) continue
  if (p.ISO_A2_EH && !romanian[name]) romanian[name]=regions.of(p.ISO_A2_EH)
  if (!romanian[name]) throw new Error(`Missing Romanian label: ${name}`)
  const size=area.get(p.ISO_A3==='-99' ? p.ADM0_A3 : p.ISO_A3)
  if (size>=minLabelAreaKm2) {
    const [lat,lon]=anchors[p.ADM0_A3] ?? [p.LABEL_Y,p.LABEL_X]
    labels.push([name,+lat.toFixed(3),+lon.toFixed(3),size>=1000000 || p.ADM0_A3==='GRL' ? 1.45 : 2.1])
  }
  if (!names.includes(name)) names.push(name)
  const id=names.indexOf(name)
  for (const polygon of g.type==='Polygon' ? [g.coordinates] : g.coordinates) {
    const crossings=new Map()
    for (const ring of polygon) {
      for (let i=1;i<ring.length;i++) {
        const [x,y]=ring[i-1], [u,v]=ring[i]
        const first=Math.ceil((90-Math.max(y,v))*2-.5)
        const last=Math.ceil((90-Math.min(y,v))*2-.5)
        for (let j=first;j<last;j++) {
          if (!crossings.has(j)) crossings.set(j,[])
          const lon=x+(90-(j+.5)/2-y)*(u-x)/(v-y)
          crossings.get(j).push(Math.ceil((lon+180)*2-.5))
        }
      }
    }
    for (const [j,edges] of crossings) {
      edges.sort((a,b)=>a-b)
      for (let i=0;i<edges.length;i+=2) rows[j].fill(id,edges[i],edges[i+1])
    }
  }
}
const runs=rows.map(row=>{
  const result=[]
  for (let i=0;i<row.length;i++) if (row[i]!==row[i+1]) result.push(i+1,row[i])
  return result
})
await writeFile('public/places.json',JSON.stringify({names,rows:runs,labels,ro:romanian}))
