import Layout from "../Layout";
import Fragment, { Fragments, TIMEOUT } from "./Fragment";

/** Switches to simulate failures, passed on to the fragments. */
const SWITCHES = [
  { name: "empty", label: "Basket is empty", hint: "204 No Content" },
  { name: "slow", label: "Reviews are slow", hint: "timeout" },
  { name: "broken", label: "Recommendations are down", hint: "500 error" },
];

/**
 * @param {import("../types").RouteProps} props
 */
export default function ({ request }) {
  const start = Date.now();
  const on = Object.fromEntries(SWITCHES.map(({ name }) => [name, !!request.query[name]]));

  return (
    <Layout
      title="Micro frontends"
      description="Compose a page from HTML fragments of several services, streamed in chunk by chunk with html()."
      css="/micro-frontends/index.css"
    >
      <h1>Micro frontends</h1>
      <p class="lead">
        One page, four teams: the product page embeds the basket, reviews and recommendations of
        other services, streamed in as they arrive: every decoded chunk of a <code>fetch</code> body
        is wrapped in <code>html()</code>.
      </p>
      <p>
        All fragments are requested in parallel as soon as the request comes in. Each one is
        rendered in its place as soon as its service answers, and its markup streams on chunk by
        chunk, e.g. the recommendations card by card. No client-side JavaScript, no iframes, no
        buffering: like Edge Side Includes, but in JSX. A broken service doesn't break the page:
      </p>
      <ul>
        <li>
          An empty basket answers <code>204 No Content</code>. Its body is <code>null</code>, and{" "}
          <code>html(null)</code> renders nothing, so no check is needed.
        </li>
        <li>
          A service which doesn't answer within {TIMEOUT} ms is cancelled and replaced by a
          fallback. The timeout only covers the wait for the headers: once a fragment streams, its
          markup is on its way to the browser already.
        </li>
        <li>An error page is never embedded: its body is cancelled and the fallback is shown.</li>
      </ul>
      <p>
        Rendering calls components in order, so a fragment which fetched itself would wait for the
        fragments before it. That's why they are wrapped in <code>&lt;Fragments&gt;</code>: it finds
        every <code>&lt;Fragment src="…"&gt;</code> among its children and requests them all at
        once, before rendering gets to them. So the slowest service sets the pace, not their sum.
      </p>

      <form class="mf-switches" method="get">
        {SWITCHES.map(({ name, label, hint }) => (
          <label>
            <input type="checkbox" name={name} value="1" checked={on[name]} />
            {label} <small>({hint})</small>
          </label>
        ))}
        <button class="sx-button">Reload</button>
      </form>

      <Fragments>
        <div class="mf-browser">
          <div class="mf-browser-bar" aria-hidden="true">
            <span class="mf-dots"></span>
            <span class="mf-url">trailhead.example/shoes/ridgeline</span>
          </div>
          <div class="mf-shop">
            <div class="mf-topbar">
              <span class="mf-brand">⛰️ Trailhead</span>
              <Fragment
                team="Checkout"
                src="/micro-frontends/basket"
                switches={{ empty: on.empty }}
                fallback={
                  <a class="mf-basket-link" href="">
                    🛒 Basket
                  </a>
                }
              />
            </div>

            <section class="mf-fragment mf-product" data-team="product">
              <header class="mf-label">
                <strong>Team Product</strong>
                <span>owns this page</span>
              </header>
              <div class="mf-product-body">
                <div class="mf-image" aria-hidden="true">
                  <span>👟</span>
                </div>
                <div>
                  <p class="mf-badge">New · Free shipping</p>
                  <h2>Ridgeline trail shoe</h2>
                  <p>
                    Light, grippy and made for long days on rough trails. Rock plate, 6 mm drop,
                    recycled upper.
                  </p>
                  <div class="mf-sizes" role="group" aria-label="Size (EU)">
                    {[40, 41, 42, 43, 44, 45].map((size) => (
                      <button type="button" aria-pressed={size === 42 ? "true" : "false"}>
                        {size}
                      </button>
                    ))}
                  </div>
                  <div class="mf-buy-row">
                    <p class="mf-price">€129</p>
                    <button type="button" class="mf-buy">
                      Add to basket
                    </button>
                  </div>
                </div>
              </div>
            </section>

            <Fragment
              team="Trust"
              src="/micro-frontends/reviews"
              switches={{ slow: on.slow }}
              fallback={
                <p class="mf-fallback">
                  Reviews are taking a break. <a href="">Try again</a> in a moment.
                </p>
              }
            />

            <Fragment
              team="Inspire"
              src="/micro-frontends/recommendations"
              switches={{ broken: on.broken }}
              fallback={<p class="mf-fallback">No recommendations right now.</p>}
            />
          </div>
        </div>
      </Fragments>

      <Done start={start} />
    </Layout>
  );
}

/** Rendered after all fragments are finished, as JSX renders in order. */
function Done({ start }) {
  return <output class="sx-done">All done after {Date.now() - start} ms</output>;
}
