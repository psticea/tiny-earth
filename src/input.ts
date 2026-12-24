import { Vector2, type Vector3 } from 'three'
import type { studyBook } from './study-book.ts'
import type { Journey } from './travel.ts'
import type { Encounter, StudySubject } from './world.ts'
import type { TreeTarget } from './trees.ts'

export type Target = Encounter | TreeTarget | 'mouse' | 'gear'
type Actions = {
  mode: () => 'overview' | 'follow' | 'transition'
  toggle: () => void
  hit: (x:number,y:number) => {tap?:Target,study?:StudySubject,bare?:Vector3,dig?:()=>void}
  cancelDig: () => void
  explore: (site:Target) => void
  book: ReturnType<typeof studyBook>
  inspect: (site:StudySubject) => void
  select: (x:number,y:number) => void
  touchTurnRate: (x:number,y:number) => number
  look: (angle:number) => void
  recenter: () => void
  rotate: (dx:number,dy:number) => void
  zoom: (factor:number) => void
  stepZoom: (direction:-1|1) => void
}

export function wheelZoomFactor(event:WheelEvent) {
  return Math.exp(-event.deltaY*(event.deltaMode===0 ? .002 : .04))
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
  let turnRate = 0
  let exploreSpan = 0
  let picked: Target | undefined
  let subject: StudySubject | undefined
  const {book}=actions
  const ring=document.querySelector<HTMLElement>('#study-hold')!
  let hold:number | undefined

  function cancelHold() {
    if (hold===undefined) return
    clearTimeout(hold)
    hold=undefined
    ring.hidden=true
  }
  function startHold({study:site,bare,dig}:ReturnType<Actions['hit']>) {
    const {x,y}=anchor
    ring.classList.toggle('digging',!site)
    ring.style.left=`${Math.max(28,Math.min(canvas.clientWidth-28,x))}px`
    ring.style.top=`${y<90 ? y+62 : y-62}px`
    ring.hidden=!site && !dig
    hold=window.setTimeout(()=>{
      // Even if the target moved away, release must not set a destination.
      clearGesture()
      if (actions.mode()!=='follow') return
      const hit=actions.hit(x,y)
      if (hit.study!==site) return
      if (site) actions.inspect(site)
      else if (dig && bare && hit.bare && hit.bare.distanceTo(bare)<.003 && !hit.tap && !journey.moving) hit.dig?.()
    },site ? 2000 : 650)
  }
  document.addEventListener('pointerdown',event=>{
    if (hold===undefined) return
    if (event.target===canvas || event.target===book.button) cancelHold()
    else clearGesture()
  },true)
  canvas.addEventListener('contextmenu',event=>{
    if (hold!==undefined || event.button===0) event.preventDefault()
  })

  function clearGesture() {
    cancelHold()
    pointers.clear()
    canvas.classList.remove('rotating')
    gesture='ignore'
  }
  function stop() {
    clearGesture()
    actions.cancelDig()
    keys.clear()
    if (activeStick) {
      activeStick.classList.remove('engaged')
      activeStick.querySelector('i')!.style.transform=''
      activeStick=undefined
    }
    if (actions.mode()!=='transition') journey.steer(0,0)
  }
  const horizontal = () => Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))
  const vertical = () => Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown'))
  function keyboard(e: KeyboardEvent) {
    if (e.type==='keydown' && hold!==undefined) clearGesture()
    if (e.type==='keydown' && (e.altKey || e.ctrlKey || e.metaKey)) return
    if (e.code==='Space') {
      if (e.type!=='keydown' || e.target instanceof HTMLButtonElement || actions.mode()!=='follow') return
      e.preventDefault()
      if (!e.repeat && !pointers.size) actions.recenter()
      return
    }
    if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) return
    e.preventDefault()
    if (e.type==='keyup') {
      if (!keys.delete(e.key)) return
    } else {
      if (e.repeat || actions.mode()==='transition' || gesture==='stick') return
      actions.cancelDig()
      // Steering returns keyboard control to the scene after a Globe or Settings click.
      if (e.target instanceof HTMLButtonElement && e.target.closest('main > button')) e.target.blur()
      keys.add(e.key)
    }
    if (actions.mode()==='follow') journey.steer(horizontal(),vertical())
  }
  window.addEventListener('keydown',keyboard)
  window.addEventListener('keyup',keyboard)

  // Both fingers can move in the same frame. Measure their combined change
  // so a parallel two-finger drag doesn't look like a pinch.
  function stepPinch() {
    if (gesture!=='pinch' || !exploreSpan || pointers.size!==2) return
    const [a,b]=pointers.values()
    const delta=a.distanceTo(b)-exploreSpan
    if (Math.abs(delta)<Math.max(16,exploreSpan*.16)) return
    actions.stepZoom(delta>0 ? 1 : -1)
    exploreSpan=0
  }

  function update(e: PointerEvent) {
    const point=pointers.get(e.pointerId)
    if (!point) return
    if (gesture==='pinch') {
      if (pointers.size!==2) return
      const [a,b]=pointers.values()
      const before=a.distanceTo(b)
      point.set(e.clientX,e.clientY)
      const span=a.distanceTo(b)
      if (actions.mode()==='overview' && before>4 && span>4) actions.zoom(span/before)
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
    cancelHold()
    if (gesture==='rotate') {
      canvas.classList.add('rotating')
      actions.rotate(point.x-last.x,point.y-last.y)
    } else if (gesture==='look' && !journey.moving) {
      // Lock the gain at first drag so a curved swipe can retrace its turn.
      if (!turnRate) turnRate=e.pointerType==='touch'
        ? actions.touchTurnRate(anchor.x,anchor.y) : Math.PI/canvas.clientWidth
      actions.look((point.x-last.x)*turnRate)
    }
    last.copy(point)
  }
  for (const target of [canvas,book.button,button,...sticks] as HTMLElement[]) {
    target.addEventListener('pointerdown',e=>{
      const mode=actions.mode()
      if (mode==='transition' || e.button!==0) return
      if (pointers.size) {
        if ((target!==canvas && target!==book.button) || (gesture!=='rotate' && gesture!=='look' && gesture!=='moving')) return
        const second=new Vector2(e.clientX,e.clientY)
        const [first]=pointers.values()
        exploreSpan=mode==='follow' ? second.distanceTo(first) : 0
        pointers.set(e.pointerId,second)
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
      turnRate=0
      picked=undefined
      subject=undefined
      if (target===button) gesture='button'
      else if (target.classList.contains('stick')) {
        actions.cancelDig()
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
        if (target===book.button) {
          subject=book.current
          return
        }
        const hit=actions.hit(anchor.x,anchor.y)
        picked=hit.tap
        subject=hit.study
        if (!keys.size && (hit.study || (!picked && !journey.moving && hit.bare))) startHold(hit)
      }
    })
    target.addEventListener('pointermove',update)
    target.addEventListener('pointerup',e=>{
      if (!pointers.has(e.pointerId)) return
      cancelHold()
      update(e)
      stepPinch()
      pointers.delete(e.pointerId)
      if (pointers.size) return
      const ended=gesture
      gesture='ignore'
      canvas.classList.remove('rotating')
      if (ended==='stick') { stop(); return }
      if (dragged || ended==='pinch') return
      if (ended==='button') { stop(); actions.toggle() }
      else if (target===book.button) {
        if (subject && subject===book.current && !keys.size && actions.mode()==='follow') actions.inspect(subject)
      }
      else if (picked) {
        if (actions.hit(e.clientX,e.clientY).tap===picked) {
          actions.explore(picked)
          if (subject) book.reveal(subject)
        }
      } else if (!keys.size) {
        if (subject && actions.hit(e.clientX,e.clientY).study===subject) book.reveal(subject)
        actions.select(e.clientX,e.clientY)
      }
    })
    for (const event of ['pointercancel','lostpointercapture'] as const) {
      target.addEventListener(event,e=>{
        if (!pointers.has(e.pointerId)) return
        if (gesture==='pinch') clearGesture()
        else stop()
      })
    }
  }
  button.addEventListener('click',e=>{ if (e.detail===0) { stop(); actions.toggle() } })
  book.button.addEventListener('click',e=>{
    if (!e.detail && book.current && !pointers.size && !keys.size && actions.mode()==='follow') actions.inspect(book.current)
  })
  canvas.addEventListener('wheel',e=>{
    if (actions.mode()!=='overview') return
    e.preventDefault()
    actions.zoom(wheelZoomFactor(e))
  },{passive:false})
  document.addEventListener('visibilitychange',stop)
  window.addEventListener('blur',stop)
  window.addEventListener('resize',stop)
  return (dt:number) => {
    stepPinch()
    if (actions.mode()!=='overview' || !keys.size) return
    const speed=Math.min(canvas.clientWidth,canvas.clientHeight)*.55*dt
    actions.rotate(horizontal()*speed,-vertical()*speed)
  }
}
