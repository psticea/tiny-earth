import { onLanguageChange, t } from './language.ts'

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
  const instructions = apple ? 'apple' : /Android/.test(navigator.userAgent) ? 'android' : 'desktop'
  const fallback = launched ? 'largest' : 'fromIcon'
  let notice: 'apple'|'android'|'desktop'|'largest'|'fromIcon'|'installed'|'cancelled'|'exitHelp'|undefined
  function renderHelp() {
    help.textContent = notice==='fromIcon' ? `${t(notice)} ${t(instructions)}` : notice ? t(notice) : ''
  }
  function message(key?: typeof notice) {
    notice=key
    renderHelp()
    if (key) help.scrollIntoView({block:'nearest'})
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
    message('installed')
  })
  install.addEventListener('click',async()=>{
    if (!offer) return message(instructions)
    const prompt=offer
    offer=undefined
    install.disabled=true
    message()
    try {
      await prompt.prompt()
      const choice=await prompt.userChoice
      if (choice.outcome==='dismissed') message('cancelled')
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
  onLanguageChange(()=>{
    caption.textContent = t(active() ? 'exit' : 'full')
    if (help.textContent) renderHelp()
  })
  function sync() {
    caption.textContent = t(active() ? 'exit' : 'full')
    message()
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
      message(active() ? 'exitHelp' : fallback)
    }
  })
}
