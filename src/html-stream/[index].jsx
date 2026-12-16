import Layout from "../Layout";
import Demo from "./Demo";

const FRAGMENT_PATH = "/html-stream/fragment";

// The server fetches the fragment from a fixed origin, never from a host taken from the
// request: the fetched markup is rendered without escaping. Vercel runs the app as a function
// which listens on no port, so there it is fetched from the production deployment
// (the variable is set by Vercel), everywhere else from the server itself.
const FRAGMENT_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}${FRAGMENT_PATH}`
  : `http://localhost:${process.env.PORT || 3000}${FRAGMENT_PATH}`;

/**
 * @param {import("../types").RouteProps} props
 */
export default function ({ request }) {
  const browser = request.query["run"] === "browser";

  return (
    <Layout
      title="Stream trusted markup"
      description="Embed a streamed HTML fragment chunk by chunk with html(), on the server or in the browser."
      css="/html-stream/index.css"
      script={browser ? "/html-stream/index.js" : undefined}
    >
      <h1>Stream trusted markup</h1>
      <p class="lead">
        Decode a <code>ReadableStream</code>, e.g. a <code>fetch</code> body, and wrap every chunk
        in <code>html()</code>: the markup is rendered without escaping as it arrives.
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
        <Demo url={FRAGMENT_URL} now={Date.now} />
      )}
    </Layout>
  );
}
