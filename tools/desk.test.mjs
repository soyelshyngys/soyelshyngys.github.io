import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from '../docs/lib/three.module.min.js'
import { projects } from '../docs/projects.js'
import { drawProject } from '../docs/monitor.js'

test('Project charts use the evaluation values and preserve relative bar lengths', () => {
  const values = [
    [0.627, 0.707, 0.868],
    [0.029, 0.189, 0.209],
    [35.5, 6.8],
    [88, 96],
    [57, 56.69],
  ]
  assert.deepEqual(
    projects.map((p) => p.rows.map((r) => r[1])),
    values,
  )
  const previous = globalThis.document
  try {
    for (const p of projects) {
      for (const compact of [false, true]) {
        const text = []
        const bars = []
        let pixels = 0
        globalThis.document = {
          createElement: () => ({
            getContext: () => ({
              save() {},
              restore() {},
              fillRect() {
                pixels++
              },
            }),
          }),
        }
        const ctx = {
          createLinearGradient: () => ({ addColorStop() {} }),
          createRadialGradient: () => ({ addColorStop() {} }),
          save() {},
          restore() {},
          drawImage() {},
          fillRect(x, y, w, h) {
            if (h === 20 && this.fillStyle === p.accent) bars.push(w)
          },
          fillText(s, x, y) {
            text.push(s)
            assert(x >= 0 && x < 1792 && y >= 0 && y < 984)
          },
        }
        drawProject({ width: 1792, height: 984, getContext: () => ctx }, p, compact)
        assert(pixels > 30, p.id + ' missing artwork')
        assert(text.includes(p.name.toUpperCase()))
        assert.equal(bars.length, p.rows.length)
        p.rows.forEach(([name, v, label], i) => {
          assert(text.includes(name) && text.includes(label))
          assert(Math.abs(bars[i] / bars[0] - v / p.rows[0][1]) < 1e-6)
          assert(v <= p.ceiling)
        })
      }
    }
  } finally {
    globalThis.document = previous
  }
})
test('The bundled three.js lighting paths both use desk visibility', async () => {
  const previous = globalThis.document
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }),
    }),
  }
  try {
    const { buildDesktop } = await import('../docs/desk-surface.js')
    const group = new T.Group()
    const resources = []
    buildDesktop(group, {
      load: (path) => {
        resources.push(path)
        return new T.Texture()
      },
    })
    const top = group.children[0]
    top.geometry.computeBoundingBox()
    const dim = top.geometry.boundingBox.getSize(new T.Vector3())
    assert(Math.abs(dim.x - 1.514) < 1e-5 && Math.abs(dim.z - 0.801) < 1e-5)
    const shader = { ...T.ShaderLib.standard, uniforms: {} }
    top.material.onBeforeCompile(shader)
    assert(shader.uniforms.deskOcclusion.value.isTexture)
    assert(shader.fragmentShader.includes('mix(deskLight.g,deskLight.b'))
    assert(shader.fragmentShader.includes('mix(deskLight.r,deskLight.a'))
    for (const resource of resources) {
      const bytes = readFileSync(new URL('../docs/' + resource, import.meta.url))
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
      if (resource.includes('desk-light')) {
        assert.equal(bytes.toString('ascii', 12, 16), 'VP8L')
        const spec = bytes.readUInt32LE(21)
        assert.equal((spec & 16383) + 1, 1536)
        assert.equal(((spec >>> 14) & 16383) + 1, 814)
        assert.equal((spec >>> 28) & 1, 1)
      }
    }
  } finally {
    globalThis.document = previous
  }
})
