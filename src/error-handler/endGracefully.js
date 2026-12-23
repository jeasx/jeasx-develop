/**
 * Passes a stream through chunk by chunk, but ends it cleanly if it fails midway:
 * appends what the fallback returns for the error and closes the stream. Otherwise
 * the connection would be cut, which some browsers (e.g. Safari on iOS) answer with
 * a blank "network error" page.
 *
 * @param {ReadableStream} stream
 * @param {(error: unknown) => string | Promise<string>} fallback
 */
export default function endGracefully(stream, fallback) {
  const reader = stream.getReader();
  // Once the client is gone, the controller is closed: using it again would throw.
  let cancelled = false;
  return new ReadableStream({
    async pull(controller) {
      try {
        const { done, value } = await reader.read();
        if (cancelled) {
          return;
        }
        if (done) {
          controller.close();
        } else {
          controller.enqueue(value);
        }
      } catch (error) {
        if (cancelled) {
          return;
        }
        try {
          const markup = await fallback(error);
          if (!cancelled) {
            controller.enqueue(markup);
          }
        } finally {
          if (!cancelled) {
            controller.close();
          }
        }
      }
    },
    cancel(reason) {
      cancelled = true;
      return reader.cancel(reason);
    },
  });
}
