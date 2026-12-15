import type { WeatherState } from './atmosphere.ts'
import type { Region } from './regions.ts'
import { rainLevel } from './quiet-moments.ts'

const { sin, cos, abs, min, max, PI } = Math
const wrap = (n: number, length: number) => n - Math.floor(n / length) * length
const fade = (n: number) => min(1,max(0,n))
type Point = { x: number, y: number }
const tints = {
  antarctica:'#a0cbe7', sahara:'#ffb059', amazon:'#60aab4',
  savanna:'#ffca69', himalayas:'#b5b5da', islands:'#57d7cb', ocean:'#91dce3',
  meadows:'#ffe3ad', japan:'#ffc0ce', taiga:'#9dc7b6', southern:'#a0d7f1', other:'#ffecc6',
}

// Draw in a height-relative space; x is free to expand in landscape. Curves
// and washes are reused at each scale, including the small ice and wing marks.
export class WeatherArt {
  width = 390
  mouseX = 195
  private t = 0
  private strength = 0
  private spare = false
  private still = false
  private wind = 0
  private rain = 0
  private feet = 538
  private actor = NaN
  private passing = false
  private readonly haze: Partial<Record<Region, CanvasGradient>> = {}
  private readonly cloud = new Path2D('M-82 0 Q-75 -9 -58 -8 Q-49 -23 -35 -19 C-30 -46 -2 -48 10 -27 C23 -31 35 -24 39 -15 Q56 -17 61 -9 Q80 -10 89 0 Q8 10 -82 0')
  private readonly star = new Path2D('M0 -6 Q.5 -.5 5 0 Q.5 .5 0 6 Q-.5 .5 -5 0 Q-.5 -.5 0 -6')
  private readonly wing = new Path2D('M0 0 C2 -6 10 -10 8 -4 Q7 0 4 .3 C10 4 4 9 0 2')
  private readonly petal = new Path2D('M0 4 Q-6 -4 -2 -4 L0 -3 Q3 -6 3 -2 Q3 2 0 4')
  private readonly fish = new Path2D('M-7 0 Q-11 -1 -12 -4 Q-13 0 -12 4 L-7 1 Q2 8 10 0 Q3 -8 -7 0')
  private readonly crest = new Path2D('M-19 2 Q-8 -3 3 -1 T21 0')
  private readonly claw = new Path2D('M0 0 Q-6 -3 -3 -8 L0 -5 L3 -8 Q6 -2 0 0')
  private readonly shell = new Path2D('M0 3 Q-8 -1 -4 -3 Q-3 -5 -1 -4 Q1 -6 3 -4 Q8 -2 0 3')
  private readonly ribbon = new Path2D('M-34 1 C-14 1 5 -12 35 -6 C10 -8 1 2 -34 1')
  private readonly bough = new Path2D('M0 -4 C8 -6 14 0 23 0 Q21 5 16 4 Q11 7 8 4 Q4 6 0 2')
  private readonly cone = new Path2D('M0 -7 C-7 -8 -8 -1 -5 3 Q-4 7 0 9 Q5 7 6 1 C8 -5 4 -8 0 -7')
  private readonly span = new Path2D('M-6 -3 C5 -12 14 -20 21 -23 C30 -26 40 -29 49 -29 Q47 -26 42 -24 Q33 -18 23 -16 Q14 -9 7 -1 Q4 4 -2 7 L-23 23 C-31 26 -46 30 -57 29 Q-55 27 -50 26 Q-37 21 -29 16 L-8 3 Z')
  private readonly plumage = new Path2D('M-5 0 Q-12 -3 -16 -2 Q-13 0 -17 2 L-7 3 Q-2 8 9 5 Q15 5 17 0 Q18 -5 12 -5 Q9 -5 7 -3 Q2 -3 -5 0')
  private readonly c: CanvasRenderingContext2D
  private readonly cloudLight: CanvasGradient
  private readonly shadow: CanvasGradient
  private readonly polarSky: CanvasGradient
  private readonly curtain: CanvasGradient
  private readonly violet: CanvasGradient
  private readonly rainSky: CanvasGradient

