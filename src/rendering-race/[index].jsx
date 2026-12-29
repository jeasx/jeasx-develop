import CodeBlock from "../@helpers/CodeBlock";
import KeepScroll from "../@helpers/KeepScroll";
import Layout from "../Layout";
import { LONGEST } from "./data";
import { LANES, PARTS } from "./lanes";
import { DATA, NETWORK, toQuery } from "./settings";

const SNIPPET = `
async function Reviews({ reviews }) {
  return <ul>{(await reviews).map(({ text }) => <li>{text}</li>)}</ul>;
}

// Wait: nothing is sent until the reviews are there.
return <Page><Reviews reviews={await loadReviews()} /></Page>;

// Stream: the page is sent right away, the reviews follow.
return <Page><Reviews reviews={loadReviews()} /></Page>;
`;

/**
 * @this {import("./[...guard]").RaceContext}
 */
export default function () {
  const { settings } = this;
  const { data, network, js } = settings;
  // The slowest page needs three requests in a row. Some room is left at the end.
  const longest = 3 * network.latency + LONGEST * data.factor;
  const scale = Math.ceil((longest * 1.15) / 500) * 500;
  const step = scale > 3000 ? 1000 : 500;

  return (
    <Layout
      title="Rendering race"
      description="The same page rendered in three ways, side by side: wait for all data, stream it, or fetch it in the browser."
      css="/rendering-race/index.css"
      script="/rendering-race/index.js"
    >
      <h1>Rendering race</h1>
      <p class="lead">
        The same page starts three times at once. Watch when each one shows something, and when it
        is complete.
      </p>
      <p>
        All three pages use the same components and the same data, which takes the server a while to
        load. <strong>Wait</strong> sends the page once everything is there. <strong>Stream</strong>{" "}
        sends what it has and adds the rest bit by bit. The <strong>single-page app</strong> (SPA)
        sends an empty page and leaves the work to the browser. For Jeasx, waiting and streaming
        differ by a single <code>await</code>:
      </p>
      <CodeBlock language="jsx">{SNIPPET}</CodeBlock>
      <p>
        The delays of data and network are made up, the times below are measured in your browser. To
        keep it fair, all data is loaded in parallel, and the script of the single-page app is tiny.
        It can catch up later: once its script is loaded, its next pages need fewer requests.
      </p>

      <section class="race" id="race" aria-label="Rendering race" data-scale={scale}>
        <header class="race-bar">
          <Pills label="Data" items={DATA} current={data} toChange={(data) => ({ data })} />
          <Pills
            label="Network"
            items={NETWORK}
            current={network}
            toChange={(network) => ({ network })}
          />
          <Pills
            label="JavaScript"
            items={[
              { id: true, name: "On" },
              { id: false, name: "Off" },
            ]}
            current={{ id: js }}
            toChange={({ id }) => ({ js: id })}
          />
        </header>
        <KeepScroll within=".race-bar" />

        <div class="race-lanes">
          {LANES.map(({ id, name, text }) => (
            <article data-lane={id} data-src={`/rendering-race/${id}${toQuery(settings)}`}>
              <h2>{name}</h2>
              <p>{text}</p>
              <div class="race-window">
                <header>
                  <i aria-hidden="true" />
                  <output>0.00 s</output>
                </header>
                {/* The script puts an <iframe> with the page here. */}
                <div class="race-screen" data-js={js ? undefined : "off"} />
              </div>
              <dl>
                <div>
                  <dt>First content</dt>
                  <dd data-first>–</dd>
                </div>
                <div>
                  <dt>Complete</dt>
                  <dd data-complete>–</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>

        <div class="race-chart" style={`--step: ${step / scale}`} aria-hidden="true">
          {LANES.map(({ id, name, short = name }) => (
            <div class="race-row">
              <b>{short}</b>
              <div class="race-track" data-track={id}>
                <span />
                {PARTS.map((part) => (
                  <i data-marker={part.id} hidden />
                ))}
              </div>
            </div>
          ))}
          <div class="race-row race-axis">
            <b />
            <div>
              {Array.from({ length: Math.floor((scale - 1) / step) }, (_, index) => (
                <small style={`left: ${(((index + 1) * step) / scale) * 100}%`}>
                  {((index + 1) * step) / 1000} s
                </small>
              ))}
            </div>
          </div>
          <ul>
            {PARTS.map(({ id, name }) => (
              <li>
                <i data-marker={id} /> {name}
              </li>
            ))}
          </ul>
        </div>

        <footer>
          <p id="verdict" role="status">
            <noscript>
              The race needs JavaScript to start and to measure all pages at once. But you can open
              them one by one:{" "}
              {LANES.map(({ id, name }) => (
                <>
                  <a href={`/rendering-race/${id}${toQuery(settings)}`}>{name}</a>{" "}
                </>
              ))}
            </noscript>
          </p>
          <button type="button" id="again" disabled>
            Race again
          </button>
        </footer>
      </section>
    </Layout>
  );

  function Pills({ label, items, current, toChange }) {
    return (
      <nav class="race-pills" aria-label={label}>
        <span aria-hidden="true">{label}</span>
        {items.map((item) => (
          <a
            // Without JavaScript, the anchor brings the reloaded page back to the race.
            href={`${toQuery({ ...settings, ...toChange(item) })}#race`}
            rel="nofollow"
            aria-current={item.id === current.id ? "page" : undefined}
          >
            {item.name}
          </a>
        ))}
      </nav>
    );
  }
}
