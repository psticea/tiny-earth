import * as THREE from 'three'

const { smoothstep } = THREE.MathUtils
const paint = hex => new THREE.Color(hex)
const clay = options => new THREE.MeshStandardMaterial({ roughness: .84, ...options })

function add(parent, geometry, material, casts = true) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.castShadow = casts
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function sunlight(scene) {
  scene.background = paint(0x108acb)
  const sun = new THREE.DirectionalLight(0xffefcf, 2.55)
  sun.position.set(-6, 9, 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 23 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = .012
  sun.shadow.bias = -.00018
  sun.shadow.radius = 3
  const rim = new THREE.DirectionalLight(0xc1f5ff, .66)
  rim.position.set(4, 4, -7)
  scene.add(sun, rim, new THREE.HemisphereLight(0xf2faff, 0xffcbac, 1.48))
}

// Press soft contact shadows into the clay, smaller than a shadow-map penumbra.
function rootShadows(trees) {
  const width = 512
  const pixels = new Uint8Array(width * width * 4).fill(255)
  for (const { x, z, size } of trees) {
    const u = (7 + x) * width / 14 - .5
    const v = (7 - z) * width / 14 - .5
    const r = size * .64 * width / 14
    for (let j = Math.ceil(v - r); j <= v + r; j++) {
      for (let i = Math.ceil(u - r); i <= u + r; i++) {
        const falloff = Math.max(0, 1 - ((i - u) ** 2 + (j - v) ** 2) / (r * r))
        const k = 4 * (j * width + i)
        pixels.fill(Math.min(pixels[k], 255 - 144 * falloff ** 2), k, k + 3)
      }
    }
  }
  const map = new THREE.DataTexture(pixels, width, width)
  map.magFilter = map.minFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

function islands(scene, g) {
  // Soften the sampled ridges without averaging land out across the coastline.
  const height = ({ x, z, y, d }) => {
    const cross = g.at(x - .1, z).y + g.at(x + .1, z).y +
      g.at(x, z - .1).y + g.at(x, z + .1).y
    const corners = g.at(x - .1, z - .1).y + g.at(x + .1, z - .1).y +
      g.at(x - .1, z + .1).y + g.at(x + .1, z + .1).y
    const softened = (4 * y + 2 * cross + corners) / 16
    return y + (softened - y) * smoothstep(d, 0, .16) + .055 * (1 - Math.exp(-18 * Math.max(0, d)))
  }
  const lime = paint(0xbadc55), grass = paint(0x70c747), honey = paint(0xf6b743)
  const stone = paint(0xffe5bb), sand = paint(0xffda85)
  const color = ({ x, z, y, h, d, slope, green, forest }) => {
    if (d <= 0) return sand
    const exposure = h + 130 * slope - 105 * forest
    const basin = (g.at(x - .24, z).y + g.at(x + .24, z).y +
      g.at(x, z - .24).y + g.at(x, z + .24).y) / 4 - y
    return lime.clone().lerp(grass, green)
      .lerp(honey, smoothstep(exposure, 165, 590))
      .lerp(stone, smoothstep(exposure, 700, 1150))
      .lerp(sand, 1 - smoothstep(d, .016, .12))
      .multiplyScalar(1 - .24 * smoothstep(basin, 0, .16))
  }
  add(scene, g.land({ height, color }), clay({ vertexColors: true, map: rootShadows(g.trees) }))
  // Small pressed limestone shapes break up the highest, otherwise smooth, crest.
  const pebble = new THREE.SphereGeometry(1, 12, 8)
  const chalk = clay({ color: 0xffefcf })
  for (const [x, z, size] of [[1.32, 3.79, .14], [1.49, 3.88, .21], [1.69, 3.98, .155],
    [1.84, 4.08, .115], [2.08, 4.20, .175], [2.23, 4.28, .115]]) {
    const rock = add(scene, pebble, chalk)
    rock.scale.set(size, size * .76, size * .68)
    rock.rotation.y = -.58
    rock.position.set(x, height(g.at(x, z)) - .036, z)
  }
  return height
}

function groves(scene, g, height) {
  const random = g.random(371)
  const dummy = new THREE.Object3D()
  const profile = [[0, 0], [.17, .018], [.26, .081], [.29, .18], [.285, .29],
    [.22, .54], [.11, .86], [.064, .96], [.032, .99], [0, 1]]
  const fir = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 12)
  const olive = new THREE.SphereGeometry(1, 12, 8)
  const bark = new THREE.CylinderGeometry(.062, .105, 1, 7, 1, true)
  const material = clay({})

  function batch(geometry, trees, place) {
    if (!trees.length) return
    const mesh = new THREE.InstancedMesh(geometry, material, trees.length)
    mesh.castShadow = mesh.receiveShadow = true
    trees.forEach((tree, i) => {
      const { x, z, size } = tree
      dummy.position.set(x, height(tree), z)
      dummy.rotation.set(0, random() * Math.PI * 2, 0)
      const tint = place(size)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      mesh.setColorAt(i, tint)
    })
    scene.add(mesh)
  }
  batch(bark, g.trees, s => {
    dummy.position.y += .08 * s
    dummy.scale.set(s, .55 * s, s)
    return paint(0x844b30)
  })
  batch(fir, g.trees.filter(t => t.kind === 'fir'), s => {
    dummy.position.y += .095 * s
    dummy.rotation.z = .14 * (random() - .5)
    dummy.scale.set(s, .91 * s, s * .94)
    return paint(0x006756).lerp(paint(0x099864), random())
  })
  batch(olive, g.trees.filter(t => t.kind === 'olive'), s => {
    dummy.position.y += .6 * s
    dummy.scale.set(.49 * s, .42 * s, .42 * s)
    return paint(0x367c31).lerp(paint(0x81ac33), random())
  })
}

function sea(scene, g) {
  const deep = paint(0x1077c3), blue = paint(0x119ed8)
  const turquoise = paint(0x21dace), surf = paint(0xaff7dd)
  const water = g.sea(({ x, z, d }) => {
    const shelf = .86 + .12 * Math.sin(1.6 * x - z) + .08 * Math.cos(2 * z)
    return deep.clone().lerp(blue, smoothstep(d, -3.6, -.48))
      .lerp(turquoise, smoothstep(d, -shelf, -.065))
      .lerp(surf, smoothstep(d, -.15, -.01))
  })
  add(scene, water, clay({ vertexColors: true, roughness: .37 }), false)

  const points = []
  function glint(x, z, length, width) {
    const edge = (t, side) => [
      x + length * (t - .5), .007,
      z + length * (.08 * Math.sin(Math.PI * t) - .07 * t) + side * width * Math.sin(Math.PI * t)
    ]
    for (let i = 0; i < 14; i++) {
      const a = i / 14, b = (i + 1) / 14
      points.push(...edge(a, -1), ...edge(a, 1), ...edge(b, 1),
        ...edge(b, 1), ...edge(b, -1), ...edge(a, -1))
    }
  }
  for (const [x, z, length] of [[-3.4, -4, .72], [3.97, -4.12, .57], [-2.5, -2.35, .39],
    [4.81, -.68, .83], [-5.24, -1.3, .45], [5.32, 2.21, .47], [-1.14, 5.73, .66]]) {
    glint(x, z, length, .024)
    glint(x - .14, z + .13, length * .45, .014)
  }
  glint(g.boat.x - .26, g.boat.z, .32, .019)
  glint(g.boat.x, g.boat.z + .093, .44, .018)
  const flashes = new THREE.BufferGeometry()
  flashes.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  add(scene, flashes, new THREE.MeshBasicMaterial({ color: 0xbefbff }), false)
}

function sailboat(scene, { x, z }) {
  const boat = new THREE.Group()
  boat.position.set(x, 0, z)
  boat.rotation.y = -.23
  scene.add(boat)
  const red = clay({ color: 0xf43b1c, roughness: .54 })
  const milk = clay({ color: 0xfff9e7 })
  const ball = new THREE.SphereGeometry(1, 20, 12)
  const hull = add(boat, ball, red)
  hull.position.y = .031
  hull.scale.set(.2, .063, .087)
  const deck = add(boat, ball, milk)
  deck.position.y = .077
  deck.scale.set(.168, .021, .068)
  add(boat, new THREE.CylinderGeometry(.007, .011, .295, 8), red).position.y = .227
  for (const side of [-1, 1]) {
    const sail = new THREE.Shape()
    sail.moveTo(side * .025, .121)
    sail.lineTo(side * .025, side < 0 ? .354 : .29)
    sail.quadraticCurveTo(side * .086, .21, side * .156, .126)
    sail.quadraticCurveTo(side * .09, .106, side * .025, .121)
    const canvas = new THREE.ExtrudeGeometry(sail, {
      depth: .009, bevelSegments: 3, bevelSize: .006, bevelThickness: .006
    })
    add(boat, canvas, milk)
  }
}

export default function build(scene, g) {
  sunlight(scene)
  sea(scene, g)
  const height = islands(scene, g)
  groves(scene, g, height)
  sailboat(scene, g.boat)
}
