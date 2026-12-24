import { TorusGeometry } from 'three'
import { blend, cord, exportModel, joint, oval, part, sewn, soft, walkingParts } from './models.mjs'

const { sin, cos, PI }=Math
const sides=[-1,1], tau=2*PI
const linen='#dec3a8', seam='#b58c71', thread='#54372a'
const red='#ed725b', cream='#fff3d7', sage='#628976', piping='#98ae88', mustard='#c88332'

function feltEar(head,s) {
  // The pivot and the gathered edge both sit inside the skull, even in a tilt.
  const ear=joint(head,`Ear${s}`,s*.073,.155,-.059)
  ear.rotation.y=s*.085
  const rows=[
    [0,-.012,linen],[.16,-.012,linen],[.32,-.012,linen],[.48,-.012,linen],[.65,-.011,linen],[.82,-.01,linen],
    [.96,-.007,'#d9b79e'],[1,-.002,linen],[1,.001,'#bf9982'],
    [.99,.005,linen],[.92,.009,'#e3c2ab'],[.82,.01,'#debaa5'],
    [.65,.01,'#dbb6a2'],[.48,.01,'#d9b49f'],[.32,.01,'#d9b49f'],[.16,.01,'#d9b49f'],[0,.01,'#d9b49f'],
  ]
  // Gather the cloth in depth, keeping the outline continuous across the fold.
  function fold(u,v) {
    return Math.exp(-(((u+.64)/.32)**2+((v-.23*u-.16)/.15)**2))
  }
  sewn(ear,rows,56,([r,z],a)=>{
    const u=s*r*sin(a), v=-r*cos(a)
    const bend=.006*v*v-.004*u*v+.003*sin(3*u+v)
    return [s*(.071+.077*u+.007*v-.005*u*v),.027+.083*v-.006*u+.002*sin(5*u),
      z+bend-.01*fold(u,v)]
  },([r,,c],a)=>{
    const u=s*r*sin(a), v=-r*cos(a)
    return blend(c,'#8e614d',.5*fold(u,v)+.31*Math.max(0,-u)**2)
  })
}

function face(head) {
  const profile=[
    [-.126,.09,0,0],[-.119,.09,.045,.06],[-.102,.09,.079,.101],
    [-.074,.09,.104,.123],[-.034,.092,.117,.136],[.011,.092,.12,.139],
    [.057,.086,.117,.133],[.099,.074,.107,.117],[.139,.06,.093,.096],
    [.173,.048,.076,.073],[.202,.042,.059,.055],[.221,.042,.044,.042],
    [.235,.044,.031,.03],[.243,.046,.016,.017],[.246,.047,0,0],
  ]
  sewn(head,profile,48,([z,y,w,h],a)=>[w*sin(a),y-h*cos(a),z],([z],a)=>{
    const cheek=Math.exp(-(((z-.114)/.047)**2+((cos(a)-.24)/.34)**2))
    return blend(blend('#dbc2ab','#b18d76',.13+.12*cos(a)), '#e18e72',.47*cheek)
  })
  const ridge=profile.slice(1,-1).map(([z,y,,h])=>[0,y+h,z])
  cord(head,'#c9a789',.0014,ridge,28)
  for(let i=1;i<ridge.length;i++) {
    const [,y,z]=ridge[i-1], [,v,w]=ridge[i]
    for (const t of [.23,.72]) {
      const stitch=oval(head,seam,0,y+(v-y)*t,z+(w-z)*t,.0023,.0019,.0048,6)
      stitch.rotation.x=-Math.atan2(v-y,w-z)
    }
  }
  sewn(head,[[.223,.012],[.23,.02],[.242,.022],[.253,.018],[.258,0]],20,
    ([z,r],a)=>[r*sin(a)*(1-.15*cos(a)),.055-r*.96*cos(a),z],
    (_,a)=>blend('#493125','#876044',.4-.23*cos(a)+.14*cos(6*a)))
  for(const s of sides) {
    feltEar(head,s)
    const eye=joint(head,`Stitch${s}`,s*.111,.105,.073)
    eye.rotation.y=s*1.25
    oval(eye,'#513428',0,0,0,.0077,.0102,.0045,12)
    oval(eye,'#a27b5d',-.002,.003,.0035,.0018,.0025,.001,6)
    cord(head,thread,.0025,[[0,-.003,.217],[s*.015,-.002,.215],[s*.029,.001,.211],
      [s*.041,.008,.207]],8)
    oval(head,thread,s*.041,.008,.207,.0025,.0025,.0025,6)
  }
}

