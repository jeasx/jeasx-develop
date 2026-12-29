import { readNotes, writeNotes } from "./cookie";
import { DEFAULT_NOTES, MAX_CHANGES, reduce } from "./state";

/**
 * Applies the changes the service worker collected and returns all notes as JSON.
 *
 * The service worker also sends the notes it got last time. They only count if the server has
 * none, e.g. as the cookie expired: otherwise the visitor would lose all notes on both sides.
 *
 * @param {import("../types").RouteProps} props
 */
export default function ({ request, reply }) {
  reply.header("cache-control", "private, no-store");
  if (request.method !== "POST") {
    return reply.status(405).header("allow", "POST").send();
  }

  const { notes, changes } = /** @type {Record<string, unknown>} */ (request.body ?? {});
  if (!Array.isArray(changes)) {
    // The service worker keeps its changes after an error, so nothing gets lost.
    return reply.status(400).send();
  }

  const saved = readNotes(request);
  const current = changes
    .slice(0, MAX_CHANGES)
    .reduce(reduce, saved ?? restore(notes) ?? DEFAULT_NOTES);
  if (!saved || changes.length > 0) {
    writeNotes(reply, current);
  }
  return current;
}

/**
 * Checks the notes of the service worker by adding them one by one, starting with the oldest.
 *
 * @param {unknown} notes
 */
function restore(notes) {
  return Array.isArray(notes)
    ? notes.slice(0, MAX_CHANGES).reverse().reduce(reduce, [])
    : undefined;
}
