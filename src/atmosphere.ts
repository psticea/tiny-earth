import { Vector3, type PerspectiveCamera, type Object3D } from 'three'
import { earth, encounters } from './world.ts'
import type { Surface } from './surface.ts'
import { regionAt, type Region } from './regions.ts'
import { regionalVisitors } from './regional-visitors.ts'
import { WeatherArt } from './weather-art.ts'
import { momentArt, QuietMoments } from './quiet-moments.ts'
import { skyHeight } from './camera.ts'

export { regionAt }
export type WeatherState = {
  lat: number, lon: number, depth: number, elevation: number, time: number, dt: number,
  moving: boolean, wide: boolean, reduced: boolean, active: boolean, wind: number, lowPower: boolean
  night: number, gesturing: boolean
}

export type View = {
  camera: PerspectiveCamera, world: Object3D, ground: Pick<Surface, 'sample'>
  sites?: ReadonlyMap<unknown, {anchor:Object3D,height:number}>
}
const radians = Math.PI / 180

// Project each silhouette only once, even when a wake crosses a full patch of scenery.
function sightlines(view: View) {
  const silhouettes=encounters.map(()=>new Vector3())
  const point=new Vector3()
  let visible=0
  function project(width:number) {
    const {camera,world,sites}=view
    visible=0
    if (!sites) return
    for (const {anchor,height} of sites.values()) {
      if (!anchor.visible) continue
      point.copy(anchor.position).applyQuaternion(world.quaternion)
      if (point.y<earth.radius-.9) continue
      const pixels=422*camera.projectionMatrix.elements[5]/point.distanceTo(camera.position)
      point.setLength(point.length()+.44*height).project(camera)
      silhouettes[visible++].set((point.x+1)*width/2,422*(1-point.y),Math.max(22,height*pixels*.54))
    }
  }
  function clearance(x:number,y:number) {
    let strength=1
    for (let k=0;k<visible;k++) {
      const s=silhouettes[k]
      const dx=x-s.x,dy=y-s.y
      if (Math.abs(dx)>s.z+42 || Math.abs(dy)>s.z+42) continue
      const distance=Math.hypot(dx,dy)-s.z
      strength=Math.min(strength,Math.max(0,(distance-13)/29))
    }
    return strength
  }
  return {project,clearance}
}

// Keep well-spaced specks of scenery fixed to the rolling terrain. Only resample
// the atlas when we enter a new neighbourhood, never for each visible particle.
function locations(view: View,clearance:(x:number,y:number)=>number) {
  const pool = Array.from({length: 128}, () => new Vector3())
  const point = new Vector3()
  let count = 0, lastLat = Infinity, lastLon = Infinity
  let lastRegion: Region = 'other'

  function add(lat: number, lon: number, lift = 0) {
    if (count === pool.length) return
    const n = pool[count].setFromSphericalCoords(1, (90 - lat) * radians, lon * radians)
    const { depth, elevation } = view.ground.sample(n)
    if (lastRegion === 'islands') {
      if (depth > .17 || elevation > .025) return
    } else if (lastRegion === 'southern' || lastRegion === 'ocean') {
      if (depth < .46 || lat <= -64 || lat >= 66) return
    } else if (regionAt(lat,lon,depth,elevation) !== lastRegion) return
    n.multiplyScalar(earth.radius + elevation + lift)
    count++
  }

  function refresh(region: Region, lat: number, lon: number) {
    count = 0
    lastRegion = region
    lastLat = lat
    lastLon = lon
    if (region === 'meadows') {
      for (const [y,x,height] of earth.meadows) add(y,x,height)
    } else if (region === 'japan' || region === 'amazon') {
      const family: string = region === 'japan' ? 'cherry' : 'canopy'
      for (const tree of earth.woods) {
        if (tree.family === family) add(tree.lat,tree.lon,tree.height * .65)
      }
    } else if (region === 'islands') {
      // Hawai'i is smaller than one spacing of the scattered shell beds.
      if (Math.abs(lat-19.6) < 6 && Math.abs(lon+155.5) < 6) add(19.25,-155.25)
      const cy=Math.round(lat/1.5), cx=Math.round(lon/1.5)
      for (let j = -6; j <= 6; j++) {
        for (let i = -6; i <= 6; i++) add((cy+j)*1.5,(cx+i)*1.5)
      }
    } else {
      const step = 3
      const cy = Math.round(lat / step), cx = Math.round(lon / step)
      for (let j = -5; j <= 5; j++) {
        for (let i = -5; i <= 5; i++) {
          const phase = (cy+j)*7.1 + (cx+i)*2.4
          add((cy+j + .31*Math.sin(phase))*step, (cx+i + .33*Math.cos(phase*4))*step)
        }
      }
    }
  }

  return (art: WeatherArt, region: Region, lat: number, lon: number) => {
    if (region !== lastRegion || Math.abs(lat - lastLat) > 3 || Math.abs(lon - lastLon) > 3) {
      refresh(region,lat,lon)
    }
    const { camera, world } = view
    for (let i = 0; i < count; i++) {
      const p = pool[i]
      point.copy(p).applyQuaternion(world.quaternion)
      if (point.y < earth.radius - 1.15) continue
      point.project(camera)
      const x = (.5 + point.x * .5) * art.width, y = 422 * (1 - point.y)
      if (x < -40 || x > art.width + 40 || y < 300 || y > 875) continue
      const strength=clearance(x,y)
      if (strength>0) art.patch(region, x, y, p.x * 31 + p.z * 27,strength)
    }
  }
}

