// One layout drives the 3D keycaps, the large touch targets and the scale.
// '-' is a spacer. The printed minus key is '−'. Z, A and Q are an octave apart.
const banks = [
  'Function keys',
  'Number row',
  'QWERTY',
  'Home row',
  'ZXCV',
  'Space & modifiers',
  'Navigation',
  'Chords',
]
const nextDegree = [-1, 16, 13, 6, -1, -3, 0]
const scale = [0, 2, 4, 5, 7, 9, 11]
const names = ['A♭', 'B♭', 'C', 'D♭', 'E♭', 'F', 'G']
const ids = new Map()

function row(bank, text) {
  return text.split(' ').map((token) => {
    const [key, size] = token.split(':')
    const units = Number(size || 1)
    if (key === '-') return { units }
    const paired = ['shift', 'ctrl', 'fn', 'alt'].includes(key)
    const id = paired ? key + (ids.has(key + '-left') ? '-right' : '-left') : key
    const degree = nextDegree[bank]++
    const entry = { key, id, units, bank, degree }
    ids.set(id, entry)
    return entry
  })
}

export const mainRows = [
  row(0, 'esc -:1 F1 F2 F3 F4 -:.5 F5 F6 F7 F8 -:.5 F9 F10 F11 F12'),
  row(1, '~ 1 2 3 4 5 6 7 8 9 0 − = back:2'),
  row(2, 'tab:1.5 Q W E R T Y U I O P [ ] |:1.5'),
  row(3, 'caps:1.75 A S D F G H J K L ; ’ enter:2.25'),
  row(4, 'shift:2.25 Z X C V B N M , . / shift:2.75'),
  row(5, 'ctrl:1.25 fn:1.25 alt:1.25 _:6.25 alt:1.25 fn:1.25 cmd:1.25 ctrl:1.25'),
]

export const navigation = ['ins home pg↑', 'del end pg↓', '- - -', '- ↑ -', '← ↓ →'].map((text) =>
  row(6, text),
)

export const dials = ['dial-1', 'dial-2', 'dial-3']
dials.forEach((id, i) =>
  ids.set(id, { key: 'Dial ' + (i + 1), id, bank: 7, degree: [7, 10, 11][i] }),
)

const index = (degree) => ((degree % 7) + 7) % 7
const midi = (degree) => 44 + scale[index(degree)] + 12 * Math.floor(degree / 7)
const frequency = (degree) => 440 * 2 ** ((midi(degree) - 69) / 12)

export function pitch(id) {
  const entry = ids.get(id)
  if (entry) return frequency(entry.degree)
}
const labels = {
  _: 'Space',
  back: 'Backspace',
  caps: 'Caps lock',
  ins: 'Insert',
  del: 'Delete',
  'pg↑': 'Page up',
  'pg↓': 'Page down',
  '←': 'Left arrow',
  '→': 'Right arrow',
  '↑': 'Up arrow',
  '↓': 'Down arrow',
  '~': '`',
  '|': '\\',
  '’': "'",
}

function label({ key, id }) {
  if (id.endsWith('-left')) return 'Left ' + key
  if (id.endsWith('-right')) return 'Right ' + key
  return labels[key] || key
}

function noteName({ degree, bank }) {
  return names[index(degree)] + (bank === 7 ? ' major' : Math.floor(midi(degree) / 12) - 1)
}

const physical = {
  Backquote: '~',
  Minus: '−',
  Equal: '=',
  Backspace: 'back',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '|',
  Semicolon: ';',
  Quote: '’',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Space: '_',
  Enter: 'enter',
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  Insert: 'ins',
  Delete: 'del',
  PageUp: 'pg↑',
  PageDown: 'pg↓',
  Home: 'home',
  End: 'end',
  CapsLock: 'caps',
  ShiftLeft: 'shift-left',
  ShiftRight: 'shift-right',
}

// Keep Escape, Tab, shortcuts and browser function keys available. These
// keys still play when tapped on the desk or in the row selector.
export function typingKey(e) {
  if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.defaultPrevented) return
  if (e.target?.closest?.('input,textarea,select,[contenteditable]')) return
  if ((e.code === 'Enter' || e.code === 'Space') && e.target?.closest?.('a,button')) return
  if (/^(Key[A-Z]|Digit[0-9])$/.test(e.code)) return e.code.at(-1)
  return physical[e.code] || (/^[a-z0-9]$/i.test(e.key) ? e.key.toUpperCase() : undefined)
}

