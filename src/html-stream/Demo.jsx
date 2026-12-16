import streamHtml from "../@helpers/streamHtml";

/**
 * Fetches the fragment twice and renders it as markup and as escaped text.
 * The same component runs on the server and in the browser.
 *
 * @param {{ url: string, now: () => number }} props
 */
export default function Demo({ url, now }) {
  const start = now();
  return (
    <>
      <div class="hs-columns">
        <section>
          <h2>
            <code>{"{streamHtml(response.body)}"}</code>
          </h2>
          <p>Rendered as markup while it arrives.</p>
          <div class="sx-card">
            <Trusted url={url} />
          </div>
        </section>
        <section>
          <h2>
            <code>{"{decode(response.body)}"}</code>
          </h2>
          <p>Escaped like any text: the source.</p>
          <div class="sx-card hs-source">
            <pre>
              <Escaped url={url} />
            </pre>
          </div>
        </section>
      </div>
      <Done start={start} now={now} />
    </>
  );
}

/**
 * Fetches the fragment once the markup above is sent.
 * fetch() resolves with the headers, so the body is streamed on as it arrives:
 * streamHtml() wraps every decoded chunk in html().
 */
async function Trusted({ url }) {
  const response = await fetchFragment(url);
  return streamHtml(response.body);
}

/**
 * Fetches the fragment again, as a response body can be read only once.
 * Bytes can't be rendered, so the stream is decoded to text chunks, which are escaped.
 */
async function Escaped({ url }) {
  const response = await fetchFragment(url);
  return decode(response.body);
}

/** @param {ReadableStream<BufferSource>} body */
function decode(body) {
  return body.pipeThrough(new TextDecoderStream());
}

/**
 * Fails for an error page, e.g. a 404: its markup must not be embedded.
 * The timeout also covers the body, so a stalled fragment can't keep the render waiting forever.
 */
async function fetchFragment(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(`Fetching ${url} failed: ${response.status}`);
  }
  return response;
}

/** Rendered after both fragments are finished. */
function Done({ start, now }) {
  return <output class="sx-done">All done after {Math.round(now() - start)} ms</output>;
}
