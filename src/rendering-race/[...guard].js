import sleep from "../@helpers/sleep";
import { parseSettings } from "./settings";

/**
 * @typedef {import("../types").ThisContext & {
 *   settings: ReturnType<typeof parseSettings> }} RaceContext
 */

/**
 * Simulates the network: every request of a race first waits as long as it would travel.
 *
 * @this {RaceContext}
 * @param {import("../types").RouteProps} props
 */
export default async function ({ request, reply }) {
  this.settings = parseSettings(/** @type {Record<string, unknown>} */ (request.query));
  // Neither the page with the race nor static files like index.css are part of it.
  if (request.path !== "/rendering-race" && !reply.file) {
    // Each race has to start from scratch.
    reply.header("cache-control", "no-store");
    await sleep(this.settings.network.latency);
  }
}
