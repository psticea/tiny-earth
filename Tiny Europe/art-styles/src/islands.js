import * as THREE from 'three'
import bytes from './islands.bin'

const N = 281, half = 140, step = .05
const field = () => new Float32Array(N * N)
const heights = field(), trees = field(), coast = field()
for (let k = 0, i = 0; k < heights.length; k++) {
  const v = bytes[i++]
  heights[k] = v * 7
  if (v) trees[k] = bytes[i++] / 15
}

// Two chamfer sweeps give sea bands and beaches a width independent of slope.
coast.fill(1000)
for (const sign of [1, -1]) {
  for (let n = 0; n < coast.length; n++) {
    const k = sign > 0 ? n : coast.length - n - 1
    for (const delta of [1, N, N - 1, N + 1]) {
      const i = k - sign * delta
      if (i < 0 || i >= coast.length || Math.abs(k % N - i % N) > 1) continue
      const len = delta === 1 || delta === N ? step : step * Math.SQRT2
      coast[k] = Math.min(coast[k], !!heights[k] !== !!heights[i] ? len / 2 : coast[i] + len)
    }
  }
}
for (let k = 0; k < coast.length; k++) if (!heights[k]) coast[k] *= -1

function soften(values, passes) {
  const tmp = field()
  for (let i = 0; i < passes; i++) {
    for (let k = N; k < values.length - N; k++) {
      tmp[k] = (values[k - 1] + 2 * values[k] + values[k + 1]) / 4
    }
    for (let k = 2 * N; k < values.length - 2 * N; k++) {
      values[k] = (tmp[k - N] + 2 * tmp[k] + tmp[k + N]) / 4
    }
  }
}
soften(heights, 5)
soften(trees, 12)
soften(coast, 1)

const { clamp, lerp, smoothstep } = THREE.MathUtils
function at(x, z) {
  const a = clamp(x / step + half, 0, N - 1.0001)
  const b = clamp(z / step + half, 0, N - 1.0001)
  const i = Math.floor(a), j = Math.floor(b), k = j * N + i
  const sample = f => lerp(lerp(f[k], f[k + 1], a - i), lerp(f[k + N], f[k + N + 1], a - i), b - j)
  const d = sample(coast) - Math.hypot(Math.max(0, Math.abs(x) - 7), Math.max(0, Math.abs(z) - 7))
  if (d <= 0) return { x, z, d, h: 0, y: 0, slope: 0, green: 0, forest: 0 }
  const h = sample(heights)
  const slope = clamp(Math.hypot(heights[k + 1] - heights[k - 1], heights[k + N] - heights[k - N]) / 175, 0, 1)
  const y = (.062 + h * .00134) * (.5 + .5 * smoothstep(d, 0, .1))
  const forest = smoothstep(sample(trees), .25, .94)
  const green = (1 - smoothstep(h, 90, 490)) * (1 - .7 * slope) * (.72 + .28 * forest)
  return { x, z, d, h, y, slope, green, forest }
}
const points = Array.from(heights, (_, k) => at((k % N - half) * step, (Math.floor(k / N) - half) * step))

