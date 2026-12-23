import * as T from 'three'
import { studyLabel } from './facts.ts'
import { uncovered } from './hidden.ts'
import { wheelZoomFactor } from './input.ts'
import { language, t } from './language.ts'
import type { StudySubject } from './world.ts'

// Copy the pose, not the geometry. Leave world tilt, terrain shadows and
// transient particles behind, and never reparent an animated game object.
function specimen(model:T.Group,site:StudySubject,stone:T.Material) {
  if (site.name==='fossil' || site.name==='oyster') model=uncovered(model,site.name)
  const subject=new T.Group()
  model.updateWorldMatrix(true,true)
  const local=model.matrixWorld.clone().invert()
  model.traverseVisible(part=>{
    if (!(part instanceof T.Mesh) || part instanceof T.InstancedMesh || !part.geometry.attributes.color) return
    const copy=part.clone(false)
    // Landmarks usually hide their lower surfaces inside the terrain.
    if ('width' in site && site.name!=='oyster') copy.material=stone
    copy.matrixAutoUpdate=false
    copy.matrix.multiplyMatrices(local,part.matrixWorld)
    subject.add(copy)
  })
  if ('width' in site) subject.scale.set(site.width,site.rise,site.depth)
  subject.updateMatrixWorld(true)
  const bounds=new T.Box3().setFromObject(subject,true)
  subject.position.copy(bounds.getCenter(new T.Vector3())).negate()
  subject.updateMatrixWorld()
  // A single enclosing radius keeps the scale fixed even on a full turn.
  const vertex=new T.Vector3()
  let radius=0
  for (const part of subject.children) {
    if (!(part instanceof T.Mesh)) continue
    for (let i=0;i<part.geometry.attributes.position.count;i++) {
      part.getVertexPosition(i,vertex).applyMatrix4(part.matrixWorld)
      radius=Math.max(radius,vertex.length())
    }
  }
  return {subject,radius}
}