export function bindKeys(mesh, sound, reduce, onOctave = () => {}) {
  let melody = ''
  const { position, color } = mesh.geometry.attributes
  const resting = position.array.slice()
  const tones = color.array.slice()
  const sections = mesh.userData.sections
  const buttons = new Map()
  const playing = new Map()
  const parts = new Map(sections.map((part) => [part.id, part]))
  const controls = new Map()
  mesh.parent.traverse((child) => {
    if (child.userData.control) controls.set(child.userData.control, { child, y: child.position.y })
  })
  let readout
  let chooser
  let pads

  // All caps share one draw call. A press edits just that cap's vertices.
  function press(id, level) {
    const travel = reduce.matches ? 0 : level
    const part = parts.get(id)
    const control = controls.get(id)
    if (part) {
      for (let i = part.start; i < part.end; i++) {
        position.setY(i, resting[3 * i + 1] - 3.1 * travel)
        const base = tones[3 * i]
        color.setXYZ(i, base * (1 + level * 6), base * (1 + level * 1.9), base * (1 - level * 0.43))
      }
      position.needsUpdate = color.needsUpdate = true
    }
    if (control) {
      control.child.position.y = control.y - (part ? 3.1 : 1.8) * travel
      if (!part) control.child.rotation.y = -0.85 * travel
    }
    buttons.get(id)?.classList.toggle('struck', level > 0)
  }

  function show(visible) {
    for (const id of playing.keys()) press(id, 0)
    playing.clear()
    buttons.clear()
    if (chooser) chooser.onchange = null
    readout = chooser = pads = null
    if (!visible) return
    readout = document.querySelector('#key-readout')
    chooser = document.querySelector('#key-row')
    pads = document.querySelector('#notes')
    chooser.replaceChildren()
    banks.forEach((name, i) => chooser.add(new Option(name, i)))
    chooser.value = '3'
    chooser.onchange = selectRow
    selectRow()
  }

  function selectRow() {
    buttons.clear()
    pads.replaceChildren()
    const group = [...ids.values()].filter((entry) => entry.bank === Number(chooser.value))
    const columns = group.length === 3 ? 3 : Math.ceil(group.length / 2)
    pads.style.setProperty('--columns', columns)
    for (const entry of group) {
      const button = document.createElement('button')
      const { key, id, bank } = entry
      button.dataset.note = id
      button.textContent = bank === 7 ? noteName(entry) : key === '_' ? 'Space' : key
      button.setAttribute('aria-label', label(entry) + ' · ' + noteName(entry))
      if (id !== key && bank !== 7) button.dataset.side = id.endsWith('left') ? 'L' : 'R'
      if (playing.has(id)) button.classList.add('struck')
      buttons.set(id, button)
      pads.append(button)
    }
  }

  function play(id) {
    const entry = ids.get(id)
    if (!entry) return
    sound.note(pitch(id))
    if (entry.bank === 7) {
      sound.note(frequency(entry.degree + 2))
      sound.note(frequency(entry.degree + 4))
    }
    if (readout) {
      // Follow the desk without replacing a focused accessibility control.
      if (!buttons.has(id) && !pads.contains(document.activeElement)) {
        chooser.value = String(entry.bank)
        selectRow()
      }
      readout.dataset.keyId = id
      readout.textContent = label(entry) + ' · ' + noteName(entry)
    }
    melody = (melody + (id.length === 1 ? id : ' ')).slice(-8)
    if (melody === 'ASDFGHJK' || melody === 'KJHGFDSA') {
      melody = ''
      onOctave()
    }
    playing.set(id, performance.now())
    press(id, 1)
  }

  function hit(triangle) {
    const part = sections.find((k) => triangle < k.triangles)
    return part && triangle >= 0 ? 'note-' + part.id : 'keys'
  }

  function update(now) {
    if (!playing.size) return false
    for (const [id, start] of playing) {
      const level = Math.min(1, Math.max(0, (195 - (now - start)) / 100))
      press(id, level)
      if (!level) playing.delete(id)
    }
    return true
  }

  return { hit, play, show, update }
}
