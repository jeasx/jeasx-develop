import { html } from "jsx-async-runtime";
import hashedPath from "../@helpers/hashedPath";
import KeepScroll from "../@helpers/KeepScroll";
import Layout from "../Layout";
import Picture from "./Picture";
import {
  HEIGHT,
  HOME,
  MAX_ZOOM,
  STRIP,
  WIDTH,
  maxIterations,
  parseView,
  planeWidth,
  render,
} from "./fractal";

/** The quick preview is rendered at 1/PREVIEW of the final resolution. */
const PREVIEW = 8;

const PLACES = [
  { name: "Whole set", ...HOME },
  { name: "Seahorse valley", x: -0.7453, y: 0.1127, zoom: 150 },
  { name: "Elephant valley", x: 0.2821, y: 0.01, zoom: 60 },
  { name: "Spiral", x: -0.761574, y: -0.0847596, zoom: 4000 },
  { name: "Mini Mandelbrot", x: -1.7685, y: 0.00173, zoom: 1500 },
];

/**
 * @param {import("../types").RouteProps} props
 */
export default function ({ request }) {
  const query = /** @type {Record<string, string>} */ (request.query);
  const view = parseView(query);
  // "browser" computes the image in Web Workers instead of on the server.
  const workers = query.renderer === "browser";
  const link = (target) => toLink(target, workers);

  const start = Date.now();

  return (
    <Layout
      title="Mandelbrot explorer"
      description="A Mandelbrot set explorer rendered on the server and streamed strip by strip to the browser."
      css="/mandelbrot/index.css"
      script="/mandelbrot/index.js"
    >
      <h1>Mandelbrot explorer</h1>
      <p class="lead">
        Every pixel of this fractal is computed on the server and sent as inline SVG: neighboring
        pixels of the same color are merged into horizontal lines, and all lines of one color share
        a single path.
      </p>
      <p>
        To show something as early as possible, the page first streams a blurry preview at 1/
        {PREVIEW} of the resolution. Then an <code>async function*</code> component computes the
        image in strips of {STRIP} rows and yields each strip as soon as it is ready, so the sharp
        picture builds up from top to bottom while the rest is still being computed.
      </p>
      <p>
        Click into the image to zoom in by a factor of four, or drag a box to zoom into that area. A
        small script turns your selection into new coordinates and reloads the page, which keeps
        your scroll position.
      </p>
      <p>
        Switch to <em>Web Workers</em> to move the work into your browser: the server only sends
        empty slots, and a pool of workers (one per CPU core) runs the very same{" "}
        <code>fractal.js</code> and <code>Picture</code> component. Each worker renders its strips
        to markup with <code>jsxToString</code> from jsx-async-runtime and posts the string back, so
        the main thread stays free while all cores compute in parallel.
      </p>

      <section class="mb-explorer" aria-label="Explorer">
        <header class="mb-bar">
          <nav class="mb-places" aria-label="Places">
            {PLACES.map((place) => (
              <a href={link(place)} aria-current={isAt(view, place) ? "page" : undefined}>
                {place.name}
              </a>
            ))}
          </nav>
          {/* Forms instead of links: crawlers follow links, and each view takes time to compute. */}
          <form method="get" class="mb-renderer" aria-label="Rendered by">
            <Fields {...view} />
            <button name="renderer" value="server" aria-current={workers ? undefined : "true"}>
              Server
            </button>
            <button name="renderer" value="browser" aria-current={workers ? "true" : undefined}>
              Web Workers
            </button>
          </form>
          <div class="mb-actions">
            <form method="get">
              <Fields
                x={view.x}
                y={view.y}
                zoom={Math.max(1, view.zoom / 4)}
                renderer={workers ? "browser" : undefined}
              />
              <button class="mb-icon" title="Zoom out" aria-label="Zoom out">
                <Icon d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM21 21l-5-5M8 11h6" />
              </button>
            </form>
            <form method="get" action="/mandelbrot/svg" target="_blank">
              <Fields {...view} />
              <button class="mb-icon" title="Open SVG in new tab" aria-label="Open SVG in new tab">
                <Icon d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
              </button>
            </form>
          </div>
        </header>

        <div class="mb-progress" aria-hidden="true">
          <span></span>
        </div>

        <div
          class="mb-canvas"
          id="canvas"
          data-worker={hashedPath("/mandelbrot/worker/index.js")}
          style={`aspect-ratio: ${WIDTH} / ${HEIGHT}`}
          data-x={view.x}
          data-y={view.y}
          data-zoom={view.zoom}
          data-max={view.zoom >= MAX_ZOOM ? "" : undefined}
          data-span={planeWidth(view)}
          data-renderer={workers ? "browser" : "server"}
        >
          {workers ? <div class="mb-preview" data-slot="preview"></div> : <Preview view={view} />}
          <KeepScroll within=".mb-explorer" />
          {workers ? (
            <Slots />
          ) : (
            <div class="mb-strips" style={`--strip-ratio: ${WIDTH} / ${STRIP}`}>
              <Strips view={view} />
            </div>
          )}
          <div class="mb-scan" aria-hidden="true"></div>
          {view.zoom >= MAX_ZOOM ? (
            <p class="mb-hint mb-notice" role="status">
              Maximum zoom reached: 64-bit floats can't resolve more detail
            </p>
          ) : (
            <p class="mb-hint" aria-hidden="true">
              Click to zoom · drag to select
            </p>
          )}
        </div>

        <dl class="mb-hud">
          <div>
            <dt>Real</dt>
            <dd>{view.x.toPrecision(12)}</dd>
          </div>
          <div>
            <dt>Imaginary</dt>
            <dd>{view.y.toPrecision(12)}i</dd>
          </div>
          <div>
            <dt>Zoom</dt>
            <dd>{formatZoom(view.zoom)}×</dd>
          </div>
          <div>
            <dt>Iterations</dt>
            <dd>{maxIterations(view.zoom)}</dd>
          </div>
          <div>
            <dt>Rendered in</dt>
            <dd class="mb-time">
              {workers ? (
                <span class="mb-busy">computing…</span>
              ) : (
                <>
                  <span class="mb-busy">streaming…</span>
                  <Done start={start} />
                </>
              )}
            </dd>
          </div>
        </dl>
      </section>
    </Layout>
  );
}

