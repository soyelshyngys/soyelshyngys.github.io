// Browsers cache each module independently. Keep their revisions in the HTML
// import map so editing one file doesn't rewrite every module that imports it.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { reading, meta } from './reading.mjs'

const site = 'https://soyelshyngys.github.io/'
const root = new URL('../docs/', import.meta.url)
const checkOnly = process.argv.includes('--check')

function digest(content) {
  return createHash('sha256').update(content).digest('hex').slice(0, 12)
}

function refresh(path, render) {
  const file = new URL(path, root)
  const before = readFileSync(file, 'utf8')
  const after = render(before)
  if (before !== after) {
    if (checkOnly) throw new Error(`${path} is stale. Run npm run refresh.`)
    writeFileSync(file, after)
  }
  return digest(after)
}

// HTML links, stylesheets and model files bypass module resolution.
function versionAssets(source) {
  const assets =
    /(['"])(\.\/(?:[\w-]+\.css|assets\/[\w-]+\.(?:bin|png|svg|webp)))(?:\?v=[\da-f]+)?\1/g
  return source.replace(assets, (_, quote, path) => {
    const revision = digest(readFileSync(new URL(path, root)))
    return `${quote}${path}?v=${revision}${quote}`
  })
}

function section(html, name, content) {
  const start = `<!-- ${name} -->`
  const end = `<!-- end ${name} -->`
  const region = new RegExp(`^( *)${start}.*?${end}`, 'ms')
  if (!region.test(html)) throw new Error(`Missing ${name} markers in index.html`)
  return html.replace(region, (_, indent) =>
    [start, ...content.split('\n'), end].map((line) => indent + line).join('\n'),
  )
}

const imports = {}
for (const file of readdirSync(root).sort()) {
  if (!file.endsWith('.js')) continue
  const path = './' + file
  imports[path] = path + '?v=' + refresh(path, versionAssets)
}

const revision = refresh('index.html', (html) => {
  const map = JSON.stringify({ imports }, null, 2)
  html = section(html, 'modules', `<script type="importmap">\n${map}\n</script>`)
  html = section(html, 'profile', meta(site))
  html = section(html, 'reading', reading)
  html = html.replace(/src="\.\/main\.js(?:\?v=[a-f0-9]+)?"/, `src="${imports['./main.js']}"`)
  return versionAssets(html)
})
console.log('Room asset revision', revision)