export function studyView(onPause:(paused:boolean)=>void) {
  const dialog=document.querySelector<HTMLDialogElement>('#study')!
  const stage=dialog.querySelector<HTMLElement>('#study-view')!
  const canvas=stage.querySelector('canvas')!
  const back=dialog.querySelector<HTMLButtonElement>('#study-return')!
  const scene=new T.Scene()
  const pivot=new T.Group()
  const stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide})
  const camera=new T.OrthographicCamera(-1,1,1,-1,.01,40)
  camera.position.z=10
  const light=new T.DirectionalLight(0xffefd3,2.35)
  light.position.set(-4,6,5)
  const rim=new T.DirectionalLight(0xfff4da,1.4)
  rim.position.set(3,3,-4)
  scene.add(pivot,light,rim,new T.HemisphereLight(0xfffbf2,0xc6d9eb,1.85))
  let renderer:T.WebGLRenderer | undefined
  let radius=1, yaw=0, tilt=0
  const pointers=new Map<number,T.Vector2>()
  let pinchScale=0

  function draw() {
    if (!dialog.open || !renderer) return
    pivot.rotation.set(tilt,yaw,0,'XYZ')
    renderer.render(scene,camera)
  }
  function fit() {
    if (!dialog.open || !renderer) return
    const w=canvas.clientWidth,h=canvas.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(1300000/(w*h))))
    renderer.setSize(w,h,false)
    const units=radius*1.08/Math.min(w,h)
    camera.right=w*units
    camera.left=-camera.right
    camera.top=h*units
    camera.bottom=-camera.top
    camera.updateProjectionMatrix()
    draw()
  }
  new ResizeObserver(fit).observe(canvas)
  function turn(dx:number,dy:number) {
    yaw+=dx
    tilt=T.MathUtils.clamp(tilt+dy,-.48,.75)
    draw()
  }
  function zoom(value:number) {
    const next=T.MathUtils.clamp(value,.8,1.35)
    if (next===camera.zoom) return
    camera.zoom=next
    camera.updateProjectionMatrix()
    draw()
  }
  stage.addEventListener('pointerdown',event=>{
    if (event.button!==0 || pointers.size>=2 || (!pointers.size && !event.isPrimary)) return
    stage.setPointerCapture(event.pointerId)
    pointers.set(event.pointerId,new T.Vector2(event.clientX,event.clientY))
    if (pointers.size===2) {
      const [a,b]=pointers.values()
      pinchScale=camera.zoom/Math.max(4,a.distanceTo(b))
    }
  })
  function drag(event:PointerEvent) {
    const last=pointers.get(event.pointerId)
    if (!last) return
    if (pinchScale) {
      // Keep the last finger from turning the model as the pinch ends.
      last.set(event.clientX,event.clientY)
      if (pointers.size===2) {
        const [a,b]=pointers.values()
        zoom(a.distanceTo(b)*pinchScale)
      }
      return
    }
    const sensitivity=2.4/Math.min(stage.clientWidth,stage.clientHeight)
    turn((event.clientX-last.x)*sensitivity,(event.clientY-last.y)*sensitivity)
    last.set(event.clientX,event.clientY)
  }
  stage.addEventListener('pointermove',drag)
  for (const type of ['pointerup','pointercancel','lostpointercapture'] as const) {
    stage.addEventListener(type,event=>{
      if (type==='pointerup') drag(event)
      pointers.delete(event.pointerId)
      if (!pointers.size) pinchScale=0
    })
  }
  stage.addEventListener('wheel',event=>{
    event.preventDefault()
    zoom(camera.zoom*wheelZoomFactor(event))
  },{passive:false})
  dialog.addEventListener('keydown',event=>{
    event.stopPropagation()
    if (!event.ctrlKey && !event.metaKey && !event.altKey && (event.key==='+' || event.key==='-')) {
      event.preventDefault()
      zoom(camera.zoom*(event.key==='+' ? 1.1 : 1/1.1))
    }
    const dx=Number(event.key==='ArrowRight')-Number(event.key==='ArrowLeft')
    const dy=Number(event.key==='ArrowDown')-Number(event.key==='ArrowUp')
    if (dx || dy) {
      event.preventDefault()
      turn(dx*.22,dy*.12)
    }
  })
  // A touch released over the newly opened dialog can synthesize a click.
  // Only a fresh press on the fact (or keyboard activation) should leave.
  let pressedBack:number | undefined
  const press=new T.Vector2()
  back.addEventListener('pointerdown',event=>{
    if (!event.isPrimary || event.button!==0) return
    pressedBack=event.pointerId
    press.set(event.clientX,event.clientY)
  })
  back.addEventListener('pointercancel',()=>{pressedBack=undefined})
  back.addEventListener('pointerup',event=>{
    if (pressedBack!==event.pointerId) return
    pressedBack=undefined
    if (Math.hypot(event.clientX-press.x,event.clientY-press.y)<=7) dialog.close()
  })
  back.addEventListener('click',event=>{
    if (!event.detail) dialog.close()
  })
  dialog.addEventListener('close',()=>{
    pointers.clear()
    pinchScale=0
    pressedBack=undefined
    pivot.clear()
    onPause(false)
  })

  function open(site:StudySubject,model:T.Group) {
    renderer??=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
    const [title,fact,location]=studyLabel(site,language)
    dialog.querySelector('#study-title')!.textContent=title
    dialog.querySelector('#study-location')!.textContent=location
    dialog.querySelector('#study-fact')!.textContent=fact
    const hint=t(matchMedia('(pointer: coarse)').matches ? 'touchModel' : 'mouseModel')
    stage.querySelector('.turn-hint span')!.textContent=hint
    stage.setAttribute('aria-label',`${title}. ${hint}`)
    const item=specimen(model,site,stone)
    pivot.add(item.subject)
    radius=item.radius
    camera.zoom=1
    yaw=site.name==='fossil' ? -.08 : site.name==='orangutan' ? .22 : 'height' in site ? .91 : -.32
    tilt=site.name==='fossil' ? .75 : 'height' in site ? .16 : .3
    dialog.showModal()
    onPause(true)
    fit()
  }
  return {open,get active(){return dialog.open}}
}
