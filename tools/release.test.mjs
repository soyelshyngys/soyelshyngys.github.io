import { test } from 'node:test'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { projects, measures } from '../docs/projects.js'
import { history, cv } from '../docs/journal.js'
import { person } from '../docs/profile.js'

const dist = new URL('../docs/', import.meta.url)
const html = readFileSync(new URL('index.html', dist), 'utf8')
const reader = html
  .split('<!-- reading -->')[1]
  .split('<!-- end reading -->')[0]
  .replaceAll('&amp;', '&')

test('The initial HTML contains all five results, work history, profiles and CV without JavaScript', () => {
  assert.equal(reader.match(/class="study"/g).length, projects.length)
  assert.equal(reader.match(/class="role"/g).length, history.length)
  for (const p of projects) {
    assert.ok(reader.includes(p.name) && reader.includes(p.url))
    assert.ok(reader.includes(measures(p)), p.name)
  }
  for (const e of history) assert.ok(reader.includes(e.title || e.label))
  for (const [, url] of person.profiles) assert.ok(reader.includes(url))
  assert.ok(reader.includes('href="' + cv.url + '" download="' + cv.file + '"'))
  const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), (m) => m[1])
  assert.equal(new Set(ids).size, ids.length)
})

test('Social previews and structured profile point to the same deployed site', () => {
  const meta = (key) =>
    html.match(new RegExp('(?:name|property)="' + key + '" content="([^"]+)"'))[1]
  const url = new URL(html.match(/rel="canonical" href="([^"]+)"/)[1])
  assert.equal(url.protocol, 'https:')
  assert.equal(url.href, meta('og:url'))
  const page = JSON.parse(html.match(/type="application\/ld\+json">([^<]+)</)[1])
  assert.equal(page.url, url.href)
  assert.equal(page.mainEntity.name, person.name)
  assert.deepEqual(
    page.mainEntity.sameAs,
    person.profiles.map(([, url]) => url),
  )
  const image = new URL(meta('og:image'))
  assert.equal(image.origin, url.origin)
  assert.equal(image.href, meta('twitter:image'))
  const bytes = readFileSync(new URL('.' + image.pathname, dist))
  assert.equal(bytes.readUInt32BE(16), Number(meta('og:image:width')))
  assert.equal(bytes.readUInt32BE(20), Number(meta('og:image:height')))
  assert.ok(bytes.length < 450000)
})

test('All local references resolve and runtime files contain no development paths', () => {
  for (const name of readdirSync(dist, { recursive: true })) {
    if (!/\.(js|css|html)$/.test(name) || name.startsWith('lib/')) continue
    const file = new URL(name, dist)
    const body = readFileSync(file, 'utf8')
    assert.doesNotMatch(
      body,
      /\/Users\/|\/private\/tmp\/|https?:\/\/(?:localhost|127\.0\.0\.1)/i,
      name,
    )
    for (const [, ref] of body.matchAll(/['"](\.\/[\w./-]+\.\w+)(?:\?v=[a-f0-9]+)?['"]/g)) {
      const target = new URL(ref, file)
      assert.ok(target.href.startsWith(dist.href) && statSync(target).isFile(), name + ' → ' + ref)
    }
  }
  for (const [, url] of html.matchAll(/\bhref="([^"]+)"/g)) {
    assert.match(url, /^(?:https:\/\/|\.\/|#)/)
  }
})

test('Every room module has exactly one cache revision in the page', () => {
  const map = JSON.parse(html.match(/<script type="importmap">([^<]+)<\/script>/)[1])
  const files = readdirSync(dist)
    .filter((name) => name.endsWith('.js'))
    .map((name) => './' + name)
    .sort()
  assert.deepEqual(Object.keys(map.imports), files)
  assert.ok(html.indexOf('type="importmap"') < html.indexOf('type="module"'))
  assert.ok(html.includes('src="' + map.imports['./main.js'] + '"'))
  for (const path of files) {
    const source = readFileSync(new URL(path, dist), 'utf8')
    const digest = createHash('sha256').update(source).digest('hex').slice(0, 12)
    assert.equal(map.imports[path], path + '?v=' + digest)
    assert.doesNotMatch(source, /\.js\?v=/, path)
  }
})

test('The three lossless texture files ship without EXIF or XMP metadata', () => {
  for (const name of ['racer-side', 'ground', 'desk-light']) {
    const data = readFileSync(new URL('assets/' + name + '.webp', dist))
    const chunks = []
    assert.equal(data.toString('ascii', 8, 12), 'WEBP')
    for (let i = 12; i < data.length; ) {
      const size = data.readUInt32LE(i + 4)
      chunks.push(data.toString('ascii', i, i + 4))
      i += 8 + size + (size % 2)
    }
    assert.ok(chunks.includes('VP8L') && !chunks.includes('EXIF') && !chunks.includes('XMP '), name)
  }
})
