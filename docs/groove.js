import { seededRandom } from './random.js'

// "River Lights" — original instrumental in A flat, 98 bpm.
// Print short, dry instrument sounds once. Their pitch, duration, placement
// and dynamics come from the score, rather than a repeating audio file.
const rate = 24000
const step = 60 / 98 / 4
const hz = (note) => 440 * 2 ** ((note - 69) / 12)
const sin = (cycles) => Math.sin(2 * Math.PI * cycles)
const decay = (t, s) => Math.exp(-t / s)

function instruments(ctx) {
  const rand = seededRandom(8175)

  function print(seconds, fn) {
    const clip = ctx.createBuffer(1, Math.ceil(rate * seconds), rate)
    const data = clip.getChannelData(0)
    let low = 0
    let mid = 0
    for (let i = 0; i < data.length; i++) {
      const t = i / rate
      const white = rand() * 2 - 1
      low += 0.22 * (white - low)
      mid += 0.69 * (white - mid)
      data[i] = fn(t, low, mid - low) * Math.min(1, i / 11, (data.length - 1 - i) / 660)
    }
    return clip
  }

  // Electric piano tine, soft felt attack and slightly wandering overtone.
  const keys = print(2.8, (t, noise) => {
    const p = hz(57) * t + 0.009 * sin(t * 3.2) + 0.003 * sin(t * 5.4)
    const body = sin(p + 0.087 * decay(t, 0.16) * sin(2.003 * p))
    const chime = 0.17 * sin(2.008 * p) * decay(t, 0.63) + 0.105 * sin(4.018 * p) * decay(t, 0.115)
    return (
      (1 - decay(t, 0.009)) * (0.76 * body * decay(t, 1.03) + chime) +
      noise * 0.08 * decay(t, 0.025)
    )
  })
  // Nylon string. A short pick rasp gives way to a rounder sustained tone.
  const guitar = print(1.87, (t, noise) => {
    const p = hz(67) * t + 0.028 * (1 - decay(t, 0.025)) + 0.015 * sin(4.8 * t)
    const body = 0.59 * sin(p) + 0.21 * sin(0.997 * p)
    const string =
      0.34 * sin(2.003 * p) * decay(t, 0.215) +
      0.123 * sin(3.011 * p) * decay(t, 0.146) +
      0.097 * sin(5.015 * p) * decay(t, 0.064) +
      0.048 * sin(6.013 * p) * decay(t, 0.054)
    return (
      (1 - decay(t, 0.0027)) * (body * decay(t, 0.42) + string) +
      noise * 0.35 * decay(t, 0.016) +
      0.12 * sin(187 * t) * decay(t, 0.031)
    )
  })
  const bass = print(1.84, (t) => {
    const p = hz(35) * t + 0.033 * (1 - decay(t, 0.042))
    const pluck = sin(p) + 0.38 * sin(2 * p) * decay(t, 0.39) + 0.21 * sin(3 * p) * decay(t, 0.13)
    return 0.87 * Math.tanh(pluck * 1.15) * (1 - decay(t, 0.007)) * decay(t, 0.63)
  })
  const kick = print(0.41, (t, n) => {
    const p = 52 * t + 2.65 * (1 - decay(t, 0.022))
    return Math.tanh(1.48 * sin(p) + 0.18 * n * decay(t, 0.005)) * decay(t, 0.109)
  })
  const rim = print(0.195, (t, n, h) => {
    const wood = 0.49 * sin(456 * t) + 0.24 * sin(927 * t) + 0.125 * sin(1656 * t)
    return wood * decay(t, 0.03) + (0.85 * n + 0.24 * h) * decay(t, 0.043)
  })
  const hand = print(0.32, (t, n) => {
    const p = 211 * t + 0.43 * (1 - decay(t, 0.014))
    return (0.58 * sin(p) + 0.23 * sin(1.612 * p) + 0.18 * n * decay(t, 0.013)) * decay(t, 0.064)
  })
  const sand = print(
    0.156,
    (t, n, h) => h * (1 - decay(t, 0.003)) * decay(t, 0.029) * (1 + 0.3 * sin(94 * t)),
  )
  return { keys, guitar, bass, kick, rim, hand, sand }
}

