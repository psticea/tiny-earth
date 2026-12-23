// Optional regeneration of the small embedded height grid, not used by the viewer.
import { readFile, writeFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { createRequire } from 'node:module'

const sharp = createRequire(import.meta.url)('sharp')
const dem = 'https://s3.amazonaws.com/elevation-tiles-prod/skadi/N38/N38E020.hgt.gz'
const esa = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N36E018_Map.tif'
async function download(source) {
  const response = await fetch(source)
  if (!response.ok) throw new Error(`${source}: ${response.status}`)
  return response.arrayBuffer()
}
const tile = gunzipSync(process.argv[2] ? await readFile(process.argv[2]) : await download(dem))
if (tile.length !== 3601 * 3601 * 2) throw new Error('Expected one arc-second HGT')
const cover = await sharp(process.argv[3] ?? await download(esa), { limitInputPixels: 36000 ** 2 })
  .extract({ left: 27000, top: 5400, width: 8000, height: 6300 }).raw().toBuffer()
const side = 281
const grid = new Uint8Array(side * side)
const canopy = new Uint8Array(grid.length)
for (let j = 0; j < side; j++) {
  const row = Math.round((39 - 38.28 + (j - 140) * .2 / 111.1) * 3600)
  for (let i = 0; i < side; i++) {
    const col = Math.round((.585 + (i - 140) * .2 / 87.5) * 3600)
    let count = 0, sum = 0
    for (let n = -3; n <= 3; n++) {
      for (let m = -4; m <= 4; m++) {
        const h = tile.readInt16BE(2 * ((row + n) * 3601 + col + m))
        if (h > 0) { count++; sum += h }
      }
    }
    // WorldCover's blue (0,100,200) is permanent water, dark green (0,100,0) is tree cover.
    const x = Math.round((2.585 + (i - 140) * .2 / 87.5) * 12000) - 27000
    const y = Math.round((.72 + (j - 140) * .2 / 111.1) * 12000) - 5400
    let land = 0, trees = 0
    for (let n = -11; n < 11; n++) {
      for (let m = -14; m < 14; m++) {
        const k = ((y + n) * 8000 + x + m) * 3
        if (cover[k + 2] !== 200) land++
        if (cover[k + 1] === 100 && cover[k + 2] === 0) trees++
      }
    }
    if (land > 308) {
      grid[j * side + i] = Math.max(1, Math.round(sum / Math.max(1, count) / 7))
      canopy[j * side + i] = Math.round(trees / land * 15)
    }
  }
}

// Isolate the two islands and their immediate inshore islets, without moving them.
const visited = new Uint8Array(grid.length)
for (let start = 0; start < grid.length; start++) {
  if (!grid[start] || visited[start]) continue
  const part = [start]
  visited[start] = 1
  for (const k of part) {
    for (const v of [k - 1, k + 1, k - side, k + side]) {
      if (!grid[v] || visited[v] || Math.abs(v % side - k % side) > 1) continue
      part.push(v)
      visited[v] = 1
    }
  }
  const keep = part.length > 16 && !part.some(k => k < side || k % side === 0 ||
    k % side === side - 1 || k >= grid.length - side || (k < 45 * side && k % side > 226))
  if (!keep) for (const v of part) grid[v] = 0
  else console.log(`${part.length} cells, ${(part.length * .04).toFixed(1)} km²`)
}
const bytes = []
for (const [i, v] of grid.entries()) {
  bytes.push(v)
  if (v) bytes.push(canopy[i])
}
await writeFile(new URL('./src/islands.bin', import.meta.url), new Uint8Array(bytes))
