import { writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'

// All four channels contain lighting, including RGB under zero alpha.
const u32 = (x) => {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(x)
  return b
}

function chunk(label, buf) {
  const body = Buffer.concat([Buffer.from(label), buf])
  return Buffer.concat([u32(buf.length), body, u32(crc32(body))])
}

export function saveLightmap(name, width, height, channels) {
  const header = Buffer.concat([u32(width), u32(height), Buffer.from([8, 6, 0, 0, 0])])
  const data = Buffer.alloc((width * 4 + 1) * height)
  for (let y = 0; y < height; y++) {
    const offset = y * (width * 4 + 1)
    data[offset] = 1 // PNG Sub
    for (let c = 0; c < 4; c++) {
      let prev = 0
      for (let x = 0; x < width; x++) {
        const pixel = channels[c][y * width + x]
        data[offset + x * 4 + 1 + c] = pixel - prev
        prev = pixel
      }
    }
  }
  const bytes = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(data, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
  const webp = execFileSync(
    'cwebp',
    ['-quiet', '-lossless', '-exact', '-m', '6', '-mt', '-o', '-', '--', '-'],
    { input: bytes, maxBuffer: 16 * 1024 * 1024 },
  )
  writeFileSync(new URL('../docs/assets/' + name + '.webp', import.meta.url), webp)
  console.log(name, webp.length, 'bytes')
}
