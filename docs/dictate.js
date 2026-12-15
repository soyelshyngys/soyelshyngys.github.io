// The public site records locally and exports an optional WAV. The local
// companion can run inference, but is never contacted from a remote origin.
const rate = 16000
const seconds = 10
const notebook =
  'https://colab.research.google.com/github/soyelshyngys/soyelshyngys.github.io/blob/main/notebooks/qazaq-whisper.ipynb'

export function pcm16(samples) {
  const bytes = new ArrayBuffer(2 * Math.min(samples.length, rate * seconds))
  const data = new DataView(bytes)
  for (let i = 0; i < bytes.byteLength / 2; i++) {
    data.setInt16(i * 2, Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32768))), true)
  }
  return bytes
}

export function wav(pcm) {
  const header = new ArrayBuffer(44)
  const view = new DataView(header)

  function tag(start, value) {
    for (let i = 0; i < value.length; i++) view.setUint8(i + start, value.charCodeAt(i))
  }

  tag(0, 'RIFF')
  view.setUint32(4, 36 + pcm.byteLength, true)
  tag(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  tag(36, 'data')
  view.setUint32(40, pcm.byteLength, true)
  return new Blob([header, pcm], { type: 'audio/wav' })
}

export function mount(slot, { duck, onStart }) {
  const supported =
    !!navigator.mediaDevices?.getUserMedia && !!window.MediaRecorder && !!window.OfflineAudioContext
  const loopback = location.hostname === '127.0.0.1'
  slot.innerHTML = `<details class="try-voice">
  <summary>Try your voice</summary>
  <p class="mic-description"></p>
  <div class="lab-actions"><button class="lab-primary" data-mic ${supported ? '' : 'hidden'}>Record Kazakh</button>
   <span class="mic-status" role="status"></span></div>
  <div class="mic-preview" hidden>
   <audio controls preload="metadata" aria-label="Your recording"></audio>
   <div class="lab-actions"><button data-compare hidden>Compare models</button>
   <a download="qazaq.wav">Save WAV</a><button data-delete>Discard</button></div>
   <div class="mic-output" aria-live="polite" hidden><label>Original Whisper</label><p lang="kk"></p><label>Qazaq Whisper</label><p lang="kk"></p></div>
  </div>
  <a class="mic-notebook" target="_blank" rel="noopener noreferrer" href="${notebook}">Run both models in Colab ↗</a>
  <p class="mic-credit">The optional notebook runs in your Google session. It downloads about 4.9 GB of weights there. Only a clip you choose to upload goes to that runtime.</p>
 </details>`
  const $ = (s) => slot.querySelector(s)
  const audio = $('audio')
  const status = $('.mic-status')
  const preview = $('.mic-preview')
  const save = $('[download]')
  const record = $('[data-mic]')
  const compare = $('[data-compare]')
  const discard = $('[data-delete]')
  const output = $('.mic-output')
  let closed = false
  let ready = false
  let epoch = 0
  let stream
  let recorder
  let timer
  let request
  let url
  let pcm
  let recording = false
  const unsupported =
    'Recording needs microphone access in a supported browser. You can also use a WAV in the notebook.'
  $('.mic-description').textContent = supported
    ? 'Record up to 10 seconds. The audio stays on this device. Save the WAV and open the notebook below to compare both models.'
    : unsupported
  if (loopback && supported) {
    fetch('./index.html', { method: 'HEAD', cache: 'no-store' })
      .then((res) => {
        if (closed || !res.ok || res.headers.get('X-Soyel-Whisper') !== 'dual-16k') return
        ready = true
        compare.hidden = false
        $('.mic-description').textContent =
          'Speak Kazakh for up to 10 seconds, then compare the two models on this computer. Your recording stays local.'
      })
      .catch(() => {})
  }

  function release() {
    clearInterval(timer)
    recording = false
    stream?.getTracks().forEach((track) => track.stop())
    stream = null
    duck(false)
    record.textContent = 'Record Kazakh'
  }

  function reset() {
    epoch++
    request?.abort()
    if (recorder?.state === 'recording') recorder.stop()
    audio.pause()
    if (url) {
      audio.removeAttribute('src')
      audio.load()
      URL.revokeObjectURL(url)
    }
    url = pcm = null
    save.removeAttribute('href')
    output.hidden = preview.hidden = true
    for (const node of output.querySelectorAll('p')) node.textContent = ''
    status.textContent = ''
    record.disabled = compare.disabled = false
    release()
  }

  async function finish(parts, token) {
    if (token !== epoch) return
    release()
    record.disabled = true
    try {
      const context = new OfflineAudioContext(1, rate * seconds, rate)
      const clip = await context.decodeAudioData(await new Blob(parts).arrayBuffer())
      if (token !== epoch) return
      if (clip.duration < 0.5) {
        status.textContent = 'Try at least half a second.'
        return
      }
      pcm = pcm16(clip.getChannelData(0))
      url = URL.createObjectURL(wav(pcm))
      audio.src = save.href = url
      preview.hidden = false
      record.textContent = 'Record again'
      status.textContent = (pcm.byteLength / (rate * 2)).toFixed(1) + ' seconds · local'
    } catch {
      if (token === epoch) status.textContent = 'Couldn’t read the clip. Try again.'
    } finally {
      if (token === epoch) record.disabled = false
    }
  }

  function stop() {
    if (!recording) return
    record.disabled = true
    if (recorder?.state === 'recording') recorder.stop()
    release()
  }

  record.onclick = async () => {
    if (recording) {
      stop()
      return
    }
    reset()
    const token = epoch
    record.disabled = true
    onStart()
    status.textContent = 'Waiting for microphone…'
    try {
      const source = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } })
      if (token !== epoch) {
        source.getTracks().forEach((t) => t.stop())
        return
      }
      stream = source
      recorder = new MediaRecorder(stream)
      const parts = []
      recorder.ondataavailable = (e) => {
        if (e.data.size) parts.push(e.data)
      }
      recorder.onstop = () => finish(parts, token)
      recorder.onerror = () => {
        if (token === epoch) {
          reset()
          status.textContent = 'Microphone stopped. Try again.'
        }
      }
      recorder.start()
      duck(true)
      recording = true
      const began = performance.now()
      record.disabled = false
      record.textContent = '■ Stop recording'
      status.textContent = '0.0 / 10 s'
      timer = setInterval(() => {
        const elapsed = (performance.now() - began) / 1000
        status.textContent = elapsed.toFixed(1) + ' / 10 s'
        if (elapsed >= seconds) stop()
      }, 100)
    } catch {
      if (token === epoch) {
        reset()
        status.textContent = 'Microphone unavailable. Check browser permissions.'
      }
    }
  }
  compare.onclick = async () => {
    if (!pcm || !ready || !loopback) return
    const token = epoch
    request = new AbortController()
    compare.disabled = true
    status.textContent = 'Running both models…'
    try {
      const res = await fetch('/api/whisper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: pcm,
        signal: request.signal,
      })
      const data = await res.json()
      if (token !== epoch) return
      if (!res.ok) {
        status.textContent = data.error || 'Comparison failed.'
        return
      }
      const [before, after] = output.querySelectorAll('p')
      before.textContent = data.base || '—'
      after.textContent = data.qazaq || '—'
      output.hidden = false
      status.textContent = 'Both models finished'
    } catch {
      if (token === epoch) status.textContent = 'The local comparison server is unavailable.'
    } finally {
      if (token === epoch) compare.disabled = false
    }
  }
  discard.onclick = reset
  audio.onplay = () => {
    onStart()
    duck(true)
  }
  audio.onpause = () => duck(false)
  $('details').ontoggle = () => {
    if (!$('details').open) {
      if (recording) stop()
      else if (record.disabled) reset()
      audio.pause()
    }
  }
  const visibility = () => {
    if (document.hidden) {
      if (recording) stop()
      else if (record.disabled) reset()
      audio.pause()
    }
  }
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('pagehide', visibility)

  function collapse() {
    $('details').open = false
    audio.pause()
  }

  function dispose() {
    closed = true
    document.removeEventListener('visibilitychange', visibility)
    window.removeEventListener('pagehide', visibility)
    reset()
  }

  return { collapse, dispose }
}
