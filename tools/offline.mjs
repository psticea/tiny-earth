import { createHash } from 'node:crypto'
import { readFile, readdir, unlink, writeFile } from 'node:fs/promises'
import { join, sep } from 'node:path'
import { zlibSync } from 'fflate'

// Keep the source GLBs editable. Pack each model separately so the offline
// release fits the size budget without making the opening wait for distant sites.
for (const name of await readdir('dist')) {
  if (!name.endsWith('.glb')) continue
  const path=join('dist',name)
  await writeFile(`${path}.zlib`,zlibSync(await readFile(path),{level:9}))
  await unlink(path)
}

// A complete release gets a new cache; a partially downloaded update never
// replaces an installed copy, even when only a GLB changed.
const files = (await readdir('dist',{recursive:true,withFileTypes:true}))
  .filter(file=>file.isFile() && file.name!=='sw.js')
  .map(file=>join(file.parentPath,file.name).split(sep).slice(1).join('/')).sort()
const worker = await readFile('tools/worker.js','utf8')
const hash = createHash('sha256').update(worker)
for (const path of files) hash.update(path).update(await readFile(join('dist',path)))
await writeFile('dist/sw.js',`const version = '${hash.digest('hex').slice(0,16)}'
const files = ${JSON.stringify(files)}
${worker}`)
