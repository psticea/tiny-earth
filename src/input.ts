import { Vector2 } from 'three'
import type { FollowHeading } from './travel.ts'
import type { Encounter } from './world.ts'

export function controls(canvas: HTMLCanvasElement, button: HTMLButtonElement, follow: FollowHeading,
  toggle: () => void, hit: (x: number, y: number) => Encounter | undefined, explore: (target: Encounter) => void,
  canMove: () => boolean, inOverview: () => boolean, jump: (x: number, y: number) => void,
  rotate: (dx: number, dy: number) => void) {
  const stick = document.querySelector<HTMLElement>('#stick')!
  const knob = stick.querySelector('i')!
  const stickOffset = new Vector2()
  const keys = new Set<string>()
  const anchor = new Vector2()
  const last = new Vector2()
  let pointer: number | undefined
  let dragged = false
  let steering = false
  let picked: Encounter | undefined
  let choosing = false

  function stop() {
    pointer = undefined
    canvas.classList.remove('rotating')
    keys.clear()
    stick.hidden = true
    follow.steer(0,0,false)
  }
  function arrows(e: KeyboardEvent) {
    if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) return
    if (e.type === 'keydown' && (e.altKey || e.ctrlKey || e.metaKey)) return
    e.preventDefault()
    if (pointer !== undefined || (!canMove() && !inOverview())) return
    if (e.type === 'keyup') {
      if (!keys.delete(e.key)) return
    } else {
      if (e.repeat || keys.has(e.key)) return
      keys.add(e.key)
    }
    if (canMove()) follow.steer(
      Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')),
      Number(keys.has('ArrowUp')) - Number(keys.has('ArrowDown')),
      true,
    )
  }
  window.addEventListener('keydown', arrows)
  window.addEventListener('keyup', arrows)
  function update(e: PointerEvent) {
    if (e.pointerId !== pointer) return
    const x = e.clientX - anchor.x
    const y = e.clientY - anchor.y
    if (Math.hypot(x, y) > 7) dragged = true
    if (choosing && dragged && inOverview()) {
      canvas.classList.add('rotating')
      rotate(e.clientX-last.x,e.clientY-last.y)
      last.set(e.clientX,e.clientY)
    }
    if (steering && dragged) {
      stickOffset.set(x, -y).divideScalar(52).clampLength(0, 1)
      if (Math.hypot(x,y) <= 7) stickOffset.set(0,0)
      follow.steer(stickOffset.x,stickOffset.y,false)
      knob.style.transform = `translate(${52 * stickOffset.x}px,${-52 * stickOffset.y}px)`
      stick.hidden = false
    }
  }
  for (const target of [canvas, button] as HTMLElement[]) {
    target.addEventListener('pointerdown', e => {
      if (pointer !== undefined || !e.isPrimary || e.button !== 0 || (!canMove() && !inOverview())) return
      stop()
      pointer = e.pointerId
      target.setPointerCapture(pointer)
      anchor.set(e.clientX, e.clientY)
      last.copy(anchor)
      dragged = false
      choosing = target === canvas && inOverview()
      const rect = canvas.getBoundingClientRect()
      picked = target === canvas && canMove() ? hit(e.clientX, e.clientY) : undefined
      steering = target === canvas && canMove() && e.clientY > rect.top + rect.height * 0.44 && !picked
      stick.style.left = `${e.clientX - rect.left}px`
      stick.style.top = `${e.clientY - rect.top}px`
    })
    target.addEventListener('pointermove', update)
    target.addEventListener('pointerup', e => {
      if (e.pointerId !== pointer) return
      update(e)
      stop()
      if (dragged) return
      if (target === button) toggle()
      else if (choosing && inOverview()) jump(e.clientX,e.clientY)
      else if (picked && canMove() && hit(e.clientX, e.clientY) === picked) explore(picked)
    })
    for (const event of ['pointercancel', 'lostpointercapture'] as const) {
      target.addEventListener(event, e => { if (pointer === e.pointerId) stop() })
    }
  }
  button.addEventListener('click', e => {
    if (e.detail === 0) {
      stop()
      toggle()
    }
  })
  document.addEventListener('visibilitychange', stop)
  window.addEventListener('blur', stop)
  return (dt: number) => {
    if (!inOverview() || !keys.size) return
    const speed = canvas.clientWidth * .55 * dt
    rotate((Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))*speed,
      (Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp')))*speed)
  }
}
