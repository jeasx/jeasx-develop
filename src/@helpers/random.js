// Seeded pseudo random numbers for games: server and browser compute the same values
// from the same seed, so a course or track rendered on the server continues in the browser.

/**
 * One step of a tiny seeded generator (mulberry32): returns a number in [0, 1)
 * and the seed for the next step. Keep the seed in the state to make runs reproducible.
 *
 * @param {number} seed
 * @returns {{ value: number, seed: number }}
 */
export function randomStep(seed) {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { value: ((t ^ (t >>> 14)) >>> 0) / 4294967296, seed };
}

/**
 * Returns a function which yields the next number in [0, 1) of the sequence for the seed.
 *
 * @param {number} seed
 */
export function seededRandom(seed) {
  return () => {
    const step = randomStep(seed);
    seed = step.seed;
    return step.value;
  };
}

/**
 * A stable pseudo random number in [0, 1) for up to three integers, e.g. the tile of a grid.
 * Unlike a generator, it needs no state: the same integers always give the same number.
 *
 * @param {number} a
 * @param {number} b
 * @param {number} [c]
 */
export function hashInts(a, b, c = 0) {
  let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
