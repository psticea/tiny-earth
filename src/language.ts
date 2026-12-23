const messages = {
  language: ['Language','Limbă'],
  explorers: ['Choose an explorer','Alege un explorator'],
  bow: ['Bow','Fundiță'],
  stripes: ['Stripes','Dungi'],
  digger: ['Digger','Excavator'],
  settings: ['Settings','Setări'],
  closeSettings: ['Close settings','Închide setările'],
  map: ['Map','Hartă'],
  options: ['World settings','Setări pentru glob și explorare'],
  overview: ['Globe overview','Vezi globul'],
  openBook: ['Learn more','Află mai multe'],
  touchModel: ['Drag to turn. Pinch to zoom.', 'Trage ca să rotești. Zoom cu două degete.'],
  mouseModel: ['Drag to turn. Scroll to zoom.', 'Trage ca să rotești. Zoom cu rotița.'],
  backToExplore: ['Back to Explore','Înapoi la explorare'],
  play: [
    'Tap to travel. Tap a nearby tree to shake it. Stop and hold nearby ground to dig or water to scoop. Tap a discovery to see it react. Tap the book or hold a discovery or city home for two seconds to learn more. Swipe while still to look around. Press Space to see the path ahead. Spread two fingers to zoom in or pinch to zoom out. In overview, drag to rotate, pinch or scroll to zoom, and tap to travel.',
    'Atinge locul unde vrei să ajungi. Atinge un copac din apropiere ca să-l scuturi. Oprește-te și ține apăsat pe pământ ca să sapi sau pe apă ca să iei apă. Atinge o descoperire ca să vezi cum reacționează. Ca să afli mai multe, atinge cartea sau ține apăsat două secunde pe o descoperire ori pe o casă din oraș. Când stai pe loc, glisează ca să privești în jur. Apasă tasta Spațiu ca să vezi drumul din față. Depărtează două degete ca să vezi mai de aproape sau apropie-le ca să vezi mai de departe. Pe glob, trage ca să îl rotești, folosește două degete ca să schimbi scara și atinge un loc ca să ajungi acolo.',
  ],
  sound: ['Sound','Sunet'],
  unavailable: ['Sound unavailable','Sunet indisponibil'],
  cycle: ['Day and night','Zi și noapte'],
  zoom: ['Explore zoom','Zoom în explorare'],
  wide: ['Wide','Departe'],
  normal: ['Normal','Normal'],
  close: ['Close','Aproape'],
  detail: ['Detail','Detaliu'],
  globe: ['Globe','Glob'],
  explore: ['Explore','Explorare'],
  borders: ['Borders','Granițe'],
  names: ['Names','Denumiri'],
  globeBorders: ['Globe borders','Granițe pe glob'],
  exploreBorders: ['Explore borders','Granițe în explorare'],
  globeNames: ['Globe names','Denumiri pe glob'],
  exploreNames: ['Explore names','Denumiri în explorare'],
  full: ['Full screen','Ecran complet'],
  exit: ['Exit full screen','Ieși din ecranul complet'],
  install: ['Install','Instalează'],
  installed: ['Tiny Earth is installed. Open it from its icon to play.','Tiny Earth s-a instalat. Atinge pictograma jocului ca să începi.'],
  cancelled: ['Installation cancelled.','Instalarea a fost anulată.'],
  apple: [
    'In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown, then tap Add.',
    'În Safari, apasă pe Partajați, apoi pe Adăugați la ecranul principal. Dacă apare opțiunea Deschideți ca aplicație web, activeaz-o, apoi apasă pe Adăugați.',
  ],
  android: [
    'In Chrome, open the ⋮ menu and choose Add to Home screen or Install app.',
    'În Chrome, deschide meniul ⋮ și alege Adaugă pe ecranul de pornire sau Instalează aplicația.',
  ],
  desktop: [
    'Open Tiny Earth in Chrome or Edge. Look for the install icon in the address bar or Install in the browser menu.',
    'Deschide Tiny Earth în Chrome sau Edge. Caută pictograma de instalare în bara de adrese sau opțiunea de instalare în meniu.',
  ],
  largest: ['This is the largest view this device allows for the app.','Acesta este cel mai mare ecran disponibil pentru joc pe acest dispozitiv.'],
  fromIcon: ['For a view without browser bars, open Tiny Earth from its app icon.','Ca să ascunzi barele browserului, deschide Tiny Earth de la pictograma jocului.'],
  exitHelp: ['Use the browser’s exit control to leave full screen.','Folosește butonul browserului pentru a ieși din modul ecran complet.'],
  loadError: ['Tiny Earth could not load its models or map. Please reload the page.','Tiny Earth nu a putut încărca modelele sau harta. Reîncarcă pagina.'],
  webgl: ['Tiny Earth needs WebGL 2. Try opening it in a recent mobile browser.','Tiny Earth are nevoie de WebGL 2. Încearcă să deschizi jocul într-un browser mai nou.'],
}

export let language: 'en' | 'ro' = 'en'
export const t = (key: keyof typeof messages) => messages[key][language==='ro' ? 1 : 0]
const listeners: (()=>void)[] = []

export function onLanguageChange(render: ()=>void) {
  listeners.push(render)
  render()
}

export function setupLanguage() {
  const key='tiny-earth:language'
  try {
    if (localStorage.getItem(key)==='ro') language='ro'
  } catch { /* Private browsing. */ }
  const buttons=document.querySelectorAll<HTMLButtonElement>('#language button')
  function render() {
    document.documentElement.lang=language
    for (const button of buttons) button.setAttribute('aria-pressed',String(button.lang===language))
    for (const [selector,id] of [
      ['canvas','play'],['#globe','overview'],['#language','language'],['#options','options'],
      ['#globe-borders','globeBorders'],['#explore-borders','exploreBorders'],
      ['#globe-names','globeNames'],['#explore-names','exploreNames'],
    ] as const) document.querySelector(selector)!.setAttribute('aria-label',t(id))
    for (const [selector,id] of [
      ['#cycle span','cycle'],['#map-heading','map'],['#globe-heading','globe'],['#explore-heading','explore'],
      ['#study-back span','backToExplore'],
      ['#mouse-heading','explorers'],['#mice [value=mouse] span','bow'],['#mice [value=stripes] span','stripes'],
      ['#mice [value=digger] span','digger'],
      ['#zoom-heading','zoom'],['#zoom-wide','wide'],['#zoom-normal','normal'],['#zoom-close','close'],['#zoom-detail','detail'],
      ['#borders-heading','borders'],['#names-heading','names'],['#install span','install'],
    ] as const) document.querySelector(selector)!.textContent=t(id)
    for (const update of listeners) update()
  }
  for (const button of buttons) button.addEventListener('click',()=>{
    language=button.lang==='ro' ? 'ro' : 'en'
    try { localStorage.setItem(key,language) } catch { /* Keep the session choice. */ }
    render()
  })
  render()
}
