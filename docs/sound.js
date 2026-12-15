import { seededRandom } from './random.js'
import { startGroove } from './groove.js'
import { tau, front } from './transmission.js'

// A continuously variable drive sound. The roller pulse rate follows chain
// travel. The hub has a second pulse train, audible only when the clutch slips.
export function trainerSound(ctx, output) {
  const channels = []
  const rate = 24000
  const random = seededRandom(465)
  const noise = () => random() * 2 - 1

  function loop(rateHz, cycles, fn) {
    const data = ctx.createBuffer(1, Math.round((rate * cycles) / rateHz), rate)
    const pcm = data.getChannelData(0)
    for (let i = 0; i < pcm.length; i++) {
      const phase = (cycles * i) / pcm.length
      pcm[i] = fn(phase, Math.floor(phase), (phase % 1) / rateHz)
    }
    const source = ctx.createBufferSource()
    const level = ctx.createGain()
    source.buffer = data
    source.loop = true
    level.gain.value = 0
    source.connect(level).connect(output)
    source.start()
    const channel = { source, level }
    channels.push(channel)
    return (freq, amp) => {
      source.playbackRate.setTargetAtTime(Math.max(0.08, freq / rateHz), ctx.currentTime, 0.041)
      level.gain.setTargetAtTime(amp, ctx.currentTime, amp ? 0.028 : 0.061)
    }
  }

  const roller = loop(60, 48, (phase, i, t) => {
    const a = [0.76, 0.98, 0.61, 1.1, 0.81, 0.96][i % 6] * (i === 0 ? 1.4 : 1)
    const strike = 0.62 * noise() + 0.4 * Math.sin(14830 * t) + 0.29 * Math.sin(27780 * t)
    return a * strike * Math.exp(-t * 690) + 0.12 * noise() + 0.073 * Math.sin(tau * phase)
  })
  const hub = loop(37, 36, (phase, i, t) => {
    const impact = 0.61 * Math.sin(t * 10280) + 0.47 * noise() + 0.25 * Math.sin(t * 21910)
    return impact * (i % 3 === 0 ? 1 : 0.66) * Math.exp(-t * 618)
  })
  let low = 0
  const fan = loop(98, 98, (x) => {
    low = low * 0.83 + 0.17 * noise()
    return 0.18 * Math.sin(tau * x) + 0.081 * Math.sin(2 * tau * x) + low * Math.min(1, x, 98 - x)
  })
  return {
    set({ speed = 0, omega = 0, ratchet = 0 } = {}) {
      const drive = (Math.abs(speed) * front.teeth) / tau
      const buzz = (ratchet * 16) / tau
      roller(drive, Math.min(0.155, Math.sqrt(drive) * 0.018))
      hub(buzz, Math.min(0.115, Math.sqrt(buzz) * 0.018))
      fan(31 + omega * 3.35, Math.min(0.103, omega * 0.0042))
    },
    stop() {
      for (const { source } of channels) source.stop()
    },
  }
}

function readPreference(key) {
  try {
    return localStorage.getItem(key) !== 'off'
  } catch {
    return true
  }
}

function remember(key, value) {
  try {
    localStorage.setItem(key, value ? 'on' : 'off')
  } catch {}
}

