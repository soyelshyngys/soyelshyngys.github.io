// In-browser inference port of product_matcher/ranking.py and offers.py.
// Query and candidate fields stay in memory on the visitor's device.
import { weights, fold } from './match-weights.js'

export { weights }

export function normalize(text) {
  return Array.from(text.normalize('NFKC'), (c) => fold[c] ?? c.toLowerCase())
    .join('')
    .replaceAll('ё', 'е')
    .trim()
    .replace(/\s+/gu, ' ')
}
const words = (title) => new Set(normalize(title).match(/[\p{L}\p{N}]+/gu) || [])

function triples(title) {
  const text = Array.from(' ' + normalize(title) + ' ')
  const out = new Set()
  for (let i = 0; i < text.length - 2; i++) out.add(text.slice(i, i + 3).join(''))
  return out
}

const sum = (values) => values.reduce((total, x) => total + x, 0)
const intersection = (left, right) => [...left].filter((value) => right.has(value))
const order = (a, b) => (a.offer.sku < b.offer.sku ? -1 : a.offer.sku > b.offer.sku ? 1 : 0)

export function rank(query, offers, limit = 30) {
  const source = words(query.title)
  const chars = triples(query.title)
  const brand = normalize(query.brand)
  const part = normalize(query.part)
  const counts = new Map()
  const sets = offers.map((offer) => words(offer.title))
  for (const tokens of sets) {
    for (const word of tokens) counts.set(word, (counts.get(word) || 0) + 1)
  }
  const idf = (word) => 1 + Math.log((1 + offers.length) / (1 + (counts.get(word) || 0)))
  const rows = offers.map((offer, index) => {
    const tokens = sets[index]
    const target = triples(offer.title)
    const same = brand !== '' && brand === normalize(offer.brand)
    const code = normalize(offer.part)
    const denominator = sum([...new Set([...source, ...tokens])].map(idf))
    const features = [
      intersection(chars, target).length / Math.max(1, Math.sqrt(chars.size * target.size)),
      denominator ? sum(intersection(source, tokens).map(idf)) / denominator : 0,
      +same,
      Number(same && part !== '' && part === code),
      Number(part !== '' && code !== '' && part !== code),
    ]
    const terms = features.map((x, i) => x * weights[i])
    return { offer, features, terms, score: sum(terms), priority: 0 }
  })
  // Reciprocal-rank fusion, with exact-identifier retrieval.
  for (const field of [0, 1]) {
    rows
      .filter((r) => r.features[field] > 0)
      .sort((a, b) => b.features[field] - a.features[field] || order(a, b))
      .slice(0, limit)
      .forEach((row, i) => {
        row.priority += 1 / (26 + i)
      })
  }
  for (const row of rows) row.priority += row.features[3]
  return rows
    .filter((r) => r.priority > 0)
    .sort((a, b) => b.priority - a.priority || order(a, b))
    .slice(0, limit)
    .sort((a, b) => b.score - a.score || order(a, b))
}
