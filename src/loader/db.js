// A stand-in for a database: every query takes a while and is written to a log, so the page can
// show how many queries a request ran.

import sleep from "../@helpers/sleep";

/** @typedef {{ id: number, name: string, role: string, hue: number }} User */
/** @typedef {{ id: number, hue: number, start: number, ms: number }} Query a query for a user */

/** @type {User[]} */
const USERS = [
  { id: 1, name: "Ada", role: "Engineer", hue: 330 },
  { id: 2, name: "Grace", role: "Admiral", hue: 200 },
  { id: 3, name: "Linus", role: "Maintainer", hue: 40 },
  { id: 4, name: "Margaret", role: "Director", hue: 140 },
];

const DELAY = 60;

/**
 * Loads a user and logs the query.
 *
 * @param {number} id
 * @param {Query[]} log
 * @returns {Promise<User | undefined>}
 */
export async function findUser(id, log) {
  const start = performance.now();
  await sleep(DELAY);
  const user = USERS.find((user) => user.id === id);
  log.push({ id, hue: user?.hue ?? 0, start, ms: performance.now() - start });
  return user;
}
