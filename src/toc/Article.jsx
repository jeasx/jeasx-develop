// The document. Its headings are <H2> and <H3> components, which register themselves for the
// table of contents. Some are written directly, some are rendered by <Section>, and one is
// loaded asynchronously.
import { H2, H3 } from "./Toc";

export default function Article() {
  return (
    <article class="toc-article">
      <p>
        A short introduction to Jeasx: what it is, how routes and components work, and how to get
        started.
      </p>

      <H2>What is Jeasx?</H2>
      <p>
        Jeasx is a server-side rendering framework for Node.js and Bun. You write pages and API
        endpoints as async JSX functions, and Jeasx renders them on the server and streams the HTML
        to the browser. It is built on Fastify, jsx-async-runtime, and esbuild or Bun as bundler.
      </p>

      <Section title="Routes">
        <p>
          Routing comes from your file structure: every file in <code>src</code> whose name is in
          brackets is a route.
        </p>
        <H3>Pages and endpoints</H3>
        <p>
          <code>src/blog/[index].jsx</code> answers <code>/blog</code>, and{" "}
          <code>src/blog/[feed].jsx</code> answers <code>/blog/feed</code>. A route returns JSX for
          an HTML page, or any other payload, like JSON for an API.
        </p>
        <H3>Guards</H3>
        <p>
          A <code>[...guard].js</code> runs before all routes in its folder and below. It can check
          a login, load data for the routes, or answer the request itself, like with a redirect.
        </p>
      </Section>

      <Section title="Components">
        <p>Components are plain functions that return JSX, with a few extras on the server.</p>
        <H3>Async components</H3>
        <p>
          A component can be <code>async</code> and simply <code>await</code> its data: a database
          query, an API call or a file. No hooks or loaders needed.
        </p>
        <H3>The this context</H3>
        <p>
          All components of a request share one <code>this</code> object. Put the request, the
          current user or settings on it, and every component can read them without passing props
          down.
        </p>
        <H3>Streaming</H3>
        <p>
          The HTML is sent while it renders. The browser shows the top of the page while slow parts
          further down are still loading.
        </p>
      </Section>

      <H2>In the browser</H2>
      <p>
        Most pages need little JavaScript. When they do, use what you like: plain scripts, HTMX,
        Alpine, or islands built with React, Vue or Svelte.
      </p>
      <FromCms />

      <H2>Getting started</H2>
      <ul>
        <li>
          <code>npm run dev</code> starts the development server, which rebuilds on every change.
        </li>
        <li>
          <code>npm run build</code> bundles the app for production.
        </li>
        <li>
          <code>npm start</code> runs the built app.
        </li>
      </ul>
    </article>
  );
}

/**
 * A section whose heading is rendered by the component, not written in the article.
 *
 * @param {{ title: string, children: JSX.Element }} props
 */
function Section({ title, children }) {
  return (
    <section>
      <H2>{title}</H2>
      {children}
    </section>
  );
}

/** A heading that only exists after an await, like content from a CMS. */
async function FromCms() {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return (
    <>
      <H3>Scripts and styles</H3>
      <p>
        An <code>index.js</code> or <code>index.css</code> next to your routes is bundled for the
        browser, so each page loads only the code it needs.
      </p>
    </>
  );
}