  constructor(c: CanvasRenderingContext2D) {
    this.c = c
    for (const region of Object.keys(tints) as (keyof typeof tints)[]) {
      const tint = c.createLinearGradient(0,120,0,438)
      tint.addColorStop(0,tints[region] + '00')
      tint.addColorStop(.65,tints[region])
      tint.addColorStop(1,tints[region] + '00')
      this.haze[region] = tint
    }
    this.cloudLight = c.createLinearGradient(0,-40,0,6)
    this.cloudLight.addColorStop(0,'#fffef6')
    this.cloudLight.addColorStop(.7,'#fffbeecc')
    this.cloudLight.addColorStop(1,'#f2f5ec00')
    this.shadow = c.createRadialGradient(0,0,0,0,0,1)
    this.shadow.addColorStop(0,'#253a58')
    this.shadow.addColorStop(1,'#253a5800')
    this.polarSky = c.createLinearGradient(0,0,0,1.24)
    this.polarSky.addColorStop(0,'#223969')
    this.polarSky.addColorStop(.44,'#4168a0')
    this.polarSky.addColorStop(.78,'#938fd0')
    this.polarSky.addColorStop(1,'#efcce100')
    this.curtain = c.createLinearGradient(0,-1,0,.12)
    this.curtain.addColorStop(0,'#80fff000')
    this.curtain.addColorStop(.48,'#55efcd41')
    this.curtain.addColorStop(.78,'#69ffc998')
    this.curtain.addColorStop(.89,'#bcffcf')
    this.curtain.addColorStop(.94,'#7effd56b')
    this.curtain.addColorStop(1,'#86e8ee00')
    this.violet = c.createLinearGradient(0,-1,0,.1)
    this.violet.addColorStop(0,'#b295ff00')
    this.violet.addColorStop(.65,'#c693ff77')
    this.violet.addColorStop(.89,'#f5caffdf')
    this.violet.addColorStop(1,'#e899ff00')
    this.rainSky=c.createLinearGradient(0,0,0,520)
    this.rainSky.addColorStop(0,'#315879')
    this.rainSky.addColorStop(.53,'#54839baf')
    this.rainSky.addColorStop(1,'#589eaf00')
  }

  private oval(x: number, y: number, w: number, h: number, color: string, angle = 0) {
    const c = this.c
    c.beginPath()
    c.ellipse(x,y,w,h,angle,0,2 * PI)
    c.fillStyle = color
    c.fill()
  }

  private wash(x: number, y: number, w: number, h: number, opacity: number) {
    const c = this.c
    c.save()
    c.globalAlpha = opacity
    c.translate(x,y)
    c.scale(w,h)
    c.fillStyle = this.shadow
    c.fillRect(-1,-1,2,2)
    c.restore()
  }

  private puff(x: number, y: number, size: number, opacity: number) {
    const c = this.c
    c.save()
    c.translate(x,y)
    c.scale(size,size)
    c.globalAlpha = opacity
    c.fillStyle = this.cloudLight
    c.fill(this.cloud)
    c.translate(-5,2)
    c.scale(-.68,.48)
    c.fill(this.cloud)
    c.restore()
  }

