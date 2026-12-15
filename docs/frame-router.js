// Adapted from the public FrameBench historical.mjs (Apache-2.0).
// See frame-sources.txt. Compute the same signed score and mean probability
// against all other generators for a visual scale in the portfolio.
import { model } from './frame-model.js'

export function probability(scores, a, b) {
  if (a === b || !Number.isFinite(scores[a]) || !Number.isFinite(scores[b])) {
    throw new Error('Choose two distinct generators')
  }
  return 1 / (1 + Math.exp(scores[b] - scores[a]))
}

export function predict(prompt) {
  if (!prompt.trim()) return null
  const { generators, coefficients, vocabulary } = model
  const words = prompt.toLowerCase().match(/[\p{L}\p{N}_]{2,}/gu) || []
  const terms = words.concat(words.slice(1).map((word, i) => words[i] + ' ' + word))
  const counts = new Map()
  for (const term of terms) counts.set(term, (counts.get(term) || 0) + 1)
  const features = []
  vocabulary.names.forEach((term, i) => {
    if (counts.has(term)) features.push([i, counts.get(term) * vocabulary.idf[i]])
  })
  const norm = Math.hypot(...features.map((f) => f[1]))
  const scores = Object.fromEntries(
    generators.map((generator, index) => {
      const row = coefficients[index]
      const shift = features.reduce((sum, [i, value]) => sum + row[i + 1] * (value / norm), 0)
      return [generator, row[0] + shift]
    }),
  )
  const ranking = generators.slice().sort((a, b) => scores[b] - scores[a] || (a < b ? -1 : 1))
  const estimates = Object.fromEntries(
    ranking.map((name) => {
      const others = ranking.filter((other) => other !== name)
      return [
        name,
        others.reduce((sum, other) => sum + probability(scores, name, other), 0) / others.length,
      ]
    }),
  )
  return { scores, ranking, estimates, features: features.map(([i]) => vocabulary.names[i]) }
}
