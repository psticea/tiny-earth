import { Group, MathUtils, Vector3 } from 'three'
import { reprise, type Reaction } from './reprise.ts'

const {sin,cos,PI}=Math
const {smoothstep}=MathUtils
const sides=[-1,1]

export function branchReaction(name:'puffin'|'capybara'|'orangutan',model:Group):Reaction {
  function part(id:string) {
    const node=model.getObjectByName(id)
    if (!node) throw new Error(`Missing ${name} joint: ${id}`)
    return node
  }
  const pair=(id:string)=>sides.map(s=>part(id+s))
  const eyes=pair('Eye')
  const sample=reprise(.27,.06)
  function bind():Reaction {
    if(name==='puffin') {
      const body=part('Plumage'), head=part('PuffinHead'), fish=part('Catch')
      const wings=pair('Wing')
      return (age,time,tap,reduced,attention)=>{
        const {clock,power,second,third,phase}=sample(age,tap)
        const flap=power*(1-second-third)
        const dip=second*power*(1-smoothstep(phase,.18,.52))
        const catchFish=power*second*smoothstep(phase,.19,.37)
        const tilt=power*third, motion=reduced?.22:1
        const beat=reduced ? 0 : sin(clock*31)
        body.rotation.x=motion*(.026*sin(time*2.7)-.21*flap+.99*dip-.13*catchFish)
        body.position.y=.36+motion*(.007*sin(time*2.2)+.052*flap-.067*dip)
        head.rotation.set(motion*(.04*cos(time*2.1)+.39*dip-.19*catchFish-.15*tilt),
          attention*(.46+.44*tilt)+.064*sin(time*1.5),motion*tilt*(.56-.91*smoothstep(phase,.57,.81)),'YXZ')
        for(const [i,wing] of wings.entries()) {
          const open=(flap*(1.18+.55*beat)+.58*dip)*(reduced?.49:1)
          wing.rotation.set(-open*.99,0,sides[i]*open,'ZXY')
        }
        fish.visible=catchFish>.001
        fish.scale.setScalar(catchFish)
        fish.rotation.z=.113*sin(clock*12)*motion
      }
    }
    if(name==='capybara') {
      const back=part('Back'), head=part('CapyHead'), jaw=part('Jaw')
      const bird=part('Perch'), wings=pair('Flutter'), grass=part('Grass'), ears=pair('Ear')
      return (age,time,tap,reduced,attention)=>{
        const {power,second,third,clock,phase}=sample(age,tap)
        const motion=reduced?.23:1
        const flight=power*(1-second-third)*motion
        const chew=second*power, bite=chew*(.5-.5*cos(11*clock))*motion
        const nap=third*power
        back.scale.y=1+motion*.018*sin(time*2.37)
        head.rotation.set(.016*sin(time*1.4)+motion*(-.18*flight+.24*nap+.07*chew)+.059*bite,
          .39*attention*(1-nap-.83*chew)+.08*bite,.156*nap*motion,'YXZ')
        jaw.rotation.x=.247*bite
        jaw.position.x=.018*chew*sin(11*clock)*motion
        grass.visible=chew>.001
        grass.scale.setScalar(chew*(1-.56*phase))
        grass.rotation.z=.45*bite
        bird.position.set(-.267*flight*sin(phase*2*PI),.329+flight*(.431+.119*sin(PI*phase)), -.255+.27*flight)
        bird.rotation.y=-.57+.21*sin(3*time)+flight*1.76
        for(const [i,s] of sides.entries()) {
          wings[i].rotation.z=s*flight*(reduced?1.39:1.39+.96*sin(clock*27))
          ears[i].rotation.z=s*motion*(.49*nap-.23*flight-.073*sin(time*2.8+i))
          eyes[i].scale.y*=1-.975*smoothstep(nap,.1,.91)
        }
      }
    }
    const torso=part('Swing'), head=part('ApeHead'), leaf=part('Parasol')
    const arms=pair('Arm'), hands=pair('Hand'), legs=pair('Leg')
    const up=new Vector3(0,1,0), reach=new Vector3()
    return (age,time,tap,reduced,attention)=>{
      const {power,clock,second,third,phase}=sample(age,tap)
      const motion=reduced?.21:1
      const swing=(1-second-third)*power*motion
      const shelter=second*power, pick=third*power
      const arc=sin(phase*PI*2)*swing
      const sway=.02*sin(time*1.72)*motion
      torso.position.set(.174*arc-.047*pick+sway,.405+.078*arc*arc+.027*shelter,.049+.075*swing)
      torso.rotation.z=.34*arc-.105*pick+sway
      head.rotation.set(.047*sin(time*1.41)-.183*shelter-.143*pick,
        attention*.47*(1-pick)-.64*pick-.257*arc,-.245*arc+.148*shelter,'YXZ')
      // Work from both endpoints: the gripping fingers stay on the bough
      // while the shoulder follows the swinging torso.
      for(const [i,s] of sides.entries()) {
        const hand=hands[i], arm=arms[i]
        const transfer=smoothstep(s*arc,0,.82)
        hand.position.set(s*(.246+.112*transfer),i?.854:.824,0)
        hand.position.y+=transfer*(i?.057:.051)-.079*sin(PI*transfer)
        hand.position.z+=.108*transfer
        if(i===0) {
          hand.position.x-=.115*pick
          hand.position.y-=.228*pick+.121*shelter
          hand.position.z+=.192*shelter+.212*pick
          leaf.visible=shelter>.001
          leaf.position.copy(hand.position)
          leaf.scale.setScalar(shelter)
          leaf.rotation.z=motion*.079*sin(clock*5)
        }
        arm.position.set(.131*s,.078,0).applyQuaternion(torso.quaternion).add(torso.position)
        reach.subVectors(hand.position,arm.position)
        arm.scale.y=reach.length()/.36
        arm.quaternion.setFromUnitVectors(up,reach.normalize())
        legs[i].rotation.x=.55*s*arc+.19*swing-.046*motion*sin(time*2.3+i)
      }
    }
  }
  const react=bind()
  return (age,time,tap,reduced,attention,night)=>{
    const t=reduced?0:time, blink=smoothstep(t%5.1,3.1,3.19)-smoothstep(t%5.1,3.23,3.36)
    for(const eye of eyes) eye.scale.y=1-.94*blink
    react(age,t,tap,reduced,attention,night)
  }
}
