import CodeBlock from "../@helpers/CodeBlock";
import KeepScroll from "../@helpers/KeepScroll";
import Layout from "../Layout";

// A shortened version of worker/index.jsx.
const SNIPPET = /*jsx*/ `addEventListener("fetch", (event) => {
  event.respondWith(respond(event.request));
});

async function respond(request) {
  if (request.method === "POST") {
    const change = toChange(Object.fromEntries(await request.formData()));
    await update((state) => ({ ...state, outbox: [...state.outbox, change] }));
    return Response.redirect("/offline", 303);
  }
  try {
    await sync();
    return await fetch(request);
  } catch {
    const { notes, outbox } = await load();
    const page = (
      <>
        {html(head)}
        <Notes notes={outbox.reduce(reduce, notes)} outbox={outbox} worker />
        {html(tail)}
      </>
    );
    return new Response(jsxToStream(page).pipeThrough(new TextEncoderStream()), {
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
}`;

/**
 * Everything around the notes. Only the server renders it: the service worker gets the finished
 * markup (see "[sw.js].jsx"), so it doesn't need the code for the layout and the highlighting.
 */
export default function Shell({ children }) {
  return (
    <Layout
      title="Offline notes"
      description="Notes which work offline: a service worker renders the same JSX components as the server."
      css="/offline/index.css"
      script="/offline/index.js"
    >
      <h1>Offline notes</h1>
      <p class="lead">
        A{" "}
        <a href="https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API">
          service worker
        </a>{" "}
        steps in when the server is out of reach. It renders the page with the same JSX component
        and answers the same forms, so you can go offline, add notes and even reload the page.
      </p>
      {children}
      <KeepScroll within=".on-app" />
      <h2>A server in your browser</h2>
      <div class="on-facts">
        <article>
          <h3>Answers like a route</h3>
          <p>
            The service worker reads the submitted form, applies it with the reducer the server uses
            and returns a <code>Response</code> streamed by <code>jsxToStream</code>. The page needs
            no client-side rendering, just links and forms.
          </p>
        </article>
        <article>
          <h3>Remembers your changes</h3>
          <p>
            Changes wait in an outbox until the server confirms them. It keeps the notes in a signed
            cookie of up to 4 KB, so the oldest ones make room for new ones. If that cookie is gone,
            the service worker hands the notes back.
          </p>
        </article>
        <article>
          <h3>Updates itself</h3>
          <p>
            The route <code>/offline/sw.js</code> has a fixed URL. It passes on the hashed file
            names of the build and the layout rendered on the server. When any of it changes, the
            browser installs the new version.
          </p>
        </article>
      </div>
      <CodeBlock language="jsx" class="on-code">
        {SNIPPET}
      </CodeBlock>
      <p>
        Without JavaScript, no service worker gets installed, and the server handles everything. The
        notes still glide from page to page: these are{" "}
        <a href="https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API">
          view transitions
        </a>{" "}
        between plain HTML pages, written in CSS.
      </p>
    </Layout>
  );
}
