import { blend, cord, exportModel, joint, oval, sewn } from './models.mjs'

const { sin, cos, PI } = Math
const trunk = '#845030'
const angles = Array.from({length:10},(_,i) => i * PI/9)

function conifer() {
  const root = joint(null,'Spruce')
  cord(root,trunk,.042,[[0,0,0],[.012,.22,0],[0,.62,0]])
  const tiers = [
    [.16,.245,.45,'#2d725d'], [.34,.208,.404,'#368469'],
    [.52,.158,.36,'#49916b'], [.67,.119,.33,'#72a773'],
  ]
  tiers.forEach(([y,w,h,green],i) => {
    const profile = [[0,0],[.05,.7],[.1,.96],[.18,1],[.3,.91],[.52,.63],[.86,.26],[.97,.14],[1,0]]
    sewn(root,profile,28,([t,r],a) => {
      const branch = Math.cos(7*a+i*2)
      const span = w*r*(1+.09*branch)
      return [span*sin(a),y+t*h-.028*branch*r,span*cos(a)]
    },([t],a) => blend('#143f3e',green,.21+.74*sin(t*PI)+.08*cos(7*a+i*2)))
  })
  return root
}

function canopy() {
  const root = joint(null,'RainTree')
  sewn(root,[[0,.09],[.07,.061],[.41,.04],[.68,.029]],14,
    ([y,r],a) => [r*sin(a)+.035*sin(7*y),y,r*cos(a)],trunk)
  for (let i=0;i<8;i++) {
    const a = i*2.4
    const outer = i<5
    const r = outer ? .25 : .105
    const x = sin(a)*r, z = cos(a)*r, y = outer ? .62+.06*cos(4*a) : .8+.025*sin(a)
    cord(root,'#94593d',.028,[[.01,.37,0],[x*.54,.45,z*.54],[x,y,z]],6)
    sewn(root,angles,20,(t,b) => {
      const width = (outer ? .23 : .28)*sin(t)*(1+.066*cos(5*b+i))
      return [x+width*sin(b),y-.17*cos(t)+.024*sin(3*b+a)*sin(t),z+width*cos(b)]
    },(t,b)=>blend('#104e44',outer ? '#58a749' : '#99c94a',.47-.45*cos(t)+.064*sin(3*b+a)))
    if (outer) {
      for (let j=0;j<3;j++) oval(root,'#f09644',x*1.3+.047*j,y-.145,z*1.3,.029,.035,.029,8)
    }
  }
  return root
}

function palm() {
  const root = joint(null,'CoconutPalm')
  const stem = t => [t*.22-.10*t*t,.825*t,.035*sin(t*PI)]
  for (let i=0;i<10;i++) {
    const r = .056-i*.0023
    sewn(root,[[0,.83],[.13,1],[.88,.94],[1,.8]],12,([v,s],a)=>{
      const [x,y,z] = stem((i+v)/10)
      return [x+r*s*sin(a),y,z+r*s*cos(a)]
    },([v])=>blend('#875135','#c78c4b',v))
  }
  const crown = joint(root,'Crown',...stem(1))
  for(let i=0;i<11;i++) {
    const a = 2.4*i
    const reach = i<6 ? .46 : .36
    const bend = i<6 ? .64 : .46
    const rows = Array.from({length:15},(_,j)=>j/14)
    const leaf = sewn(crown,rows,8,(t,b) => {
      const width = .095*Math.sin(PI*t)**.72*(1+.12*cos(14*PI*t))
      return [-width*sin(b),.61*t-bend*t*t+.016*cos(b)-.035*Math.abs(sin(b))*sin(PI*t),reach*t]
    },(t,b)=>blend('#1e6841',i<6 ? '#74b33f' : '#abd346',.26+.47*t+.23*cos(b)))
    leaf.rotation.y = a
    cord(crown,'#a4c84f',.006,rows.map(t=>[reach*t*sin(a),.61*t-bend*t*t+.016,reach*t*cos(a)]),12)
  }
  for (let i=0;i<4;i++) oval(crown,'#895532',.06*sin(i*1.57),-.016,.06*cos(i*1.57),.047,.056,.047,10)
  return root
}

function flowers() {
  const root = joint(null,'Wildflowers')
  for (const [x,z,h,tint] of [[-.75,.1,.71,'#fff7ce'],[0,-.2,.96,'#ff907e'],[.67,.18,.66,'#fff6df']]) {
    cord(root,'#628044',.035,[[x,0,z],[x*.92,h*.46,z],[x,h,z]],4)
    for (const s of [-1,1]) {
      oval(root,'#81a83d',x+s*.145,.25,z,.102,.26,.075,8).rotation.z=-s*.8
    }
    const blossom = joint(root,'Blossom',x,h,z)
    blossom.rotation.set(.42,0,x*.46)
    for (let j=0;j<5;j++) {
      const a = 2*PI*j/5
      oval(blossom,tint,.194*sin(a),0,.194*cos(a),.138,.08,.205,8).rotation.y=a
    }
    oval(blossom,'#ffbd36',0,.073,0,.149,.119,.149,10)
    for (const child of [...blossom.children]) root.attach(child)
    root.remove(blossom)
  }
  return root
}

for (const [name,create] of Object.entries({conifer,canopy,palm,flowers})) await exportModel(name,create)