/** The low resolution preview: tiny, so it is computed in a few milliseconds. */
async function Preview({ view }) {
  // Flush the shell before computing, so the browser can paint it right away.
  await nextTick();
  const width = WIDTH / PREVIEW;
  const height = HEIGHT / PREVIEW;
  return (
    <Picture
      class="mb-preview"
      paths={await render(view, { width, height })}
      width={width}
      height={height}
      label="Mandelbrot set"
    />
  );
}

/** Computes the full resolution image strip by strip and streams each strip immediately. */
async function* Strips({ view }) {
  for (let top = 0; top < HEIGHT; top += STRIP) {
    // Computing blocks the event loop, so flush everything rendered so far first.
    await nextTick();
    const paths = await render(view, {
      width: WIDTH,
      height: HEIGHT,
      top,
      rows: STRIP,
    });
    yield (
      <>
        <Picture paths={paths} width={WIDTH} height={STRIP} />
        {/* Moves the progress bar and scan line, later rules win over earlier ones. */}
        {html(`<style>.mb-explorer{--progress:${((top + STRIP) / HEIGHT).toFixed(3)}}</style>`)}
      </>
    );
  }
}

/**
 * Empty slots for the strips, which the Web Workers fill in the browser (see index.js).
 * All strips share one SVG, so no seams show between them when the image is scaled.
 */
function Slots() {
  const tops = [];
  for (let top = 0; top < HEIGHT; top += STRIP) {
    tops.push(top);
  }
  return (
    <svg
      class="mb-sharp"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      shape-rendering="crispEdges"
      aria-hidden="true"
    >
      {tops.map((top) => (
        <g data-slot={top}></g>
      ))}
    </svg>
  );
}

/**
 * Waits for the next turn of the event loop. Rendered markup is only written to the
 * socket when the event loop gets a chance, not while synchronous work is running.
 */
function nextTick() {
  return new Promise((resolve) => setImmediate(resolve));
}

function Done({ start }) {
  return <span class="mb-done">{Date.now() - start} ms</span>;
}

function Icon({ d }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/** Hidden fields of a form, which end up in the query of the URL. */
function Fields({ x, y, zoom, renderer = undefined }) {
  return Object.entries({ x, y, zoom, renderer }).map(
    ([name, value]) =>
      value !== undefined && <input type="hidden" name={name} value={String(value)} />,
  );
}

/** Whether the view shows the given place. */
function isAt(view, place) {
  return view.x === place.x && view.y === place.y && view.zoom === place.zoom;
}

/** Link to a view, rendered in Web Workers if `workers` is true. */
function toLink(view, workers) {
  const { x, y, zoom } = parseView({ x: view.x, y: view.y, zoom: view.zoom });
  const params = new URLSearchParams({
    x: String(x),
    y: String(y),
    zoom: String(zoom),
  });
  if (workers) {
    params.set("renderer", "browser");
  }
  return `?${params}`;
}

function formatZoom(zoom) {
  return zoom < 1e6 ? Math.round(zoom).toLocaleString("en") : zoom.toExponential(1);
}
