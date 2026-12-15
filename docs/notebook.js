import { page, entries, rule, heightAt, cv } from './journal.js'
import { Vector3 } from './lib/three.module.min.js'

// The type and illustrations are in the actual book material. Project invisible
// semantic controls onto the same ruled lines so touch, mouse and Tab agree.
export function bindNotebook(onChoose, onClose) {
  const $ = (s) => document.querySelector(s)
  const dialog = $('#journal')
  const rows = $('#index-rows')
  const note = $('#note-text')
  const notes = $('#study-notes')
  const link = $('#note-source')
  const back = $('#index-back')
  const close = $('#put-down')
  let single = false
  let reading = false
  let active = 0
  let opener
  let indexTop = 0
  let range = 0
  const controls = entries.map((item, i) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.setAttribute(
      'aria-label',
      [item.title || item.label, item.org || item.where, item.dates].join(', '),
    )
    button.setAttribute('aria-controls', 'note-text')
    button.addEventListener('click', () => choose(i))
    rows.append(button)
    return button
  })
  const download = document.createElement('a')
  download.download = cv.file
  download.href = cv.url
  download.setAttribute('aria-label', cv.name + ' · PDF')
  rows.append(download)
  const targets = [...controls, download, link]

  function refresh() {
    const details = single && reading
    rows.hidden = details
    back.hidden = !details
    note.hidden = single && !reading
    notes.hidden = note.hidden || !entries[active].id
    notes.setAttribute('data-study', 'notes-' + entries[active].id)
    link.hidden = note.hidden || !entries[active].url
  }

  function choose(i, initial = false) {
    const item = entries[i]
    active = i
    reading = !initial
    controls.forEach((el, j) => el.setAttribute('aria-pressed', String(i === j)))
    note.textContent = [
      item.title || item.label,
      item.org || item.where,
      item.dates,
      ...item.lines,
      ...item.more,
    ].join(' ')
    if (item.url) {
      link.href = item.url
      link.setAttribute('aria-label', item.link)
    } else link.removeAttribute('href')
    refresh()
    if (initial) return
    indexTop = dialog.scrollTop
    dialog.scrollTop = 0
    onChoose(i)
    if (single) back.focus({ preventScroll: true })
  }

  function index() {
    reading = false
    refresh()
    dialog.scrollTop = indexTop
    onChoose(active)
    controls[active].focus({ preventScroll: true })
  }

  function open() {
    opener = document.activeElement
    dialog.hidden = false
    dialog.scrollTop = 0
    refresh()
    close.focus({ preventScroll: true })
  }

  function hide() {
    reading = false
    dialog.hidden = true
    if (opener?.isConnected) opener.focus({ preventScroll: true })
  }

  close.addEventListener('click', onClose)
  back.addEventListener('click', index)
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && single && reading) {
      e.stopPropagation()
      index()
      return
    }
    if (e.key !== 'Tab') return
    const stops = [...dialog.querySelectorAll('button,a[href]')].filter(
      (el) => !el.closest('[hidden]'),
    )
    const first = stops[0]
    const last = stops[stops.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  })
  const p = new Vector3()
  const q = new Vector3()
  const t = new Vector3()

  function project(book, camera, w, h) {
    if (dialog.hidden) return
    const scroll = dialog.scrollTop
    const locate = (point, x, y, right) => {
      const X = (x - (right ? 0 : 1000)) * page.convertX
      point.set(X, 18 + heightAt(Math.abs(X) / page.width), (y - 700) * page.convertY)
      point.applyMatrix4(book.matrixWorld).project(camera)
      point.x = ((point.x + 1) * w) / 2
      point.y = ((1 - point.y) * h) / 2 + scroll
      return point
    }
    for (const [i, el] of targets.entries()) {
      const right = el === link
      if (el.hidden || (!right && rows.hidden)) continue
      const line = right ? 14 : el === download ? cv.line : entries[i].line
      const x = right ? 110 : 21
      const y = rule(line) - page.step + 4
      locate(p, x, y, right)
      locate(q, right ? 710 : 950, y, right)
      locate(t, x, y + page.step, right)
      const angle = Math.atan2(q.y - p.y, q.x - p.x)
      Object.assign(el.style, {
        width: Math.hypot(q.x - p.x, q.y - p.y) + 'px',
        height: Math.hypot(t.x - p.x, t.y - p.y) + 'px',
        transform: 'translate3d(' + p.x + 'px,' + p.y + 'px,0) rotate(' + angle + 'rad)',
      })
    }
  }

  choose(0, true)
  return {
    open,
    hide,
    project,
    onScroll(fn) {
      dialog.addEventListener('scroll', fn, { passive: true })
    },
    scroll() {
      return dialog.scrollTop
    },
    layout(narrow, extra) {
      if (range !== extra) {
        range = extra
        dialog.classList.toggle('scrolling', extra > 0)
        dialog.style.setProperty('--overflow', extra + 'px')
        dialog.scrollTop = 0
      }
      if (single !== narrow) {
        single = narrow
        refresh()
        if (!dialog.hidden && document.activeElement.closest('[hidden]')) {
          close.focus({ preventScroll: true })
        }
      }
      return single ? (reading ? 1 : -1) : 0
    },
  }
}
