import { projects } from './projects.js'

export const trainingViews = { bike: 'Bike', run: 'Run', race: 'Race day', watch: 'Watch' }

export const isTrainingView = (view) => Object.hasOwn(trainingViews, view)

// URL fragments are public bookmarks. Internal actions follow the object names in the room.
const actions = new Map([
  ['#notebook', 'book'],
  ['#triathlon', 'bike'],
  ['#running', 'run'],
  ['#race', 'race'],
  ['#watch', 'watch'],
  ['#window', 'snow'],
  ['#contact', 'contact'],
  ['#reader', 'reader'],
  ['#projects', 'work'],
  ['#desktop', 'desktop'],
  ['#replay', 'replay'],
  ['#keyboard', 'keys'],
  ['#headphones', 'phones'],
  ['#ultra', 'ultra'],
  ...projects.map(({ id }, index) => ['#' + id, 'disk-' + index]),
])
const hashes = new Map([...actions].map(([hash, action]) => [action, hash]))

export const actionForHash = (hash) => actions.get(hash) ?? 'home'

export const hashForAction = (action) => hashes.get(action) ?? ''

export function escapeAction(view, selected) {
  if (view === 'work' && selected >= 0) return 'eject'
  if (view === 'replay') return 'race'
  if (view === 'ultra') return 'run'
  return 'home'
}

// A disk can be selected while it is still sliding into the drive. Only the
// project already on the monitor is ready to open.
export function tapAction(view, hit, selected, displayed) {
  if (!view) return hit === 'work' ? 'desktop' : hit
  if (view === 'work') {
    if (hit?.startsWith('disk-')) return hit
    if (hit === 'drive' && selected >= 0) return 'eject'
    if (hit === 'work' && displayed >= 0) return 'try-' + projects[displayed].id
    if (!hit && selected < 0) return 'home'
    return
  }
  if (view === 'race' && hit === 'race') return 'flip'
  if (view === 'watch' && hit === 'watch') return 'timer-toggle'
  if (view === 'keys' && hit?.startsWith('note-')) return
  if (isTrainingView(view) && isTrainingView(hit)) return hit
  if (hit === 'lamp' || hit === 'sound') return hit
  if (hit !== view) return 'home'
}
