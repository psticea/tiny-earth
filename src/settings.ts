export function settings() {
  const button = document.querySelector<HTMLButtonElement>('#settings')!
  const panel = document.querySelector<HTMLElement>('#options')!
  function show(open: boolean) {
    panel.hidden = !open
    button.setAttribute('aria-expanded', String(open))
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

  const zoomKey='tiny-earth:explore-zoom'
  const levels=panel.querySelectorAll<HTMLButtonElement>('#explore-zoom button')
  let zoom=1
  function selectZoom(value:string | null) {
    const level=value==='wide' || value==='close' ? value : 'normal'
    zoom={wide:.76,normal:1,close:1.4}[level]
    for (const choice of levels) choice.setAttribute('aria-pressed',String(choice.value===level))
  }
  try { selectZoom(localStorage.getItem(zoomKey)) } catch { /* Private browsing. */ }
  for (const choice of levels) choice.addEventListener('click',()=>{
    selectZoom(choice.value)
    try { localStorage.setItem(zoomKey,choice.value) } catch { /* Keep the session choice. */ }
  })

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
    exploreZoom: () => zoom,
    cycle: option('cycle'),
    globe: { borders: option('globe-borders'), names: option('globe-names') },
    explore: { borders: option('explore-borders'), names: option('explore-names') },
  }
}