  air(region: keyof typeof tints, state: WeatherState, opacity: number, elapsed: number, drift: number, stepAge: number, feet: number, passing:boolean) {
    const c = this.c, w = this.width
    const time=state.reduced ? 1.7 : elapsed
    if (time < this.t || time % 12 < .55) this.actor = NaN
    this.t = time
    this.passing = passing
    this.strength = opacity
    this.spare = state.reduced || state.lowPower
    this.still = state.reduced
    this.wind = state.reduced ? 0 : state.wind
    this.feet = feet
    this.rain = rainLevel(elapsed)
    c.globalAlpha = opacity * .18
    c.fillStyle = this.haze[region]!
    c.fillRect(0,120,w,318)
    if (region === 'amazon' && this.rain) {
      c.globalAlpha=opacity*this.rain*.57
      c.fillStyle=this.rainSky
      c.fillRect(0,0,w,520)
    }

    const travel = state.reduced ? 0 : state.time * 3 + drift * 3
    const clouds = 2 + Math.floor(w / 600)
    for (let i = 0; i < clouds; i++) {
      const x = wrap((w + 200) * (i + .55) / clouds + travel * (1 + .4 * (i % 2)), w + 200) - 100
      const size = i % 2 ? .66 : .51
      this.puff(x, 77 + (i % 3) * 97, size, .4*opacity)
      if (abs(x + 33 - w/2) < 485) this.wash(x + 33, 455 + (i % 3) * 108, 168 * size, 40 * size, .054*opacity)
    }
    if (region === 'antarctica') this.flurries(drift)
    if (region === 'amazon' && this.rain > 0) this.shower()
    if (region === 'himalayas') {
      for (const side of [-1,1]) {
        const x=w/2+side*(min(w*.32,215)+20*sin(time*.39+side))
        const y=390+side*25+10*cos(time*.6+side)
        this.wash(x,y+14,106,25,.28*opacity)
        this.puff(x,y,1.21,.87*opacity)
        this.puff(x+side*(49+18*cos(time*.29)),y+22,.84,.74*opacity)
      }
    }
    if (!state.reduced && (region === 'meadows' || region === 'savanna')) this.steps(region,stepAge)
  }

  aurora(sky:number,state:WeatherState,opacity:number,quiet:number,elapsed:number) {
    const c=this.c, t=state.reduced ? 1.7 : elapsed
    const stride=Math.ceil(this.width/(state.lowPower ? 180 : 420))
    c.save()
    c.scale(1,sky)
    c.globalAlpha=opacity*(.91-.68*state.night)
    c.fillStyle=this.polarSky
    c.fillRect(0,0,this.width,1.24)
    // A fine, bright lower edge with longer, translucent rays above it.
    c.globalCompositeOperation='screen'
    for (const far of [true,false]) {
      c.fillStyle=far ? this.violet : this.curtain
      for (let x=0;x<this.width;x+=stride) {
        const u=(x-this.width/2)/min(this.width,740)
        const phase=far ? 8*u-.22*t+1.6 : 6*u+.24*t
        const fold=sin(phase+.62*sin(phase*2.2-.31*t))
        const y=(far ? .48 : .62)+.14*fold+.045*sin(19*u+.36*t)
        const veil=.5+.5*cos(phase*1.3+.27*t)
        const ray=.5+.5*sin(189*u+4*sin(42*u+.54*t)+.52*t)
        const length=.28+.22*veil+.12*ray
        c.globalAlpha=opacity*quiet*(far ? .5 : .86)*(.56+.3*veil+.14*ray)
        c.save()
        c.translate(x,y)
        c.scale(1,length)
        c.fillRect(0,-1,stride,1.12)
        c.restore()
      }
    }
    c.restore()
  }

