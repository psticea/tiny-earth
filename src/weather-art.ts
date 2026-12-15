import type { WeatherState } from './atmosphere.ts'
import type { Region } from './regions.ts'

const { sin, cos, abs, min, max, PI } = Math
const wrap = (n: number, length: number) => n - Math.floor(n / length) * length
const fade = (n: number) => min(1,max(0,n))
type Point = { x: number, y: number }
const tints = {
  arctic:'#948ed9', antarctica:'#a0cbe7', sahara:'#ffb059', amazon:'#60aab4',
  savanna:'#ffca69', himalayas:'#b5b5da', islands:'#57d7cb', ocean:'#91dce3',
  meadows:'#ffe3ad', japan:'#ffc0ce', taiga:'#9dc7b6', southern:'#a0d7f1', other:'#ffecc6',
}

// Draw in a height-relative space; x is free to expand in landscape. Curves
// and washes are reused at each scale, including the small ice and wing marks.
export class WeatherArt {
  width = 390
  private t = 0
  private strength = 0
  private spare = false
  private still = false
  private wind = 0
  private rain = 0
  private actor = NaN
  private passing = false
  private readonly haze: Partial<Record<Region, CanvasGradient>> = {}
  private readonly cloud = new Path2D('M-82 0 Q-75 -9 -58 -8 Q-49 -23 -35 -19 C-30 -46 -2 -48 10 -27 C23 -31 35 -24 39 -15 Q56 -17 61 -9 Q80 -10 89 0 Q8 10 -82 0')
  private readonly star = new Path2D('M0 -6 Q.5 -.5 5 0 Q.5 .5 0 6 Q-.5 .5 -5 0 Q-.5 -.5 0 -6')
  private readonly wing = new Path2D('M0 0 C2 -6 10 -10 8 -4 Q7 0 4 .3 C10 4 4 9 0 2')
  private readonly petal = new Path2D('M0 4 Q-6 -4 -2 -4 L0 -3 Q3 -6 3 -2 Q3 2 0 4')
  private readonly fish = new Path2D('M-7 0 Q-11 -1 -12 -4 Q-13 0 -12 4 L-7 1 Q2 8 10 0 Q3 -8 -7 0')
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

