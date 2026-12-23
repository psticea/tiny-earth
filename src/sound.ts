import { regionAt, type Region } from './regions.ts'
import { fieldRecordings, habitat } from './field-recordings.ts'
import { encounter, instruments, scale, type Channel } from './voices.ts'
import { earth, type Explorer } from './world.ts'
import { onLanguageChange, t } from './language.ts'

type State = {
  explorer: Explorer,
  lat: number, lon: number, depth: number, elevation: number, soft: boolean, muddy:boolean,
  river: number, swim: number, night: number, time: number, distance: number, wide: boolean
}

const phrases: Record<Region, number[]> = {
  arctic: [3,6,5], antarctica: [7,5,3,2], sahara: [0,3,2,1],
  amazon: [5,3,6,5], savanna: [0,2,3,0], himalayas: [1,4,6],
  islands: [3,5,4,3], ocean: [2,1,0], meadows: [2,3,5,3],
  taiga: [1,3,2,0], southern: [5,2,0],
  japan: [5,4,1,2], other: [0,2,1,3],
}

function phrase({ note }: Channel, region: Region) {
  const glass = region === 'arctic' || region === 'antarctica' || region === 'japan'
  const wood = region === 'amazon' || region === 'islands' || region === 'savanna' || region==='taiga'
  const flute = region === 'himalayas' || region === 'ocean' || region === 'sahara' || region==='southern'
  const beat = wood ? .39 : .58
  const octave = Math.random() < .5 && !glass ? .5 : 1
  phrases[region].forEach((n,i) => {
    const hz = scale[n]*octave
    note([0,1,2.5,4][i]*beat, hz, i ? .018 : .022, wood ? .87 : 1.58,
      glass ? 'glass' : wood ? 'wood' : flute ? 'flute' : 'felt', flute ? .19 : .045)
  })
}

function birds({ note }: Channel, region: Region) {
  const hz = (region === 'amazon' ? 850 : 1360) + Math.random()*450
  note(0, hz, .012, .22, 'flute', .04, hz*.92, hz*1.38)
  note(.25, hz*1.12, .01, .28, 'flute', .05, hz*.67, hz*1.27)
  if (Math.random() < .5) note(.71, hz*.91, .008, .24, 'flute', .053, hz*1.24, hz*1.31)
}

function step({ air, note, bubbles }: Channel, { depth, swim, soft, muddy, elevation, lat, lon, explorer }: State, left:boolean, crunch: () => void) {
  const pitch = .88 + Math.random()*.24
  const level = (left ? .81 : .72) + Math.random()*.15
  if (depth > .025) {
    air(0, (860-350*swim)*pitch, .031*level, .16+.1*swim, .022+.036*swim, 220+120*swim)
    if (Math.random() < .14) bubbles(.07, 1, .004)
  } else if (muddy) {
    air(0,365*pitch,.072*level,.16,.017,125)
    air(.046,460*pitch,.04*level,.126,.019,1080,1.9)
    bubbles(.03,2,.006*level)
  } else if (explorer==='digger') {
    air(0,410*pitch,.046*level,.33,.06,160)
    note(0,175*pitch,.012*level,.13,'wood',.015,125)
  } else if (lat < -60 || lat > 67 || (lat > 59 && lon < -12 && lon > -74) || elevation > .4) {
    if (!depth) crunch()
    air(0, 690*pitch, .082*level, .26, .04, 250)
    air(.032, 2100*pitch, .03, .17, .023, 760, 1.7)
  } else if (elevation > .235) {
    note(0, 221*pitch, .029*level, .13, 'wood', .014, 117)
    air(0, 1200*pitch, .047*level, .105, .013, 410)
  } else if (soft) {
    air(0, 470*pitch, .078*level, .23, .027, 126)
    air(.025, 1140*pitch, .032*level, .22, .044, 2180)
  } else {
    air(0, 270*pitch, .083*level, .17, .02, 141)
    air(.018, 1940*pitch, .026*level, .14, .025, 820)
  }
}

