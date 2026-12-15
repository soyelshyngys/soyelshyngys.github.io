// A fixed seed keeps the room's textures, sketches and music repeatable.
// Each caller owns its stream so adding detail to one object cannot change another.
export function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}
