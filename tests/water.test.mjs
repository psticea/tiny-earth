import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Matrix4, Vector3 } from 'three'
import { frame, travel } from '../src/travel.ts'
import { waterTrails } from '../src/water.ts'
import { earth } from '../src/world.ts'

function crossing({digger=false,reduced=false}={}) {
  const world=new Group(), pose=frame(0,-179,0)
  const here={depth:1,swim:1,elevation:0}
  const water=waterTrails(world,{sample:()=>here})
  const [wake,fish,drops]=world.children
  const axle=digger ? new Vector3(.221,.054,-.17) : undefined
  let time=0, step=0
  function tick(dt,heading=Math.PI,move=true) {
    const speed=(1+.3*here.swim)*(digger ? earth.diggerMultiplier : 1)
    const distance=move ? travel(pose,Math.sin(heading),-Math.cos(heading),dt*speed) : 0
    step+=distance*2*Math.PI/.36
    time+=dt
    water.update(pose,heading,distance,dt,time,reduced,here,0,step,axle)
  }
  function positions(mesh) {
    const inverse=pose.clone().invert(), matrix=new Matrix4()
    return Array.from({length:mesh.visible ? mesh.count : 0},(_,i)=>{
      mesh.getMatrixAt(i,matrix)
      return new Vector3().setFromMatrixPosition(matrix).applyQuaternion(inverse)
    })
  }
  tick(0)
  return {wake,fish,drops,water,here,pose,tick,positions}
}

test('paired crests start at the swimmer or rear floats and widen by distance across frame rates',()=>{
  for (const digger of [false,true]) {
    const routes=[20,60].map(fps=>{
      const {tick,positions,wake}=crossing({digger})
      for(let i=0;i<fps;i++) tick(1/fps)
      const points=positions(wake)
      const [left,right]=points.slice(-2)
      assert.ok(left.x>0 && right.x<0)
      assert.ok(points[0].x-left.x>.14 && right.x-points[1].x>.14)
      assert.ok(digger ? left.z>.1 && left.x>.21 : left.z<.05 && left.x<.22)
      return points
    })
    assert.equal(routes[0].length,routes[1].length)
    routes[0].forEach((p,i)=>assert.ok(p.distanceTo(routes[1][i])<.001))
  }
})

test('the old path stays on the globe through a turn, catches up and clears after stopping or jumping',()=>{
  const {tick,positions,wake,fish,water,pose}=crossing()
  for(let i=0;i<12;i++) tick(.05)
  const oldest=positions(wake)[0].applyQuaternion(pose)
  for(let i=1;i<=5;i++) tick(.05,Math.PI-i*Math.PI/10)
  const path=positions(wake)
  assert.ok(path[0].applyQuaternion(pose).distanceTo(oldest)<.16)
  assert.ok(path.at(-1).z<0 && path.at(-2).z>0)
  tick(.18,Math.PI/2,false)
  const spread=positions(wake)
  assert.equal(spread.length,path.length)
  assert.ok(spread.at(-1).x>path.at(-1).x && spread.at(-1).z<path.at(-1).z)
  tick(1.5,0,false)
  assert.equal(wake.visible,false)
  tick(.25)
  assert.ok(wake.visible)
  water.reset()
  pose.copy(frame(30,45,0))
  tick(.1,Math.PI,false)
  assert.ok(!wake.visible && !fish.visible)
})

test('entry throws droplets once, wading stays on the surface and reduced motion keeps only a short trail',()=>{
  for (const reduced of [false,true]) {
    const {tick,wake,fish,drops,here,positions}=crossing({reduced})
    here.swim=here.depth=0
    tick(.1)
    assert.ok(!wake.visible && !drops.visible)
    here.depth=.24
    here.elevation=.095
    tick(.12)
    tick(.12)
    assert.equal(drops.visible,!reduced)
    assert.ok(wake.visible && !fish.visible)
    for(const p of positions(wake)) assert.ok(Math.abs(p.length()-earth.radius-here.elevation)<.012)
    for(let i=0;i<6;i++) tick(.1)
    assert.ok(!drops.visible)
    here.swim=here.depth=1
    for(let i=0;i<10;i++) tick(.1)
    assert.equal(fish.visible,!reduced)
    tick(.9,Math.PI,false)
    assert.equal(wake.visible,!reduced)
  }
})

test('a nearby shoal splits to either side on approach and reforms behind the explorer',()=>{
  for (const digger of [false,true]) {
    const {tick,fish,positions}=crossing({digger})
    for(let i=0;i<6;i++) tick(.05)
    const ahead=positions(fish)
    assert.ok(ahead.length>1 && ahead.every(p=>p.z<0 && Math.abs(p.x)<.25))
    for(let i=0;i<14;i++) tick(.05)
    const split=positions(fish)
    assert.ok(split.some(p=>p.x>.5) && split.some(p=>p.x<-.5))
    for(let i=0;i<8;i++) tick(.05)
    tick(.85,Math.PI,false)
    const behind=positions(fish)
    assert.ok(behind.length===ahead.length && behind.every(p=>p.z>.3 && Math.abs(p.x)<.25))
    tick(1,Math.PI,false)
    assert.equal(fish.visible,false)
  }
})
