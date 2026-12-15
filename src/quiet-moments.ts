import { MathUtils, Vector3 } from 'three'
import type { View, WeatherState } from './atmosphere.ts'
import type { Region } from './regions.ts'
import { normal } from './travel.ts'
import { earth } from './world.ts'
import { skyHeight } from './camera.ts'

const { clamp, smoothstep }=MathUtils
const { sin, cos, PI }=Math
const duration={rainbow:4.6,fireflies:6,flock:6.8,star:2.2,plankton:5.5}
type Moment=keyof typeof duration
const canopy=earth.woods.filter(tree=>tree.family==='canopy').map(tree=>normal(tree.lat,tree.lon))

export function rainLevel(time:number) {
  const age=time%15
  return clamp((5.4-age)*1.1,0,1)*clamp(age*2,0,1)
}

// A single clock follows the traveller across regions. Entering a new region
// never resets the cooldown or queues a surprise that was interrupted.
export class QuietMoments {
  current?:Moment
  age=0
  tree?:Vector3
  private cooldown=0
  private seenShower=false
  private region?:Region
  private turn=0
  private readonly point=new Vector3()

  update(state:WeatherState,region:Region,time:number,settled:boolean) {
    if (state.wide || this.region!==region) {
      this.seenShower=false
      this.current=undefined
      this.region=region
    }
    if (state.wide) return
    const dt=Math.min(state.dt,.1)
    this.cooldown=Math.max(0,this.cooldown-dt)
    const raining=region==='amazon' && rainLevel(time)>0
    const cleared=this.seenShower && !raining
    this.seenShower=raining && settled
    const dark=state.night>.65, light=state.night<.28
    const sea=region==='ocean' && state.depth>.76
    const blocked=!settled || state.active || state.gesturing || raining
    if (state.active) this.cooldown=Math.max(this.cooldown,2)
    if (this.current) {
      this.age+=dt
      const daylight=this.current==='rainbow' || this.current==='flock'
      if (blocked || this.age>=duration[this.current] || !(daylight ? light : dark)
        || (this.current==='plankton' && !sea)) this.current=undefined
      return
    }
    if (blocked || this.cooldown>0) return
    if (cleared && light) this.current='rainbow'
    else if (dark && sea && state.moving && time>1) this.current='plankton'
    else if (dark && !state.depth && Math.abs(state.lat)<26 && time>3) {
      this.point.setFromSphericalCoords(1,(90-state.lat)*PI/180,state.lon*PI/180)
      let closest=.995
      this.tree=undefined
      for(const tree of canopy) {
        const alignment=tree.dot(this.point)
        if (alignment>closest) {
          closest=alignment
          this.tree=tree
        }
      }
      if (this.tree) this.current='fireflies'
    }
    if (!this.current && time>8 && (region==='other'||region==='meadows'||region==='savanna'||region==='ocean')) {
      if (dark) this.current='star'
      else if (light && region!=='ocean') this.current='flock'
    }
    if (this.current) {
      this.age=0
      this.cooldown=duration[this.current]+24+7*sin(++this.turn*2.4)
    }
  }
}

