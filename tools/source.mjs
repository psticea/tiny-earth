import { readFile, writeFile } from 'node:fs/promises'

export async function source(name, url) {
  const path = `.cache/${name}`
  try {
    return await readFile(path)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url}: ${response.status}`)
  const bytes = Buffer.from(await response.arrayBuffer())
  await writeFile(path, bytes)
  return bytes
}
