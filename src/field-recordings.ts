import type { Region } from './regions.ts'

type Habitat = 'rainforest' | 'surf' | 'mountain'
type Recording = Habitat | 'snow'

export function habitat(place: Region, depth: number, elevation: number, night: number, coast: boolean): Habitat | undefined {
  if (!depth && (place === 'himalayas' || elevation > .34)) return 'mountain'
  if (place === 'amazon' && !coast && depth <= .15 && night <= .55) return 'rainforest'
  if (coast && depth < .12) return 'surf'
}

export function fieldRecordings(context: AudioContext, background: GainNode) {
  // A single, darker reflection for the wind and distant mountain melody.
  const ridge = context.createGain()
  ridge.connect(background)
  const delay = context.createDelay()
  delay.delayTime.value = .34
  const filter = context.createBiquadFilter()
  filter.frequency.value = 1700
  const echo = context.createGain()
  echo.gain.value = .17
  ridge.connect(delay).connect(filter).connect(echo).connect(background)

  const buffers = new Map<Recording, AudioBuffer>()
  const retry = new Map<Recording, number>()
  async function load(name: Recording) {
    retry.set(name, Infinity)
    try {
      const response = await fetch(`audio/${name}.mp3`)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      buffers.set(name, await context.decodeAudioData(await response.arrayBuffer()))
    } catch (error) {
      // Keep the synth playing during a failed or incomplete offline install.
      console.warn(`Could not load the ${name} recording`,error)
      retry.set(name, context.currentTime + 30)
    }
  }
  function sample(name: Recording) {
    if (context.currentTime >= (retry.get(name) ?? 0)) void load(name)
    return buffers.get(name)
  }

  function voice() {
    const strip = context.createGain()
    let source: AudioBufferSourceNode | undefined
    function fade(seconds: number) {
      if (!source) return
      const now = context.currentTime
      if (seconds) strip.gain.setTargetAtTime(0, now, seconds/5)
      source.stop(now + seconds)
    }
    function play(buffer: AudioBuffer, offset: number, length: number, level: number, output: GainNode) {
      const now = context.currentTime
      source?.stop()
      source = context.createBufferSource()
      source.buffer = buffer
      source.playbackRate.value = .96 + Math.random()*.08
      strip.gain.cancelScheduledValues(now)
      strip.gain.setValueAtTime(level*(.85 + Math.random()*.15), now)
      strip.disconnect()
      strip.connect(output)
      source.connect(strip)
      source.start(now, offset, length)
      return now + length/source.playbackRate.value
    }
    return { fade, play }
  }

  const ambience = voice(), snow = voice()
  let current: Habitat | undefined
  let next = 0, ending = 0, nextStep = 0, step = Math.floor(Math.random()*4)
  let nextShore = 0
  const take = { rainforest: 0, surf: 0, mountain: 0 }
  function mix(place: Habitat | undefined) {
    const now = context.currentTime
    if (current !== place) {
      ambience.fade(.32)
      current = place
      ending = 0
      next = place==='surf' ? Math.max(nextShore,now+3.5) : now + .45 + Math.random()*.65
    }
    if (!place) return
    const buffer = sample(place)
    // Only a fresh mix tick may start a sound, never a late fetch completion.
    if (buffer && now >= next) {
      const offset = (take[place]++ % 2)*6.5
      const level = place==='surf' ? .038 : place==='rainforest' ? .074 : .11
      ending = ambience.play(buffer, offset, 6.5, level,
        place === 'mountain' ? ridge : background)
      if (place==='surf') {
        // One wash per visit. Crossing the waterline repeatedly isn't a new beach.
        nextShore = ending + 40
        next = Infinity
      } else next = ending + 8 + Math.random()*13
    }
    if (now < ending) return place
  }
  function crunch() {
    const buffer = sample('snow')
    if (!buffer || context.currentTime < nextStep) return
    step = (step + 1 + Math.floor(Math.random()*3)) % 4
    nextStep = snow.play(buffer, step*.32, .32, .12, background) + .04 + Math.random()*.25
  }
  function quiet(seconds = 0) {
    current = undefined
    ambience.fade(seconds)
    snow.fade(seconds)
  }
  return { mix, crunch, quiet, ridge }
}
