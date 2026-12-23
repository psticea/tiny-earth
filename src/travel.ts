// Wander toward a silhouette, tap to bring it to life, then follow the coast or
// cross the horizon. Recognizing coastlines helps with navigation; no end state.
import { MathUtils, Matrix4, Quaternion, Vector2, Vector3 } from 'three'
import { homes, earth, encounters, footprints, type Encounter, type Explorer } from './world.ts'

export function normal(lat: number, lon: number) {
  return new Vector3().setFromSphericalCoords(1, MathUtils.degToRad(90 - lat), MathUtils.degToRad(lon))
}

export function frame(lat: number, lon: number, heading: number) {
  const up = normal(lat, lon)
  const right = normal(0, lon + 90).applyAxisAngle(up, -MathUtils.degToRad(heading))
  return new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(right, up, new Vector3().crossVectors(right, up)),
  )
}

const delta = new Quaternion()
const axis = new Vector3()
const up = new Vector3(0,1,0)
const from = new Vector3()
const to = new Vector3()
const obstacles = [...encounters,...homes].map(site => {
  const center = normal(site.lat,site.lon)
  if ('clearance' in site) return {site,center, radius:site.clearance, reach:site.clearance}
  const profile = footprints[site.name]
  const radius = .20 + profile.halfWidth*site.height
  const rear = (profile.rear-profile.halfWidth)*site.height
  const front = (profile.front-profile.halfWidth)*site.height
  const direction = new Vector3(0,0,1).applyQuaternion(frame(site.lat,site.lon,-site.rotation))
  return {site,center,radius,reach:radius+Math.max(rear,front),direction,rear,front}
})
const closest = new Vector3()

// Project onto the nearest point of the animal's spine on the sphere.
// Landmarks and round animals use a zero-length spine.
function obstacleAt(point: Vector3, padding=0) {
  for (const obstacle of obstacles) {
    const {center,radius,reach,direction} = obstacle
    const dot = center.dot(point)
    if (dot <= Math.cos((reach+padding) / earth.radius)) continue
    closest.copy(center)
    if (direction) {
      const along = MathUtils.clamp(Math.atan2(direction.dot(point),dot),
        -obstacle.rear/earth.radius,obstacle.front/earth.radius)
      closest.multiplyScalar(Math.cos(along)).addScaledVector(direction,Math.sin(along))
    }
    if (closest.dot(point) > Math.cos((radius+padding)/earth.radius)) return obstacle
  }
}

function clearObstacles(point: Vector3, fallback: Vector3) {
  const obstacle=obstacleAt(point)
  if (!obstacle) return false
  const {center,radius,direction}=obstacle
  const angle = radius / earth.radius
  point.projectOnPlane(closest)
  if (point.lengthSq() < 1e-12) {
    if (direction) {
      point.crossVectors(direction,center)
      if (point.dot(fallback)<0) point.negate()
    } else {
      point.copy(fallback).projectOnPlane(center)
      if (point.lengthSq() < 1e-12) point.copy(up).projectOnPlane(center)
    }
  }
  point.setLength(Math.sin(angle)).addScaledVector(closest,Math.cos(angle))
  return true
}

export function jump(pose: Quaternion, destination: Vector3) {
  from.copy(up).applyQuaternion(pose)
  to.copy(destination).normalize()
  clearObstacles(to, from)
  pose.premultiply(delta.setFromUnitVectors(from,to)).normalize()
}

const roots=[...earth.woods.map(tree=>normal(tree.lat,tree.lon)),...earth.meadows.map(([lat,lon])=>normal(lat,lon))]
export function clearDigSpot(point:Vector3,padding=0) {
  const limit=Math.cos((.075+padding)/earth.radius)
  return !obstacleAt(point,padding) && !roots.some(root=>root.dot(point)>limit)
}