function woodland(lat: number, lon: number) {
  const width = Math.cos(lat*Math.PI/180)
  let nearest = 36
  for (const tree of earth.woods) {
    const dy = tree.lat-lat
    if (Math.abs(dy) > 6) continue
    const dx = Math.abs(tree.lon-lon)
    nearest = Math.min(nearest, dy*dy + (width*Math.min(dx,360-dx))**2)
  }
  return Math.min(1, (36-nearest)/27)
}

function scene(context: AudioContext) {
  const master = context.createGain()
  master.gain.value = 0
  master.connect(context.destination)
  const background = context.createGain()
  background.connect(master)
  const fields = fieldRecordings(context, background)
  const { channel, breeze } = instruments(context)
  const wind = breeze(background, 250, 1.1)
  const leaves = breeze(background, 1560, .85)
  const song = channel(background), peakSong = channel(fields.ridge), bird = channel(background,true)
  const feet = [channel(background), channel(background), channel(background)]
  const cues = [channel(master,true), channel(master,true)]
  // The rig plants a foot a quarter of the way into each .36-unit gait cycle.
  let cue = 0, heel = 0, stride = .5, muddy=false
  let nextMix = 0, nextSong = 10 + Math.random()*7, nextBird = 1.4 + Math.random()*2
  let region: Region | undefined, inWoods = false, wide = false

  function quiet() {
    const now = context.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setValueAtTime(0, now)
    fields.quiet()
    for (const part of [...cues, ...feet, song, peakSong, bird]) part.fade()
    background.gain.cancelScheduledValues(now)
    background.gain.setValueAtTime(1, now)
    nextMix = 0
  }

  function react(name: string, variant: number, screenX: number) {
    const now = context.currentTime
    cues[cue].fade()
    cue = 1-cue
    cues[cue].begin(screenX*.55)
    encounter(cues[cue], name, variant)
    background.gain.cancelScheduledValues(now)
    background.gain.setTargetAtTime(.23, now, .035)
    background.gain.setTargetAtTime(1, now+1.7, .32)
    nextSong = Math.max(nextSong, now+5)
    nextBird = Math.max(nextBird, now+3)
  }

  function update(state: State) {
    const now = context.currentTime
    if (wide !== state.wide) {
      wide = state.wide
      if (wide) {
        fields.quiet(.22)
        for (const part of [...cues, song, peakSong, bird]) part.fade(.22)
        wind(0,250)
        leaves(0,1560)
        stride = .5
      } else nextMix = 0
    }
    if (wide) return
    // Sound one full paddle cycle, not every paw. Leave air between strokes.
    stride += state.distance/(state.depth>.025 ? .36+.3*state.swim : state.explorer==='digger' ? .34 : .18)
    const squish=state.muddy && !muddy && state.distance>0
    muddy=state.muddy
    if (stride >= 1 || squish) {
      stride = squish ? 0 : stride%1
      const foot = feet[heel++ % feet.length]
      foot.begin()
      step(foot, state, heel%2===1, fields.crunch)
    }
    if (now < nextMix) return
    nextMix = now + .12
    const { lat, lon, depth, elevation, soft, river, time, night } = state
    const place = regionAt(lat, lon, depth, elevation)
    if (region !== place) {
      song.fade(.65)
      peakSong.fade(.65)
      region = place
    }
    const woods = woodland(lat, lon)*Math.max(0, 1-depth*4)
    const polar = place === 'arctic' || place === 'antarctica'
    const high = Math.min(1, elevation*2.5)
    const gust = .5 + .26*Math.sin(time*.83) + .24*Math.sin(time*1.57)
    const shore = !river && !polar && elevation < .026 && (depth>0 || soft || place==='islands')
    const local = habitat(place, depth, elevation, night, shore)
    if (fields.mix(local) === 'rainforest') nextBird = Math.max(nextBird, now + 2)
    const dry = place === 'sahara' || place === 'savanna'
    wind((high*.042 + (polar ? .026 : 0))*gust, 205+high*198+gust*96)
    leaves((.015*woods + (dry ? .012*gust : 0))*gust,
      (dry ? 1810 : 1080)+gust*720)
    if (inWoods && woods < .24) bird.fade(.26)
    inWoods = woods >= .24
    if (now >= nextSong) {
      const melody = local === 'mountain' ? peakSong : song
      melody.begin()
      phrase(melody, place)
      nextSong = now + 25 + Math.random()*22
      nextBird = Math.max(nextBird, now+5)
    } else if (inWoods && now >= nextBird) {
      bird.begin(Math.random()-.5)
      if (night>.55 && !polar && elevation<.3) {
        const hz=2120+Math.random()*260
        for (const delay of [0,.105,.21,.62,.725]) {
          bird.note(delay,hz,.004,.082,'flute',.018,hz*.95,hz*1.04)
        }
      } else if (night<=.55) birds(bird, place)
      nextBird = now + 6 + Math.random()*10
      nextSong = Math.max(nextSong, now+2.5)
    }
  }
  function enter() {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    master.gain.setTargetAtTime(reduced ? .74 : 1, context.currentTime, .035)
  }
  return { update, react, quiet, enter }
}

