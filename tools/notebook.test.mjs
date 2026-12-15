import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { entries, history, headings, rule, cv, page } from '../docs/journal.js'
import { projects } from '../docs/projects.js'
import { pageInk } from '../docs/ink.js'
import { bindNotebook } from '../docs/notebook.js'

test('The index fits the paper, matches the project display and links the bundled CV', () => {
  const lines = [...headings.map(([n]) => n), ...entries.map((e) => e.line), cv.line]
  assert.equal(new Set(lines).size, lines.length)
  assert(rule(Math.max(...lines)) + page.step < 1400)
  assert.equal(history.length, 8)
  assert.deepEqual(
    entries.slice(history.length).map((e) => [e.label, e.url]),
    projects.map((p) => [p.name, p.url]),
  )
  const artifact = readFileSync(new URL('../docs/' + cv.url, import.meta.url))
  assert.equal(artifact.subarray(0, 5).toString(), '%PDF-')
})

test('Each entry renders its real words on the selected leaf with balanced canvas state', () => {
  const prev = globalThis.document
  const words = []
  let saves = 0
  const ctx = new Proxy(
    {
      save() {
        saves++
      },
      restore() {
        assert(--saves >= 0)
      },
      measureText: (s) => ({ width: s.length * 26 }),
      createImageData: () => ({ data: new Uint8ClampedArray(512 * 512 * 4) }),
      createRadialGradient: () => ({ addColorStop() {} }),
      createLinearGradient: () => ({ addColorStop() {} }),
      fillText(str) {
        words.push(str)
      },
    },
    { get: (obj, k) => obj[k] ?? (() => {}) },
  )
  const canvas = { width: 1500, height: 2100, getContext: () => ctx }
  ctx.canvas = canvas
  globalThis.document = { createElement: () => canvas }
  try {
    for (const [i, entry] of entries.entries()) {
      words.length = 0
      pageInk(canvas, true, i)
      const text = words.join(' ')
      for (const line of [entry.note || entry.label, entry.dates, ...entry.lines, ...entry.more]) {
        assert(text.includes(line), line)
      }
      assert.equal(saves, 0)
    }
    words.length = 0
    pageInk(canvas, false, 0)
    assert.equal(saves, 0)
    for (const e of entries) assert(words.join(' ').includes(e.label + ' ' + e.when))
  } finally {
    globalThis.document = prev
  }
})

test('Close and reopen always returns the phone camera and controls to the work index', () => {
  const prev = globalThis.document
  const ui = {}
  const el = () => ({
    children: [],
    style: { setProperty() {} },
    classList: { toggle() {} },
    focus() {
      globalThis.document.activeElement = this
    },
    closest() {
      return null
    },
    append(child) {
      this.children.push(child)
    },
    setAttribute() {},
    removeAttribute() {},
    addEventListener(type, fn) {
      this[type] = fn
    },
  })
  globalThis.document = {
    querySelector: (s) => (ui[s] ??= el()),
    createElement: el,
    activeElement: el(),
  }
  try {
    const journal = bindNotebook(
      () => {},
      () => {},
    )
    journal.open()
    assert.equal(journal.layout(true, 0), -1)
    ui['#index-rows'].children[1].click()
    assert.equal(journal.layout(true, 0), 1)
    assert(ui['#index-rows'].hidden)
    journal.hide()
    journal.open()
    assert.equal(journal.layout(true, 0), -1)
    assert(!ui['#index-rows'].hidden)
    assert.equal(journal.layout(false, 0), 0)
  } finally {
    globalThis.document = prev
  }
})