// Water must already be in reach. A dry approach is a short straight line,
// never a detour, even if the nearest navigable waypoint would be close.
export function digApproach(pose:Quaternion, spot:Vector3, sample:(n:Vector3)=>{depth:number,elevation?:number},
  explorer:Explorer='digger', contact=false) {
  const start=up.clone().applyQuaternion(pose)
  const distance=start.angleTo(spot)*earth.radius
  const target=sample(spot), water=target.depth>0
  const reach=(explorer==='digger' ? .49 : .42)+(water ? .06 : 0)
  if (distance<.25 || distance>1.35 || !clearDigSpot(spot)) return
  const point=new Vector3()
  const steps=Math.ceil(distance/.025)
  for (let i=0;i<=steps;i++) {
    point.lerpVectors(start,spot,i/steps).normalize()
    // After a bump or Globe landing the explorer can already touch the rim.
    // Allow reaching along or away from it, but never through the obstacle.
    if ((!water && sample(point).depth) || (i>0 && obstacleAt(point))) return
  }
  // On a ridge the surface arc alone can place the teeth half a unit above
  // the target. Step closer on dry ground only; reject an inaccessible cliff.
  for (let gap=distance;gap>=.25;gap=Math.min(reach,gap-.02)) {
    const stop=gap===distance ? start : point.lerpVectors(start,spot,1-gap/distance).normalize()
    const drop=(sample(stop).elevation ?? 0)-(target.elevation ?? 0)
    if (drop<=(explorer==='digger' ? .27 : .16) && Math.hypot(gap,drop)<=reach+.006) return stop
    if (water || contact) return
  }
}

// Rotating the entire tangent frame parallel-transports the heading, even at a pole.
export function travel(pose: Quaternion, right: number, forward: number, dt: number) {
  const distance = earth.speed * Math.min(1, Math.hypot(right, forward)) * dt
  if (!distance) return 0
  axis.set(-forward, 0, -right).normalize()
  from.copy(up).applyQuaternion(pose)
  // Split near an obstacle so even a slow frame cannot step through its center.
  const near = obstacles.some(({center,reach}) => from.dot(center) >= Math.cos(Math.min(Math.PI,(distance+reach)/earth.radius)))
  const steps = near ? Math.ceil(distance / .02) : 1
  const step = distance / steps
  let moved = 0
  for (let i = 0; i < steps; i++) {
    delta.setFromAxisAngle(axis,step / earth.radius)
    to.copy(up).applyQuaternion(delta).applyQuaternion(pose)
    if (near && clearObstacles(to,from)) {
      const chord = from.distanceTo(to)
      if (chord < 1e-9) break
      pose.premultiply(delta.setFromUnitVectors(from,to)).normalize()
      moved += earth.radius * 2 * Math.asin(chord / 2)
    } else {
      pose.multiply(delta).normalize()
      moved += step
    }
    from.copy(to)
  }
  return moved
}

// Test the shorter arc against the same solid footprints used by walking.
const probe = new Vector3()
function clearArc(a: Vector3, b: Vector3) {
  const steps = Math.ceil(a.distanceTo(b)*earth.radius/.055)
  for (let i=1;i<=steps;i++) {
    probe.lerpVectors(a,b,i/steps).normalize()
    if (clearObstacles(probe,a)) return false
  }
  return true
}

