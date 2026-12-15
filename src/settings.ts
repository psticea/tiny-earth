import type { Mouse } from './world.ts'
import { onLanguageChange, t } from './language.ts'

export const zooms={wide:.76,normal:1,close:1.4,detail:1.8}

export function settings(selectMouse:(mouse:Mouse)=>void) {
  const button = document.querySelector<HTMLButtonElement>('#settings')!
  const panel = document.querySelector<HTMLElement>('#options')!
  const label=()=>button.setAttribute('aria-label',t(panel.hidden ? 'settings' : 'closeSettings'))
  onLanguageChange(label)
  function show(open: boolean) {
    panel.hidden = !open
    button.setAttribute('aria-expanded', String(open))
    label()
    if (!open) document.querySelector<HTMLElement>('#app-help')!.textContent=''
  }
  button.hidden = false
  button.addEventListener('click', () => show(!!panel.hidden))
  document.addEventListener('fullscreenchange',()=>show(false))
  document.addEventListener('webkitfullscreenchange',()=>show(false))
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) {
      show(false)
      button.focus()
    }
  })
  document.addEventListener('pointerdown', event => {
    const target = event.target
    if (panel.hidden || !(target instanceof Node) || panel.contains(target) || button.contains(target)) return
    show(false)
    // Dismissing the panel must not also select a destination.
    if (target instanceof HTMLCanvasElement) event.stopPropagation()
  }, true)

  const mouseKey='tiny-earth:mouse'
  const mice=panel.querySelectorAll<HTMLButtonElement>('#mice button')
  let mouse:Mouse='mouse'
  function choose(value:string | null) {
    mouse=value==='stripes' ? 'stripes' : 'mouse'
    for (const choice of mice) choice.setAttribute('aria-pressed',String(choice.value===mouse))
    selectMouse(mouse)
  }
  let saved:string|null=null
  try { saved=localStorage.getItem(mouseKey) } catch { /* Private browsing. */ }
  choose(saved)
  for (const choice of mice) choice.addEventListener('click',()=>{
    choose(choice.value)
    try { localStorage.setItem(mouseKey,mouse) } catch { /* Keep the session choice. */ }
  })

  const zoomKey='tiny-earth:explore-zoom'
  const levels=[...panel.querySelectorAll<HTMLButtonElement>('#explore-zoom button')]
  let level:keyof typeof zooms='normal'
  function selectZoom(value:string | null) {
    level=value==='wide' || value==='close' || value==='detail' ? value : 'normal'
    for (const choice of levels) choice.setAttribute('aria-pressed',String(choice.value===level))
  }
  try { selectZoom(localStorage.getItem(zoomKey)) } catch { /* Private browsing. */ }
  function saveZoom(choice:HTMLButtonElement) {
    selectZoom(choice.value)
    try { localStorage.setItem(zoomKey,choice.value) } catch { /* Keep the session choice. */ }
  }
  for (const choice of levels) choice.addEventListener('click',()=>saveZoom(choice))

  function option(id: string) {
    const control = panel.querySelector<HTMLButtonElement>(`#${id}`)!
    const key = `tiny-earth:${id}`
    let enabled = control.getAttribute('aria-checked') === 'true'
    try {
      const stored = localStorage.getItem(key)
      if (stored !== null) enabled = stored === 'true'
    } catch { /* Private browsing: keep the session choice. */ }
    control.setAttribute('aria-checked',String(enabled))
    control.addEventListener('click', () => {
      enabled = !enabled
      control.setAttribute('aria-checked',String(enabled))
      try { localStorage.setItem(key,String(enabled)) } catch { /* Private browsing. */ }
    })
    return () => enabled
  }
  return {
    mouse:()=>mouse,
    exploreZoom: () => zooms[level],
    stepZoom(direction: -1 | 1) {
      const index=levels.findIndex(choice=>choice.value===level)
      const next=levels[index+direction]
      if (next) saveZoom(next)
    },
    cycle: option('cycle'),
    globe: { borders: option('globe-borders'), names: option('globe-names') },
    explore: { borders: option('explore-borders'), names: option('explore-names') },
  }
}
