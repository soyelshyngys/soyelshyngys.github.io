const two = (n) => String(n).padStart(2, '0')

export function duration(ms) {
  const s = Math.floor(ms / 1000)
  return two(Math.floor(s / 60)) + ':' + two(s % 60) + '.' + (Math.floor(ms / 100) % 10)
}

// Keep the timestamp of each start. A trip around the room or a throttled
// background tab should never add or subtract time from the stopwatch.
export function chronograph() {
  let start = null
  let held = 0
  let split = 0
  let count = 0
  const laps = []
  const total = (now) => held + (start === null ? 0 : Math.max(0, now - start))
  return {
    elapsed: total,
    get running() {
      return start !== null
    },
    get count() {
      return count
    },
    get laps() {
      return laps.slice()
    },
    toggle(now) {
      if (start === null) start = now
      else {
        held = total(now)
        start = null
      }
    },
    lap(now) {
      if (start === null) return
      const time = total(now)
      laps.unshift({ lap: ++count, split: time - split, total: time })
      if (laps.length > 8) laps.pop()
      split = time
    },
    reset() {
      start = null
      held = split = count = 0
      laps.length = 0
    },
  }
}
