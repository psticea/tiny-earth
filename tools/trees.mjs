import { blend, cord, exportModel, joint, oval, sewn, sprig } from './models.mjs'

const { sin, cos, PI } = Math
const trunk = '#845030'
const angles = Array.from({length:10},(_,i) => i * PI/9)

function conifer() {
  const root = joint(null,'Spruce')
  sewn(root,[[0,.08],[.04,.062],[.19,.048],[.56,.029],[.88,.012]],14,
    ([y,r],a)=>[r*sin(a)+.012*sin(9*y),y,r*cos(a)],
    ([y],a)=>blend('#583530','#bc7743',.37+.23*cos(5*a+3*y)))
  const tiers = [
    [.18,.251,.43,9,'#32806b'], [.325,.225,.42,8,'#41946e'],
    [.48,.177,.39,7,'#58a774'], [.635,.133,.365,5,'#8bbb69'],
  ]
  tiers.forEach(([y,w,h,count,green],i) => {
    const profile = [[0,0],[.05,.7],[.1,.96],[.18,1],[.3,.91],[.52,.63],[.86,.26],[.97,.14],[1,0]]
    sewn(root,profile,count*4,([t,r],a) => {
      const branch=cos(count*a+i*2)
      const span=w*r*(.87+.09*branch+.055*sin(3*a))
      return [span*sin(a)+.026*t*t,y+t*h-r*(.026*branch+.032*sin(2*a+i)),span*cos(a)]
    },([t],a)=>blend('#113a3c',green,.14+.59*sin(t*PI)+.12*cos(count*a+i*2)))
    // Vary the fall of each bough and turn the new growth back toward the light.
    for(let j=0;j<count;j++) {
      const a=(j*2*PI-i*2)/count, reach=w*(1.24+.13*cos(3*a+i))
      const drop=h*(.59+.085*sin(2*a+i)+.05*cos(5*a))
      const fall=t=>h*.54-drop*t*(1.58-.7*t)
      const bough=sewn(root,[[0,0],[.24,.81],[.46,1],[.63,.84],[.79,.56],[.95,.24],[1,0]],8,
        ([t,r],b)=>[w*(.09*t*t*sin(4*a)-.365*r*sin(b)),
          fall(t)+w*r*(.27*cos(b)-.13*sin(b)**2),reach*(.14+.86*t)],
        ([t],b)=>blend('#103941',green,.19+.37*cos(b)+.38*t))
      bough.position.y=y
      bough.rotation.y=a
      if((i+j)%3===0) {
        const tip=[reach*.72*sin(a),y+fall(.67)+w*.14,reach*.72*cos(a)]
        sprig(root,tip,a,w*.36,w*.089,w*.195,green,i<2?'#65ab7a':'#aace73')
      }
    }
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
    const r = outer ? .265 : .136
    const x = sin(a)*r, z = cos(a)*r, y = outer ? .602+.079*cos(4*a) : .816+.044*sin(a)
    cord(root,'#94593d',.028,[[.01,.37,0],[x*.54,.45,z*.54],[x,y,z]],6)
    sewn(root,angles,20,(t,b) => {
      const width = (outer ? .23 : .28)*sin(t)*(1+.066*cos(5*b+i))
      return [x+width*sin(b),y-.145*cos(t)+.028*sin(3*b+a)*sin(t),z+width*cos(b)]
    },(t,b)=>blend('#0b4e49',outer ? '#48ae6d' : '#94ce4b',.47-.45*cos(t)+.1*sin(3*b+a)))
    sprig(root,[1.55*x,y+.086,1.55*z],a,.174,.061,.185,'#247755','#badc53')
    if (outer) {
      const fruit=[x*1.59,y-.076,z*1.59]
      for (let j=-1;j<=1;j++) oval(root,j ? '#ed8641':'#ffbf4b',fruit[0]+.042*j*cos(a),
        fruit[1]-.039*(1-Math.abs(j)),fruit[2]-.042*j*sin(a),.03,.042,.03,8)
      if (i%2===0) cord(root,'#387346',.012,[[x,y,z],[x*1.35,y-.19,z*1.35],
        [x*1.09,y-.258,z*1.09],[x*.48,y-.193,z*.48],[.01,.47,0]],10)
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
    const rows = Array.from({length:21},(_,j)=>j/20)
    const leaf = sewn(crown,rows,8,(t,b) => {
      const width = .095*Math.sin(PI*t)**.72*(1+.36*cos(20*PI*t))
      return [-width*sin(b),.61*t-bend*t*t+.01*cos(b)-.056*Math.abs(sin(b))*sin(PI*t),reach*t+width*.42*Math.abs(sin(b))]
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
      sprig(root,[x,.13,z],s*1.45,.37,.094,-.092,'#498039','#aed856')
    }
    const blossom = joint(root,'Blossom',x,h,z)
    blossom.rotation.set(.42,0,x*.46)
    const petals=x ? 7 : 5
    for (let j=0;j<petals;j++) {
      const a = 2*PI*j/petals
      sewn(blossom,[[0,0],[.28,.71],[.64,1],[.86,.94],[.97,.63],[1,0]],10,
        ([t,r],b)=>[-(x ? .114 : .155)*r*sin(b),.044*r*cos(b)+.118*t*t-.04*t+.043*r*sin(b)**2,.407*t],
        ([t],b)=>blend(x ? '#ffbc46' : '#ca4244',tint,1.45*t+.12*cos(b))).rotation.y=a
    }
    oval(blossom,'#f79c20',0,.065,0,.134,.112,.134,12)
    for(let i=0;i<7;i++) oval(blossom,'#ffdc57',.084*sin(i*.898),.148,.084*cos(i*.898),.027,.029,.027,6)
    for (const child of [...blossom.children]) root.attach(child)
    root.remove(blossom)
  }
  return root
}

for (const [name,create] of Object.entries({conifer,canopy,palm,flowers})) await exportModel(name,create)
