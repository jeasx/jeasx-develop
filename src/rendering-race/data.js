import sleep from "../@helpers/sleep";

/** The parts of the page which need data, and how long it takes to load, in milliseconds. */
const SOURCES = {
  product: {
    time: 300,
    value: {
      name: "Firefly lantern",
      icon: "🏮",
      price: 39,
      text: "Warm light for long evenings.",
    },
  },
  reviews: {
    time: 900,
    value: [
      { name: "Ada", stars: 5, text: "Brighter than expected!" },
      { name: "Linus", stars: 4, text: "Survived a week of rain." },
    ],
  },
  suggestions: {
    time: 1800,
    value: [
      { name: "Tent", icon: "⛺️", price: 129 },
      { name: "Compass", icon: "🧭", price: 24 },
      { name: "Kettle", icon: "🫖", price: 32 },
    ],
  },
};

/** @typedef {keyof typeof SOURCES} Source */

/** The time until all data is loaded if everything starts at once. */
export const LONGEST = Math.max(...Object.values(SOURCES).map(({ time }) => time));

/**
 * Loads the data of one part, like a slow database would.
 *
 * @template {Source} T
 * @param {T} source
 * @param {{ data: { factor: number } }} settings
 * @returns {Promise<(typeof SOURCES)[T]["value"]>}
 */
export async function load(source, { data }) {
  await sleep(SOURCES[source].time * data.factor);
  return SOURCES[source].value;
}

/**
 * @param {unknown} source
 * @returns {source is Source}
 */
export const isSource = (source) => Object.keys(SOURCES).includes(/** @type {string} */ (source));