// Only plan when a tap is blocked. Search a small grid in the starting
// tangent plane, then remove waypoints with clear line of sight.
function route(pose: Quaternion, goal: Vector3) {
  const origin = up.clone().applyQuaternion(pose)
  const end = goal.clone().normalize()
  clearObstacles(end,origin)
  if (clearArc(origin,end)) return [end]
  const toward = end.clone().projectOnPlane(origin).normalize()
  const across = new Vector3().crossVectors(origin,toward)
  const length = origin.angleTo(end)*earth.radius
  const cell = .105
  const margin = 18
  const span = 2*margin+1
  const count = Math.ceil(length/cell)
  const start = margin*span+margin
  const size = (count+span)*span
  const parent = new Int32Array(size).fill(-1)
  const queue = [start]
  const points: Vector3[] = []
  points[start] = origin
  parent[start] = start
  let best = start
  for (let i=0;i<queue.length;i++) {
    const key=queue[i], p=points[key]
    if (p.distanceToSquared(end)<points[best].distanceToSquared(end)) best=key
    if (p.distanceTo(end)*earth.radius<cell*2 && clearArc(p,end)) {
      best=key
      break
    }
    for (let dx=-1;dx<=1;dx++) for (let dy=-1;dy<=1;dy++) {
      const next=key+dx*span+dy
      if (next<0 || next>=size || key%span+dy<0 || key%span+dy>=span || parent[next]!==-1) continue
      const x=(Math.floor(next/span)-margin)*cell, y=(next%span-margin)*cell
      const angle=Math.hypot(x,y)/earth.radius
      const dest=toward.clone().multiplyScalar(x).addScaledVector(across,y)
        .setLength(Math.sin(angle)).addScaledVector(origin,Math.cos(angle))
      if (!clearArc(p,dest)) continue
      points[next]=dest
      parent[next]=key
      queue.push(next)
    }
  }
  const path: Vector3[] = []
  if (clearArc(points[best],end)) path.push(end)
  for (let key=best; key!==start; key=parent[key]) {
    if (!path.length || !clearArc(points[parent[key]],path[path.length-1])) path.push(points[key])
  }
  return path
}

export class Journey {
  readonly move = new Vector2()
  digTarget?: Vector3
  private contact?: Encounter
  bump?: Encounter
  private path: Vector3[] = []
  private inverse = new Quaternion()
  get moving() { return this.move.lengthSq()>0 || this.path.length>0 }
  get destination() { return this.path[0] }

  resetContact() {
    this.contact=this.bump=undefined
  }

  private checkContact(point:Vector3) {
    // Only actual travel can trigger an encounter. Allow a little separation before
    // rearming so a glancing slide or a trembling thumb cannot repeat it.
    if (this.contact && obstacleAt(point,.04)?.site===this.contact) return
    const site=obstacleAt(point,1e-6)?.site
    this.contact=site && !('city' in site) ? site : undefined
    if (this.contact) this.bump=this.contact
  }

  steer(x: number,y: number) {
    this.path.length=0
    this.digTarget=undefined
    this.move.set(x,y).clampLength(0,1)
  }
  cancelDig() {
    if (this.digTarget) this.steer(0,0)
  }
  walkTo(pose: Quaternion, destination: Vector3, digTarget?:Vector3) {
    this.move.set(0,0)
    this.digTarget=digTarget
    this.path=digTarget ? (from.copy(up).applyQuaternion(pose).distanceToSquared(destination)<1e-12 ? [] : [destination])
      : route(pose,destination)
  }
  step(pose: Quaternion, dt: number, sample: (n:Vector3)=>{swim:number}, explorer:Explorer='mouse') {
    this.bump=undefined
    const speed=explorer==='digger' ? earth.diggerMultiplier : 1
    let total=0
    while (this.moving && dt>1e-9) {
      const blend=sample(from.copy(up).applyQuaternion(pose)).swim
      const factor=speed*MathUtils.lerp(1,earth.swimMultiplier,blend)
      // Sample again at short intervals so a long frame cannot skip a shore.
      let slice=Math.min(dt,1/60)
      const target=this.path[this.path.length-1]
      let remaining=0
      if (target) {
        to.copy(target).applyQuaternion(this.inverse.copy(pose).invert())
        remaining=to.angleTo(up)*earth.radius
        slice=Math.min(slice,remaining/(earth.speed*factor))
        this.move.set(to.x,-to.z).normalize()
      }
      const moved=travel(pose,this.move.x,this.move.y,slice*factor)
      total+=moved
      dt-=slice
      from.copy(up).applyQuaternion(pose)
      if (!this.digTarget) this.checkContact(from)
      if (!target) continue
      const left=from.distanceTo(target)*earth.radius
      if (left<.005) this.path.pop()
      else if (moved<1e-9 || left>=remaining+1e-6) this.path.length=0
      if (!this.path.length) this.move.set(0,0)
    }
    return total
  }
}
