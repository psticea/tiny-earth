const harmonics = {
  felt: [1, .21, .075, .02],
  glass: [1, .03, .16, .02, .045],
  flute: [1, .065, .025],
  wood: [1, .05, .37, .09, .12],
  reed: [1, .64, .37, .23, .14, .08, .04],
}
type Color = keyof typeof harmonics
type Slot = { envelope: GainNode, filter?: BiquadFilterNode, source?: AudioScheduledSourceNode }

export function instruments(context: BaseAudioContext) {
  const noise = context.createBuffer(1, 96000, 24000)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random()*2 - 1
  const waves = new Map<Color, PeriodicWave>()

  function breeze(output: AudioNode, hz: number, q: number) {
    const source = context.createBufferSource()
    source.buffer = noise
    source.loop = true
    const filter = context.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = hz
    filter.Q.value = q
    const volume = context.createGain()
    volume.gain.value = 0
    source.connect(filter).connect(volume).connect(output)
    source.start(0, Math.random()*noise.duration)
    return (level: number, frequency: number) => {
      const now = context.currentTime
      volume.gain.setTargetAtTime(level, now, .38)
      filter.frequency.setTargetAtTime(frequency, now, .52)
    }
  }

  // A channel holds one gesture or phrase. Reuse its strip and envelopes;
  // Web Audio requires a fresh source for each scheduled attack.
  function channel(output: AudioNode, spatial=false) {
    const strip = context.createGain()
    const panner=spatial && context.createStereoPanner?.()
    if (panner) strip.connect(panner).connect(output)
    else strip.connect(output)
    const slots: Slot[] = []
    let start = 0, index = 0
    function fade(seconds = .06) {
      const now = context.currentTime
      strip.gain.setTargetAtTime(0, now, seconds/5)
      for (const slot of slots) slot.source?.stop(now + seconds)
    }
    function begin(pan=0) {
      start = context.currentTime
      if (panner) panner.pan.setValueAtTime(Math.max(-.55,Math.min(.55,pan)),start)
      index = 0
      for (const slot of slots) {
        slot.source?.stop()
        slot.source?.disconnect()
      }
      strip.gain.cancelScheduledValues(start)
      strip.gain.setValueAtTime(1, start)
    }
    function play(color: Color | 'noise', delay: number, hz: number, level: number, length: number,
      attack: number, end: number, bend: number, q = .75) {
      const slot = slots[index++] ??= { envelope: context.createGain() }
      const { envelope } = slot
      if (!slot.source) envelope.connect(strip)
      const t = start + delay
      let pitch: AudioParam
      if (color === 'noise') {
        const source = context.createBufferSource()
        source.buffer = noise
        source.loop = true
        if (!slot.filter) {
          slot.filter = context.createBiquadFilter()
          slot.filter.type = 'bandpass'
          slot.filter.connect(envelope)
        }
        const filter = slot.filter
        filter.Q.value = q
        pitch = filter.frequency
        source.connect(filter)
        source.start(t, Math.random()*noise.duration)
        slot.source = source
      } else {
        const source = context.createOscillator()
        if (!waves.has(color)) {
          const partials = [0, ...harmonics[color]]
          waves.set(color, context.createPeriodicWave(new Float32Array(partials.length), partials))
        }
        source.setPeriodicWave(waves.get(color)!)
        pitch = source.frequency
        source.connect(envelope)
        source.start(t)
        slot.source = source
      }
      pitch.cancelScheduledValues(start)
      pitch.setValueAtTime(hz, t)
      pitch.exponentialRampToValueAtTime(bend, t + length*.38)
      pitch.exponentialRampToValueAtTime(end, t + length)
      const gain = envelope.gain
      gain.cancelScheduledValues(start)
      gain.setValueAtTime(0, t)
      gain.linearRampToValueAtTime(level, t + attack)
      gain.linearRampToValueAtTime(level*.42, t + attack + (length-attack)*.32)
      gain.exponentialRampToValueAtTime(.00001, t + length)
      slot.source.stop(t + length)
    }
    function note(delay: number, hz: number, level: number, length: number, color: Color = 'felt',
      attack = .015, end = hz, bend = end) {
      play(color, delay, hz, level, length, attack, end, bend)
    }
    function air(delay: number, hz: number, level: number, length: number, attack = .02, end = hz, q = .75) {
      play('noise', delay, hz, level, length, attack, end, Math.sqrt(hz*end), q)
    }
    function bubbles(delay: number, count: number, level: number) {
      for (let i = 0; i < count; i++) {
        const hz = 390 + Math.random()*470
        note(delay + i*.105, hz, level, .14, 'flute', .008, hz*1.8, hz*1.48)
      }
    }
    return { begin, fade, note, air, bubbles }
  }
  return { channel, breeze }
}

