import { mkdir, writeFile } from 'node:fs/promises'
import { createCanvas } from '@napi-rs/canvas'
import { source } from './source.mjs'

await mkdir('.cache',{recursive:true})
async function layer(name, file) {
  const base='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson'
  return JSON.parse(await source(`${name}.json`,`${base}/ne_${file}.geojson`)).features
}
const [borders,cities,countries,seas] = await Promise.all([
  layer('boundaries','50m_admin_0_boundary_lines_land'), layer('cities','50m_populated_places_simple'),
  layer('countries','110m_admin_0_countries'), layer('seas','50m_geography_marine_polys'),
])
const [,areas]=JSON.parse(await source('area-2022.json',
  'https://api.worldbank.org/v2/country/all/indicator/AG.SRF.TOTL.K2?date=2022&format=json&per_page=400'))
const area=new Map(areas.map(row=>[row.countryiso3code,row.value]))
const threshold=area.get('ROU')
if (!threshold) throw new Error('Missing Romanian surface area')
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
function line(points) {
  ctx.beginPath()
  points.forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y))
  ctx.stroke()
}
ctx.strokeStyle='red'
ctx.lineWidth=.18
for (const {geometry} of borders) {
  if (geometry.type==='LineString') line(geometry.coordinates)
  else geometry.coordinates.forEach(line)
}
// Approximate conventional land divides: Urals / Ural River / Caucasus,
// Turkish Straits, Suez, and the Panama–Colombia isthmus.
ctx.strokeStyle='#00ff00'
ctx.lineWidth=.38
line([[66,69],[65,67],[60,63],[59,59],[60,55],[59,53],[58.5,51],[55,51.7],[51.4,51.2],[51.9,47],[51.5,46]])
line([[47.9,41.8],[44.5,42.7],[42,43.3],[39,43.8],[36.7,44.5]])
line([[29.2,41.4],[29,41],[27.6,40.6],[26.2,40]])
line([[32.3,31.4],[32.35,30.6],[32.56,30],[32.55,29.8]])
line([[-77.4,8.7],[-77.25,8.2],[-77.75,7.6],[-77.9,7.2]])

ctx.globalCompositeOperation='lighter'
for (const {geometry,properties} of cities) {
  if (properties.pop_max<300000 && !properties.adm0cap) continue
  const [x,y]=geometry.coordinates
  const r=.34 + Math.min(.72,Math.sqrt(properties.pop_max/20000000)*.72)
  const light=ctx.createRadialGradient(x,y,0,x,y,r)
  light.addColorStop(0,'#0000ff')
  light.addColorStop(.21,'#0000d8')
  light.addColorStop(.42,'#00004a')
  light.addColorStop(1,'#000000')
  ctx.fillStyle=light
  ctx.fillRect(x-r,y-r,r*2,r*2)
}
await writeFile('public/map.png',canvas.toBuffer('image/png'))

// Scan polygons offline into half-degree rows. At runtime only the row under
// the mouse is searched; no point-in-polygon work or GeoJSON downloads.
const names=['']
const rows=Array.from({length:360},()=>new Uint16Array(720))
for (const {properties:p,geometry:g} of [...seas,...countries]) {
  const name=({CHN:'China',USA:'United States',COD:'DR Congo'})[p.ADM0_A3] ?? p.NAME_EN ?? p.name_en
  if (!name) continue
  const size=area.get(p.ISO_A3==='-99' ? p.ADM0_A3 : p.ISO_A3)
  if (size>=threshold) {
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
await writeFile('public/places.json',JSON.stringify({names,rows:runs,labels}))
