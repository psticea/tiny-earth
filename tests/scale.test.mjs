import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, Quaternion, Vector3 } from 'three'
import sharp from 'sharp'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { animals, earth, landmarks } from '../src/world.ts'
import { normal } from '../src/travel.ts'

test('all exported encounters are grounded and sized relative to the standing mouse', async () => {
  for (const asset of ['mouse',...landmarks.map(s=>s.name),...animals.map(s=>s.name)]) {
    const bytes = await readFile(`public/${earth.assets[asset]}`)
    const { scene } = await new GLTFLoader().parseAsync(
      bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength), '')
    const bounds = new Box3().setFromObject(scene,true)
    assert.ok(Math.abs(bounds.min.y) < 1e-5, `${asset} must stand on the ground`)
    const height = animals.find(s=>s.name===asset)?.height ?? 1
    assert.ok(Math.abs(bounds.max.y*height - height) < 1e-5, `${asset} must be ${height} units tall`)
    const obstacle = landmarks.find(s=>s.name===asset)
    if (obstacle) {
      let radius = 0
      const vertex = new Vector3()
      const scale = new Vector3(obstacle.width??1,1,obstacle.depth??1)
      scene.traverse(mesh => {
        if (!mesh.isMesh) return
        const position = mesh.geometry.attributes.position
        for (let i=0;i<position.count;i++) {
          vertex.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld).multiply(scale)
          radius = Math.max(radius, Math.hypot(vertex.x,vertex.z))
        }
      })
      assert.ok(radius + .18 <= obstacle.clearance, `${asset} extends beyond its collision boundary`)
    }
  }
})

test('the four tower foundations stay on land at the Paris anchor', async () => {
  const {data,info} = await sharp(`public/${earth.assets.surface}`).raw().toBuffer({resolveWithObject:true})
  const {lat,lon,rotation} = earth.tower
  const up = new Vector3(0,1,0)
  const pose = new Quaternion().setFromUnitVectors(up,normal(lat,lon))
    .multiply(new Quaternion().setFromAxisAngle(up,rotation*Math.PI/180))
  const bytes = await readFile(`public/${earth.assets.tower}`)
  const {scene} = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  const size = new Box3().setFromObject(scene,true).max
  for (const x of [-size.x,size.x]) for (const z of [-size.z,size.z]) {
    const foot = new Vector3(x,earth.radius,z).applyQuaternion(pose).normalize()
    const col = Math.floor((.5+Math.atan2(foot.x,foot.z)/(2*Math.PI))*info.width)
    const row = Math.floor(Math.acos(foot.y)/Math.PI*info.height)
    assert.ok(data[(row*info.width+col)*info.channels] > 128, `foundation at ${x},${z} over water`)
  }
})
