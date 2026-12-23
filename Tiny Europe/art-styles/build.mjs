import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { readFile, writeFile } from 'node:fs/promises'

const require = createRequire(import.meta.url)
const three = resolve(dirname(require.resolve('three')), '..')
const result = await require('esbuild').build({
  entryPoints: ['src/viewer.js'],
  nodePaths: [dirname(three)],
  loader: { '.bin': 'binary' },
  bundle: true,
  minify: true,
  legalComments: 'inline',
  write: false
})
const html = await readFile('src/viewer.html', 'utf8')
const license = await readFile(resolve(three, 'LICENSE'), 'utf8')
const script = result.outputFiles[0].text.replaceAll(/<\/script/gi, '<\\/script')
await writeFile('index.html', html.replace('<!-- bundle -->', () =>
  `<!--\n${license}\n-->\n<script>${script}</script>`))
