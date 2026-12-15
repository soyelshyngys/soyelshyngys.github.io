// Render the social card without adding any packages to the site.
// deps=$(mktemp -d)
// npm install --prefix "$deps" --ignore-scripts @napi-rs/canvas@0.1.82 fontkit@2.0.4 wawoff2@2.0.1
// NODE_PATH="$deps/node_modules" node tools/share-card.mjs
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { drawSkyline } from '../docs/skyline.js'

const require = createRequire(import.meta.url)
const { createCanvas, Path2D, loadImage } = require('@napi-rs/canvas')
const { decompress } = require('wawoff2')
const fontkit = require('fontkit')
const file = (name) => new URL('../docs/assets/' + name, import.meta.url)

async function font(family) {
  const data = await decompress(readFileSync(file(family + '.woff2')))
  return fontkit.create(Buffer.from(data))
}

const display = (await font('archivo')).getVariation({ wdth: 76, wght: 900 })
const pixel = await font('vt323')
const width = 1200
const height = 630
const card = createCanvas(width, height)
const ctx = card.getContext('2d')
const sky = createCanvas(448, 246)
drawSkyline(sky.getContext('2d'), sky.width, sky.height)
ctx.imageSmoothingEnabled = false
ctx.drawImage(sky, -99, -18, sky.width * 3, sky.height * 3)
ctx.imageSmoothingEnabled = true

function letter(face, text, x, y, size, color, spacing = 0, slant = 0) {
  const run = face.layout(text)
  const scale = size / face.unitsPerEm
  ctx.save()
  ctx.fillStyle = color
  ctx.transform(scale, 0, slant * scale, -scale, x, y)
  ctx.translate(-run.bbox.minX, 0)
  for (const [i, glyph] of run.glyphs.entries()) {
    const p = run.positions[i]
    ctx.save()
    ctx.translate(p.xOffset, p.yOffset)
    ctx.fill(new Path2D(glyph.path.toSVG()))
    ctx.restore()
    ctx.translate(p.xAdvance + spacing / scale, p.yAdvance)
  }
  ctx.restore()
}

const mark = await loadImage(readFileSync(file('stride.svg')))
ctx.drawImage(mark, 72, 40, 56, 46)
letter(pixel, 'soyelshyngys', 145, 72, 48, '#ffaf72', 1.8)
for (const [name, x, y] of [
  ['SHYNGYS', 78, 202],
  ['BAIZHAN', 65, 316],
]) {
  for (const [dx, dy, color] of [
    [9, 10, '#0b0e26'],
    [5, 6, '#ea6653'],
    [0, 0, '#fff4d7'],
  ]) {
    letter(display, name, x + dx, y + dy, 144, color, -1.5, 0.124)
  }
}
letter(pixel, 'ML ENGINEER / TRIATHLETE', 65, 368, 54, '#fff4d7', 1.2)
writeFileSync(file('soyelshyngys.png'), card.toBuffer('image/png'))