  private flurries(drift: number) {
    const c = this.c, t = this.t, w = this.width
    const gust = this.still ? 0 : fade(2.4 - abs(t % 16 - 4))
    const count = this.spare ? 31 : 65
    for (let i = 0; i < count; i++) {
      const size = 1.1 + .62*(i%4)
      const x = wrap(i * 153 + drift * (43 + 12*size) + 16*sin(t + i)+gust*25,w)
      const y = wrap(i * 397 + t*(21 + 14*size),844)
      if (abs(x - this.mouseX) < 72 && y > 300 && y < this.feet+28) continue
      c.globalAlpha = this.strength * (i % 3 ? .85 : .77 * gust)
      if (!c.globalAlpha) continue
      this.oval(x+.55,y+1,size+.55,size+.45,'#668eb673')
      this.oval(x,y,size,size,'#fffffa')
      if (i%8===3) {
        c.save()
        c.translate(x,y)
        c.rotate(t*.7+i)
        c.strokeStyle='#f6fdff'
        c.lineWidth=1.55
        c.beginPath()
        for (let j=0;j<3;j++) {
          c.moveTo(-6,0)
          c.lineTo(6,0)
          c.rotate(PI/3)
        }
        c.stroke()
        c.restore()
      }
    }
    for (let i = 0; i < (this.spare ? 2 : 7); i++) {
      const pulse = fade(2 * cos(t * 1.7 + i * 4) - 1)
      if (!pulse) continue
      c.save()
      c.translate(w * (i % 2 ? .78 : .09) + (i * 47 % 56),422 + i * 48)
      c.scale(1.45*pulse,1.45*pulse)
      c.globalAlpha = this.strength * .94
      c.fillStyle = '#ffffff'
      c.fill(this.star)
      c.restore()
    }
  }

  private shower() {
    const c = this.c, opacity=this.strength*this.rain
    const w=this.width
    c.lineCap = 'round'
    // Two speeds give the shower depth. Near drops break into small crowns
    // on the lower slope rather than disappearing in midair.
    const count=min(this.spare ? 50 : 110,Math.ceil(w/6))
    for (const near of [false,true]) {
      c.globalAlpha=opacity*(near ? .84 : .47)
      c.lineWidth=near ? 1.9 : 1.15
      c.strokeStyle=near ? '#efffff' : '#c2e6f3'
      c.beginPath()
      for (let i=0;i<(near ? count*.53 : count);i++) {
        const u=wrap(this.t*((near ? .88 : .55)+.031*(i%5))+i*.618+(near ? .34 : 0),1)
        const end=near ? 537+wrap(i*137,235) : 348+wrap(i*117,352)
        const y=105+(end-105)*min(1,u/.86)
        const slant=.055+.065*this.wind
        const x=wrap(i*157+(near ? 39 : 0)+slant*y,w)
        if (abs(x-this.mouseX)<74 && y>300 && y<this.feet+44) continue
        if (u<.86) {
          const length=near ? 15+i%7 : 9+i%4
          c.moveTo(x,y)
          c.lineTo(x+length*slant,y+length)
        } else if (near && !this.still) {
          const splash=(u-.86)/.14
          const r=3+splash*7,h=6*sin(PI*splash)
          for (const side of [-1,1]) {
            c.moveTo(x+side*r*.55,y-h*.55)
            c.lineTo(x+side*r,y-h)
          }
        }
      }
      c.stroke()
    }
  }

  private steps(region: Region, age: number) {
    const c = this.c, seed = region === 'meadows'
    const u = age / (seed ? 2 : .63)
    if (u >= 1) return
    for (let i = 0; i < 3; i++) {
      const side = this.wind < 0 ? -1 : 1
      const x = this.mouseX + side * (20 + u*(seed ? 56 + i*17 : 12+i*11))
      const y = this.feet - u*(seed ? 43 + i*24 : 22) + 4*i
      c.globalAlpha = this.strength * sin(PI*u) * (seed ? .99 : .5)
      if (!seed) {
        this.oval(x,y,5+u*10,4+u*6,'#d59049')
        this.oval(x-2,y-3,4+u*7,3+u*5,'#ffe2a0')
      }
      else {
        c.save()
        c.translate(x,y)
        c.rotate(side * .42 + .43*sin(6*u + i))
        this.oval(0,6,1.15,3,'#8d542e')
        this.oval(0,2,.6,3,'#fff9ce')
        for (let k = -2; k <= 2; k++) this.oval(k*1.9,-2,.86,3.5,'#fffef2',k*.43)
        c.restore()
      }
    }
  }

