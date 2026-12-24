import type { Region } from './regions.ts'
import { landmarks, type Encounter, type Explorer } from './world.ts'

const greetings = {mouse:['hello','peek','twirl'],stripes:['kiss','mirror','glide'],digger:['scoop','wheelie','spin']} as const
const discoveries = ['point','clap','cheer'] as const
const durations = {
  hello:1.65, peek:1.8, twirl:1.55, stretch:2.45, warm:2.05, pat:1.85, strap:1.7,
  waveBack:2, waddle:2.1, shake:2, blossom:2.45, butterfly:2.9, shield:1.65, sit:3.1,
  point:1.75, clap:1.95, cheer:1.85,
  kiss:1.95, mirror:2.35, glide:2.15, listen:2.1,
  scoop:1.8, wheelie:1.6, spin:1.95, dig:1.88,
  angel:4.6, shell:4.35, crab:3.55, leaf:3.75,
  brush:1.42, touch:1.22, nudge:2.94,
  blanket:5.6, magnifier:4.4,
}
type Gesture = keyof typeof durations
export type QuietMoment = 'angel'|'shell'|'leaf'
type OceanView = ()=>number|undefined
// Watch the mitten rise, the first penguin step or the arc of water
// before answering. Anticipation is part of the same cancellable gesture.
const anticipation: Partial<Record<Gesture,number>> = {waveBack:.42, waddle:.56, shake:.9,point:.12,clap:.19,cheer:.14,brush:0,touch:0,nudge:0}

// Gestures are accents on the current gait, never a movement state or a queue.
export class Gestures {
  current?: Gesture
  age = 0
  private rest = 0
  private quiet = 0
  private warmTime = 0
  private warmed = false
  private nextGreeting = {mouse:0,stripes:0,digger:0}
  private explorer:Explorer='mouse'
  private sitCooldown = 0
  private momentCooldown = 0
  private shells = 0
  seaBearing = 0

  private get greeting() {
    return greetings[this.explorer].some(name=>this.current===name)
  }

  select(explorer:Explorer) {
    if (explorer===this.explorer) return
    this.interrupt()
    this.explorer=explorer
    this.rest=0
  }

  get answering() {
    return !!this.current && this.current in anticipation
  }

  private start(gesture: Gesture, age=0) {
    this.current = gesture
    this.age = age
    this.quiet = 0
  }

  hello() {
    if (this.greeting) return
    const variant=this.nextGreeting[this.explorer]
    const sequence=greetings[this.explorer]
    this.start(sequence[variant])
    this.nextGreeting[this.explorer]=(variant+1)%sequence.length
    return variant
  }

  useGear() {
    if (this.explorer==='digger' || this.greeting || this.current==='blanket' || this.current==='magnifier') return
    this.start(this.explorer==='mouse' ? 'blanket' : 'magnifier')
  }

  dig() {
    this.start('dig')
  }

  respond(name: Encounter['name'], variant: number, close=false) {
    this.interrupt()
    const action=variant%3
    if (name==='fossil' || name==='oyster') {
      if (close) this.start(name==='fossil' ? 'brush' : this.explorer==='digger' ? 'nudge' : 'touch')
    } else if (name==='santa' && action===0) this.start('waveBack')
    else if (landmarks.some(site=>site.name===name)) this.start(discoveries[action])
    else if (name==='penguin' && action===1) this.start('waddle')
    else if (name==='elephant' && action===1) this.start('shake')
  }

  interrupt() {
    this.current = undefined
    this.quiet = 0
  }

  private landscape(region:Region, wind:number, oceanView?:OceanView): Gesture|undefined {
    if (region==='japan') return 'blossom'
    if (region==='meadows') return 'butterfly'
    if (region==='sahara') return Math.abs(wind)>.25 ? 'shield' : undefined
    if (this.sitCooldown) return
    const bearing=oceanView?.()
    if (bearing===undefined) return
    this.seaBearing=bearing
    return 'sit'
  }

  update(dt: number, following: boolean, moving: boolean, cold: boolean, depth: number,
    region: Region='other', wind=0, oceanView?:OceanView, local?:()=>QuietMoment|undefined) {
    if (!following) {
      this.interrupt()
      this.rest = 0
      return
    }
    this.warmTime = cold ? 0 : this.warmTime+dt
    if (this.warmTime>=6) this.warmed=false
    this.sitCooldown=Math.max(0,this.sitCooldown-dt)
    this.momentCooldown=Math.max(0,this.momentCooldown-dt)
    const before = this.rest
    this.rest = moving ? 0 : before+dt
    if (this.current) {
      if (moving && !this.greeting) return this.interrupt()
      this.age += dt
      const elapsed=this.age-durations[this.current]
      if (elapsed<0) return
      this.interrupt()
      this.quiet=elapsed
    } else this.quiet += dt
    if (moving) return
    // On a first cold stop, leave room for warming paws and a quiet interval.
    const momentAt=cold && this.explorer!=='digger' ? 8.9 : 3.2
    if (!depth && !this.momentCooldown && this.quiet>=3 && before<momentAt && this.rest>=momentAt &&
      this.rest<momentAt+1 && region!=='japan') {
      const moment=local?.()
      if (moment) {
        this.start(moment==='shell' && ++this.shells%3===0 ? 'crab' : moment,this.rest-momentAt)
        this.momentCooldown=40
        return
      }
    }
    if (this.explorer==='digger') return
    // Show a local discovery before the generic backpack adjustment.
    if (!depth && !cold && this.quiet>=3 && before<3.2 && this.rest>=3.2) {
      const age=this.rest-3.2
      const scene=this.landscape(region,wind,oceanView)
      if (scene && age<durations[scene]) {
        this.start(scene,age)
        if (scene==='sit') this.sitCooldown=40
        return
      }
    }
    if (cold && !this.warmed && this.rest>=2 && this.quiet>=2) {
      this.start('warm')
      this.warmed=true
    } else if (this.quiet>=4 && before<5 && this.rest>=5 && this.rest<5+durations.strap) {
      if (depth>.76) this.start('pat',this.rest-5)
      else if (!depth && !cold) this.start(this.explorer==='stripes' ? 'listen' : 'strap',this.rest-5)
    } else if (this.quiet>=3.2 && !depth && before<17 && this.rest>=17 && this.rest<17+durations.stretch) {
      this.start('stretch',this.rest-17)
    }
  }

  progress(name: Gesture) {
    if (this.current!==name) return 0
    const delay=anticipation[name] ?? 0
    return Math.max(0,this.age-delay)/(durations[name]-delay)
  }
}