export function momentArt(c:CanvasRenderingContext2D,view:View,clearance:(x:number,y:number)=>number) {
  const pearl=c.createRadialGradient(0,0,0,0,0,1)
  pearl.addColorStop(0,'#ffffff')
  pearl.addColorStop(.21,'#c4fcff')
  pearl.addColorStop(.48,'#39eaff9f')
  pearl.addColorStop(1,'#2c89ff00')
  const gold=c.createRadialGradient(0,0,0,0,0,1)
  gold.addColorStop(0,'#ffffef')
  gold.addColorStop(.2,'#fff495')
  gold.addColorStop(.48,'#ffd84e80')
  gold.addColorStop(1,'#ffb14800')
  const trail=Array.from({length:16},()=>({p:new Vector3(),across:new Vector3(),born:-Infinity}))
  let next=0, last=-Infinity, previous=Infinity
  const p=new Vector3()

  function glow(x:number,y:number,size:number,color:CanvasGradient) {
    c.save()
    c.translate(x,y)
    c.scale(size,size)
    c.fillStyle=color
    c.fillRect(-1,-1,2,2)
    c.restore()
  }

  return (moment:QuietMoments,state:WeatherState,width:number,feet:number,mouseX:number)=>{
    const {current,age}=moment
    if (current!=='plankton') previous=Infinity
    if (!current) return
    const u=age/duration[current]
    const t=state.reduced ? .5 : u
    const strength=smoothstep(u,0,.17)*(1-smoothstep(u,.72,1))
    c.save()
    c.globalAlpha=strength
    const sky=844*skyHeight(view.camera)
    if (current==='rainbow') {
      const radius=Math.min(width*.31,145,sky*.71)
      c.translate(width*.48,sky)
      c.rotate(-.11)
      c.lineWidth=radius*.042
      for(const [i,color] of ['#f77e76','#ffb361','#ffee88','#75ebb9','#69bfff','#a699ff'].entries()) {
        const r=radius*(1-.038*i)
        const band=c.createLinearGradient(-r,0,r,0)
        band.addColorStop(0,color+'00')
        band.addColorStop(.27,color+'ce')
        band.addColorStop(.68,color+'ba')
        band.addColorStop(1,color+'00')
        c.strokeStyle=band
        c.beginPath()
        c.arc(0,0,r,PI,2*PI)
        c.stroke()
      }
    } else if (current==='star') {
      const x=width*.5+Math.min(width,580)*(.66*t-.33)
      c.translate(x,sky*(.38+t*.38))
      c.rotate(.4)
      const streak=c.createLinearGradient(-87,0,0,0)
      streak.addColorStop(0,'#a4def800')
      streak.addColorStop(1,'#fffaca')
      c.fillStyle=streak
      c.beginPath()
      c.moveTo(-87,0)
      c.lineTo(0,-1.9)
      c.lineTo(0,1.9)
      c.fill()
      glow(0,0,14,pearl)
      c.fillStyle='#fffbd6'
      for(let i=0;i<4;i++) {
        c.beginPath()
        c.moveTo(-2,0)
        c.quadraticCurveTo(0,-4,0,-10)
        c.quadraticCurveTo(1,-3,2,0)
        c.fill()
        c.rotate(PI/2)
      }
    } else if (current==='flock') {
      c.strokeStyle='#47516a'
      c.lineCap='round'
      for(let i=0;i<(state.lowPower ? 5 : 7);i++) {
        const row=Math.ceil(i/2), side=i%2 ? -1 : 1
        const x=width*.5+Math.min(width,640)*(.77*t-.24)-row*28
        const y=sky*(.7-.18*t)+side*row*Math.min(13,sky*.073)+6*sin(7*t+i)
        const beat=sin(36*t+1.32*i)
        const span=9+2*cos(i*3)
        c.lineWidth=1.9-.16*row
        c.beginPath()
        c.moveTo(x-span,y-5*beat)
        c.quadraticCurveTo(x-3,y-4,x,y)
        c.quadraticCurveTo(x+4,y-4,x+span,y-5*beat)
        c.stroke()
      }
    } else if (current==='fireflies' && moment.tree) {
      const tree=moment.tree
      p.copy(tree).multiplyScalar(earth.radius+view.ground.sample(tree).elevation+.18)
        .applyQuaternion(view.world.quaternion).project(view.camera)
      for(let i=0;i<(state.lowPower ? 8 : 12);i++) {
        const side=i%2 ? 1 : -1
        const x=width*(.5+.5*p.x)+side*(69+26*cos(i*2.4)+23*sin(6*t+i))
        const y=422*(1-p.y)+47*cos(t*7+i*4.3)
        const clear=y>feet-230 && y<feet+15 ? smoothstep(Math.abs(x-mouseX),46,68) : 1
        c.globalAlpha=strength*(.64+.36*cos(t*17+i))*clearance(x,y)*clear
        glow(x,y,11+3*sin(i),gold)
      }
    } else if (current==='plankton') {
      // Store marks in globe coordinates so turning never swings the wake.
      if (age<previous) {
        for(const mark of trail) mark.born=-Infinity
        last=-Infinity
      }
      previous=age
      if (state.moving && age-last>=.066) {
        const behind=trail[(next+trail.length-1)%trail.length]
        const mark=trail[next++%trail.length]
        mark.p.setFromSphericalCoords(earth.radius+.014,(90-state.lat)*PI/180,state.lon*PI/180)
        if (age-behind.born<.2) mark.across.crossVectors(mark.p,behind.p).normalize()
        else mark.across.set(0,0,0)
        mark.born=last=age
      }
      for(let i=0;i<trail.length;i++) {
        const mark=trail[i], life=age-mark.born
        if (life<0 || life>=1.05) continue
        const spread=(i%2 ? 1 : -1)*(.14+.19*life)
        p.copy(mark.p).addScaledVector(mark.across,spread).applyQuaternion(view.world.quaternion).project(view.camera)
        const x=width*(.5+.5*p.x), y=422*(1-p.y)
        if (Math.abs(x-mouseX)<31 && y<feet+4 && y>feet-120) continue
        c.globalAlpha=strength*(1-life/1.05)*clearance(x,y)
        glow(x,y,state.reduced ? 10 : 16+5*cos(i),pearl)
        if (!state.lowPower && !state.reduced) glow(x+18*sin(i*4),y+11*cos(i),6,pearl)
      }
    }
    c.restore()
  }
}
