import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { align } from '../docs/voice-lab.js'
import { clips, run } from '../docs/voice-cases.js'

test('Three Google FLEURS Kazakh samples retain the MP3 fingerprint used by both models', () => {
  assert.deepEqual(
    clips.map((c) => c.id),
    ['moon', 'flights', 'language'],
  )
  assert.equal(new Set(clips.map((c) => c.file)).size, clips.length)
  for (const clip of clips) {
    const data = readFileSync(new URL('../docs/assets/voice/' + clip.id + '.mp3', import.meta.url))
    assert.equal(createHash('sha256').update(data).digest('hex'), clip.sha256)
    assert.match(clip.file, /^\d+\.wav$/)
    assert.ok(clip.reference.length > 30)
    assert.ok(Math.abs(clip.duration - clip.stop + clip.start) < 0.001)
    assert.equal(clip.peaks.length, 100)
    assert.ok(clip.peaks.every((n) => Number.isInteger(n) && n >= 0 && n <= 99))
    assert.equal(Math.max(...clip.peaks), 99)
  }
})

test('Paired results describe the two published checkpoints and reproducible decoding', () => {
  assert.equal(run.models.base.repo, 'openai/whisper-large-v3-turbo')
  assert.equal(run.models.qazaq.repo, 'InternationalQazaqLanguageSociety/Qazaq-Whisper-ASR')
  assert.deepEqual(run.settings, {
    language: 'kk',
    task: 'transcribe',
    do_sample: false,
    num_beams: 1,
    return_timestamps: false,
    max_new_tokens: 128,
  })
  for (const [name, model] of Object.entries(run.models)) {
    assert.match(model.revision, /^[\da-f]{40}$/)
    assert.match(model.sha256, /^[\da-f]{64}$/)
    for (const clip of clips) {
      assert.ok(clip[name]?.length, clip.id + ' ' + name + ' output missing')
    }
  }
})

test('Per-clip word distance counts changes, insertions and deletions in Kazakh', () => {
  assert.deepEqual(align('Айдың беті.', 'АЙДЫҢ   беті!'), {
    errors: 0,
    total: 2,
    rate: 0,
    edits: [],
  })
  const missing = align('Тіл үйрену оңай.', 'Тіл оңай.')
  assert.equal(missing.edits[0].type, 'missing')
  assert.equal(missing.edits[0].from, 'үйрену')
  assert.equal(missing.edits[0].start, 4)
  assert.equal(missing.errors, 1)
  assert.equal(missing.total, 3)
  const changed = align('Қалың қалай?', 'Қалын қалай?')
  assert.equal(changed.edits[0].type, 'changed')
  assert.equal(changed.edits[0].raw, 'Қалын')
  assert.equal(changed.rate, 50)
  const extra = align('Ай', 'Бұл үлкен ай.')
  assert.equal(extra.errors, 2)
  assert.equal(extra.rate, 200)
  assert.deepEqual(
    extra.edits.map((x) => x.type),
    ['extra', 'extra'],
  )
  assert.equal(align('тест', '').errors, 1)
  assert.equal(align('', 'тест').rate, null)
})
