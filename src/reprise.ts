import { MathUtils } from 'three'

const { lerp, smoothstep } = MathUtils

export type Reaction = (age:number,time:number,tap:number,reduced:boolean,attention:number,night:number)=>void
export type Cue = ReturnType<ReturnType<typeof reprise>>

// Each tap replaces the last. Blend from the pose actually on screen, even
// halfway through a blend, and let already airborne particles keep moving.
export function reprise(attack=.21, initial=.25, duration=2) {
  const cue={restart:false,blend:1,second:0,third:0,clock:0,phase:0,power:0}
  let previous=Infinity, last=-1, offset=0, second=0, third=0, phase=0, power=0
  return (age:number,tap:number)=>{
    cue.restart=tap!==last || age<previous
    if (cue.restart) {
      const interrupted=previous<duration
      offset=interrupted ? cue.clock : 0
      second=interrupted ? cue.second : Number(tap%3===1)
      third=interrupted ? cue.third : Number(tap%3===2)
      phase=interrupted ? cue.phase : 0
      power=interrupted ? cue.power : initial
    }
    previous=age
    last=tap
    cue.blend=smoothstep(age,0,.26)
    cue.second=lerp(second,Number(tap%3===1),cue.blend)
    cue.third=lerp(third,Number(tap%3===2),cue.blend)
    cue.clock=age<duration ? age+offset : 0
    cue.phase=lerp(phase,smoothstep(age,-.15,1.78),cue.blend)
    cue.power=lerp(power,1,smoothstep(age,0,attack))*(1-smoothstep(age,duration-.55,duration))
    return cue
  }
}
