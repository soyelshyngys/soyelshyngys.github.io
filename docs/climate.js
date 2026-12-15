// Fixed downtown Astana coordinates. No browser location or visitor timezone needed.
const latitude = 51.13
const longitude = 71.43
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Almaty',
  hour: '2-digit',
  minute: '2-digit',
})
const minute = 60_000
const radians = Math.PI / 180

// NOAA's fractional-year approximation, using UTC so the hour angle needs
// only the longitude and equation of time. https://gml.noaa.gov/grad/solcalc/solareqns.PDF
function solarElevation(t) {
  const year = new Date(t).getUTCFullYear()
  const start = Date.UTC(year, 0, 1)
  const a = (2 * Math.PI * (t - start - 12 * 60 * minute)) / (Date.UTC(year + 1, 0, 1) - start)
  const { sin, cos } = Math
  const equation =
    229.18 *
    (0.000075 +
      0.001868 * cos(a) -
      0.032077 * sin(a) -
      0.014615 * cos(2 * a) -
      0.040849 * sin(2 * a))
  const decl =
    0.006918 -
    0.399912 * cos(a) +
    0.070257 * sin(a) -
    0.006758 * cos(2 * a) +
    0.000907 * sin(2 * a) -
    0.002697 * cos(3 * a) +
    0.00148 * sin(3 * a)
  const angle = (((((t - start) / minute) % 1440) + equation) / 4 + longitude - 180) * radians
  const lat = latitude * radians
  return Math.asin(sin(lat) * sin(decl) + cos(lat) * cos(decl) * cos(angle)) / radians
}

function smoothstep(low, high, value) {
  const x = Math.max(0, Math.min(1, (value - low) / (high - low)))
  return x * x * (3 - 2 * x)
}

export function climateAt(date = new Date(), weather = null) {
  const elevation = solarElevation(+date)
  const daylight = smoothstep(-6, 10, elevation)
  const twilight = smoothstep(-10, -1, elevation) * (1 - smoothstep(-1, 10, elevation))
  return { time: clock.format(date), elevation, daylight, twilight, weather }
}

// Open-Meteo supplies model estimates at 15-minute intervals. Rain and snow
// values below are visual strengths for WMO codes, not precipitation totals.
// https://open-meteo.com/en/docs  •  https://creativecommons.org/licenses/by/4.0/
const endpoint =
  'https://api.open-meteo.com/v1/forecast?latitude=' +
  latitude +
  '&longitude=' +
  longitude +
  '&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m&wind_speed_unit=ms&timeformat=unixtime'

const conditions = new Map([
  [0, ['Clear']],
  [1, ['Mainly clear']],
  [2, ['Partly cloudy']],
  [3, ['Overcast']],
  [45, ['Fog']],
  [48, ['Freezing fog']],
  [51, ['Light drizzle', 0.13]],
  [53, ['Drizzle', 0.2]],
  [55, ['Dense drizzle', 0.29]],
  [56, ['Freezing drizzle', 0.16]],
  [57, ['Freezing drizzle', 0.27]],
  [61, ['Light rain', 0.33]],
  [63, ['Rain', 0.62]],
  [65, ['Heavy rain', 1]],
  [66, ['Freezing rain', 0.36]],
  [67, ['Freezing rain', 0.86]],
  [71, ['Light snow', 0, 0.32]],
  [73, ['Snow', 0, 0.65]],
  [75, ['Heavy snow', 0, 1]],
  [77, ['Snow grains', 0, 0.18]],
  [80, ['Light showers', 0.3]],
  [81, ['Showers', 0.63]],
  [82, ['Heavy showers', 1]],
  [85, ['Snow showers', 0, 0.44]],
  [86, ['Heavy snow showers', 0, 0.92]],
  [95, ['Thunderstorm', 0.72]],
  [96, ['Storm with hail', 0.85]],
  [97, ['Heavy thunderstorm', 1]],
  [99, ['Storm with hail', 1]],
])

export function weatherAt(current, now = Date.now()) {
  if (!current) return null
  const {
    time,
    weather_code: code,
    temperature_2m: temp,
    cloud_cover: cover,
    wind_speed_10m: wind,
  } = current
  if (![time, temp, cover, wind].every(Number.isFinite) || !conditions.has(code)) return null
  const observedAt = time * 1000
  const age = now - observedAt
  if (
    age < -minute ||
    age >= 30 * minute ||
    Math.abs(temp) > 100 ||
    cover < 0 ||
    cover > 100 ||
    wind < 0 ||
    wind > 150
  ) {
    return null
  }
  const [label, rain = 0, snow = 0] = conditions.get(code)
  return { temperature: Math.round(temp), label, cloud: cover / 100, rain, snow, wind, observedAt }
}

// The room opens immediately. A slow or unavailable feed never blocks solar
// lighting. Recheck freshness when returning to a suspended tab.
export function watchClimate(onChange) {
  const cacheKey = 'astana-weather-v1'
  let current = null
  let nextFetch = 0
  let request = null
  let timer
  let stopped = false
  try {
    const cached = JSON.parse(sessionStorage.getItem(cacheKey))
    if (weatherAt(cached)) {
      current = cached
      nextFetch = current.time * 1000 + 15 * minute
    }
  } catch {} // Storage can be unavailable in privacy mode.

  function emit() {
    const now = Date.now()
    onChange(climateAt(now, weatherAt(current, now)))
  }

  async function refresh() {
    request = new AbortController()
    const timeout = setTimeout(() => request.abort(), 5000)
    try {
      const response = await fetch(endpoint, {
        signal: request.signal,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      })
      if (!response.ok) return
      const data = (await response.json()).current
      if (stopped || !weatherAt(data)) return
      current = data
      try {
        sessionStorage.setItem(cacheKey, JSON.stringify(data))
      } catch {}
    } catch {
      return // The clock keeps running. Any older reading expires on the next tick.
    } finally {
      clearTimeout(timeout)
      request = null
    }
    if (!document.hidden) emit()
  }

  function tick() {
    clearTimeout(timer)
    if (stopped || document.hidden) return
    const now = Date.now()
    emit()
    if (!request && now >= nextFetch) {
      nextFetch = now + 15 * minute
      refresh()
    }
    timer = setTimeout(tick, minute - (now % minute))
  }

  document.addEventListener('visibilitychange', tick)
  if (document.hidden) emit()
  else tick()
  return () => {
    stopped = true
    document.removeEventListener('visibilitychange', tick)
    clearTimeout(timer)
    request?.abort()
  }
}
