/** The three pages which compete. */
export const LANES = [
  {
    id: "waiting",
    name: "Wait",
    text: "The server waits for all data, then sends the page.",
  },
  {
    id: "streaming",
    name: "Stream",
    text: "Jeasx sends each part as soon as it's ready.",
  },
  {
    id: "browser",
    name: "Single-page app",
    /** For the chart, which has little room. */
    short: "SPA",
    text: "An empty page loads a script, which fetches the data, like many React or Vue apps.",
  },
];

/** What the race looks for in each page, see "Shop.jsx". */
export const PARTS = [
  { id: "frame", name: "Header" },
  { id: "product", name: "Product" },
  { id: "reviews", name: "Reviews" },
  { id: "suggestions", name: "Suggestions" },
];

/**
 * @typedef {{ first?: number, complete?: number }} Result Times in milliseconds: when something
 *   was there, and everything. Undefined if that never happened.
 */

/** @param {number} time in milliseconds */
export const seconds = (time) => `${(time / 1000).toFixed(2)} s`;

/**
 * Sums up a race in words.
 *
 * @param {Record<string, Result>} results by the id of the lane
 */
export function verdict({ waiting, streaming, browser }) {
  if ([waiting, streaming].some(({ complete }) => complete === undefined)) {
    return "Not all pages were loaded. Is the server still running?";
  }
  const [waited, streamed] = /** @type {number[]} */ ([waiting.first, streaming.first]);
  const head = `Streaming showed something after ${seconds(streamed)}, ${seconds(waited - streamed)} earlier than waiting, although the server had the same work to do.`;
  if (browser.complete === undefined) {
    return `${head} The single-page app stays empty without JavaScript.`;
  }
  const behind = browser.complete - /** @type {number} */ (streaming.complete);
  return behind > 50
    ? `${head} The single-page app was complete ${seconds(behind)} after streaming, as it needs three trips to the server instead of one.`
    : `${head} With a network this fast, the single-page app was complete at about the same time.`;
}