function knit(parent,start,end,bands,radius,depth) {
  const rows=[]
  for(let i=0;i<bands;i++) {
    for(const f of [.018,.14,.5,.86,.982]) {
      const t=(i+f)/bands
      rows.push([start+t*(end-start),radius(t),i%2 ? cream : red])
    }
  }
  sewn(parent,rows,48,([y,r],a)=>[r*sin(a),y+.002*sin(3*a+y*5),depth*r*cos(a)],
    ([,,c],a)=>blend(c,thread,.04+.028*cos(24*a)+.025*sin(a*6)))
}

function skirt(body) {
  // The floral print shares the pleated surface rather than floating in front of it.
  function cloth(t,a,offset=0) {
    const folds=.008*sin(9*a+.46*t)+.004*sin(15*a-.7*t)
    const radius=.195-.074*t*t+folds*(1+.46*t)+offset
    return [radius*sin(a),.016+.18*t+.004*sin(5*a)*(1-t),radius*.84*cos(a)]
  }
  const sections=Array.from({length:15},(_,i)=>i/14)
  sewn(body,sections,108,(t,a)=>cloth(t,a),(t,a)=>blend('#ffeccc','#ae795b',.07+.18*t**5+.066*cos(9*a+t)))
  for(const t of [0,.046,.985]) {
    const line=Array.from({length:109},(_,i)=>cloth(t,i*tau/108,.0006))
    cord(body,t===0 ? '#efd3ac' : '#cfaa83',.0018,line,108)
  }
  function print(a,t,tilt,w,h,c) {
    const spot=(u,v)=>cloth(t+v*cos(tilt)-u*sin(tilt),a+(u*cos(tilt)+v*sin(tilt))*(1+.4*t*t),.0017)
    sewn(body,[0,.52,1],10,(k,b)=>{
      const [x,y,z]=spot((1-k)*w*cos(b),(1-k)*h*sin(b))
      return [x+.0006*k*sin(a),y,z+.0006*k*cos(a)]
    },c)
  }
  for(let i=0;i<15;i++) for(let j=0;j<2;j++) {
    const a=tau*(i+.39*j)/15, t=.26+j*.44+.052*sin(7*i+j)
    const direction=.76*cos(5*i+2*j)
    print(a,t,direction,.012,.186,'#799962')
    for(const s of sides) {
      const v=.049*s
      print(a+.062*s+v*sin(direction),t+v,direction+.94*s,.036,.1,
        (i+j)%2 ? '#5f976f' : '#87ad78')
    }
    print(a+.139,t-.061,-.37,.036,.09,'#83ae74')
    print(a+.193,t-.119,.97,.027,.078,'#679d74')
    const x=a+.129*sin(direction), y=t+.135
    const color=(i+2*j)%3 ? '#e77958' : '#e7a33a'
    print(x,y,0,.049,.055,color)
    print(a+.179,t+.067+.046*cos(i),0,.04,.044,i%2 ? '#e9ab3e' : '#eb8568')
  }
}

