import { html } from "jsx-async-runtime";

/**
 * Renders a stream of trusted markup without escaping, chunk by chunk as it arrives,
 * e.g. a `fetch` body. `html()` accepts strings only, so every decoded chunk is wrapped on its own.
 * A chunk may end inside a tag: that's fine, as the chunks are written one after another.
 *
 * Reads the stream with a reader, so it also works in browsers which can't iterate streams.
 * If rendering stops early, e.g. because the client went away, the stream is cancelled.
 * A missing body (e.g. a 204 response) renders nothing.
 *
 * Never pass untrusted markup: it is rendered as is.
 *
 * @param {ReadableStream<BufferSource> | null} body
 */
export default async function* streamHtml(body) {
  if (!body) {
    return;
  }
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  let done = false;
  try {
    while (true) {
      const result = await reader.read();
      if (result.done) {
        done = true;
        return;
      }
      yield html(result.value);
    }
  } finally {
    if (!done) {
      // Rejects if the stream failed: the render already has that error.
      await reader.cancel().catch(() => {});
    }
  }
}
