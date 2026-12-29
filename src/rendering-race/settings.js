/** How long the server needs to load the data, as a factor for the times in data.js. */
export const DATA = [
  { id: "fast", name: "Fast", factor: 0.3 },
  { id: "normal", name: "Normal", factor: 1 },
  { id: "slow", name: "Slow", factor: 2 },
];

/** How long each request travels to the server and back, in milliseconds. */
export const NETWORK = [
  { id: "fast", name: "Fast", latency: 20 },
  { id: "mobile", name: "Mobile", latency: 150 },
  { id: "far", name: "Far away", latency: 400 },
];

/**
 * Reads the settings from the query, which only picks from the lists above. So nobody can
 * make the server wait forever.
 *
 * @param {Record<string, unknown>} query
 */
export function parseSettings({ data, network, js }) {
  return {
    data: DATA.find(({ id }) => id === data) ?? DATA[1],
    network: NETWORK.find(({ id }) => id === network) ?? NETWORK[1],
    /** Whether the three pages may run JavaScript. */
    js: js !== "off",
  };
}

/** @param {ReturnType<typeof parseSettings>} settings */
export function toQuery({ data, network, js }) {
  return `?data=${data.id}&network=${network.id}${js ? "" : "&js=off"}`;
}