function mirror(body) {
  const frame=joint(body,'Mirror',0,.34,.22)
  // Folded into her paw when not in use, including in the standalone viewer.
  frame.scale.setScalar(.001)
  const brass='#ca8029', gold='#ffcf67'
  cord(frame,brass,.011,[[0,-.036,0],[0,.015,0],[0,.094,0]],5)
  oval(frame,gold,0,-.036,0,.014,.017,.014,10)
  oval(frame,gold,0,.073,0,.018,.014,.016,10)
  part(frame,new TorusGeometry(.081,.012,8,36),brass,0,.185,0).scale.y=1.3
  oval(frame,'#9ecfda',0,.185,0,.078,.102,.009,26)
  for(const s of sides) {
    part(frame,new TorusGeometry(.076,.004,6,36),gold,0,.185,s*.009).scale.y=1.3
    for(const y of [.2,.224]) {
      oval(frame,'#f2ffff',0,y,.009*s,.053,.005,.002,12).rotation.z=.68
    }
  }
}

function satchel(body) {
  const bag=joint(body,'Pack',0,.283,-.124)
  const straps=joint(body,'Straps')
  function pouch(y,z,w,h,d,light,dark) {
    const rows=Array.from({length:17},(_,i)=>PI*(i/16-.5))
    sewn(bag,rows,40,(v,a)=>[w*soft(sin(a)*cos(v),.31),y+h*soft(sin(v),.31),z+d*soft(cos(a)*cos(v),.34)],
      (v,a)=>blend(dark,light,.63+.24*sin(v)-.12*cos(a)))
  }
  pouch(.034,0,.119,.114,.054,sage,'#355648')
  pouch(.079,-.03,.124,.073,.041,'#8caa92','#416e5f')
  cord(bag,piping,.004,[[-.122,.043,-.056],[-.114,.021,-.063],[-.082,.012,-.07],[0,.007,-.072],
    [.082,.012,-.07],[.114,.021,-.063],[.122,.043,-.056]],22)
  cord(bag,'#536c51',.009,[[-.044,.138,0],[-.029,.17,0],[.029,.17,0],[.044,.138,0]],12)
  for(let i=-7;i<=7;i++) {
    const x=i*.014
    oval(bag,'#ffe1a7',x,.019+.7*x*x,-.073,.0042,.0015,.0016,6)
  }
  for(const s of sides) {
    const strap=[[s*.102,.226,-.135],[s*.123,.248,-.075],[s*.122,.312,.042],
      [s*.105,.396,.054],[s*.089,.424,-.001],[s*.091,.418,-.097],[s*.092,.39,-.141]]
    cord(straps,'#975122',.0115,strap,24)
    cord(straps,'#eda746',.0065,strap.map(([x,y,z])=>[x+s*.006,y+.003,z+.006]),24)
    cord(bag,mustard,.009,[[s*.071,.142,-.047],[s*.071,.087,-.073],[s*.071,.012,-.075],[s*.071,-.036,-.053]],12)
    oval(bag,'#985b28',s*.071,.011,-.078,.016,.019,.006)
    oval(bag,'#ffcd74',s*.071,.012,-.084,.01,.01,.004,8)
  }
}

await exportModel('stripes',()=>{
  const root=joint(null,'Stripes')
  const body=joint(root,'Body',0,.22,0)
  face(joint(body,'Head',0,.452,.014))
  skirt(body)
  knit(body,.179,.45,9,t=>.14-.032*sin(t*PI)-.048*t**9,.85)
  oval(body,cream,0,.436,0,.102,.026,.086,20)
  satchel(body)
  mirror(body)
  for(const s of sides) {
    const arm=joint(body,`Arm${s}`,s*.114,.345,0)
    arm.rotation.z=s*.62
    sewn(arm,[[-.274,0],[-.271,.016],[-.258,.029],[-.241,.034],[-.194,.035],
      [-.108,.034],[-.054,.037],[.007,.031],[.024,0]],20,([y,r],a)=>[r*sin(a),y,r*cos(a)],
      (_,a)=>blend(linen,seam,.15+.095*sin(a*2)))
    knit(arm,-.069,.033,3,t=>.048-.005*t,.97)
    oval(arm,red,0,.023,0,.044,.022,.043,16)
  }
  walkingParts(root,linen)
  const tail=root.getObjectByName('Tail')
  tail.scale.setScalar(.64)
  tail.rotation.x=-1.05
  return root
})
