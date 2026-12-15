import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pcm16, wav } from '../docs/dictate.js'
import { run } from '../docs/voice-cases.js'

test('Recordings use mono signed PCM, with sample clipping and a hard 10-second cap', async () => {
  const samples = Float32Array.from([-1.1, -1, -0.125, 0, 0.5, 1, 1.1])
  const flat = pcm16(samples)
  assert.deepEqual([...new Int16Array(flat)], [-32768, -32768, -4096, 0, 16384, 32767, 32767])
  assert.equal(pcm16(new Float32Array(321456)).byteLength, 320000)
  const data = Buffer.from(await wav(flat).arrayBuffer())
  assert.equal(data.toString('ascii', 0, 4), 'RIFF')
  assert.equal(data.toString('ascii', 8, 16), 'WAVEfmt ')
  assert.equal(data.readUInt16LE(20), 1)
  assert.equal(data.readUInt16LE(22), 1)
  assert.equal(data.readUInt32LE(24), 16000)
  assert.equal(data.readUInt16LE(34), 16)
  assert.equal(data.readUInt32LE(40), flat.byteLength)
  assert.deepEqual(data.subarray(44), Buffer.from(flat))
})

test('The notebook and the local microphone use identical inference settings and checkpoints', () => {
  const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8')
  const notebook = JSON.parse(read('../notebooks/qazaq-whisper.ipynb'))
  assert.equal(notebook.nbformat, 4)
  assert.ok(notebook.cells.some((c) => c.source.join('').includes(read('whisper_pair.py').trim())))
  for (const cell of notebook.cells) assert.equal(cell.outputs?.length ?? 0, 0)
  for (const model of Object.values(run.models)) {
    assert.ok(read('whisper_pair.py').includes(model.revision))
    assert.ok(read('whisper_pair.py').includes(model.repo))
  }
})
