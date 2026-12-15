import { MathUtils, Quaternion, Vector3 } from 'three'
import type { View, WeatherState } from './atmosphere.ts'
import { regionAt } from './regions.ts'
import { normal } from './travel.ts'
import type { WeatherArt } from './weather-art.ts'
import { earth } from './world.ts'

const { clamp, smoothstep } = MathUtils
const { radius } = earth
const spruces = earth.woods.filter(tree => tree.family === 'conifer')
  .map(tree => ({...tree,n:normal(tree.lat,tree.lon)}))
const duration = 5.5

// Fix the whole path in globe coordinates at the start. Walking or turning
// can carry either visitor out of sight, but never across to a different tree.
export function regionalVisitors({world,camera,ground}: View) {
  const origin = new Vector3(), out = new Vector3(), toward = new Vector3()
  const bearing = new Quaternion()
  const root = new Vector3(), tip = new Vector3(), floor = new Vector3(), subject = new Vector3()
  let height = 0, side = 1, started = -Infinity, nextCone = 0, nextPass = 0

  function project(p: Vector3, width: number) {
    p.applyQuaternion(world.quaternion).applyMatrix4(camera.matrixWorldInverse)
    const pixels = 422 * camera.projectionMatrix.elements[5] / -p.z
    p.applyMatrix4(camera.projectionMatrix)
    p.x = width * (.5 + .5 * p.x)
    p.y = 422 * (1 - p.y)
    return pixels
  }

  function chooseTree(width: number,mouseX=width/2) {
    if (!world.getObjectByName('conifer')?.visible) return false
    let best = 0
    for (const tree of spruces) {
      if (root.copy(tree.n).applyQuaternion(world.quaternion).y < .98) continue
      const {depth,elevation} = ground.sample(tree.n)
      if (regionAt(tree.lat,tree.lon,depth,elevation) !== 'taiga') continue
      const pixels = project(root.copy(tree.n).multiplyScalar(radius + elevation),width)
      const offset = root.x - mouseX, margin = Math.min(root.x,width-root.x)
      if (root.y < 395 || root.y > 695 || Math.abs(offset) < 70 || margin < 26) continue
      const size = tree.height * pixels
      if (size<29) continue
      const score = size - .13 * Math.abs(root.y-550) - .15 * Math.abs(Math.abs(offset)-108)
      if (score <= best) continue
      side = Math.sign(offset) * (margin > .8*size ? 1 : -1)
      height = tree.height
      origin.copy(tree.n).multiplyScalar(radius + elevation)
      best = score
    }
    if (!best) return false
    bearing.copy(world.quaternion).invert()
    toward.set(0,0,1).applyQuaternion(bearing)
    out.crossVectors(origin,toward).normalize()
    toward.crossVectors(out,origin).normalize()
    out.multiplyScalar(side)
    return true
  }

  function cone(art: WeatherArt, age: number) {
    const t = age - .92
    const fall = clamp(t/.54,0,1), bounce = clamp((t-.54)/.38,0,1), roll = clamp((t-.92)/.94,0,1)
    const spring = t < 0 ? -.05*smoothstep(t,-.31,0) : Math.exp(-t*4.8)*(.29*Math.sin(15*t)-.05*Math.cos(15*t))
    const travel = .04*fall + .13*bounce + .26*(1-(1-roll)**2)
    const lift = .34*(1-fall**2) + .11*4*bounce*(1-bounce)
    root.copy(origin).setLength(origin.length()+.69*height).addScaledVector(out,.08*height)
    tip.copy(origin).setLength(origin.length()+(.6+spring)*height).addScaledVector(out,.34*height)
    floor.copy(origin).addScaledVector(out,(.34+.66*travel)*height).addScaledVector(toward,.78*travel*height).normalize()
    const {depth,elevation} = ground.sample(floor)
    if (depth > 0) return
    floor.multiplyScalar(radius + elevation)
    subject.copy(floor).setLength(radius+elevation+(.084+lift)*height)
    if (t <= 0) subject.copy(tip).setLength(tip.length()-.126*height)
    const w = art.width
    const size = project(subject,w)*height
    project(root,w)
    project(tip,w)
    project(floor,w)
    const center=art.mouseX ?? w/2
    const clear = Math.min(Math.abs(subject.x-center),Math.abs(root.x-center))
    const visible = smoothstep(clear,48,74) * smoothstep(size,22,39) *
      smoothstep(floor.y,363,410) * (1-smoothstep(floor.y,678,748))
    if (!visible) return
    const spin = side * (.12*Math.sin(7*t)*(1-fall) + travel*10.9)
    art.pine(root,tip,subject,floor,Math.max(.82,size/72),spin,lift,
      visible*smoothstep(age,0,.4)*(1-smoothstep(age,4.4,duration)),(t-.54)/.44)
  }

  function pass(art: WeatherArt, u: number) {
    const bank = smoothstep(u,.56,.96)
    floor.set(side*4.3*(u-.5),radius,-1.34-2.2*(u-.47)**2-bank).normalize().applyQuaternion(bearing)
    const water = smoothstep(ground.sample(floor).depth,.46,.8)
    subject.copy(floor).multiplyScalar(radius + .27 + .14*(1-u)**3 + .26*bank + .055*Math.cos(Math.PI*4*u))
    floor.multiplyScalar(radius)
    const size = project(subject,art.width)
    project(floor,art.width)
    const visible = water * smoothstep(size,62,88) * (1-smoothstep(floor.y,433,469)) *
      smoothstep(u,0,.14)*(1-smoothstep(u,.81,1))
    art.albatross(subject,floor,side*clamp(size/120,.85,1.38),bank,u,visible)
  }

  function reset() { started = -Infinity }

  function draw(art: WeatherArt, region: 'southern' | 'taiga', state: WeatherState, time: number, opacity: number) {
    if (state.active || state.reduced) return reset()
    const forest = region === 'taiga'
    if (time-started >= duration && opacity > .9) {
      if (forest) {
        if (state.time < nextCone) return
        if (!chooseTree(art.width,art.mouseX)) {
          nextCone = state.time + .38
          return
        }
        nextCone = state.time + 25 + 5*Math.sin(state.time)
      } else {
        if (state.time < nextPass) return
        bearing.copy(world.quaternion).invert()
        side = state.wind < 0 ? -1 : 1
        nextPass = state.time + 29 + 5*Math.cos(state.time)
      }
      started = time
    }
    const age = time-started
    if (age >= duration) return
    if (forest) cone(art,age)
    else pass(art,age/duration)
  }
  return {draw,reset}
}
