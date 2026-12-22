import { Group, MathUtils, Mesh, type Object3D } from 'three'
import { paint } from './discoveries.ts'
import { reprise, type Reaction } from './reprise.ts'

const {sin,cos,PI}=Math
const {smoothstep}=MathUtils

function flight(body:Object3D) {
  const wings=[-1,1].map(s=>{
    const wing=body.getObjectByName(`${body.name}Wing${s}`)
    if(!wing) throw new Error(`Missing wing on ${body.name}`)
    return wing
  })
  const perch=body.position.clone()
  body.traverse(node=>{
    if (node instanceof Mesh) node.raycast=()=>{}
  })
  return {body,perch,flap(angle:number,fold=0) {
    wings[0].rotation.y=-fold
    wings[1].rotation.y=fold
    wings[0].rotation.z=-angle
    wings[1].rotation.z=angle
  }}
}

export function heritageReaction(name:'djenne'|'monument'|'angkor',model:Group):Reaction {
  const sample=reprise(.23,.09)
  function part(id:string) {
    const node=model.getObjectByName(id)
    if (!node) throw new Error(`Missing ${name} detail: ${id}`)
    return node
  }
  if(name==='djenne') {
    const sun=paint(part('Djenne'),name,`
      float rake=sin(67.*stone.y+sin(44.*stone.x))*sin(81.*stone.x+53.*stone.z);
      float sand=sin(328.*stone.y+sin(106.*stone.x))*sin(254.*stone.x+319.*stone.z);
      float wash=1.-smoothstep(.08,.59,abs(stone.x+.31*stone.y+1.18-2.85*phase));
      float warmth=1.-smoothstep(.08,.53,stone.y);
      diffuseColor.rgb*=1.+(.069*rake+.061*sand)*(1.+.8*wash*power);
      totalEmissiveRadiance+=vec3(1.,.49,.12)*power*(.92*wash*(.81+.19*rake)*(1.-pattern.x-pattern.y)+
        pattern.y*warmth*.45);`)
    const glow=paint(part('Doorways'),'evening',`
      float lit=smoothstep(-.26,.12,phase-.56*abs(stone.x));
      totalEmissiveRadiance+=vec3(1.,.42,.068)*(1.89*lit*power+.23*night);`)
    const swallows=[0,1,2].map(i=>flight(part(`Swallow${i}`)))
    return (age,time,tap,reduced,_look,night)=>{
      const {power,second,third,phase,clock}=sample(age,tap)
      sun(power,reduced?.52:phase,night,second,third)
      glow(power*third,reduced?1:phase,night)
      for(const [i,{body,perch,flap}] of swallows.entries()) {
        const t=phase*PI*2-i*.54
        const rise=second*power*(reduced?.29:1)
        body.position.copy(perch)
        body.position.x+=rise*.29*sin(t)
        body.position.z+=rise*.147*cos(t)
        body.position.y+=rise*(.476-.089*cos(t))
        body.rotation.y=.29*sin(time*2+i)+rise*sin(t+1)
        flap(-.25+rise*(reduced?.97:.68+.83*sin(clock*24+i)),1.2*(1-rise))
      }
    }
  }
  if(name==='monument') {
    const light=paint(part('Monument'),name,`
      float edge=stone.y-.25*stone.x;
      float gold=1.-smoothstep(.04,.42,abs(edge-1.27+phase*1.59));
      float red=smoothstep(-.26,.12,edge-1.23+phase*1.58);
      totalEmissiveRadiance+=power*(gold*vec3(.96,.39,.075)+red*vec3(.46,.041,.077));`)
    const dust=part('Whirl'), eagle=flight(part('Eagle'))
    dust.traverse(node=>{ if(node instanceof Mesh) node.raycast=()=>{} })
    return (age,_time,tap,reduced,_,night)=>{
      const {power,second,third,phase,clock}=sample(age,tap)
      const wind=power*(1-second-third), fly=second*power
      dust.visible=wind>.001
      dust.scale.setScalar(wind)
      dust.rotation.y=reduced?0:clock*9
      dust.position.x=reduced?0:.95*(phase-.5)
      light(power*third,reduced?.52:phase,night)
      const a=reduced?.72:phase*PI*2
      eagle.body.visible=fly>.001
      eagle.body.scale.setScalar(fly)
      eagle.body.position.set(.712*sin(a),1.25+.109*cos(a),.44*cos(a))
      eagle.body.rotation.set(0,a+PI/2,.31,'YXZ')
      eagle.flap(.14+(reduced?0:.19*sin(8*clock)))
    }
  }
  const pool=paint(part('Pool'),'reflection',`
    float ripple=sin(112.*stone.z+phase*28.+sin(17.*stone.x+phase*11.));
    float bands=smoothstep(.36,.99,ripple)*(.65+.34*sin(32.*stone.x+phase*7.));
    totalEmissiveRadiance+=vec3(.68,.97,1.)*power*bands;`)
  const flowers=[0,1,2].map(i=>part(`Lotus${i}`))
  const garden=[0,1,2].map(i=>flight(part(`Butterfly${i}`)))
  return (age,time,tap,reduced,_,night)=>{
    const {power,second,third,phase,clock}=sample(age,tap)
    const bloom=power*(1-second-third)
    pool(.042+second*power*1.72,reduced?.35:phase+.041*sin(time),night)
    for(const [i,{body,perch,flap}] of garden.entries()) {
      const open=bloom*smoothstep(phase,.13*i,.27+.13*i)
      const r=.4+1.18*open
      flowers[i].scale.set(r,1.52-.62*open,r)
      const lift=power*third
      body.visible=lift>.001
      body.scale.setScalar(lift)
      body.position.copy(perch)
      body.position.y+=reduced?.27:phase*(.81+.1*i)
      if(!reduced) body.position.x+=.173*sin(clock*5+i*3)
      body.rotation.x=.41
      flap(reduced?.47:.71+.65*sin(23*clock+i))
    }
  }
}