function meshGrid(water, { stride = 1, height = p => p.y, color = () => new THREE.Color() }) {
  const axis = []
  for (let i = 0; i < N - 1; i += stride) axis.push(i)
  axis.push(N - 1)
  if (water) {
    for (const offset of [10, 24, 50, 90, 160, 280, 560, 1060]) {
      axis.unshift(-offset)
      axis.push(N - 1 + offset)
    }
  }
  const width = axis.length
  const positions = [], colors = [], uv = [], indices = [], wet = []
  for (const j of axis) {
    for (const i of axis) {
      const p = i < 0 || i >= N || j < 0 || j >= N ? at((i - half) * step, (j - half) * step) : points[j * N + i]
      const k = wet.length
      wet.push(p.d <= 0)
      const y = water ? 0 : wet[k] ? Math.max(-.12, p.d * 1.8) : height(p)
      positions.push(p.x, y, p.z)
      const c = color(p)
      colors.push(c.r, c.g, c.b)
      uv.push(.5 + p.x / 14, .5 - p.z / 14)
      if (k < width || !(k % width)) continue
      const nw = k - width - 1, ne = nw + 1, sw = k - 1
      if (water || !wet[nw] || !wet[sw] || !wet[ne]) indices.push(nw, sw, ne)
      if (water || !wet[ne] || !wet[sw] || !wet[k]) indices.push(ne, sw, k)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

// March the regular grid, joining segments by edge ID rather than rounded positions.
function contours(level) {
  const nodes = new Map()
  // Wide offshore sheets may continue beyond the edge of the sampled tile.
  const pad = level < -.65 ? Math.ceil(-level / step) : 0
  const width = N + 2 * pad
  const value = pad ? Array.from({ length: width * width }, (_, k) =>
    at((k % width - half - pad) * step, (Math.floor(k / width) - half - pad) * step).d)
    : level <= 0 ? coast : points.map(p => p.y)
  function edge(a, b) {
    const key = a * 2 + (b - a === 1 ? 0 : 1)
    if (!nodes.has(key)) {
      const t = clamp((level - value[a]) / (value[b] - value[a]), .001, .999)
      const v = new THREE.Vector3((a % width - half - pad + (b === a + 1 ? t : 0)) * step,
        Math.max(0, level), (Math.floor(a / width) - half - pad + (b === a + width ? t : 0)) * step)
      nodes.set(key, { v, links: [] })
    }
    return nodes.get(key)
  }
  for (let k = 0; k < value.length - width; k++) {
    if (k % width === width - 1) continue
    const a = value[k] > level, b = value[k + 1] > level
    const c = value[k + width + 1] > level, d = value[k + width] > level
    if (a === b && b === c && c === d) continue
    const edges = []
    if (a !== b) edges.push(edge(k, k + 1))
    if (b !== c) edges.push(edge(k + 1, k + 1 + width))
    if (c !== d) edges.push(edge(k + width, k + width + 1))
    if (d !== a) edges.push(edge(k, k + width))
    if (edges.length === 4 && a) edges.unshift(edges.pop())
    for (let i = 0; i < edges.length; i += 2) {
      edges[i].links.push(edges[i + 1])
      edges[i + 1].links.push(edges[i])
    }
  }
  const loops = []
  for (const start of nodes.values()) {
    if (start.seen) continue
    const line = []
    let n = start
    while (n && !n.seen) {
      line.push(n.v)
      n.seen = true
      n = n.links.find(link => !link.seen)
    }
    if (line.length < 6 || !line.every(p => Math.abs(p.x) < 7 + pad * step && Math.abs(p.z) < 7 + pad * step)) continue
    const length = line.length
    loops.push(line.map((p, i) => p.clone().multiplyScalar(.5)
      .addScaledVector(line[(i + 1) % length], .25).addScaledVector(line[(i + length - 1) % length], .25)))
  }
  return loops
}

function layer(bottom, top, level) {
  const caps = [], walls = []
  for (const loop of contours(level)) {
    const outline = loop.map(p => new THREE.Vector2(p.x, p.z))
    if (THREE.ShapeUtils.isClockWise(outline)) outline.reverse()
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(outline, [])) {
      const a = outline[i], b = outline[j], c = outline[k]
      caps.push(a.x, top, a.y, c.x, top, c.y, b.x, top, b.y,
        a.x, bottom, a.y, b.x, bottom, b.y, c.x, bottom, c.y)
    }
    outline.forEach((a, i) => {
      const b = outline[(i + 1) % outline.length]
      walls.push(a.x, bottom, a.y, a.x, top, a.y, b.x, top, b.y,
        a.x, bottom, a.y, b.x, top, b.y, b.x, bottom, b.y)
    })
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(caps.concat(walls), 3))
  geo.addGroup(0, caps.length / 3, 0)
  geo.addGroup(caps.length / 3, walls.length / 3, 1)
  geo.computeVertexNormals()
  return geo
}

function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

const rng = random(1324), groves = []
function plant(p) {
  if (p.d < .16 || p.forest < .55 || p.slope > .8 || p.h > 1250) return
  const kind = p.h > 470 || p.z < -1.8 || p.x > 2 ? 'fir' : 'olive'
  const size = kind === 'fir' ? .18 + rng() * .2 : .11 + rng() * .11
  if (groves.some(t => Math.hypot(t.x - p.x, t.z - p.z) < .33 * (size + t.size))) return
  groves.push({ ...p, size, kind })
}
for (let i = 0; i < 2600; i++) plant(at(rng() * 12 - 6, rng() * 13 - 6.5))
// The high fir woods are easy to lose at overview scale. Group symbols on the
// surveyed tree cover instead of scattering individual symbols across the ridge.
for (let i = 0; i < 650; i++) {
  const p = at(.55 + rng() * 2.35, 3.05 + rng() * 1.85)
  if (p.h < 840 || p.h > 1470 || p.forest < .56) continue
  if (groves.some(t => Math.hypot(t.x - p.x, t.z - p.z) < .188)) continue
  groves.push({ ...p, size: .23 + rng() * .135, kind: 'fir' })
}
export const geography = {
  at, random, contours, layer, trees: groves, boat: { x: -3.35, z: 4.62 },
  land: options => meshGrid(false, options ?? {}),
  sea: color => meshGrid(true, { color })
}