// Root, piano voicing, and the guitar's call or response.
// Positions are sixteenths. Each guitar tuple is [onset, pitch, length].
const A = [
  [
    34,
    [49, 56, 60, 65],
    [
      [2, 68, 2],
      [5, 65, 1],
      [6, 72, 3],
      [10, 70, 2],
      [13, 65, 2],
    ],
  ],
  [
    39,
    [49, 55, 60, 65],
    [
      [1, 67, 2],
      [3, 68, 1],
      [4, 67, 3],
      [9, 63, 2],
      [12, 65, 3],
    ],
  ],
  [
    32,
    [48, 55, 58, 63],
    [
      [2, 68, 2],
      [5, 63, 1],
      [6, 72, 3],
      [10, 70, 2],
      [13, 67, 2],
    ],
  ],
  [
    29,
    [48, 51, 56, 67],
    [
      [0, 65, 4],
      [6, 63, 2],
      [8, 60, 3],
      [14, 63, 1],
      [15, 65, 1],
    ],
  ],
]
const B = [
  [
    37,
    [53, 56, 60, 63],
    [
      [2, 72, 4],
      [7, 68, 1],
      [9, 65, 2],
      [12, 63, 3],
    ],
  ],
  [
    36,
    [51, 55, 58, 63],
    [
      [1, 67, 2],
      [4, 63, 3],
      [10, 60, 2],
      [13, 63, 2],
    ],
  ],
  [
    34,
    [49, 56, 60, 65],
    [
      [2, 65, 2],
      [5, 68, 1],
      [6, 70, 4],
      [12, 68, 2],
      [14, 65, 1],
    ],
  ],
  [
    39,
    [49, 55, 60, 65],
    [
      [0, 63, 3],
      [5, 65, 1],
      [6, 67, 4],
      [12, 70, 2],
    ],
  ],
]

function bar(index, rand, play) {
  const phrase = (index >> 2) % 8
  const measure = index % 4
  const [root, chord, melody] = ([2, 3, 6].includes(phrase) ? B : A)[measure]
  const thin = phrase === 6 || (phrase === 0 && measure === 0)
  const breakbeat = measure === 3 && [1, 5, 7].includes(phrase)
  const lift = phrase === 4 || phrase === 5
  // Roll the chord up and back, slightly behind the percussion.
  const comp = thin
    ? [
        [0, 10, 0.056],
        [11, 4, 0.039],
      ]
    : [
        [0, 5, 0.055],
        [6, 2, 0.042],
        [11, 4, 0.047],
      ]
  for (const [at, len, v] of comp) {
    chord.forEach((note, i) =>
      play('keys', at + (at === 6 ? 3 - i : i) * 0.055, note - 57, len, v * (0.92 + 0.15 * rand())),
    )
  }
  if (phrase !== 3 || measure === 3) {
    for (const [at, pitch, len] of melody) {
      const lower = phrase === 6 || (phrase === 1 && measure === 1)
      play('guitar', at, pitch - 67 - (lower ? 12 : 0), len, thin ? 0.113 : 0.131)
      if (lift && len >= 3) play('guitar', at + 0.09, pitch - 79, len, 0.042)
    }
  } else {
    // A quieter answer from the upper tines, leaving the guitar out.
    for (const [i, slot] of [3, 2, 1, 2].entries()) {
      play('keys', [3, 8, 10, 14][i], chord[slot] + 12 - 57, 3, 0.047)
    }
  }
  play('bass', 0, root - 35, thin ? 9 : 4, 0.184)
  if (!thin) {
    play('bass', 6, root - 35 + 7, 2, 0.141)
    play('bass', 9, root - 35, 4, 0.169)
    if (!breakbeat) play('bass', 14, root - 35 + (measure % 2 ? 12 : 7), 1.7, 0.138)
  }
  if (!thin) {
    const kicks = measure % 2 ? [0, 6, 10, 14] : [0, 5, 8, 11]
    for (const at of kicks) {
      if (!breakbeat || at < 10) play('kick', at, 0, 2.75, at === 0 ? 0.346 : 0.286)
    }
    for (const at of [4, 12]) play('rim', at + 0.095, rand() - 0.5, 1.4, 0.152)
    for (const at of lift ? [3, 7, 9, 14] : [3, 10, 15]) {
      if (!breakbeat || at < 12) play('hand', at, at % 2 ? -3 : 3, 2, 0.1)
    }
    if (breakbeat) for (const at of [13, 14, 15]) play('hand', at, 5 - (at - 13) * 4, 2, 0.119)
  }
  if (phrase !== 6 || measure > 1) {
    for (let i = 0; i < 16; i++) {
      if (i % 4 === 0 || (i % 4 === 1 && !lift) || (breakbeat && i >= 12)) continue
      play('sand', i, rand() * 3 - 1, 1.25, i % 4 === 2 ? 0.096 : 0.044)
    }
  }
}