  patch(region: Region, x: number, y: number, seed: number, strength=1) {
    const c = this.c
    const center = x - this.mouseX
    const canopy = region === 'japan' || region === 'amazon'
    const closeShore = region === 'islands' && abs(center)<60 && y>this.feet-8
    const clear = closeShore ? fade((y-this.feet+8)/12) : canopy ? fade((abs(center)-39)/25) : fade((abs(center)-57)/38)
    const weight = strength * clear * fade((y-310)/75) * fade((805-y)/90)
    if (!weight || !this.strength) return
    const scale = closeShore ? 1 : min(1.28,max(canopy ? .96 : .72,1 + (y-540)/440))
    c.save()
    c.translate(x + (canopy ? Math.sign(center)*15 : 0),y + (closeShore ? 7 : 0))
    c.scale(scale,scale)
    c.globalAlpha = weight * this.strength
    const phase = wrap(seed,2*PI)
    if (Number.isNaN(this.actor) && weight > .55 && x > 48 && x < this.width-48 && y > 445 && y < 700) {
      this.actor = phase
    }
    switch (region) {
      case 'meadows': this.butterfly(phase,false); break
      case 'amazon': this.canopy(phase); break
      case 'japan': this.blossom(phase); break
      case 'savanna': this.grass(phase); break
      case 'himalayas':
      case 'sahara': this.spindrift(phase,region === 'himalayas'); break
      case 'islands': this.beach(phase); break
      case 'ocean':
      case 'southern': this.swells(phase); break
    }
    c.restore()
  }

  private butterfly(phase: number, tropical: boolean) {
    const c = this.c, t = this.t
    c.translate(25*sin(phase+t*.94),-22-12*sin(phase+t*1.8)-3*cos(t*4))
    c.rotate(.45 * sin(t * 2 + phase))
    c.scale(1.13+.44*sin(t*12+phase),1.28)
    c.strokeStyle=tropical ? '#173e66' : '#653559'
    c.lineWidth=1.25
    for (let side = 0; side < 2; side++) {
      c.scale(-1,1)
      c.fillStyle = tropical ? '#2bdeea' : phase < 3 ? '#ff9227' : '#9351ed'
      c.stroke(this.wing)
      c.fill(this.wing)
      this.oval(4,-2,1.6,2.8,tropical ? '#baffff' : '#fff3ac',.85)
      this.oval(4,2.1,1.2,1.2,'#fff6dc')
    }
    this.oval(0,0,.9,3.1,'#605557')
  }

  private canopy(phase: number) {
    const c = this.c, t = this.t % 15
    if (t > 7) {
      c.globalAlpha *= fade(t-7) * fade(15-t)
      this.butterfly(phase,true)
    } else {
      const u = wrap(t * .81 + phase,1)
      c.globalAlpha *= fade(t - 2.6) * fade(7-t) * sin(PI*u)
      this.oval(12,42*u*u,3.1,5.2,'#277599')
      this.oval(12,42*u*u-1,2.6,4.6,'#8de5f8')
      this.oval(11.2,42*u*u-2,1.05,1.7,'#fffdec')
    }
  }

  private blossom(phase: number) {
    const c = this.c
    for (let i = 0; i < (this.spare ? 4 : 6); i++) {
      const u = wrap(phase + this.t*.24 + i*.382,1)
      c.save()
      c.globalAlpha *= fade(5*u)*fade(5-5*u)
      c.translate(30*sin(phase + u*6 + i) + this.wind*48*u, -36 + 128*u)
      c.rotate(u*5 + phase+i)
      c.scale(1.43+.42*cos(12*u+i),1.67)
      c.strokeStyle='#b94e70'
      c.lineWidth=1
      c.stroke(this.petal)
      c.fillStyle = i%2 ? '#ff91ac' : '#ffdfed'
      c.fill(this.petal)
      this.oval(-.45,.25,.55,2.1,'#fff8ed',.18)
      c.restore()
    }
  }