export function createSound(report, signal) {
  let music = readPreference('astana-music')
  let mechanical = readPreference('astana-chain')
  let ctx
  let mix
  let musicBus
  let track
  let mechanism
  let sample
  let paused = false
  let ducked = false
  let lastDrive = {}
  let rolling = false

  function state() {
    const running = !paused && ctx?.state === 'running'
    return { running, music, mechanical, sample: running && music ? sample : null }
  }

  const update = () => report(state())

  function setup() {
    if (ctx && ctx.state !== 'closed') return
    const Hardware = window.AudioContext || window.webkitAudioContext
    if (!Hardware) return
    ctx = new Hardware()
    mix = ctx.createGain()
    mix.gain.value = 0.92
    musicBus = ctx.createGain()
    musicBus.gain.value = 0.28
    musicBus.connect(mix)
    sample = signal(ctx, mix)
    ctx.addEventListener('statechange', update)
  }

  function start() {
    if (paused || document.hidden) return
    try {
      setup()
      if (!ctx) return
      if (ctx.state !== 'running') ctx.resume().catch(update)
      if (music && !track) track = startGroove(ctx, musicBus)
      if (ctx.state === 'running') update()
    } catch {
      update()
    }
  }

  function musicLevel() {
    if (ctx) {
      musicBus.gain.setTargetAtTime(
        ducked ? 0.012 : rolling && mechanical ? 0.115 : 0.28,
        ctx.currentTime,
        0.19,
      )
    }
  }

  function drive(values) {
    lastDrive = values
    const audible = mechanical && !paused && (Math.abs(values.speed) > 0.012 || values.omega > 0.02)
    if (audible !== rolling) {
      rolling = audible
      musicLevel()
      if (rolling && ctx && !mechanism) mechanism = trainerSound(ctx, mix)
      if (!rolling) mechanism?.set()
    }
    if (rolling) mechanism?.set(values)
  }

  // A suspended playback request stays pending until a real user gesture.
  function unlock(e) {
    if (
      paused ||
      document.hidden ||
      (!music && !rolling) ||
      ctx?.state === 'running' ||
      e.target.closest?.('[data-action="sound"]')
    ) {
      return
    }
    start()
  }

  for (const name of ['pointerdown', 'touchend', 'keydown', 'click']) {
    document.addEventListener(name, unlock, { capture: true, passive: true })
  }

  function visibility() {
    if (!ctx) {
      if (music) start()
      return
    }
    if (paused || document.hidden) {
      mechanism?.set()
      ctx.suspend().catch(() => {})
    } else if (music || rolling) start()
  }

  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('pagehide', () => {
    if (ctx?.state === 'running') ctx.suspend().catch(() => {})
  })
  window.addEventListener('pageshow', visibility)
  return {
    duck(on) {
      ducked = on
      musicLevel()
    },
    begin() {
      if (music) start()
      update()
    },
    refresh: update,
    changeMusic() {
      if (music && ctx?.state !== 'running') start()
      else {
        music = !music
        remember('astana-music', music)
        if (music) start()
        else {
          track?.stop()
          track = null
        }
      }
      update()
      return state()
    },
    changeChain() {
      mechanical = !mechanical
      remember('astana-chain', mechanical)
      if (mechanical) start()
      drive(lastDrive)
      update()
    },
    pause(value) {
      if (value !== paused) {
        paused = value
        visibility()
        update()
      }
    },
    engage() {
      if (mechanical) start()
    },
    drive,
    // Short piano notes are played only on an explicit key press. Leave the
    // backing track's saved preference and its separate gain untouched.
    note(frequency) {
      if (paused || document.hidden) return
      start()
      if (!ctx) return
      const now = ctx.currentTime
      for (const [multiple, level, tail] of [
        [1, 0.093, 0.88],
        [2.004, 0.034, 0.43],
        [3.99, 0.016, 0.12],
        [10.4, 0.006, 0.028],
      ]) {
        const source = ctx.createOscillator()
        const gain = ctx.createGain()
        source.frequency.value = frequency * multiple
        gain.gain.setValueAtTime(0, now)
        gain.gain.linearRampToValueAtTime(level, now + 0.005)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + tail)
        source.connect(gain).connect(mix)
        source.start(now)
        source.stop(now + tail + 0.005)
      }
    },
    disk() {
      if (!ctx || !music || ctx.state !== 'running') return
      for (const [offset, freq] of [
        [0, 660],
        [0.039, 236],
        [0.096, 148],
      ]) {
        const at = ctx.currentTime + offset
        const click = ctx.createOscillator()
        const env = ctx.createGain()
        click.type = 'triangle'
        click.frequency.setValueAtTime(freq, at)
        click.frequency.exponentialRampToValueAtTime(64, at + 0.036)
        env.gain.setValueAtTime(0.16, at)
        env.gain.exponentialRampToValueAtTime(0.0001, at + 0.049)
        click.connect(env).connect(mix)
        click.start(at)
        click.stop(at + 0.05)
      }
    },
  }
}
