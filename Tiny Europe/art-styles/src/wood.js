import * as THREE from 'three'

const { sin, cos, exp, floor } = Math
const { lerp, smoothstep } = THREE.MathUtils
const lip = .205

function add(scene, geometry, material, casts = true) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.castShadow = casts
  mesh.receiveShadow = true
  scene.add(mesh)
  return mesh
}

// Slice across a bowed log. The shallow cuts open out into nested arches,
// the steep ones pack the same growth rings together along the slope.
function veneer(random) {
  const w = 512, h = 1024
  const pixels = new Uint8Array(w * h * 4)
  for (let i = 0; i < w; i++) {
    const x = 16 * (i / w - .5)
    const bow = .33 * sin(1.15 * x) + .17 * sin(2.06 * x + .3) + .04 * sin(4 * x)
    const cut = 1.2 + .58 * cos(.88 * x) + .23 * sin(1.57 * x)
    for (let j = 0; j < h; j++) {
      const t = 20 * (j / h - .5) + bow
      const r = Math.sqrt(t * t + cut * cut)
      const ring = r * 5.8 + .27 * sin(r * 4 + x * .31) + .16 * sin(12 * r + x * .9)
      const latewood = Math.pow(.5 + .5 * cos(2 * Math.PI * ring), 6)
      const fibers = sin(68 * t + 2 * sin(8 * t + .55 * x))
      const shade = .92 + .085 * sin(11 * r + .47 * x) + .038 * fibers
        - latewood * (.32 + .14 * sin(r * 9)) - .037 * random()
      const k = (j * w + i) * 4
      pixels[k] = 255 * Math.min(1, shade + .036)
      pixels[k + 1] = 255 * Math.min(1, shade)
      pixels[k + 2] = 255 * Math.min(1, shade * .96)
      pixels[k + 3] = 255
    }
  }
  const map = new THREE.DataTexture(pixels, w, h)
  map.generateMipmaps = true
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

function stain(p) {
  const honey = new THREE.Color(0xf9c264).lerp(new THREE.Color(0xda813a), smoothstep(p.h, 230, 610))
  const green = new THREE.Color(0xb4d757).lerp(new THREE.Color(0x50ad60), .8 * p.forest + .2 * p.green)
  const slate = new THREE.Color(0x756fa2).lerp(new THREE.Color(0xabc6e4), smoothstep(p.h, 635, 1060))
  slate.lerp(new THREE.Color(0xf6e4cf), smoothstep(p.h, 1100, 1420))
  honey.lerp(green, smoothstep(p.green, .25, .53))
  honey.lerp(slate, smoothstep(p.h + 64 * p.slope, 555, 690))
  return honey.lerp(new THREE.Color(0xffd88b), 1 - smoothstep(p.d, .105, .16))
}

function carve(scene, g, map) {
  // Keep the coastline on the survey grid, but cut the interior on a much
  // coarser, oblique triangular lattice. Trees use this same interpolant.
  const samples = new Map()
  function sample(i, j) {
    const key = i + 100 * j
    if (!samples.has(key)) {
      const x = .33 * (i + .5 * j), z = .29 * j
      samples.set(key, g.at(.96 * x - .28 * z, .28 * x + .96 * z).y)
    }
    return samples.get(key)
  }
  function height(p) {
    const v = (.96 * p.z - .28 * p.x) / .29
    const u = (.96 * p.x + .28 * p.z) / .33 - .5 * v
    const i = floor(u), j = floor(v), a = u - i, b = v - j
    const east = sample(i + 1, j), south = sample(i, j + 1)
    const facet = a + b < 1
      ? sample(i, j) * (1 - a - b) + east * a + south * b
      : sample(i + 1, j + 1) * (a + b - 1) + east * (1 - b) + south * (1 - a)
    const relief = lerp(facet, p.y, .19 + .81 * (1 - smoothstep(p.d, .12, .32)))
    return lip - .008 + smoothstep(p.d, .072, .16) * (.017 + .97 * relief)
  }

  const blank = g.layer(-.035, lip, 0)
  const pos = blank.attributes.position
  const uv = [], colors = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    uv.push(.5 + x / 16, .42 + .19 * y + .003 * sin(3 * z + 2 * x))
    const c = new THREE.Color(0x8f401e).lerp(new THREE.Color(0xffad52), Math.max(0, y / lip))
    colors.push(c.r, c.g, c.b)
  }
  blank.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  blank.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  add(scene, blank, [
    new THREE.MeshStandardMaterial({ color: 0xffdb91, map, roughness: .44 }),
    new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: .52 })
  ])

  const relief = g.land({ height, color: p => p.d > 0 ? stain(p) : new THREE.Color() })
  const { position, uv: grain } = relief.attributes
  // The raised blank supplies the walls instead of the shared submerged apron.
  const indices = relief.index.array, faces = []
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2]
    if (position.getY(a) > 0 && position.getY(b) > 0 && position.getY(c) > 0) faces.push(a, b, c)
  }
  relief.setIndex(faces)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    grain.setXY(i, .5 + x / 16, .48 + (z + .23 * x + .82 * y) / 20)
  }
  add(scene, relief, new THREE.MeshStandardMaterial({
    vertexColors: true, map, flatShading: true, roughness: .56
  }))
  return height
}

