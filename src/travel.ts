// Wander toward a silhouette, tap to bring it to life, then follow the coast or
// cross the horizon. Recognizing coastlines helps with navigation; no end state.
import { MathUtils, Matrix4, Quaternion, Vector2, Vector3 } from 'three'
import { earth, encounters, footprints } from './world.ts'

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
const obstacles = encounters.map(site => {
  const center = normal(site.lat,site.lon)
  if ('clearance' in site) return {center, radius:site.clearance, reach:site.clearance}
  const profile = footprints[site.name]
  const radius = .20 + profile.halfWidth*site.height
  const rear = (profile.rear-profile.halfWidth)*site.height
  const front = (profile.front-profile.halfWidth)*site.height
  const direction = new Vector3(0,0,1).applyQuaternion(frame(site.lat,site.lon,-site.rotation))
  return {center,radius,reach:radius+Math.max(rear,front),direction,rear,front}
})
const closest = new Vector3()

// Keep steering in the transported tangent frame. Feeding the animated view
// back into a held direction would turn a straight walk into a circle.
export class FollowHeading {
  readonly move = new Vector2()
  readonly rotation = new Quaternion()
  private heading = 0
  private start = 0
  private turn = 0
  private elapsed = 0
  private reference = 0

  steer(right: number, forward: number, newDirection: boolean) {
    if (newDirection || !this.move.lengthSq()) this.reference = this.heading
    const angle = this.reference + Math.atan2(right,forward)
    const speed = Math.min(1,Math.hypot(right,forward))
    this.move.set(Math.sin(angle)*speed, Math.cos(angle)*speed)
    if (!speed) return
    const change = angle - (this.start + this.turn)
    if (Math.abs(Math.sin(change/2)) < 1e-6) return
    this.start = this.heading
    const delta = angle - this.start
    this.turn = Math.atan2(Math.sin(delta),Math.cos(delta))
    this.elapsed = 0
  }

  update(dt: number, reduced: boolean) {
    this.elapsed += dt
    const duration = reduced ? .15 : .32 + .48 * Math.abs(this.turn) / Math.PI
    this.heading = this.start + this.turn * MathUtils.smootherstep(this.elapsed,0,duration)
    this.rotation.setFromAxisAngle(up,this.heading)
  }
}

// Project onto the nearest point of the animal's spine on the sphere.
// Landmarks and round animals use a zero-length spine.
function clearObstacles(point: Vector3, fallback: Vector3) {
  for (const obstacle of obstacles) {
    const {center,radius,reach,direction} = obstacle
    const dot = center.dot(point)
    if (dot <= Math.cos(reach / earth.radius)) continue
    closest.copy(center)
    if (direction) {
      const along = MathUtils.clamp(Math.atan2(direction.dot(point),dot),
        -obstacle.rear/earth.radius,obstacle.front/earth.radius)
      closest.multiplyScalar(Math.cos(along)).addScaledVector(direction,Math.sin(along))
    }
    const angle = radius / earth.radius
    if (closest.dot(point) <= Math.cos(angle)) continue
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
  return false
}

export function jump(pose: Quaternion, destination: Vector3) {
  from.copy(up).applyQuaternion(pose)
  to.copy(destination).normalize()
  clearObstacles(to, from)
  pose.premultiply(delta.setFromUnitVectors(from,to)).normalize()
}

// Rotating the entire tangent frame parallel-transports the heading, even at a pole.
export function travel(pose: Quaternion, right: number, forward: number, dt: number) {
  const distance = earth.speed * Math.min(1, Math.hypot(right, forward)) * dt
  if (!distance) return 0
  axis.set(-forward, 0, -right).normalize()
  from.copy(up).applyQuaternion(pose)
  // Split near an obstacle so even a slow frame cannot step through its center.
  const near = obstacles.some(({center,reach}) => from.angleTo(center)*earth.radius <= distance + reach)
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
