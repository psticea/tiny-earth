import { MathUtils, type PerspectiveCamera } from 'three'
import { zooms } from './settings.ts'
import { earth } from './world.ts'

export const followDistance=12
const globeFov=46
const {degToRad,lerp,inverseLerp}=MathUtils

// Restore depth lost to the long Explore lens. Use surface distance so turning
// or changing zoom never changes the proportions of neighbouring objects.
export function sceneryScale(distance:number,overview=0) {
  return 1-.3*(1-overview)*MathUtils.smoothstep(distance,1.6,5.35)
}

export function skyHeight(camera:PerspectiveCamera) {
  const eye=camera.position
  const horizon=Math.atan2(eye.y,eye.z)-Math.asin(earth.radius/eye.length())
  const projection=camera.projectionMatrix.elements
  return (1+projection[9]+Math.tan(horizon+camera.rotation.x)*projection[5])/2
}

// A longer lens keeps the mouse's width while exposing more ground ahead.
// These pitches put the lowland horizon at 30%, 25%, 20% and 15%.
function pitch(lens:number) {
  if (lens<zooms.normal) return lerp(50,47,inverseLerp(zooms.wide,zooms.normal,lens))
  if (lens<zooms.close) return lerp(47,42.6,inverseLerp(zooms.normal,zooms.close,lens))
  return lerp(42.6,40,inverseLerp(zooms.close,zooms.detail,lens))
}

export function frameCamera(camera:PerspectiveCamera,base:number,lens:number,overview:number,magnification:number) {
  const tilt=degToRad(pitch(lens))
  const angle=Math.atan(Math.tan(degToRad(globeFov/2))*Math.min(1,camera.aspect)*.88*magnification)
  const far=earth.radius/Math.sin(angle)
  const focus=base+.5
  camera.position.set(0,lerp(focus+followDistance*Math.sin(tilt),far,overview*overview),
    followDistance*Math.cos(tilt)*(1-overview))
  camera.rotation.x=-Math.atan2(camera.position.y-focus*(1-overview),camera.position.z)
  const zoom=lerp(lens,1,overview)
  const fov=lerp(24.4,globeFov,overview)
  if (camera.zoom!==zoom || camera.fov!==fov) {
    camera.zoom=zoom
    camera.fov=fov
    // Shift the frame, not the player. Restore the centered lens for Globe.
    if (overview===1) camera.clearViewOffset()
    else camera.setViewOffset(camera.aspect,1,0,-.1*(1-overview),camera.aspect,1)
  }
  camera.updateMatrixWorld()
}
