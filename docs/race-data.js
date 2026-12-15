const names = { swim: 'Swim', bike: 'Bike', run: 'Run' }
const colors = { swim: '#65ece2', bike: '#ffbb5e', run: '#ff7c78' }
const course = { swim: '1.9 km', bike: '90 km', run: '21.1 km' }
const two = (n) => String(n).padStart(2, '0')

export const clock = (sec) => {
  const s = Math.max(0, Math.floor(sec))
  return Math.floor(s / 3600) + ':' + two(Math.floor(s / 60) % 60) + ':' + two(s % 60)
}

export const split = (t) => (t >= 3600 ? clock(t) : clock(t).slice(2))

export const gap = (a, b) => b[0] - a[0] > 15

export function timeSections(tracks) {
  const stages = []
  for (const { id, offset, points } of tracks) {
    const end = offset + points.at(-1)[0]
    const last = stages.at(-1)
    if (last) {
      stages.push({
        id: id === 'bike' ? 't1' : 't2',
        name: id === 'bike' ? 'T1' : 'T2',
        start: last.end,
        end: offset,
        duration: offset - last.end,
        color: '#c4b6de',
        before: last,
        after: names[id],
      })
    }
    stages.push({
      id,
      start: offset,
      end,
      duration: end - offset,
      points,
      color: colors[id],
      name: names[id],
      course: course[id],
    })
  }
  return stages
}

// Time is the independent axis. A rider can stop, retrace a road or pass
// the same point on multiple laps without jumping ahead in the replay.
function interpolate(points, t) {
  let lo = 0
  let hi = points.length - 1
  while (hi - lo > 1) {
    const mid = (hi + lo) >> 1
    if (points[mid][0] <= t) lo = mid
    else hi = mid
  }
  const a = points[lo]
  const b = points[hi]
  const f = (t - a[0]) / (b[0] - a[0])
  const mix = (k) => a[k] + f * (b[k] - a[k])
  return {
    index: lo,
    x: mix(1),
    y: mix(2),
    distance: mix(3),
    altitude: a[4] === null ? null : mix(4),
    estimated: gap(a, b) && f > 0 && f < 1,
  }
}

export function position(progress, sections) {
  const time = Math.max(0, Math.min(progress, sections.at(-1).end))
  const stage = sections.find((s) => time < s.end) || sections.at(-1)
  const elapsed = time - stage.start
  if (!stage.points) return { stage, time, elapsed }
  const { points, id, duration } = stage
  const fix = interpolate(points, elapsed)
  if (stage.byDistance) return { stage, time, elapsed, ...fix, estimated: false, speed: null }
  // Derive an approximate rolling pace from distance, avoiding brief GPS spikes.
  const half = id === 'swim' ? 60 : 30
  const left = Math.max(0, elapsed - half)
  const right = Math.min(duration, elapsed + half)
  const first = interpolate(points, left)
  const last = interpolate(points, right)
  let speed = elapsed < 5 ? null : (last.distance - first.distance) / (right - left)
  for (let i = first.index; i <= last.index; i++) {
    if (gap(points[i], points[i + 1])) {
      speed = null
      break
    }
  }
  return { stage, time, elapsed, ...fix, speed }
}

export function pace(id, speed) {
  if (!speed || speed < 0.1) return '—'
  if (id === 'bike') return (speed * 3.6).toFixed(1)
  const s = Math.round((id === 'swim' ? 100 : 1000) / speed)
  return Math.floor(s / 60) + ':' + two(s % 60)
}

// The long run has no time channel. Use a cumulative distance axis and
// keep each continuous section in its own frame, with no phantom links.
export function distanceSections(paths) {
  let offset = 0
  return paths.map((rows, i) => {
    const start = offset
    const metres = rows.at(-1)[0]
    const number = two(i + 1)
    const points = rows.map(([m, x, y, height]) => [m, x, y, start + m, height])
    offset += metres
    return {
      id: 'part-' + number,
      name: number,
      byDistance: true,
      points,
      start,
      end: offset,
      color: i % 2 ? '#ffa57b' : '#ffca77',
      metres,
    }
  })
}
