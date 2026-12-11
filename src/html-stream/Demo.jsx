import { html } from "jsx-async-runtime";

/**
 * Fetches the fragment twice and renders it as markup and as escaped text.
 * The same component runs on the server and in the browser.
 *
 * @param {{ url: string, fetch?: (url: string) => Promise<Response>, now: () => number }} props
 */
export default function Demo({ url, fetch = globalThis.fetch, now }) {
  const start = now();
  return (
    <>
      <div class="hs-columns">
        <section>
          <h2>
            <code>{"{html(response.body)}"}</code>
          </h2>
          <p>Rendered as markup while it arrives.</p>
          <div class="sx-card">
            <Trusted url={url} fetch={fetch} />
          </div>
        </section>
        <section>
          <h2>
            <code>{"{response.body}"}</code>
          </h2>
          <p>Escaped like any text: the source.</p>
          <div class="sx-card hs-source">
            <pre>
              <Escaped url={url} fetch={fetch} />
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
 * fetch() resolves with the headers, so the body is streamed on as it arrives.
 */
async function Trusted({ url, fetch }) {
  const response = await fetchFragment(url, fetch);
  return html(response.body);
}

/** Fetches the fragment again, as a response body can be read only once. Bytes render as text. */
async function Escaped({ url, fetch }) {
  const response = await fetchFragment(url, fetch);
  return response.body;
}

/** Fails for an error page, e.g. a 404: its markup must not be embedded. */
async function fetchFragment(url, fetch) {
  const response = await fetch(url);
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