  private grass(phase: number) {
    const c = this.c
    c.globalAlpha *= .86
    const gust=sin(phase+this.t*2.15)
    for (let i = 0; i < (this.spare ? 6 : 9); i++) {
      const x = i*5 - 19+2*sin(i*1.9+phase), y = 4*sin(i*1.7 + phase)
      const tilt = 6*this.wind + 4*gust + 2*sin(phase + this.t*3 - x*.06)
      const h = 13 + 6*sin(i*2 + phase)
      c.fillStyle = i%3 ? '#d69734' : '#9d6e27'
      c.beginPath()
      c.moveTo(x-1.9,y)
      c.quadraticCurveTo(x-1,y-h*.72,x+tilt,y-h)
      c.quadraticCurveTo(x+1,y-h*.35,x+1.9,y)
      c.fill()
      if (i%3===1) this.oval(x+tilt,y-h,1.7,4.3,'#fff0a3',tilt*.09)
    }
  }

  private spindrift(phase: number, snow: boolean) {
    const c = this.c, t = this.t, u = wrap(.27*t + phase,1)
    if (phase > (snow ? 4.2 : this.spare ? 2.1 : 2.65)) return
    c.scale(this.wind < 0 ? -1 : 1,1)
    c.globalAlpha *= sin(PI*u)
    if (!snow) {
      this.oval(0,-7 + sin(t*4 + phase),34,1.5,'#fffac89c')
      this.oval(11,-11 + sin(t*3 + phase),23,1.4,'#fffada80')
    }
    c.translate(-35 + 70*u,-(snow ? 25 : 12)*u)
    c.rotate(.09*sin(phase+u*PI))
    c.scale(1.08,1.25)
    c.translate(0,2)
    c.fillStyle = snow ? '#617fb7ce' : '#ab542aab'
    c.fill(this.ribbon)
    c.translate(0,-2)
    c.fillStyle = snow ? '#fffefa' : '#fff1b0'
    c.fill(this.ribbon)
    if (!this.spare) {
      c.save()
      c.translate(-10,-8+sin(t*2+phase)*3)
      c.scale(.61,.52)
      c.fill(this.ribbon)
      c.restore()
    }
    for (let i = 0; i < (this.spare ? 4 : 7); i++) {
      const y=-10+sin(t*4+i*2.4+phase)*(snow ? 8 : 5)
      if (snow) this.oval(i*5+6,y+1,2.3,1.6,'#658bc0a4')
      this.oval(i*5+6,y,1.65,1.1,snow ? '#fffefa' : '#ce7f32')
    }
  }

  private beach(phase: number) {
    const c = this.c
    this.wash(1,2,12,6,c.globalAlpha * .42)
    c.save()
    c.scale(1.42,1.42)
    c.strokeStyle='#b66741'
    c.lineWidth=1.3
    c.stroke(this.shell)
    c.fillStyle = '#ffebca'
    c.fill(this.shell)
    for (let i=-1;i<=1;i++) this.oval(2*i,-1,.65,2.1,'#e68963',i*.53)
    c.restore()
    const u = sin(phase + this.t*1.75)
    this.wash(1,5,30,8,c.globalAlpha*.27)
    c.save()
    c.translate(2,4+9*u)
    c.strokeStyle='#fffdf8e0'
    c.lineWidth=2.1
    c.stroke(this.crest)
    this.oval(22,1,3,1.6,'#fffdf8ce')
    this.oval(27,3,1.5,1,'#fffdf8ce')
    c.restore()
    const run = this.t % 12 - .55
    if (this.still || run < 0 || run >= 4.7 || phase !== this.actor) return
    c.globalAlpha *= fade(run*2) * fade((4.7-run)*2)
    const scuttle=fade((run-.35)/1.1)-.67*fade((run-2.7)/1.25)
    c.translate(-19 + 36*scuttle,-6 + sin(run*22))
    c.scale(1.55,1.55)
    this.wash(0,3,11,3,c.globalAlpha*.58)
    for (let i = -1; i <= 1; i += 2) {
      for (let j=0;j<3;j++) this.oval((7-j)*i,j+1,2.6,.86,'#b33626',i*(.5+.28*sin(run*22+j)))
      c.save()
      c.translate(6*i,-1)
      c.rotate(i*(.74+.38*sin(6*run+i)))
      c.fillStyle='#e74e2e'
      c.fill(this.claw)
      c.restore()
    }
    this.oval(0,0,6.6,4.4,'#ba4029')
    this.oval(0,-1,6.3,4,'#ff6841')
    this.oval(-1,-3,3,1.2,'#ffa970')
    for (const i of [-1,1]) {
      this.oval(i*2.8,-4,1.6,1.9,'#fff4da')
      this.oval(i*2.8+.4,-4,.84,1.12,'#412631')
    }
  }