export function sound(button: HTMLButtonElement) {
  const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  const key = 'tiny-earth:muted'
  let muted = false, hidden = document.hidden, paused=false
  let context: AudioContext | undefined
  let mix: ReturnType<typeof scene> | undefined
  try { muted = localStorage.getItem(key) === 'true' } catch { /* Private browsing. */ }

  function label() {
    button.setAttribute('aria-checked', String(!muted && !button.disabled))
    button.querySelector('span')!.textContent = t(button.disabled ? 'unavailable' : 'sound')
  }
  function unavailable() {
    muted = button.disabled = true
    label()
    mix = undefined
    if (context && context.state !== 'closed') void context.close().catch(() => {})
  }
  function wake() {
    if (!Audio || hidden || muted || paused) return
    try {
      context ??= new Audio({ latencyHint: 'interactive' })
      if (context.state === 'closed') return unavailable()
      // Resume in the event itself. iOS may only grant activation on touchend.
      const activated = navigator.userActivation?.isActive
      if (context.state !== 'running') void context.resume().catch(error => {
        if (activated || error?.name !== 'NotAllowedError') unavailable()
      })
      if (!mix) {
        mix = scene(context)
        context.onstatechange = () => {
          if (context?.state === 'closed') unavailable()
        }
      }
      mix.enter()
    } catch { unavailable() }
  }
  function sync() {
    if (hidden || muted || paused) {
      mix?.quiet()
      if (context && context.state !== 'closed') void context.suspend().catch(() => {})
    } else wake()
  }
  function gesture(event: Event) {
    if (!event.isTrusted || button.contains(event.target as Node) || context?.state === 'running') return
    wake()
  }
  function visibility() {
    hidden = document.hidden
    if (context) sync()
  }
  onLanguageChange(label)
  if (!Audio) unavailable()
  else {
    for (const event of ['pointerdown','pointerup','touchend','keydown','click']) {
      document.addEventListener(event, gesture, { capture: true, passive: true })
    }
    button.addEventListener('click', event => {
      muted = !muted
      label()
      try { localStorage.setItem(key, String(muted)) } catch { /* Keep the in-memory choice. */ }
      if (event.isTrusted || context) sync()
    })
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', () => { hidden = true; sync() })
    window.addEventListener('pageshow', visibility)
  }
  return {
    pause(value:boolean) {
      paused=value
      if (context) sync()
    },
    update(state: State) { if (!hidden && !muted && context?.state === 'running') mix?.update(state) },
    react(name: string, variant: number, screenX=0) { if (!hidden && !muted) mix?.react(name,variant,screenX) },
  }
}
