import { projects } from './projects.js'

// One program per disk. A direct URL also works without a WebGL context.
const programs = {
  tumour: { load: () => import('./scan-lab.js'), styles: ['./scan-lab.css?v=e9b2f347f50d'] },
  matcher: { load: () => import('./match-lab.js'), styles: ['./match-lab.css?v=eeec981e05f3'] },
  snowfall: {
    load: () => import('./snow-lab.js'),
    styles: ['./snow-lab.css?v=ee78a759e126'],
    usesWindow: true,
  },
  whisper: {
    load: () => import('./voice-lab.js'),
    styles: ['./voice-lab.css?v=526d0381c40a', './dictate.css?v=4ede9df4ae83'],
    disposeOnTabChange: true,
  },
  framebench: { load: () => import('./frame-lab.js'), styles: ['./frame-lab.css?v=cc9d20063798'] },
}

function style(href) {
  if (!href || document.querySelector('link[href="' + href + '"]')) return
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = href
  document.head.append(link)
}

export function program(hash) {
  const match = /^#(try|notes)-([a-z]+)$/.exec(hash)
  if (!match || !Object.hasOwn(programs, match[2])) return null
  return {
    notes: match[1] === 'notes',
    project: projects.find((project) => project.id === match[2]),
  }
}

export function labWindow(dialog, { weather, duck, back, change }) {
  let current
  let suspended
  let generation = 0

  // Keep a visitor's edits and threshold while they consult the journal.
  // The microphone is always disposed on navigation, including tab changes.
  function clear(preserve = false) {
    ++generation
    if (preserve && current?.mounted && !current.notes) {
      current.top = current.body.scrollTop
      suspended = current
    } else current?.dispose?.()
    if (!preserve) {
      suspended?.dispose?.()
      suspended = null
    }
    current = null
    duck(false)
    weather(null)
  }

  function close() {
    if (!dialog.open) return
    clear()
    dialog.close()
    dialog.replaceChildren()
  }

  dialog.addEventListener('cancel', (e) => {
    e.preventDefault()
    back()
  })
  dialog.addEventListener('click', (e) => {
    const button = e.target.closest('[data-panel]')
    if (!button) return
    const tab = button.dataset.panel
    if (tab === 'exit') back()
    else if (button.getAttribute('aria-pressed') !== 'true') {
      change('#' + tab + '-' + dialog.dataset.disk)
    }
  })

  async function open({ project, notes }, windowView) {
    const disk = programs[project.id]
    const sameDisk = dialog.dataset.disk === project.id && !disk.disposeOnTabChange
    clear(sameDisk && (notes || !!suspended))
    const serial = generation
    if (!notes) disk.styles.forEach(style)
    const split = disk.usesWindow && !notes
    dialog.className = split ? 'forecast ' + (windowView ? 'room-sky' : 'flat-sky') : ''
    dialog.dataset.disk = project.id
    dialog.style.setProperty('--accent', project.accent)
    dialog.innerHTML = `<div class="lab-screen">
     <div class="lab-bar"><strong id="lab-name">${project.name}</strong><button data-panel="exit" aria-label="Close project">×</button></div>
     <div class="lab-tabs"><button data-panel="try" aria-pressed="${!notes}">Demo</button><button data-panel="notes" aria-pressed="${notes}">Journal</button>
       <a href="${project.url}" rel="noopener noreferrer" target="_blank">Source ↗</a></div>
     <div class="lab-body" tabindex="0" aria-label="${notes ? 'Engineering journal' : 'Interactive demo'}"><p role="status">Opening disk…</p></div>
   </div>${split ? '<span id="lab-weather"></span>' : ''}`
    if (!dialog.open) dialog.showModal()
    dialog.querySelector('[aria-pressed=true]').focus({ preventScroll: true })
    const body = dialog.querySelector('.lab-body')

    function present(report) {
      dialog.dataset.sky = report.mode
      dialog.querySelector('#lab-weather').textContent = report.caption + ' · Astana'
      if (windowView) weather(report)
    }

    if (!notes && suspended) {
      current = suspended
      suspended = null
      body.replaceWith(current.body)
      current.body.scrollTop = current.top
      if (split && current.report) present(current.report)
      return
    }
    const panel = (current = { body, notes })
    try {
      const app = await (notes ? import('./field-notes.js') : disk.load())
      if (serial !== generation) return
      body.replaceChildren()
      panel.dispose = app.mount(body, {
        project,
        duck,
        weather: (report) => {
          panel.report = report
          if (panel === current && split) present(report)
        },
      })
      panel.mounted = true
    } catch (error) {
      if (serial !== generation) return
      console.error(error)
      body.innerHTML =
        '<p role="alert">Couldn’t open this disk. Check the connection or try the source above.</p><button>Try again</button>'
      body.querySelector('button').onclick = () => open({ project, notes }, windowView)
    }
  }

  return { open, close }
}