  pine(root: Point, tip: Point, cone: Point, floor: Point, scale: number, spin: number, lift: number, alpha: number, impact:number) {
    const c = this.c, opacity = this.strength * alpha
    const dx = tip.x-root.x, dy = tip.y-root.y
    c.save()
    c.globalAlpha = opacity
    c.translate(root.x,root.y)
    c.rotate(Math.atan2(dy,dx))
    c.scale(Math.hypot(dx,dy)/21,Math.sign(dx)*scale)
    c.fillStyle = '#245546'
    c.fill(this.bough)
    this.oval(10,-1,10,2.6,'#367259',.19)
    if (!this.spare) this.oval(11,-2,6,.95,'#59906a',.21)
    c.restore()
    const height = min(1,lift/.34)
    this.wash(floor.x+1.6*scale,floor.y,scale*(11+5*height),scale*5,opacity*(.68-.48*height))
    if (impact>0 && impact<1) {
      c.save()
      c.globalAlpha=opacity*sin(PI*impact)
      for (let i=-2;i<=2;i++) {
        const x=floor.x+i*(3+9*impact)*scale
        const y=floor.y-sin(PI*impact)*(13-3*abs(i))*scale
        this.oval(x,y,3.2*scale,1.4*scale,i%2 ? '#ffce6a' : '#487d3e',i+spin)
      }
      c.restore()
    }
    c.save()
    c.globalAlpha = opacity
    c.translate(cone.x,cone.y-2*scale)
    c.rotate(spin)
    c.scale(scale*1.32,scale*1.32)
    c.strokeStyle='#ffdf91'
    c.lineWidth=1
    c.stroke(this.cone)
    this.oval(0,-7,1.1,3.4,'#67402f',.24)
    c.fillStyle = '#713e2b'
    c.fill(this.cone)
    this.oval(-1,0,4.9,7.1,'#a85c32',-.13)
    for (let i = 0; i < 3; i++) {
      const y = 3.7*i-4.4, width = 2.9-.34*i
      this.oval(-width,y,width,1.65,'#de9048',.45)
      this.oval(width,y,width,1.65,'#c2763c',-.45)
      this.oval(-.4,y+1.1,width*.72,1.65,'#ecab60')
    }
    c.restore()
  }

