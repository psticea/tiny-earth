import { Color, MathUtils, type DirectionalLight, type HemisphereLight, type Vector3 } from 'three'

export function sunlight(direction: Vector3, phase: number) {
  // A slight changing tilt lets even the poles experience light and dark.
  const angle = phase * 2*Math.PI
  return direction.set(Math.sin(angle),.27*Math.sin(angle*2),Math.cos(angle)).normalize()
}

export function nightAt(solar: Vector3, position: Vector3) {
  return solar.lengthSq()>.5 ? 1-MathUtils.smoothstep(solar.dot(position)/position.length(),-.22,.18) : 0
}

export function daylight(solar: Vector3, sun: DirectionalLight, sky: HemisphereLight) {
  const background = document.querySelector<HTMLElement>('#night')!
  const place = document.querySelector<HTMLElement>('#place')!
  const daylight = sun.color.clone(), ambient = sky.color.clone(), bounce = sky.groundColor.clone()
  const moon = new Color(0xbed5ff), blue = new Color(0x9fbdff), violet = new Color(0x847eaa)
  let phase = 0, running = false
  return (enabled: boolean, dt: number, position: Vector3, zoom: number) => {
    if (!enabled && !running) return 0
    if (enabled) {
      if (!running) phase = Math.atan2(position.x,position.z)/(2*Math.PI) - .19
      else phase = (phase-dt/240)%1
      sunlight(solar,phase)
    } else solar.setScalar(0)
    running=enabled
    const night = nightAt(solar,position)
    place.classList.toggle('dark',night>.5)
    const shade = MathUtils.lerp(night,enabled ? .32 : 0,zoom)
    sun.color.copy(daylight).lerp(moon,shade)
    sun.intensity=2.25-1.25*shade
    sky.color.copy(ambient).lerp(blue,shade)
    sky.groundColor.copy(bounce).lerp(violet,shade)
    sky.intensity=1.8-.48*shade
    background.style.opacity = enabled ? String(MathUtils.lerp(night,1,zoom).toFixed(3)) : '0'
    return night
  }
}