export function atmosphere(host: HTMLElement, view?: View) {
  const canvas = document.createElement('canvas')
  canvas.width = 0
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
  host.append(canvas)
  const ctx = canvas.getContext('2d')!
  const art = new WeatherArt(ctx)
  const foot = new Vector3()
  const sight=view && sightlines(view)
  const drawLocations = view && sight && locations(view,sight.clearance)
  const visitors = view && regionalVisitors(view)
  const moments=new QuietMoments()
  const drawMoment=view && sight && momentArt(ctx,view,sight.clearance)
  let region: Region = 'other'
  let opacity = 0, quiet = 1, elapsed = 0, time = 0, drift = 0
  let hidden = true, active = false, reduced = false
  let stepAge = 10

  return (state: WeatherState) => {
    if (state.wide) {
      moments.update(state,region,time,false)
      if (!hidden) {
        ctx.clearRect(0,0,art.width,844)
        host.classList.remove('polar-sky')
      }
      hidden = true
      opacity = 0
      stepAge = 10
      return
    }

    const dt = Math.min(state.dt,.1)
    const target = regionAt(state.lat,state.lon,state.depth,state.elevation)
    if (region !== target || hidden) {
      opacity = Math.max(0,opacity - dt * 3.6)
      if (!opacity) {
        region = target
        time = 0
        stepAge = 10
        visitors?.reset()
      }
    } else opacity = Math.min(1, opacity + dt * 1.8)
    time += dt
    if (!state.reduced) {
      drift += dt * state.wind
      stepAge += dt
      if (state.moving && stepAge > (region === 'meadows' ? 2.4 : .58)) stepAge = 0
    }
    moments.update(state,region,time,region===target && opacity>.9)
    const emphasis=state.active ? .12 : moments.current || state.gesturing ? .32 : 1
    quiet+=Math.max(-dt*8,Math.min(dt*2,emphasis-quiet))

    const ratio = Math.min(devicePixelRatio,state.lowPower ? 1 : 1.5)
    const width = Math.round(host.clientWidth * ratio), height = Math.round(host.clientHeight * ratio)
    if (!width || !height) return
    const resized = width !== canvas.width || height !== canvas.height
    elapsed += dt
    const interval = 1 / (state.lowPower ? 18 : 30)
    if (!resized && !hidden && active === state.active && reduced === state.reduced && elapsed < interval - .001) return moments.current
    elapsed = Math.max(0,elapsed - interval)
    if (elapsed > interval) elapsed = 0
    if (resized) {
      canvas.width = width
      canvas.height = height
      ctx.scale(height / 844,height / 844)
      art.width = width * 844 / height
    }
    hidden = false
    active = state.active
    reduced = state.reduced
    ctx.clearRect(0,0,art.width,844)
    // Let the opaque globe and every silhouette occlude the polar sky.
    host.classList.toggle('polar-sky',region==='arctic')
    if (region==='arctic') {
      art.aurora(view ? 844*skyHeight(view.camera) : 211,state,opacity,quiet,time)
      return
    }
    if (view) foot.set(0,earth.radius+state.elevation,0).project(view.camera)
    art.mouseX=art.width*(1+foot.x)/2
    const feet=view ? 422*(1-foot.y) : 538
    art.air(region,state,opacity*quiet,time,drift,stepAge,feet,!!moments.current)
    const patches=region!=='other' && region!=='antarctica' && region!=='taiga'
    if (patches || moments.current==='fireflies') sight?.project(art.width)
    drawMoment?.(moments,state,art.width,feet,art.mouseX)
    if (region === 'taiga' || region === 'southern') visitors?.draw(art,region,state,time,opacity * quiet)
    if (!patches) return moments.current
    if (drawLocations) drawLocations(art, region,state.lat,state.lon)
    else {
      art.patch(region,.18 * art.width,475,.7)
      art.patch(region,.79 * art.width,585,13.9)
      art.patch(region,.23 * art.width,680,27)
    }
    return moments.current
  }
}