  constructor(c: CanvasRenderingContext2D) {
    this.c = c
    for (const region of Object.keys(tints) as Region[]) {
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
    this.polarSky = c.createLinearGradient(0,0,0,300)
    this.polarSky.addColorStop(0,'#726fbd')
    this.polarSky.addColorStop(.6,'#9b9bde')
    this.polarSky.addColorStop(1,'#b7cef000')
    this.curtain = c.createLinearGradient(0,-95,0,22)
    this.curtain.addColorStop(0,'#b98ef400')
    this.curtain.addColorStop(.49,'#cfaaff77')
    this.curtain.addColorStop(.72,'#8effcdad')
    this.curtain.addColorStop(.81,'#caffdd')
    this.curtain.addColorStop(1,'#90e9d500')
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

  air(region: Region, state: WeatherState, opacity: number, time: number, drift: number, stepAge: number) {
    const c = this.c, w = this.width
    if (time < this.t || time % 12 < .55) this.actor = NaN
    this.t = time
    this.passing = false
    this.strength = opacity
    this.spare = state.reduced || state.lowPower
    this.still = state.reduced
    this.wind = state.reduced ? 0 : state.wind
    this.rain = fade((4.5 - time % 15) * 1.3)
    c.globalAlpha = opacity * .13
    c.fillStyle = this.haze[region]!
    c.fillRect(0,120,w,318)
    if (region === 'arctic') this.aurora()

    const travel = state.reduced ? 0 : state.time * 3 + drift * 3
    const clouds = 2 + Math.floor(w / 600)
    for (let i = 0; i < clouds; i++) {
      const x = wrap((w + 200) * (i + .55) / clouds + travel * (1 + .4 * (i % 2)), w + 200) - 100
      const size = i % 2 ? .66 : .51
      this.puff(x, 77 + (i % 3) * 97, size, .4)
      if (abs(x + 33 - w/2) < 485) this.wash(x + 33, 455 + (i % 3) * 108, 168 * size, 40 * size, .054)
    }
    if (region === 'antarctica') this.flurries(drift)
    if (region === 'amazon' && this.rain > 0) this.shower()
    if (region === 'himalayas') {
      this.puff(.17 * w + 40 * sin(time * .27),373,.93,.55 * opacity)
      this.puff(.85 * w + 35 * cos(time * .33),406,1.2,.48 * opacity)
    }
    if (!state.reduced && (region === 'meadows' || region === 'savanna')) this.steps(region,stepAge)
  }

  private aurora() {
    const c = this.c, t = this.t
    c.globalAlpha = this.strength * .88
    c.fillStyle = this.polarSky
    c.fillRect(0,0,this.width,300)
    c.fillStyle = this.curtain
    const stride = max(this.spare ? 5 : 2, Math.ceil(this.width / 200))
    for (let x = 0; x < this.width; x += stride) {
      const u = x / this.width
      const wave = sin(8*u + .42*t) + .28*sin(17*u - .63*t)
      const y = 151 + 29*wave - 35*u
      c.globalAlpha = this.strength * (.62 + .16 * cos(13*u - .37*t) + .055 * sin(129*u + t))
      c.translate(x,y)
      c.fillRect(0,-95,stride+.3,117)
      c.translate(-x,-y)
    }
  }

  private flurries(drift: number) {
    const c = this.c, t = this.t, w = this.width
    const gust = this.spare ? 0 : fade(1.8 - abs(t % 17 - 5))
    const count = this.spare ? 12 : 53
    for (let i = 0; i < count; i++) {
      const size = .85 + .54*(i%4)
      const x = wrap(i * 153 + drift * (39 + 10*size) + 9*sin(t + i),w)
      const y = wrap(i * 397 + t*(13 + 12*size),844)
      if (abs(x - w/2) < 60 && y > 375 && y < 570) continue
      c.globalAlpha = this.strength * (i % 2 ? .67 : .65 * gust)
      this.oval(x,y,size,size,'#fffffa')
    }
    for (let i = 0; i < (this.spare ? 2 : 7); i++) {
      const pulse = fade(2 * cos(t * 1.7 + i * 4) - 1)
      if (!pulse) continue
      c.save()
      c.translate(w * (i % 2 ? .78 : .09) + (i * 47 % 56),422 + i * 48)
      c.scale(pulse,pulse)
      c.globalAlpha = this.strength * .94
      c.fillStyle = '#ffffff'
      c.fill(this.star)
      c.restore()
    }
  }

  private shower() {
    const c = this.c
    c.globalAlpha = this.strength * this.rain * .53
    c.lineCap = 'round'
    c.strokeStyle = '#e4faff'
    c.lineWidth = 1.45
    c.beginPath()
    for (let i = 0; i < (this.spare ? 12 : 56); i++) {
      const y = 209 + wrap(i*147 + this.t*(224 + i%4*33),580)
      const x = wrap(i*73 + this.wind*y*.07,this.width)
      if (abs(x - this.width/2) < 62 && y > 376 && y < 576) continue
      c.moveTo(x,y)
      c.lineTo(x + 1.1*this.wind,y + 6 + i%5)
    }
    c.stroke()
  }

  private steps(region: Region, age: number) {
    const c = this.c, seed = region === 'meadows'
    const u = age / (seed ? 2 : .53)
    if (u >= 1) return
    for (let i = 0; i < 3; i++) {
      const side = this.wind < 0 ? -1 : 1
      const x = this.width/2 + side * (20 + u*(seed ? 46 + i*14 : i*9))
      const y = 538 - u*(seed ? 30 + i*20 : 15) + 4*i
      c.globalAlpha = this.strength * sin(PI*u) * (seed ? .92 : .29)
      if (!seed) this.oval(x,y,4 + u*6,3 + u*4,'#e6b67a')
      else {
        c.save()
        c.translate(x,y)
        c.rotate(side * .42 + .43*sin(6*u + i))
        this.oval(0,3,.65,3,'#c89a5d')
        for (let k = -2; k <= 2; k++) this.oval(k,-1,.62,2,'#fffce8',k*.43)
        c.restore()
      }
    }
  }

  patch(region: Region, x: number, y: number, seed: number) {
    const c = this.c
    const center = x - this.width/2
    const canopy = region === 'japan' || region === 'amazon'
    const closeShore = region === 'islands' && abs(center) < 55 && y > 535
    const clear = closeShore ? fade((y-535)/8) : canopy ? fade((abs(center)-26)/20) : fade((abs(center)-57)/38)
    const weight = clear * fade((y-310)/75) * fade((840-y)/100)
    if (!weight || !this.strength) return
    const scale = closeShore ? .69 : min(1.3,max(.56,1 + (y-540)/380))
    c.save()
    c.translate(x + (canopy ? Math.sign(center)*15 : 0),y + (closeShore ? 9 : 0))
    c.scale(scale,scale)
    c.globalAlpha = weight * this.strength
    const phase = wrap(seed,2*PI)
    if (Number.isNaN(this.actor) && weight > .6 && x > 38 && x < this.width-38 && y > 445 && y < 700) this.actor = phase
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
    c.translate(22 * sin(phase + t*.94),-14 - 7*sin(phase + t*1.8) - 2*cos(t*4))
    c.rotate(.45 * sin(t * 2 + phase))
    c.scale(.66 + .28*sin(t*13 + phase),.8)
    for (let side = 0; side < 2; side++) {
      c.scale(-1,1)
      c.fillStyle = tropical ? '#389eba' : phase < 3 ? '#e6a54e' : '#8d84cf'
      c.fill(this.wing)
      this.oval(4,-2,1.6,2.8,tropical ? '#97fff3' : '#fff9ba',.85)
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
      this.oval(12,30*u*u,2,3.6,'#acf3f2')
      this.oval(11.4,30*u*u-1,.75,1.3,'#fffdec')
    }
  }

  private blossom(phase: number) {
    const c = this.c
    for (let i = 0; i < (this.spare ? 1 : 3); i++) {
      const u = wrap(phase + this.t*.23 + i*.33,1)
      c.save()
      c.globalAlpha *= sin(PI*u)
      c.translate(15*sin(phase + u*7) + this.wind*28*u, -13 + 64*u)
      c.rotate(u*5 + phase)
      c.fillStyle = i === 0 ? '#ffadc5' : '#ffe2ec'
      c.fill(this.petal)
      c.restore()
    }
  }

  private grass(phase: number) {
    const c = this.c
    c.globalAlpha *= .72
    for (let i = 0; i < (this.spare ? 5 : 10); i++) {
      const x = i*4 - 17, y = 3*sin(i*1.7 + phase)
      const tilt = 4*this.wind + 2.8*sin(phase + this.t*2.8 - x*.085)
      const h = 8 + 4*sin(i*2 + phase)
      c.fillStyle = i%3 ? '#e9c569' : '#ffe29a'
      c.beginPath()
      c.moveTo(x-1.4,y)
      c.quadraticCurveTo(x-1,y-h*.72,x+tilt,y-h)
      c.quadraticCurveTo(x+1,y-h*.35,x+1.4,y)
      c.fill()
    }
  }

  private spindrift(phase: number, snow: boolean) {
    const c = this.c, t = this.t, u = wrap(.27*t + phase,1)
    if (phase > (this.spare ? 1.4 : 2.6)) return
    c.scale(this.wind < 0 ? -1 : 1,1)
    c.globalAlpha *= sin(PI*u)
    if (!snow) {
      this.oval(0,-7 + sin(t*4 + phase),27,1,'#fffac842')
      this.oval(11,-11 + sin(t*3 + phase),18,1.4,'#fffada47')
    }
    c.translate(-30 + 53*u,-8*u)
    if (!snow) {
      c.translate(0,2)
      c.fillStyle = '#b47c425e'
      c.fill(this.ribbon)
      c.translate(0,-2)
    }
    c.fillStyle = snow ? '#fffefa' : '#fff4cbe3'
    c.fill(this.ribbon)
    for (let i = 0; i < (this.spare ? 2 : 6); i++) {
      this.oval(i*5 + 6,-10 + sin(t*4 + i*3)*3,1.3,.9,snow ? '#fffefa' : '#fdde91')
    }
  }

  private beach(phase: number) {
    const c = this.c
    this.wash(1,2,8,4,c.globalAlpha * .28)
    c.fillStyle = '#ffe2c6'
    c.fill(this.shell)
    this.oval(-1,-1,.8,2,'#efb18f',-.39)
    this.oval(1,-1,.8,2,'#efb18f',.39)
    const u = sin(phase + this.t*1.75)
    this.oval(3,6 + 8*u,23,6,'#80eee854')
    this.oval(2,1 + 8*u,19,1.4,'#fffdf8c9')
    const run = this.t % 12 - .55
    if (this.still || run < 0 || run >= 3.6 || phase !== this.actor) return
    c.globalAlpha *= fade(run*2) * fade(3.6-run)
    c.translate(-22 + 40 * fade((run-.7)/2.1),-8 + sin(run*22))
    for (let i = -1; i <= 1; i += 2) {
      this.oval(6*i,1,3,1,'#bd6249',i*.55)
      this.oval(7*i,-4,2.6,2.2,'#f8865b')
    }
    this.oval(0,-1,6,3.8,'#de6348')
    this.oval(-1,-3,3,1.2,'#ffa578')
  }

  pine(root: Point, tip: Point, cone: Point, floor: Point, scale: number, spin: number, lift: number, alpha: number) {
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
    c.save()
    c.globalAlpha = opacity
    c.translate(cone.x,cone.y)
    c.rotate(spin)
    c.scale(scale,scale)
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
    this.wash(-2,1,29,11,shadow*.43)
    c.globalAlpha = shadow*(this.spare ? .27 : .11)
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
    this.oval(13,-1.6,1.2,1.2,'#273647')
    this.oval(19.6,-.3,4.5,1.6,'#ffc478',.12)
    this.oval(23,1,1,1.7,'#e99860',-.2)
    c.restore()
  }

  private swells(phase: number) {
    const c = this.c, t = this.t
    c.globalAlpha *= .49 + .34 * cos(phase * 3 + t)
    const swell = .5 + .5*sin(phase + t*1.8)
    this.oval(0,5*swell,8 + 10*swell,1.3,'#fffcceaa',-.08)
    this.oval(10,5*swell+5,6,1,'#fffdda9c',-.08)
    const u = t % 12
    if (this.still || this.passing || phase !== this.actor || u < 1 || u > 2.55) return
    c.translate(38*min(1,u-1) - 19,0)
    if (u < 2) {
      c.translate(0,-23*sin(PI*(u-1)))
      c.rotate(-cos(PI*(u-1)))
      c.fillStyle = '#8bdece'
      c.fill(this.fish)
      this.oval(1,-1,6,1.7,'#489cac')
      this.oval(5,-1,1,1,'#3a6371')
    } else {
      c.globalAlpha *= fade((2.55-u)*2)
      this.oval(0,0,4 + (u-2)*23,2,'#fffefaac')
      this.oval(-3,-6,1.4,2,'#c7f9f5')
      this.oval(5,-4,1.4,2,'#c7f9f5')
    }
  }
}