export function startGroove(ctx, output) {
  const clips = instruments(ctx)
  const rand = seededRandom(48251)
  const sum = ctx.createGain()
  const bus = ctx.createGain()
  const low = ctx.createBiquadFilter()
  const cut = ctx.createBiquadFilter()
  low.type = 'lowpass'
  low.frequency.value = 6600
  low.Q.value = 0.48
  cut.type = 'highpass'
  cut.frequency.value = 29
  cut.Q.value = 0.7
  const tape = ctx.createWaveShaper()
  tape.curve = Float32Array.from({ length: 1025 }, (_, i) => 0.69 * Math.tanh((i / 512 - 1) * 2.05))
  sum.connect(cut).connect(low).connect(tape).connect(bus).connect(output)
  // Tiny room reflections, then two dark syncopated echoes for guitar alone.
  const route = { bass: sum, kick: sum }

  function pan(amount) {
    const p = ctx.createStereoPanner()
    p.pan.value = amount
    p.connect(sum)
    return p
  }

  route.keys = pan(-0.19)
  route.guitar = pan(0.16)
  route.hand = pan(-0.33)
  route.rim = pan(0.08)
  route.sand = pan(0.34)
  for (const [time, level, side] of [
    [0.023, 0.097, 0.62],
    [0.041, 0.064, -0.48],
    [3 * step, 0.19, -0.51],
    [6 * step, 0.087, 0.47],
  ]) {
    const delay = ctx.createDelay(1)
    const loss = ctx.createBiquadFilter()
    const send = ctx.createGain()
    delay.delayTime.value = time
    loss.frequency.value = 2180
    send.gain.value = level
    if (time < 0.05) {
      route.keys.connect(delay)
      route.rim.connect(delay)
      route.hand.connect(delay)
    }
    route.guitar.connect(delay).connect(loss).connect(send).connect(pan(side))
  }
  let next = ctx.currentTime + 0.07
  let index = 0
  let stopped = false
  const playing = new Set()

  function play(key, at, semitones, length, level) {
    const voice = ctx.createBufferSource()
    const amp = ctx.createGain()
    const downbeat = key === 'kick' && at === 0
    const swing = Math.round(at) % 2 ? 0.013 : 0
    const time = next + at * step + swing + (downbeat ? 0 : (rand() - 0.5) * 0.011)
    const pitch = 2 ** ((semitones + (rand() - 0.5) * 0.052) / 12)
    const end = time + Math.min(clips[key].duration / pitch, length * step)
    const release = Math.min(
      (end - time) * 0.39,
      key === 'keys' ? 0.186 : key === 'guitar' ? 0.105 : 0.049,
    )
    const volume = level * (0.92 + rand() * 0.14)
    voice.buffer = clips[key]
    voice.playbackRate.value = pitch
    amp.gain.setValueAtTime(volume, time)
    amp.gain.setValueAtTime(volume, end - release)
    amp.gain.linearRampToValueAtTime(0, end)
    voice.connect(amp).connect(route[key])
    playing.add(voice)
    voice.onended = () => {
      playing.delete(voice)
      voice.disconnect()
      amp.disconnect()
    }
    voice.start(time)
    voice.stop(end)
  }

  function schedule() {
    if (stopped || ctx.state !== 'running') return
    const now = ctx.currentTime
    if (next < now + 0.01) next = now + 0.06
    while (next < now + 1.1) {
      bar(index++, rand, play)
      next += step * 16
    }
  }

  ctx.addEventListener('statechange', schedule)
  schedule()
  const timer = setInterval(schedule, 300)
  return {
    stop() {
      if (stopped) return
      stopped = true
      clearInterval(timer)
      ctx.removeEventListener('statechange', schedule)
      if (ctx.state === 'closed') {
        playing.clear()
        return
      }
      const now = ctx.currentTime
      bus.gain.setTargetAtTime(0, now, 0.018)
      for (const voice of playing) voice.stop(now + 0.12)
      setTimeout(() => {
        bus.disconnect()
        playing.clear()
      }, 150)
    },
  }
}
