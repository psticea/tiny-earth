import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const [variant = 'original', mode] = process.argv.slice(2)
if (!['original', 'a', 'b'].includes(variant) || (mode && mode !== '--capture')) {
  throw new Error('Usage: node proposals\\vancouver\\study.mjs [original|a|b] [--capture]')
}

// Only the study server injects a material treatment, before the first draw.
// The control uses the normal Vite pipeline, with no plugin at all.
const study = {
  name: 'vancouver-study',
  enforce: 'pre',
  transform(code, id) {
    if (!id.endsWith('/src/main.ts')) return
    const hook = 'await populateAll(opening,3)'
    if (!code.includes(hook)) throw new Error('Tiny Earth opening hook changed')
    return code.replace(hook, `${hook}
      const { apply } = await import('/proposals/vancouver/${variant}.js')
      apply({ ground, world })`)
  },
}
const server = await createServer({
  plugins: variant === 'original' ? [] : [study],
  server: { host: '127.0.0.1', port: 47371 + ['original', 'a', 'b'].indexOf(variant) },
  cacheDir: `node_modules/.vite-vancouver-${variant}`,
  logLevel: 'error',
})
await server.listen()
const base = `${server.resolvedUrls.local[0]}?check=gastown`
const shot = `${base}&bearing=60`

async function capture() {
  const folder = new URL('./images/', import.meta.url)
  await mkdir(folder, { recursive: true })
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
      isMobile: true, hasTouch: true, reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    // Keep animation time at the first playable frame, even on slow software WebGL.
    await page.addInitScript(() => {
      const next = window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame = callback => next(() => callback(1000))
    })
    const views = variant === 'original' ? [['approach', base], ['original', shot]] : [[variant, shot]]
    for (const [name, url] of views) {
      await page.goto(url)
      await page.waitForSelector('main:not([inert]) canvas[data-frame], output:not([hidden])')
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      if (errors.length) throw new Error(errors.join('\n'))
      const frame = await page.locator('canvas').first().evaluate(canvas => JSON.parse(canvas.dataset.frame))
      const clock = frame.targets.find(target => target.name === 'gastown')
      if (!clock || frame.mouse !== 'digger' || frame.lens !== 1 || frame.night || frame.lowPower ||
          (name !== 'approach' && (Math.abs(clock.x - 195) > .01 || Math.abs(clock.y - 331.403) > .01))) {
        throw new Error(`Unexpected framing for ${name}`)
      }
      await page.screenshot({ path: fileURLToPath(new URL(`${name}.png`, folder)) })
      console.log(name, { pose: frame.pose, facing: frame.facing, clock: [clock.x, clock.y] })
    }
  } finally {
    await browser.close()
  }
}

if (mode === '--capture') {
  try { await capture() } finally { await server.close() }
} else {
  console.log(`${variant}: ${shot} (Ctrl+C to stop)`)
}
