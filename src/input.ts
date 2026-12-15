import { Vector2 } from 'three'
import type { Journey } from './travel.ts'
import type { Encounter } from './world.ts'

type Target = Encounter | 'mouse'
type Actions = {
  mode: () => 'overview' | 'follow' | 'transition'
  toggle: () => void
  hit: (x:number,y:number) => Target | undefined
  explore: (site:Target) => void
  select: (x:number,y:number) => void
  look: (dx:number) => void
  rotate: (dx:number,dy:number) => void
  zoom: (factor:number) => void
}

export function controls(canvas: HTMLCanvasElement, button: HTMLButtonElement, journey: Journey, actions: Actions) {
  const sticks = document.querySelectorAll<HTMLElement>('.stick')
  let activeStick: HTMLElement | undefined
  const offset = new Vector2()
  const keys = new Set<string>()
  const pointers = new Map<number,Vector2>()
  const anchor = new Vector2(), last = new Vector2()
  let gesture: 'stick'|'rotate'|'pinch'|'look'|'moving'|'button'|'ignore' = 'ignore'
  let dragged = false
  let picked: Target | undefined

  function stop() {
    pointers.clear()
    keys.clear()
    canvas.classList.remove('rotating')
    if (activeStick) {
      activeStick.classList.remove('engaged')
      activeStick.querySelector('i')!.style.transform=''
      activeStick=undefined
    }
    journey.steer(0,0)
    gesture='ignore'
  }
  const horizontal = () => Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))
  const vertical = () => Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown'))
  function arrows(e: KeyboardEvent) {
    if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) return
    if (e.type==='keydown' && (e.altKey || e.ctrlKey || e.metaKey)) return
    e.preventDefault()
    if (e.type==='keyup') {
      if (!keys.delete(e.key)) return
    } else {
      if (e.repeat || actions.mode()==='transition' || gesture==='stick') return
      keys.add(e.key)
    }
    if (actions.mode()==='follow') journey.steer(horizontal(),vertical())
  }
  window.addEventListener('keydown',arrows)
  window.addEventListener('keyup',arrows)

  function update(e: PointerEvent) {
    const point=pointers.get(e.pointerId)
    if (!point) return
    if (gesture==='pinch') {
      if (pointers.size!==2) return
      const [a,b]=pointers.values()
      const before=a.distanceTo(b)
      point.set(e.clientX,e.clientY)
      if (before>4 && a.distanceTo(b)>4) actions.zoom(a.distanceTo(b)/before)
      return
    }
    point.set(e.clientX,e.clientY)
    if (activeStick) {
      const width=activeStick.clientWidth
      offset.copy(point).sub(anchor).divideScalar(width*.4).clampLength(0,1)
      if (offset.length()<.12) offset.set(0,0)
      const speed=offset.length()
      // More thumb travel for small adjustments beside an encounter.
      const response=.45+.55*speed
      journey.steer(offset.x*response, -offset.y*response)
      activeStick.querySelector('i')!.style.transform=`translate(${offset.x*width*.32}px,${offset.y*width*.32}px)`
      return
    }
    if (point.distanceTo(anchor)>7) dragged=true
    if (!dragged) return
    if (gesture==='rotate') {
      canvas.classList.add('rotating')
      actions.rotate(point.x-last.x,point.y-last.y)
    } else if (gesture==='look' && !journey.moving) actions.look(point.x-last.x)
    last.copy(point)
  }
  for (const target of [canvas,button,...sticks] as HTMLElement[]) {
    target.addEventListener('pointerdown',e=>{
      const mode=actions.mode()
      if (mode==='transition' || e.button!==0) return
      if (pointers.size) {
        if (mode!=='overview' || target!==canvas || gesture!=='rotate') return
        pointers.set(e.pointerId,new Vector2(e.clientX,e.clientY))
        target.setPointerCapture(e.pointerId)
        gesture='pinch'
        return
      }
      if (!e.isPrimary) return
      target.setPointerCapture(e.pointerId)
      anchor.set(e.clientX,e.clientY)
      last.copy(anchor)
      pointers.set(e.pointerId,anchor.clone())
      dragged=false
      picked=undefined
      if (target===button) gesture='button'
      else if (target.classList.contains('stick')) {
        keys.clear()
        activeStick=target
        activeStick.classList.add('engaged')
        const rect=target.getBoundingClientRect()
        anchor.set(rect.left+rect.width/2,rect.top+rect.height/2)
        gesture='stick'
        update(e)
      } else if (mode==='overview') gesture='rotate'
      else {
        gesture=journey.moving ? 'moving' : 'look'
        picked=actions.hit(e.clientX,e.clientY)
      }
    })
    target.addEventListener('pointermove',update)
    target.addEventListener('pointerup',e=>{
      if (!pointers.has(e.pointerId)) return
      update(e)
      pointers.delete(e.pointerId)
      if (pointers.size) return
      const ended=gesture
      gesture='ignore'
      canvas.classList.remove('rotating')
      if (ended==='stick') { stop(); return }
      if (dragged || ended==='pinch') return
      if (ended==='button') { stop(); actions.toggle() }
      else if (picked) {
        if (actions.hit(e.clientX,e.clientY)===picked) actions.explore(picked)
      } else if (!keys.size) actions.select(e.clientX,e.clientY)
    })
    for (const event of ['pointercancel','lostpointercapture'] as const) {
      target.addEventListener(event,e=>{ if (pointers.has(e.pointerId)) stop() })
    }
  }
  button.addEventListener('click',e=>{ if (e.detail===0) { stop(); actions.toggle() } })
  canvas.addEventListener('wheel',e=>{
    if (actions.mode()!=='overview') return
    e.preventDefault()
    actions.zoom(Math.exp(-e.deltaY*(e.deltaMode===0 ? .002 : .04)))
  },{passive:false})
  document.addEventListener('visibilitychange',stop)
  window.addEventListener('blur',stop)
  window.addEventListener('resize',stop)
  return (dt:number) => {
    if (actions.mode()!=='overview' || !keys.size) return
    const speed=Math.min(canvas.clientWidth,canvas.clientHeight)*.55*dt
    actions.rotate(horizontal()*speed,-vertical()*speed)
  }
}
