interface InstallPrompt extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: InstallPrompt
  }
}

export function appActions() {
  const install = document.querySelector<HTMLButtonElement>('#install')!
  const full = document.querySelector<HTMLButtonElement>('#fullscreen')!
  const caption = full.querySelector('span')!
  const help = document.querySelector<HTMLElement>('#app-help')!
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1)
  const fullscreenLaunch = matchMedia('(display-mode: fullscreen)').matches
  const launched = fullscreenLaunch || matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && navigator.standalone===true)
  const instructions = apple
    ? 'In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown, then tap Add.'
    : /Android/.test(navigator.userAgent)
      ? 'In Chrome, open the ⋮ menu and choose Add to Home screen or Install app.'
      : 'Open Tiny Earth in Chrome or Edge. Look for the install icon in the address bar or Install in the browser menu.'
  function message(text: string) {
    help.textContent=text
    if (text) help.scrollIntoView({block:'nearest'})
  }

  let offer: InstallPrompt | undefined
  install.hidden=launched
  full.hidden=fullscreenLaunch
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault()
    offer=event
  })
  window.addEventListener('appinstalled',()=>{
    offer=undefined
    install.hidden=true
    message('Tiny Earth is installed. Open it from its icon to play.')
  })
  install.addEventListener('click',async()=>{
    if (!offer) return message(instructions)
    const prompt=offer
    offer=undefined
    install.disabled=true
    message('')
    try {
      await prompt.prompt()
      const choice=await prompt.userChoice
      if (choice.outcome==='dismissed') message('Installation cancelled.')
    } catch (error) {
      console.warn('Install prompt unavailable',error)
      message(instructions)
    } finally {
      install.disabled=false
    }
  })

  const doc: Document & {
    webkitFullscreenElement?: Element
    webkitExitFullscreen?: () => void
  } = document
  const root: HTMLElement & { webkitRequestFullscreen?: () => void } = doc.documentElement
  const active = () => !!(doc.fullscreenElement || doc.webkitFullscreenElement)
  const fallback = launched
    ? 'This is the largest view this device allows for the app.'
    : `For a view without browser bars, open Tiny Earth from its app icon. ${instructions}`
  function sync() {
    caption.textContent = active() ? 'Exit full screen' : 'Full screen'
    message('')
  }
  doc.addEventListener('fullscreenchange',sync)
  doc.addEventListener('webkitfullscreenchange',sync)
  doc.addEventListener('webkitfullscreenerror',()=>message(fallback))
  full.addEventListener('click',async()=>{
    try {
      if (doc.fullscreenElement) await doc.exitFullscreen()
      else if (doc.webkitFullscreenElement && doc.webkitExitFullscreen) doc.webkitExitFullscreen()
      else if (doc.fullscreenEnabled) await root.requestFullscreen({navigationUI:'hide'})
      else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen()
      else message(fallback)
    } catch (error) {
      console.warn('Full screen request failed',error)
      message(active() ? 'Use the browser’s exit control to leave full screen.' : fallback)
    }
  })
}
