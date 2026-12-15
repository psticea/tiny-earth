type Gesture = 'hello' | 'stretch' | 'warm' | 'pat' | 'strap'
const durations = { hello:1.65, stretch:2.45, warm:2.05, pat:1.85, strap:1.7 }

// Gestures are accents on the current gait, never a movement state or a queue.
export class Gestures {
  current?: Gesture
  age = 0
  private rest = 0
  private quiet = 0
  private warmTime = 0
  private warmed = false

  private start(gesture: Gesture, age=0) {
    this.current = gesture
    this.age = age
    this.quiet = 0
  }

  hello() {
    if (this.current==='hello') return false
    this.start('hello')
    return true
  }

  interrupt() {
    this.current = undefined
    this.quiet = 0
  }

  update(dt: number, following: boolean, moving: boolean, cold: boolean, depth: number) {
    if (!following) {
      this.interrupt()
      this.rest = 0
      return
    }
    this.warmTime = cold ? 0 : this.warmTime+dt
    if (this.warmTime>=6) this.warmed=false
    const before = this.rest
    this.rest = moving ? 0 : before+dt
    if (this.current) {
      this.age += dt
      if (this.age>=durations[this.current] || (moving && this.current!=='hello')) this.interrupt()
      return
    }
    this.quiet += dt
    if (moving) return
    if (cold && !this.warmed && this.rest>=2 && this.quiet>=2) {
      this.start('warm')
      this.warmed=true
    } else if (this.quiet>=4 && before<5 && this.rest>=5 && this.rest<5+durations.strap) {
      if (depth>.76) this.start('pat',this.rest-5)
      else if (!depth && !cold) this.start('strap',this.rest-5)
    } else if (this.quiet>=4 && !depth && before<17 && this.rest>=17 && this.rest<17+durations.stretch) {
      this.start('stretch',this.rest-17)
    }
  }

  progress(name: Gesture) {
    return this.current===name ? this.age/durations[name] : 0
  }
}
