/**
 * Returns a signal for the slow calls of a request, e.g. `fetch(url, { signal })`.
 * It aborts when the client closes the connection, and after `timeout` milliseconds if given.
 *
 * Rendering doesn't stop a pending call when the client goes away: it stops once the call
 * settles. Without this signal, a slow call keeps running (and the render in memory)
 * for a visitor who already left.
 *
 * Only use it for calls of this one request. A call whose result other requests share,
 * e.g. through "./cache.js", must not be aborted when one of the visitors leaves.
 *
 * @param {import("fastify").FastifyRequest} request
 * @param {number} [timeout] Milliseconds until the signal aborts with a TimeoutError.
 * @returns {AbortSignal}
 */
export default function requestSignal(request, timeout) {
  const controller = new AbortController();
  const disconnect = () => controller.abort(new Error("Client disconnected"));
  // "close" also fires once the response is sent: then aborting is harmless, nothing waits.
  if (request.raw.destroyed) {
    disconnect();
  } else {
    request.raw.once("close", disconnect);
  }
  return timeout === undefined
    ? controller.signal
    : AbortSignal.any([controller.signal, AbortSignal.timeout(timeout)]);
}
