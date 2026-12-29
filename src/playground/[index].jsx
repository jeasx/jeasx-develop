import { html } from "jsx-async-runtime";
import CodeBlock from "../@helpers/CodeBlock";
import hashedPath from "../@helpers/hashedPath";
import KeepScroll from "../@helpers/KeepScroll";
import Layout from "../Layout";
import { EXAMPLES } from "./examples";
import highlight from "./highlight";

const SNIPPET = /*jsx*/ `const iframe = document.createElement("iframe");
// Without "allow-same-origin", the code can't reach this page, its cookies or its storage.
iframe.setAttribute("sandbox", "allow-scripts");
iframe.srcdoc = await jsxToString(<Sandbox code={compile(editor.value)} />);
preview.append(iframe);`;

/**
 * @param {import("../types").RouteProps} props
 */
export default function ({ request }) {
  const example = EXAMPLES.find(({ id }) => id === request.query["example"]) ?? EXAMPLES[0];

  return (
    <Layout
      title="JSX playground"
      description="Write JSX and watch the page stream in: compiled and rendered in your browser, locked in a sandbox."
      css="/playground/index.css"
      script="/playground/index.js"
    >
      <h1>JSX playground</h1>
      <p class="lead">
        Try the JSX of Jeasx right here. Change the code and see the page it renders, along with
        every piece of HTML a browser would receive from the server, and when.
      </p>
      <noscript>
        <p class="alert alert-info">
          The playground runs your code in the browser, so it needs JavaScript.
        </p>
      </noscript>

      <section class="pl-app" aria-label="Playground">
        <div class="pl-tabs">
          <nav class="pl-examples" aria-label="Examples">
            {EXAMPLES.map(({ id, title }) => (
              <a href={`?example=${id}`} aria-current={id === example.id ? "page" : undefined}>
                {title}
              </a>
            ))}
          </nav>
        </div>
        <KeepScroll within=".pl-examples" />

        <div class="pl-panes">
          <div class="pl-pane pl-editor">
            <header>
              <i aria-hidden="true" />
              <span>App.jsx</span>
              <button id="run" type="button" title="Ctrl + Enter">
                Run again
              </button>
            </header>
            <div class="pl-scroll">
              {/* The colored copy gives the field its size, see paint() in index.jsx. */}
              <div class="pl-code">
                <pre aria-hidden="true">
                  <code>{html(highlight(`${example.code}\n`, "jsx"))}</code>
                </pre>
                <textarea
                  id="code"
                  aria-label="Code"
                  aria-describedby="limits keys"
                  spellcheck="false"
                  autocapitalize="off"
                  autocomplete="off"
                  wrap="off"
                >
                  {example.code}
                </textarea>
              </div>
            </div>
            <p id="problem" class="pl-problem" role="status" hidden />
          </div>

          <div class="pl-pane pl-result">
            <header>
              <i aria-hidden="true" />
              <span>Preview</span>
            </header>
            <div
              id="preview"
              class="pl-preview"
              data-frame={hashedPath("/playground/frame/index.js")}
              data-worker={hashedPath("/playground/worker/index.js")}
            />
            <header>
              <span>What the browser receives</span>
              <small id="summary" />
            </header>
            <ol id="output" class="pl-output" />
          </div>
        </div>
      </section>
      <p id="limits" class="pl-keys">
        <code>fetch</code> and other network requests are blocked here. Use a timer to simulate slow
        data, like the example <a href="?example=async">Async components</a>.
      </p>
      <p id="keys" class="pl-keys">
        <kbd>Ctrl</kbd> + <kbd>Enter</kbd> runs the code again. To leave the editor with the
        keyboard, press <kbd>Esc</kbd>, then <kbd>Tab</kbd>.
      </p>

      <h2>How your code runs</h2>
      <div class="pl-facts">
        <article>
          <h3>Never leaves your browser</h3>
          <p>
            <a href="https://sucrase.io">Sucrase</a> turns the JSX into JavaScript right here, and
            the <code>jsx-async-runtime</code> of this site renders it. The server doesn't see your
            code.
          </p>
        </article>
        <article>
          <h3>Locked in a sandbox</h3>
          <p>
            The code runs in an <code>&lt;iframe&gt;</code> with an origin of its own, so cookies,
            storage and the page around it are out of reach. A Content Security Policy blocks{" "}
            <code>fetch</code> and files from other sites.
          </p>
        </article>
        <article>
          <h3>Stopped when stuck</h3>
          <p>
            A Web Worker renders your components. If it stops answering, because of a loop like{" "}
            <code>while (true)</code>, it is shut down after about two seconds, and the page stays
            usable.
          </p>
        </article>
      </div>
      <CodeBlock language="jsx" class="pl-snippet">
        {SNIPPET}
      </CodeBlock>
    </Layout>
  );
}