  albatross(bird: Point, sea: Point, scale: number, bank: number, u: number, alpha: number) {
    this.passing = true
    if (!alpha) return
    const c = this.c, opacity = this.strength * alpha
    const shadow = opacity * (1-bank)
    const swell = sin(26*u)
    c.save()
    c.translate(sea.x+11,sea.y+2*swell)
    c.scale(scale*.95,abs(scale)*(.69+.06*swell))
    c.rotate(-bank*.5)
    this.wash(-2,1,32,13,shadow*.54)
    c.globalAlpha = shadow*(this.spare ? .33 : .15)
    c.fillStyle = '#112f54'
    c.fill(this.span)
    c.fill(this.plumage)
    if (!this.spare) {
      c.translate(0,-2)
      c.fill(this.span)
      c.translate(0,4)
      c.fill(this.span)
    }
    c.restore()

    c.save()
    c.translate(bird.x,bird.y)
    c.scale(scale,abs(scale))
    c.rotate(.12-.48*bank)
    c.globalAlpha = opacity
    c.save()
    c.rotate(.11*sin(6*u)-.48*bank)
    c.fillStyle = '#29394c'
    c.fill(this.span)
    for (const s of [-1,1]) {
      for (let i=0;i<3;i++) this.oval(s*(40+i*3),-s*(24+i*.85),5.6,.95,'#91a3b6',-.35)
    }
    c.fillStyle = '#c3d5da'
    c.beginPath()
    c.moveTo(-4,-3)
    c.quadraticCurveTo(12,-19,22,-23)
    c.lineTo(33,-26)
    c.quadraticCurveTo(30,-21,23,-19)
    c.quadraticCurveTo(14,-13,4,0)
    c.fill()
    c.fillStyle = '#fff9e6'
    c.beginPath()
    c.moveTo(4,2)
    c.quadraticCurveTo(-10,14,-25,21)
    c.lineTo(-41,26)
    c.quadraticCurveTo(-34,18,-23,13)
    c.quadraticCurveTo(-10,3,-7,-1)
    c.fill()
    c.restore()
    this.oval(-14,0,4,3.3,'#344457')
    c.fillStyle = '#fff9ea'
    c.fill(this.plumage)
    this.oval(2,3,8.5,2.3,'#cad7d9',-.06)
    this.oval(13,-1.6,1.55,1.55,'#273647')
    this.oval(19.6,-.3,4.5,1.6,'#ffc478',.12)
    this.oval(23,1,1,1.7,'#e99860',-.2)
    c.restore()
  }

  private swells(phase: number) {
    const c = this.c, t = this.t
    c.save()
    c.globalAlpha *= .49 + .34 * cos(phase * 3 + t)
    const swell = .5 + .5*sin(phase + t*1.8)
    c.translate(0,6*swell)
    c.scale(.55+.53*swell,1)
    c.strokeStyle='#b7edff9c'
    c.lineWidth=1.75
    c.stroke(this.crest)
    this.oval(10,4,7,1.1,'#fffee2b5',-.08)
    c.restore()
    const u = t % 12
    if (this.still || this.passing || phase !== this.actor || u < .65 || u > 3.3) return
    const leap=fade((u-1)/1.35)
    c.translate(62*leap-31,0)
    const impact=u-2.35
    if (impact<0) {
      this.wash(0,3,18,5,c.globalAlpha*.52)
      c.globalAlpha*=fade((u-.65)*3)*fade(-impact*6)
      c.translate(0,-38*sin(PI*leap))
      c.rotate(-.92*cos(PI*leap))
      c.scale(1.55,1.55)
      c.strokeStyle='#163e64'
      c.lineWidth=1.2
      c.stroke(this.fish)
      c.fillStyle = '#ffcd68'
      c.fill(this.fish)
      this.oval(.5,-1.5,5,1.7,'#f07849',-.06)
      this.oval(-1,1.2,2.7,1,'#fff1b1',-.5)
      this.oval(5,-1,1.1,1.1,'#233f53')
      for (let i=1;i<=3;i++) this.oval(-12-3*i,2*i,1.1,1.5,'#b7f6ff')
    } else {
      c.globalAlpha*=fade(1-impact)
      c.strokeStyle='#ddfbff'
      c.lineWidth=2.1
      c.beginPath()
      c.ellipse(0,0,6+impact*24,2+impact*8,0,0,PI*2)
      c.stroke()
      for(let i=-2;i<=2;i++) this.oval(13*i*impact,-(23-5*abs(i))*sin(PI*impact),1.8,3,'#c7f9ff',i*.4)
    }
  }
}