function lacquer(scene, g) {
  const deep = new THREE.Color(0x103975), blue = new THREE.Color(0x147cc2)
  const shallows = new THREE.Color(0x28c1ce), groove = new THREE.Color(0x123866)
  const sea = g.sea(({ x, z, d }) => {
    const t = z + .21 * x + .23 * sin(x * .8)
    const sheen = exp(-.12 * (t + 2.3) ** 2)
    const depth = smoothstep(-d, .17, 3.4)
    const c = deep.clone().lerp(blue, .84 - .63 * depth + .15 * sheen)
    c.lerp(shallows, 1 - smoothstep(-d, .19, .71))
    c.lerp(groove, 1 - smoothstep(-d, .016, .155))
    return c.multiplyScalar(.98 + .09 * sheen + .024 * sin(t * 20 + sin(9 * t + .6 * x)))
  })
  add(scene, sea, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), false)

  const strip = [], indices = []
  for (const loop of g.contours(-.175)) {
    const offset = strip.length / 3, n = loop.length
    loop.forEach((p, i) => {
      const tangent = loop[(i + 1) % n].clone().sub(loop[(i + n - 1) % n]).normalize()
      const w = .019 + .004 * sin(4 * p.x + 3 * p.z)
      strip.push(p.x - tangent.z * w, .006, p.z + tangent.x * w,
        p.x + tangent.z * w, .006, p.z - tangent.x * w)
      const a = offset + 2 * i, b = offset + 2 * ((i + 1) % n)
      indices.push(a, b, a + 1, a + 1, b, b + 1)
    })
  }
  const surf = new THREE.BufferGeometry()
  surf.setAttribute('position', new THREE.Float32BufferAttribute(strip, 3))
  surf.setIndex(indices)
  add(scene, surf, new THREE.MeshBasicMaterial({ color: 0xbefff1, side: THREE.DoubleSide }), false)
}

function turnTrees(scene, g, height) {
  const random = g.random(47)
  const profiles = {
    fir: [[0, .17], [.28, .2], [.29, .25], [.155, .52], [.214, .49], [.21, .54], [.032, .97], [0, 1]],
    olive: [[0, .23], [.32, .27], [.46, .45], [.48, .66], [.36, .87], [.16, .97], [0, 1]]
  }
  const pose = new THREE.Object3D()
  function plant(trees, geometry, color) {
    const group = new THREE.InstancedMesh(geometry,
      new THREE.MeshStandardMaterial({ flatShading: true, roughness: .47 }), trees.length)
    trees.forEach((p, i) => {
      pose.position.set(p.x, height(p) - .012, p.z)
      pose.rotation.y = random() * Math.PI
      pose.scale.setScalar(p.size)
      pose.updateMatrix()
      group.setMatrixAt(i, pose.matrix)
      group.setColorAt(i, color())
    })
    group.castShadow = group.receiveShadow = true
    scene.add(group)
  }
  const trunk = new THREE.CylinderGeometry(.072, .092, .59, 7).translate(0, .07, 0)
  plant(g.trees, trunk, () => new THREE.Color(0x9d4f26))
  for (const [kind, profile] of Object.entries(profiles)) {
    const crown = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 9)
    const dark = new THREE.Color(kind === 'fir' ? 0x06453c : 0x396c33)
    const light = new THREE.Color(kind === 'fir' ? 0x148161 : 0x7d9c31)
    plant(g.trees.filter(p => p.kind === kind), crown, () => dark.clone().lerp(light, random()))
  }
}

function whittleBoat(scene, { x, z }) {
  const positions = [], colors = []
  function face(p, q, r, tint) {
    const c = new THREE.Color(tint)
    positions.push(...p, ...q, ...r)
    for (let i = 0; i < 3; i++) colors.push(c.r, c.g, c.b)
  }
  const deck = [[-.18, .09, -.055], [.04, .085, -.084], [.205, .128, 0],
    [.04, .085, .084], [-.18, .09, .055]]
  const keel = deck.map(([u, , v]) => [.75 * u, -.018, .53 * v])
  deck.forEach((p, i) => {
    const j = (i + 1) % deck.length
    face(p, deck[j], [0, .085, 0], 0xffb954)
    face(p, keel[i], deck[j], 0xff4825)
    face(keel[i], keel[j], deck[j], 0xcc2b14)
  })
  const peak = [0, .432, 0], clew = [-.16, .14, .01], fold = [-.068, .132, .053]
  face(peak, clew, fold, 0xfff2ce)
  face(peak, fold, [0, .122, 0], 0xffffff)
  face([.022, .359, 0], [.028, .129, 0], [.167, .148, .016], 0xffffef)
  face([0, .47, 0], [-.11, .455, 0], [0, .422, 0], 0xff4726)
  const boat = new THREE.BufferGeometry()
  boat.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  boat.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  boat.computeVertexNormals()
  const hull = add(scene, boat, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }))
  hull.position.set(x, 0, z)
  hull.rotation.y = .32
  add(scene, new THREE.CylinderGeometry(.007, .009, .39, 6),
    new THREE.MeshStandardMaterial({ color: 0x96451a })).position.set(x, .276, z)
}

export default function build(scene, g) {
  scene.background = new THREE.Color(0x103975)
  const sun = new THREE.DirectionalLight(0xffefd1, 2.42)
  sun.position.set(-6, 9, -3)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -9, right: 9, bottom: -9, top: 9, near: 1, far: 25 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = .014
  sun.shadow.bias = -.0002
  sun.shadow.radius = 2
  const fill = new THREE.DirectionalLight(0xffe3bd, .79)
  fill.position.set(3, 2, 6)
  scene.add(sun, fill, new THREE.HemisphereLight(0xeaf5ff, 0xeeb590, 1.28))
  lacquer(scene, g)
  const height = carve(scene, g, veneer(g.random(931)))
  turnTrees(scene, g, height)
  whittleBoat(scene, g.boat)
}
