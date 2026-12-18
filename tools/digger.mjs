import { CylinderGeometry, ExtrudeGeometry, PlaneGeometry, Shape, TorusGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { blend, cord, exportModel, joint, oval, part, sewn } from './models.mjs'

const {sin,cos,PI}=Math
const honey='#df984d', maple='#ffcf80', cream='#fff0c8', cherry='#d83922', orange='#ff8616'
const walnut='#69371d', rubber='#272638', sea='#168b8a', ink='#193847', gold='#ffb420'

function block(parent,color,x,y,z,w,h,d,r) {
  const shape=new RoundedBoxGeometry(w,h,d,2,r)
  const normals=shape.attributes.normal
  return part(parent,shape,i=>{
    const up=normals.getY(i)
    return blend(color,up<0 ? walnut : cream,Math.abs(up)*(1-Math.abs(up))*.53)
  },x,y,z)
}

function peg(parent,color,x,y,z,r,depth) {
  return part(parent,new CylinderGeometry(r,r,depth,24).rotateZ(PI/2),color,x,y,z)
}

// Soft growth rings wrap around a knot and fade into the rounded edges.
function board(parent,x,y,z,w,h,d,paint=honey,r=.016) {
  block(parent,paint,x,y,z,w,h,d,r)
  const width=w-2*r, depth=d-2*r
  const face=new PlaneGeometry(width,depth,20,36).rotateX(-PI/2)
  const pos=face.attributes.position
  part(parent,face,i=>{
    const u=pos.getX(i), v=pos.getZ(i)
    const knot=Math.hypot((u+w*.18)*.45,v-d*.06)
    const line=v+.005*sin(u*42+v*35)+.002*sin(u*70)-.014*Math.exp(-knot*71)
    const grain=.12*sin(line*350)+.18*cos(line*521)+.26*cos(knot*510)*Math.exp(-knot*64)
    const fade=Math.min(1-2*Math.abs(u)/width,1-2*Math.abs(v)/depth)
    const tint=paint===honey ? 1 : .28
    return blend(paint,grain>0 ? maple : walnut,tint*Math.abs(grain)*Math.min(1,fade*5))
  },x,y+h/2+.0006,z)
}

function wheel(body,side,z,id) {
  const hub=joint(body,`Wheel${id}`,side*.178,.12,z)
  // Staggered tractor grooves run across both shoulders of each tyre.
  const rows=[[-.055,0],[-.055,.087],[-.052,.103],[-.044,.116],[-.036,.12],[0,.12],
    [.036,.12],[.044,.116],[.052,.103],[.055,.087],[.055,0]]
  const lug=a=>[1,1,.86,0,0,.86][Math.round(a*72/(2*PI))%6]
  sewn(hub,rows,72,([x,r],a)=>{
    const radius=r-(r>.10 ? .012*(1-lug(a)) : 0)
    const angle=a+Math.abs(x)*2.8
    return [x,radius*cos(angle),radius*sin(angle)]
  },([,r],a)=>blend(rubber,'#736059',r>.10 ? .31*lug(a) : .12))
  peg(hub,walnut,side*.052,0,0,.085,.014)
  peg(hub,maple,side*.06,0,0,.079,.009)
  peg(hub,gold,side*.065,0,0,.065,.007)
  peg(hub,ink,side*.068,0,0,.039,.008)
  part(hub,new CylinderGeometry(.025,.025,.014,6).rotateZ(PI/2),cream,side*.0727,0,0)
  for (let i=0;i<5;i++) {
    const a=i*2*PI/5
    peg(hub,walnut,side*.069,.052*cos(a),.052*sin(a),.007,.003)
  }
  const ring=joint(hub,`Float${id}`)
  const tube=new TorusGeometry(.096,.044,12,48).rotateY(PI/2).scale(1.94,1,1)
  const p=tube.attributes.position
  part(ring,tube,i=>{
    const a=Math.atan2(p.getY(i),p.getZ(i))
    return cos(a*4)>.72 ? cream : blend(sea,'#60d9be',.36+.23*sin(a*4))
  },0,0,0)
  ring.scale.setScalar(.6)
}

function panel(parent,path,x,width,color) {
  const shape=new Shape()
  for (const [i,[z,y]] of path.entries()) {
    if (!i) shape.moveTo(-z,y)
    else shape.lineTo(-z,y)
  }
  shape.closePath()
  const geo=new ExtrudeGeometry(shape,{depth:width,bevelSize:.004,bevelThickness:.004,bevelSegments:3})
  part(parent,geo.rotateY(PI/2),color,x,0,0)
}

function scoop(body) {
  const arms=joint(body,'Boom',0,.288,-.014)
  const cup=joint(arms,'Scoop',0,-.142,.267)
  for (const s of [-1,1]) {
    // Crank the arms over the front tyres, with pins outside the bucket.
    panel(arms,[[0,.023],[.15,.058],[.187,.045],[.285,-.13],[.25,-.154],
      [.157,-.011],[0,-.023]],s*.218-.016,.032,cherry)
    // A turned wood dowel at each elbow picks out the lifting arms from behind.
    peg(arms,walnut,s*.218,.023,.16,.027,.042)
    peg(arms,maple,s*.218,.023,.16,.018,.048)
    peg(arms,orange,s*.18,0,0,.039,.113)
    peg(arms,ink,s*.237,0,0,.028,.009)
    peg(arms,maple,s*.243,0,0,.016,.005)
  }
  panel(cup,[[-.025,.073],[-.025,-.025],[-.018,-.055],[.001,-.078],[.033,-.09],
    [.146,-.09],[.146,-.073],[.036,-.073],[.012,-.064],[0,-.049],[-.006,-.023],[-.006,.073]],
    -.19,.38,'#ed7719')
  for (const s of [-1,1]) {
    panel(cup,[[-.024,.072],[.02,.072],[.136,-.05],[.145,-.088],[.03,-.088],[0,-.075],[-.024,-.04]],
      s*.188-.009,.018,honey)
    for (let i=0;i<5;i++) {
      const line=[]
      for (let j=0;j<8;j++) {
        const z=.004+j*(.008+.0023*i)
        line.push([s*.201,.021-.019*i+.004*sin(z*55+i)-z*.11,z])
      }
      cord(cup,i%2 ? '#bf7436' : '#f1b563',.0012,line)
    }
    peg(cup,cherry,s*.218,0,0,.027,.043)
    peg(cup,maple,s*.24,0,0,.015,.006)
  }
  block(cup,ink,0,-.079,.14,.397,.026,.03,.008)
  for (let i=-2;i<=2;i++) {
    block(cup,maple,i*.081,-.079,.158,.053,.027,.06,.008)
  }
  block(cup,honey,0,.071,-.017,.391,.019,.028,.008)
}

function canopy(body) {
  block(body,maple,0,.447,-.052,.273,.032,.244,.015)
  board(body,0,.472,-.052,.296,.046,.264,cherry,.022)
  const gear=new Shape()
  for (let i=0;i<8;i++) {
    for (const [offset,r] of [[-.25,.072],[-.2,.096],[.2,.096],[.25,.072]]) {
      const a=(i+offset)*PI/4
      if (!i && offset===-.25) gear.moveTo(r*sin(a),r*cos(a))
      else gear.lineTo(r*sin(a),r*cos(a))
    }
  }
  gear.closePath()
  const badge=new ExtrudeGeometry(gear,{depth:.002,bevelSize:.001,bevelThickness:.0005,bevelSegments:1})
  part(body,badge.rotateX(-PI/2),cream,0,.495,-.052)
  part(body,new CylinderGeometry(.047,.047,.002,32),ink,0,.498,-.052)
  part(body,new CylinderGeometry(.026,.026,.002,6),gold,0,.499,-.052)
  for (const s of [-1,1]) {
    block(body,ink,s*.138,.416,.047,.058,.05,.046,.014)
    block(body,cream,s*.138,.416,.07,.043,.031,.01,.005)
  }
}

function counterweight(body) {
  board(body,0,.277,-.181,.292,.048,.187)
  block(body,ink,0,.211,-.274,.299,.102,.065,.026)
  // Broad diagonal safety bands wrap over the lip so they read from above.
  block(body,gold,0,.276,-.271,.28,.056,.052,.005)
  for (const s of [-1,1]) {
    for (const offset of [.037,.095]) {
      block(body,ink,s*offset,.304,-.271,.027,.003,.044,.001).rotation.y=s*.58
      block(body,ink,s*(offset-.013),.275,-.297,.029,.049,.003,.001)
    }
    block(body,cherry,s*.105,.211,-.305,.05,.05,.016,.008)
    block(body,'#ff9952',s*.105,.22,-.313,.036,.011,.0015,.0007)
  }
  for (const y of [.192,.213,.234]) block(body,honey,0,y,-.306,.12,.008,.006,.003)
}

function digger() {
  const body=joint(null,'Digger')
  block(body,walnut,0,.141,-.04,.303,.104,.477,.04)
  block(body,orange,0,.214,-.045,.307,.112,.488,.037)
  counterweight(body)
  for (const s of [-1,1]) {
    oval(body,ink,s*.095,.235,.197,.032,.032,.012)
    oval(body,cream,s*.095,.235,.205,.024,.024,.01)
    for (const front of [-1,1]) {
      const post=block(body,orange,s*.102,.359,-.052+front*.107,.042,.206,.043,.013)
      post.rotation.x=-front*.16
    }
    wheel(body,s,-.17,`${s}Rear`)
    wheel(body,s,.115,`${s}Front`)
  }
  block(body,ink,0,.279,-.055,.152,.033,.157,.012)
  block(body,sea,0,.322,-.119,.139,.095,.034,.016).rotation.x=-.13
  block(body,walnut,0,.302,.04,.021,.074,.022,.007).rotation.x=-.36
  part(body,new TorusGeometry(.039,.008,8,24).rotateX(-1.1),ink,0,.338,.027)
  block(body,ink,0,.338,.027,.077,.011,.011,.004)
  canopy(body)
  board(body,0,.271,.123,.235,.038,.113)
  scoop(body)
  return body
}

await exportModel('digger',digger)
