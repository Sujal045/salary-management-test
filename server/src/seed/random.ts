export type Random = ReturnType<typeof createRandom>

/** Random-looking numbers that are the same every time for the same seed (the mulberry32 method). */
export function createRandom(seed: number) {
  let state = seed

  /** A number from 0 up to, but not including, 1. */
  function next() {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), state | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32
  }

  return {
    chance: (probability: number) => next() < probability,
    between: (min: number, max: number) => min + next() * (max - min),
    /** A whole number, with both ends included. */
    whole: (min: number, max: number) => min + Math.floor(next() * (max - min + 1)),
    pick: <T>(items: T[]) => items[Math.floor(next() * items.length)]!,
    /** Items with a higher weight are picked more often. */
    pickWeighted<T extends { weight: number }>(items: T[]) {
      let remaining = next() * items.reduce((sum, item) => sum + item.weight, 0)
      return items.find((item) => (remaining -= item.weight) < 0) ?? items[0]!
    },
  }
}
