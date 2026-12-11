import { Readable } from "node:stream";
import Layout from "../Layout";
import Demo from "./Demo";

const FRAGMENT_PATH = "/html-stream/fragment";

/**
 * @param {import("../types").RouteProps} props
 */
export default function ({ request }) {
  /**
   * Loads the fragment in-process instead of over the network, as serverless platforms
   * like Vercel don't listen on a port. The body is still streamed on as it arrives.
   *
   * @param {string} path
   */
  async function inject(path) {
    const response = await request.server.inject({ url: path, payloadAsStream: true });
    return new Response(/** @type {ReadableStream} */ (Readable.toWeb(response.stream())), {
      status: response.statusCode,
    });
  }

  const browser = request.query["run"] === "browser";

  return (
    <Layout
      title="Stream trusted markup"
      description="Embed a streamed HTML fragment with html(response.body), on the server or in the browser."
      css="/html-stream/index.css"
      script={browser ? "/html-stream/index.js" : undefined}
    >
      <h1>Stream trusted markup</h1>
      <p class="lead">
        <code>html()</code> accepts a <code>ReadableStream</code>, e.g. a <code>fetch</code> body,
        and renders its chunks without escaping as they arrive.
      </p>

      <p>
        Both modes fetch the same fragment, a regular Jeasx route:{" "}
        <a href={FRAGMENT_PATH}>{FRAGMENT_PATH}</a>. This is handy to embed fragments from a CMS, a
        micro frontend or another service without buffering them first. The same JSX runs on the
        server and, with <a href="https://github.com/jeasx/jsx-async-runtime">jsx-async-runtime</a>,
        in the browser.
      </p>

      <div class="hs-toolbar">
        <nav class="sx-toggle" aria-label="Run on">
          <a href="?run=server" aria-current={browser ? undefined : "page"}>
            Server
          </a>
          <a href="?run=browser" aria-current={browser ? "page" : undefined}>
            Browser
          </a>
        </nav>
        <small>
          {browser
            ? "jsxToStream renders in the browser, the page is updated after every chunk."
            : "The server sends the page so far, then streams the fetched fragment on."}
        </small>
        <a class="sx-button" href={browser ? "?run=browser" : "?run=server"}>
          Watch it again
        </a>
      </div>

      {browser ? (
        <div id="hs-target" data-path={FRAGMENT_PATH} aria-live="polite"></div>
      ) : (
        <Demo url={FRAGMENT_PATH} fetch={inject} now={Date.now} />
      )}
    </Layout>
  );
}