export type Channel = ReturnType<ReturnType<typeof instruments>['channel']>

// D major pentatonic, shared by the opera house and passing regional phrases.
export const scale = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99]

export function encounter({ note, air, bubbles }: Channel, name: string, variant: number) {
  const v = variant % 3
  function chimes(notes: number[], interval: number, color: Color, level = .046) {
    notes.forEach((n,i) => note(i*interval, scale[n], level, .92, color))
  }
  function scrape(hz: number, count: number, interval: number) {
    for (let i = 0; i < count; i++) air(.08 + i*interval, hz, .078, .27, .06, hz*.36)
  }
  switch (name) {
    case 'rustle':
      air(0,1850,.037,.26,.035,760)
      air(.12,1180,.028,.34,.06,2150)
      break
    case 'soil':
      air(0,v ? 385 : 610,.062,.32,.048,185)
      note(.03,v ? 132 : 184,.018,.14,'wood',.016,107)
      air(.14,1250,.025,.21,.032,520)
      break
    case 'sand':
      air(0,v ? 3450 : 1850,.036,v ? .52 : .28,.038,810)
      air(.06,850,.029,.31,.042,1660)
      break
    case 'gravel':
      for (let i=0;i<(v ? 6 : 3);i++) {
        note(.053*i,480+135*Math.cos(i*3),.016,.085,'wood',.004,201)
        air(.053*i,1700,.03,.11,.012,510)
      }
      break
    case 'snow':
      air(0,465,.069,.35,.065,175)
      air(.063,v ? 1090 : 2490,.036,.29,.032,850,1.6)
      break
    case 'water':
      air(0,v ? 1680 : 670,.05,v ? .52 : .32,.032,420)
      bubbles(.03,v ? 4 : 2,.011)
      break
    case 'fossil':
      air(0,1680+v*130,.042,.68,.063,420)
      air(.16,3800,.025,.57,.12,1050)
      air(.42,940,.026,.64,.12,270)
      air(2.12,550,.021,.71,.22,1780)
      break
    case 'oyster':
      bubbles(0,3+v,.016)
      note(.36,scale[4+v],.022,1.22,'glass',.07)
      note(.59,scale[7],.012,1.04,'glass',.08)
      bubbles(1.32,2,.009)
      break
    case 'digger':
      if (v===0) {
        note(0,370,.032,.24,'wood',.014,494)
        note(.28,554,.028,.34,'wood',.016,659)
      } else if (v===1) {
        note(.04,294,.025,.5,'flute',.055,587)
        note(1.18,220,.024,.2,'wood',.014,147)
      } else chimes([0,2,4,5],.22,'wood',.022)
      break
    case 'stripes':
      if (v===0) {
        air(.39,1080,.027,.29,.064,460)
        note(.72,554,.018,.22,'flute',.032,831,760)
        note(.87,880,.014,.42,'glass',.036)
      } else if (v===1) {
        note(.32,740,.019,.76,'glass',.035)
        note(.61,1109,.011,.85,'glass',.049)
      } else {
        for (const [i,hz] of [440,554,659,554].entries()) {
          note(.08+i*.38,hz,.016,.55,'flute',.104,hz*.98,hz*1.12)
        }
      }
      break
    case 'mouse':
      if (v===0) {
        note(0,587,.024,.21,'flute',.035,693,754)
        note(.2,740,.02,.32,'flute',.052,587,865)
      } else if (v===1) {
        air(.18,1200,.032,.38,.06,420)
        note(.84,494,.021,.34,'flute',.025,784,930)
        note(1.04,740,.017,.27,'flute',.035,659,813)
      } else {
        air(.12,480,.044,.87,.32,1820)
        chimes([2,4,5],.21,'felt',.022)
      }
      break
    case 'puffin':
      if(v===0) {
        for(let i=0;i<7;i++) air(.11+i*.192,1380,.043,.141,.027,474)
      } else if(v===1) {
        air(.17,453,.054,.46,.13,1720)
        bubbles(.53,4,.014)
      } else {
        note(.08,282,.024,.4,'reed',.057,371,415)
        note(.97,361,.018,.32,'reed',.046,238)
      }
      break
    case 'orangutan':
      if(v===0) {
        for(const t of [.14,.86]) {
          air(t,590,.043,.59,.154,2100)
          note(t+.35,279,.021,.19,'wood',.019,157)
        }
      } else if(v===1) {
        air(.09,1010,.052,.51,.084,2870)
        for(const t of [.43,.72,.86,1.18]) note(t,636,.013,.17,'wood',.009,356)
      } else {
        air(.11,1220,.047,.37,.072,2390)
        note(.31,354,.03,.23,'wood',.015,525)
        note(.71,296,.017,.41,'flute',.07,183)
      }
      break
    case 'capybara':
      if(v===0) {
        air(.04,1920,.033,.35,.038,760)
        for(const t of [.25,.42,1.41]) note(t,1319,.015,.194,'flute',.023,1046,1760)
      } else if(v===1) {
        for(const t of [.24,.81,1.38]) air(t,2490,.044,.268,.021,816)
      } else {
        air(.09,322,.047,.64,.28,693)
        note(.65,183,.018,1.04,'felt',.19,108)
      }
      break
    case 'djenne':
      if(v===1) {
        for(const t of [.1,.27,.44]) air(t,1680,.03,.27,.049,830)
        note(.57,1035,.017,.39,'flute',.07,745,1281)
      } else chimes(v===0?[0,2,4,5]:[4,3,1,0],.301,'wood',.025)
      break
    case 'monument':
      if(v===0) {
        air(0,326,.072,1.81,.46,2200)
        air(.47,1970,.037,1.31,.34,274)
      } else if(v===1) note(.17,835,.018,1.09,'flute',.128,512,1399)
      else chimes([5,4,3,0],.29,'felt',.027)
      break
    case 'angkor':
      if(v===1) {
        bubbles(.13,4,.013)
        air(.06,658,.041,1.55,.274,2189)
      } else chimes(v===0?[1,3,6]:[3,5,4,7],v===0?.27:.17,'glass',.018)
      break
    case 'kiwi':
      if (variant%2) {
        for (const t of [.27,.64]) note(t,243,.023,.14,'wood',.015,136)
        air(1.17,1900,.036,.6,.14,630)
      } else {
        for (const t of [.52,.83]) air(t,1250,.06,.22,.025,430)
        note(1.34,1190,.016,.49,'flute',.08,920,1450)
      }
      break
    case 'bear':
      if (variant%2) {
        air(.28,1100,.052,.54,.14,440)
        air(.77,750,.044,.55,.12,1510)
      } else {
        air(.64,390,.064,.32,.055,1450)
        air(1.04,440,.055,.38,.068,1640)
        note(1.35,141,.023,.4,'felt',.11,104)
      }
      break
    case 'lemur':
      note(.04,635,.022,.25,'flute',.04,414,770)
      if (variant%2) note(.32,527,.016,.41,'flute',.06,366)
      else {
        air(.23,550,.04,.51,.13,1450)
        note(.81,237,.034,.22,'wood',.012,132)
        note(1.57,265,.024,.2,'wood',.012,157)
      }
      break
    case 'manta':
      air(0,280,.071,1.74,.41,1310)
      air(.48,1260,.048,1.29,.26,250)
      bubbles(variant%2 ? .62 : 1.06,3,.012)
      break
    case 'whale':
      note(0,157,.038,1.86,'flute',.29,126,225)
      if (variant%2) {
        air(.36,382,.096,1.27,.12,1830)
        air(.69,1720,.058,1.07,.23,680)
      } else {
        air(.77,225,.071,1.22,.31,886)
        bubbles(1.35,4,.013)
      }
      break
    case 'gastown':
      for (const [i,n] of [5,3,4,1].entries()) {
        const hz=scale[n]
        air(i*.32,1180,.034,.32,.054,620)
        note(i*.32,hz*.985,.032,.54,'flute',.06,hz,hz)
        note(i*.32,hz*2,.008,.43,'glass',.035)
      }
      break
    case 'peles':
      chimes([[0,2,3,5,4,3,5],[5,3,2,3,4,2,3],[2,4,5,7,6,4,5]][v],.165,'glass',.024)
      note(0,scale[0]/2,.018,1.3)
      note(.99,scale[3]/2,.017,.9)
      break
    case 'santa': {
      const melody=[[3,5,6,7,5],[3,4,3,5,7],[5,6,5,4,3]][v]
      for(const [i,t] of [0,.21,.59,.97,1.35].entries()) {
        const hz=scale[melody[i]]
        note(t,hz,.024,.62,'glass',.021)
        note(t+.015,hz*2.47,.007,.24,'flute')
        air(t,3450,.023,.17,.02,1900)
      }
      break
    }
    case 'muskox':
      if (variant%2) {
        air(.68,1480,.066,.51,.12,530)
        air(1.26,310,.067,.6,.14,710)
      } else {
        for(let i=0;i<5;i++) air(.26+i*.23,i%2 ? 810 : 590,.071,.32,.072,260)
        note(1.32,127,.028,.47,'felt',.1,103,165)
      }
      break
    case 'camel':
      if (variant%2) {
        for (const t of [.14,.38,.99,1.23]) air(t,1450,.038,.18,.036,640)
        air(.54,450,.063,.62,.19,950)
      } else {
        note(.09,165,.029,.5,'reed',.12,204,232)
        for(const t of [.68,1.08,1.48]) {
          air(t,930,.052,.19,.038,470)
          note(t,260,.019,.16,'wood',.01,184)
        }
      }
      break
    case 'giraffe':
      if (variant%2) {
        air(.09,340,.05,.67,.21,790)
        for (const t of [.6,1.1]) air(t,2150,.043,.18,.032,770)
      } else {
        air(.31,2150,.049,.57,.17,1360)
        for(const t of [.6,.91,1.27]) air(t,2450,.064,.2,.02,830)
      }
      break
    case 'otter':
      if (variant%2) {
        air(.19,500,.084,.81,.17,1570)
        bubbles(.56,4,.014)
        for (const t of [.97,1.34]) air(t,1640,.042,.31,.067,670)
      } else {
        for (const t of [.52,1.16]) note(t,797,.019,.19,'wood',.012,681)
        note(1.4,620,.018,.37,'flute',.049,725,905)
      }
      break
    case 'beaver':
      if (variant%2) {
        air(.75,420,.061,.35,.02,186)
        note(.75,152,.034,.24,'wood',.014,96)
        note(1.22,557,.014,.22,'flute',.035,766)
      } else {
        for(const t of [.6,1]) {
          air(t,2130,.057,.14,.016,670)
          note(t,364,.023,.12,'wood',.008,230)
        }
      }
      break
    case 'castillo':
      for (let i=0;i<5;i++) note(.11+i*.24,scale[5-i],.028,.28,'wood',.018)
      air(.14,1740,.043,1.56,.23,330)
      break
    case 'registan':
      for (const [i,delay] of [.24,.78,1.32].entries()) {
        note(delay,scale[2+i],.03,.88,'glass',.035)
        note(delay+.24,scale[2+i],.011,.73,'felt',.055)
      }
      break
    case 'borobudur':
      for (const t of [.08,.29,.52]) air(t,1450,.046,.26,.066,443)
      note(.65,1140,.015,.32,'flute',.062,758,1430)
      break
    case 'torres':
      air(0,355,.071,1.95,.51,1650)
      note(.43,293.66,.023,1.55,'flute',.24,440)
      break
    case 'tower':
      chimes([[0,2,3,5],[5,4,3,2],[0,3,5,7]][v],.28,'glass')
      note(1.17, 1174.66, .021, 1.04, 'flute')
      break
    case 'giza':
      air(0, 780, .076, 1.65, .53, 3100)
      air(.55, 2500, .055, 1.26, .23, 460)
      note(1.08, 185, .046, .45, 'wood')
      break
    case 'wall':
      chimes([3,4,2,3,5], .25, 'wood', .038)
      break
    case 'niagara':
      air(0, 280, .18, 2.26, .38, 515)
      air(.1, 1350, .068, 1.95, .59, 2600)
      if (v===2) {
        note(.55,740,.019,.92,'glass',.16)
        note(.82,1109,.014,.93,'glass',.18)
      }
      break
    case 'machu':
      air(0, 680, .068, 1.85, .35, 270)
      note(.12, 348, .035, 1.4, 'flute', .26, 370)
      note(.63, 494, .028, 1.25, 'flute', .18)
      break
    case 'sydney': {
      const melody=[0,2,3,5,4,6,5,3]
      for (let i=0;i<=v;i++) {
        const hz=scale[melody[(variant+i)%melody.length]]
        note(i*.27,hz,.062-.012*v,1.94-.27*i,'felt',.035)
        note(.02+i*.27,hz*2.002,.014-.002*v,.82,'glass')
      }
      break
    }
    case 'taj':
      bubbles(0, 3, .016)
      note(.22, 440, .034, 1.48, 'glass', .08)
      note(.56, 659.25, .028, 1.31, 'glass', .08)
      break
    case 'liberty':
      air(0, 350, .086, 1.28, .17, 1200)
      note(.05, 220, .043, 1.53, 'reed', .19)
      note(.21, 330, .037, 1.48, 'felt', .22)
      break
    case 'fuji':
      air(0, 550, .092, 1.43, .28, 3300)
      air(.48, 1580, .058, 1.33, .34, 490)
      note(.4, 880, .022, 1.48, 'glass', .13)
      break
    case 'colosseum':
      for (let i = 0; i < 4; i++) {
        note(i*.36, 220 - i*.4, .057*.48**i, .87, i ? 'felt' : 'reed', .075)
        air(i*.36, 570, .074*.48**i, .53, .036, 175)
      }
      break
    case 'bridge':
      air(0, 1250, .069, 1.96, .43, 380)
      note(.29, 146, .056, 1.62, 'reed', .18, 141)
      note(.36, 219, .028, 1.38, 'felt', .18, 212)
      break
    case 'sugarloaf':
      note(0, 659.25, .033, .79, 'glass')
      air(.08, 320, .074, 1.77, .29, 510)
      note(1.31, variant % 2 ? 494 : 880, .031, .74, 'glass')
      break
    case 'victoria':
      air(0, 145, .22, 2.34, .5, 315)
      air(.22, 2700, .055, 1.88, .57, 710)
      bubbles(.68, 4, .011)
      break
    case 'petra':
      chimes([4,3,2,0], .16, 'felt')
      note(.55, 146.83, .04, 1.6, 'wood')
      break
    case 'uluru':
      note(0, 146.83, .051, 2.12, 'wood', .23)
      note(.13, 293, .024, 1.86, 'flute', .31, 296)
      note(.25, 295, .018, 1.76, 'flute', .43, 293)
      break
    case 'elephant':
      if (v === 1) {
        air(0, 355, .09, .62, .14, 1080)
        air(.42, 1500, .1, 1.31, .12, 3300)
        bubbles(.94, 4, .018)
      } else {
        air(0, 390, .085, 1.27, .15, 160)
        note(.06, 119, .057, 1.38, 'reed', .18, 92, v ? 405 : 181)
        if (v) note(.14, 292, .026, 1.03, 'reed', .18, 213, 419)
      }
      break
    case 'panda':
      if (v === 1) scrape(3200, 4, .32)
      else if (v === 2) air(0, 1580, .097, 1.33, .32, 170)
      else {
        note(.04, 285, .043, .49, 'wood', .063, 240, 435)
        note(.51, 335, .035, .41, 'wood', .05, 220, 385)
      }
      break
    case 'kangaroo':
      if (v === 1) scrape(2050, 4, .2)
      else if (v === 2) note(.12, 540, .028, .46, 'flute', .052, 490, 920)
      else {
        air(.02, 370, .095, .86, .28, 1490)
        note(1.15, 155, .067, .39, 'wood', .023, 63)
        air(1.15, 870, .11, .41, .036, 330)
      }
      break
    case 'penguin':
      note(0, 391, .038, .37, 'reed', .06, 310, 535)
      if (v) scrape(v === 1 ? 690 : 1700, 5, v === 1 ? .28 : .18)
      else air(.28, 940, .09, 1.41, .24, 3450)
      break
    case 'dolphin':
      note(.02, 710, .028, .58, 'flute', .044, 860, 1490)
      if (v === 1) note(.51, 1190, .024, .39, 'flute', .033, 640, 1540)
      air(v ? .42 : 1.07, 610, .105, 1, .084, 2330)
      bubbles(v ? .85 : 1.13, 3, .014)
      break
    case 'llama':
      if (v === 2) scrape(1350, 4, .36)
      else if (v) {
        air(.07, 700, .093, .31, .1, 1600, 1.6)
        air(.44, 650, .087, .42, .12, 1480, 1.6)
      } else note(0, 186, .057, .98, 'felt', .1, 243, 165)
      break
    case 'bison':
      note(.04, 106, .069, .87, 'reed', .13, 71, 123)
      if (variant % 2) scrape(970, 5, .16)
      else {
        air(.19, 1350, .088, .56, .13, 290)
        note(.67, 129, .066, .26, 'wood', .016, 65)
      }
      break
    case 'sloth':
      air(0, 1680, .052, 1.5, .32, 560)
      note(.14, 235, .037, 1.28, 'wood', .27, [177,296,134][v], 252)
      break
    case 'reindeer':
      if (variant % 2) scrape(810, 3, .32)
      else {
        for (let i = 0; i < 6; i++) note(i*.15, i%2 ? 540 : 430, .024, .14, 'wood', .006, 298)
        air(.06, 2600, .052, .98, .21, 1100)
      }
      break
    case 'fennec':
      if (v === 1) scrape(2300, 6, .19)
      else if (v === 2) air(.06, 850, .065, 1.37, .38, 320)
      else {
        air(0, 2950, .047, .25, .04, 1070)
        note(.21, 435, .032, .45, 'felt', .049, 330, 719)
      }
      break
    case 'turtle':
      air(0, 340, .085, .93, .22, v === 2 ? 1580 : 160)
      bubbles(v === 2 ? .14 : .34, [5,7,3][v], .023)
      break
  }
}
