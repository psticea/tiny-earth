import { MathUtils, Vector3, type PerspectiveCamera, type Quaternion } from 'three'
import { normal } from './travel.ts'
import { earth } from './world.ts'
import { language, onLanguageChange } from './language.ts'

type Anchor = [name: string, lat: number, lon: number, minZoom?: number]
const continents: Anchor[] = [
  ['Europe',56,27], ['Africa',7,19], ['Asia',44,84], ['Australia',-23,134],
  ['North America',53,-108], ['South America',-10,-57], ['Antarctica',-83,25],
]
const oceans: Anchor[] = [
  ['Atlantic Ocean',13,-31], ['Indian Ocean',-15,73], ['Pacific Ocean',3,-143],
  ['Arctic Ocean',84,-25], ['Southern Ocean',-62,24],
  ['Pacific Ocean',-12,163], ['Southern Ocean',-61,-118], ['Southern Ocean',-62,139],
  ['Atlantic Ocean',-29,-17],
]
type Places = { names: string[], rows: number[][], labels: Anchor[], ro: Record<string,string> }
export function placeAt(places: Places, lat: number, lon: number) {
  const row = places.rows[MathUtils.clamp(Math.floor((90-lat)*2),0,359)]
  const x = ((lon+180)*2+720)%720
  for (let i=0; i<row.length; i+=2) if (x<row[i]) return places.names[row[i+1]]
  throw new Error('Incomplete map row')
}

export async function geography(canvas: HTMLCanvasElement, camera: PerspectiveCamera, pin: HTMLElement) {
  const response = await fetch('places.json')
  if (!response.ok) throw new Error(`Could not load place names: ${response.status}`)
  const places: Places = await response.json()
  const map = document.querySelector<HTMLElement>('#map')!
  const local = document.querySelector<HTMLElement>('#place')!
  function labels(anchors: Anchor[], kind: string) {
    return anchors.map(([name,lat,lon,minZoom=1])=>{
      const tag = document.createElement('span')
      tag.className = kind
      map.append(tag)
      return { tag, name, minZoom, location: normal(lat,lon), width: 0, height: 0 }
    })
  }
  const broad = labels(continents,'continent')
  const close = labels(places.labels,'country')
  const water = labels(oceans,'ocean')
  const all = [...broad,...close,...water]
  map.hidden=true
  const point = new Vector3()
  const center = new Vector3()
  const inverse = camera.quaternion.clone()
  const nearest = (a: typeof all[number], b: typeof all[number]) => center.dot(b.location)-center.dot(a.location)
  const occupied: {x:number,y:number,w:number,h:number}[] = []
  const shown = new Set<string>()
  const lastRotation = camera.quaternion.clone()
  let lastWidth = 0, lastHeight = 0, lastDistance = 0
  const translate = (name: string) => language==='ro' ? places.ro[name] : name
  onLanguageChange(()=>{
    for (const {tag,name} of all) tag.textContent=translate(name)
    lastWidth=0
  })
  // If the player opens the globe before the font arrives, reflow the labels once it loads.
  document.fonts.addEventListener('loadingdone',()=>{ lastWidth=0 })
  return (rotation: Quaternion, zoom: number, scale: number, globe: boolean, explore: boolean, lat: number, lon: number) => {
    const hideLocal = !explore || zoom!==0
    if (local.hidden!==hideLocal) local.hidden=hideLocal
    if (!local.hidden) {
      const name = translate(placeAt(places,lat,lon))
      if (local.textContent!==name) local.textContent = name
    }
    const hideMap = !globe || zoom!==1
    if (map.hidden!==hideMap) map.hidden=hideMap
    if (map.hidden) {
      lastWidth = 0
      return
    }

    const width=canvas.clientWidth, height=canvas.clientHeight
    if (width===lastWidth && height===lastHeight && lastDistance===camera.position.y && lastRotation.equals(rotation)) return
    if (width!==lastWidth || height!==lastHeight) {
      for (const {tag} of all) tag.hidden=false
      for (const label of all) {
        label.width=label.tag.offsetWidth
        label.height=label.tag.offsetHeight
      }
    }
    lastWidth=width
    lastHeight=height
    lastDistance=camera.position.y
    lastRotation.copy(rotation)
    occupied.length=0
    shown.clear()
    const pinX=parseFloat(pin.style.left)*width/100, pinY=parseFloat(pin.style.top)*height/100
    const radius = Math.min(width,height)*.44*scale
    const detailed = scale>=1.45
    const horizon = earth.radius/camera.position.y
    // At maximum zoom even the center can be less than .3 above the horizon.
    const fadeEnd = Math.min(.3,1-horizon)
    // In dense regions a country must always be readable when brought to the center.
    center.set(0,1,0).applyQuaternion(inverse.copy(rotation).invert())
    if (detailed) close.sort(nearest)
    water.sort(nearest)
    for (const {tag,name,minZoom,location,width:w,height:h} of [...broad,...close,...water]) {
      tag.hidden = true
      if (scale<minZoom || shown.has(name)) continue
      if (tag.className==='continent' && detailed && name!=='Antarctica') continue
      point.copy(location).applyQuaternion(rotation)
      const facing = point.y-horizon
      if (facing<.16) continue
      point.multiplyScalar(earth.radius).project(camera)
      const x=(point.x+1)*width/2
      let y=(1-point.y)*height/2
      if (!pin.hidden && Math.abs(x-pinX)<w/2+11 && Math.abs(y-pinY)<h/2+11) {
        y=pinY+(y>pinY ? 1 : -1)*(h/2+11)
      }
      // Keep all four text corners inside the projected disc, not just the anchor.
      if (Math.hypot(Math.abs(x-width/2)+w/2,Math.abs(y-height/2)+h/2)>radius-2) continue
      if (x<w/2+5 || x>width-w/2-5 || y<h/2+6 || y>height-h/2-6) continue
      if (y<76 && (x<w/2+70 || x>width-w/2-70)) continue
      if (occupied.some(b=>Math.abs(x-b.x)<w/2+b.w+6 && Math.abs(y-b.y)<h/2+b.h+4)) continue
      occupied.push({x,y,w:w/2,h:h/2})
      shown.add(name)
      tag.style.transform=`translate(${Math.round(x-w/2)}px,${Math.round(y-h/2)}px)`
      tag.style.opacity=String(.96*MathUtils.smoothstep(facing,.1,fadeEnd))
      tag.hidden=false
    }
  }
}
