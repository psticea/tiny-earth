import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { geography } from './islands.js'
import atlas from './atlas.js'
import paper from './paper.js'
import clay from './clay.js'
import wood from './wood.js'

const styles = [
  [atlas, 'Find the little red roofs of Argostoli beside the bay.'],
  [paper, 'Each cut edge marks another step up from the sea.'],
  [clay, 'Look for rounded olive trees and tall, tapered evergreens.'],
  [wood, 'Trace the grain across the carved slopes and painted peaks.']
]
const canvas = document.querySelector('canvas')
const buttons = [...document.querySelectorAll('nav button')]
const zoomIn = document.querySelector('#in'), zoomOut = document.querySelector('#out')
const north = document.querySelector('#north')
document.querySelector('.notes').onclick = () => document.querySelector('dialog').showModal()

function unavailable() {
  const message = document.querySelector('#error')
  message.hidden = false
  message.innerHTML = 'The 3D view needs WebGL 2. Try reloading in a browser with hardware acceleration, or open the <a href="renders/comparison.png">four still views</a>.'
  for (const el of document.querySelectorAll('main > :not(#error), footer')) el.style.display = 'none'
}

function viewer(context) {
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 150)
  camera.position.set(0, 20, 20)
  const controls = new OrbitControls(camera, canvas)
  controls.minZoom = .7
  controls.maxZoom = 4.5
  controls.minPolarAngle = .06
  controls.maxPolarAngle = 1.15
  controls.screenSpacePanning = false
  controls.maxTargetRadius = 6
  controls.rotateSpeed = .55
  controls.zoomToCursor = true
  controls.saveState()
  let scene, active = -1, frame = 0

  function render() {
    frame = 0
    renderer.render(scene, camera)
    north.firstElementChild.style.transform = `rotate(${controls.getAzimuthalAngle()}rad)`
    zoomIn.disabled = camera.zoom >= controls.maxZoom
    zoomOut.disabled = camera.zoom <= controls.minZoom
  }
  function invalidate() {
    if (!frame) frame = requestAnimationFrame(render)
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    const unit = Math.max(12.85 / w, 10.62 / h)
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(w, h, false)
    camera.left = -(camera.right = w * unit / 2)
    camera.bottom = -(camera.top = h * unit / 2)
    camera.updateProjectionMatrix()
    invalidate()
  }
  function choose(index) {
    if (index === active) return
    if (scene) {
      const resources = new Set()
      scene.traverse(obj => {
        if (obj.shadow) resources.add(obj.shadow)
        if (obj.isInstancedMesh) resources.add(obj)
        if (obj.geometry) resources.add(obj.geometry)
        if (obj.material) for (const m of [obj.material].flat()) {
          resources.add(m)
          if (m.map) resources.add(m.map)
        }
      })
      for (const resource of resources) resource.dispose()
    }
    scene = new THREE.Scene()
    const [build, caption] = styles[index]
    build(scene, geography)
    renderer.shadowMap.needsUpdate = true
    active = index
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)))
    document.querySelector('#caption').textContent = caption
    invalidate()
  }
  function zoom(factor) {
    camera.zoom = THREE.MathUtils.clamp(camera.zoom * factor, controls.minZoom, controls.maxZoom)
    camera.updateProjectionMatrix()
    controls.update()
    invalidate()
  }
  buttons.forEach((b, i) => b.onclick = () => choose(i))
  zoomIn.onclick = () => zoom(1.28)
  zoomOut.onclick = () => zoom(1 / 1.28)
  north.onclick = () => controls.rotateLeft(controls.getAzimuthalAngle())
  document.querySelector('#reset').onclick = () => controls.reset()
  controls.addEventListener('change', invalidate)
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog').open) return
    if (/^[1-4]$/.test(event.key)) choose(Number(event.key) - 1)
    else if (event.key === '+' || event.key === '=') zoom(1.28)
    else if (event.key === '-') zoom(1 / 1.28)
    else if (event.key === 'Home') controls.reset()
    else if (event.key === 'ArrowLeft') controls.rotateLeft(.15)
    else if (event.key === 'ArrowRight') controls.rotateLeft(-.15)
    else if (event.key === 'ArrowUp') controls.rotateUp(.12)
    else if (event.key === 'ArrowDown') controls.rotateUp(-.12)
    else return
    event.preventDefault()
  })
  canvas.addEventListener('webglcontextrestored', () => {
    renderer.shadowMap.needsUpdate = true
    invalidate()
  })
  choose(0)
  resize()
  new ResizeObserver(resize).observe(canvas)
}
const context = canvas.getContext('webgl2', { antialias: true })
if (context) viewer(context)
else unavailable()
