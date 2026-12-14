import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

export function inspect(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera, object: T.Group) {
  const bounds = new T.Box3().setFromObject(object, true)
  const height = bounds.max.y - bounds.min.y
  object.position.sub(bounds.getCenter(new T.Vector3()))
  scene.add(object)
  const angle = Number(new URLSearchParams(location.search).get('angle')) * Math.PI / 180
  camera.position.set(Math.sin(angle),.12,Math.cos(angle)).multiplyScalar(height*2.35)
  const orbit = new OrbitControls(camera,renderer.domElement)
  renderer.setAnimationLoop(() => {
    orbit.update()
    renderer.render(scene,camera)
  })
}
