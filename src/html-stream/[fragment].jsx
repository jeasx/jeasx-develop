import sleep from "../@helpers/sleep";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const BAR_DELAY = 250;

// Chart geometry in SVG units: one slot per month, bars grow up from the baseline.
const SLOT = 30;
const BAR = 20;
const BASELINE = 150;
const MAX_HEIGHT = 120;

/**
 * A slow HTML fragment, e.g. a report from another service: an SVG chart drawn bar by bar.
 * Each bar is flushed as soon as it is "computed", so a page embedding the fragment with
 * streamHtml(response.body) draws the chart while it streams in.
 * Served at /html-stream/fragment for the demo.
 */
export default function () {
  const downloads = randomDownloads();
  const max = Math.max(...downloads);
  return (
    <figure class="hs-report">
      <figcaption>
        <strong>Downloads per month</strong>
        <small>new numbers on every request</small>
      </figcaption>
      <svg
        class="hs-chart"
        viewBox={`0 0 ${SLOT * MONTHS.length} ${BASELINE + 22}`}
        role="img"
        aria-label="Bar chart of downloads per month"
      >
        <defs>
          <linearGradient id="hs-gradient" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" style="stop-color: var(--sx-accent, #22d3ee)" />
            <stop offset="1" style="stop-color: var(--sx-accent-2, #a855f7)" />
          </linearGradient>
        </defs>
        <line class="hs-axis" x1="0" y1={BASELINE} x2={SLOT * MONTHS.length} y2={BASELINE} />
        <Bars downloads={downloads} max={max} />
      </svg>
      <Summary downloads={downloads} max={max} />
    </figure>
  );
}

/** Yields one bar per month: each one is a chunk of the stream. */
async function* Bars({ downloads, max }) {
  for (const [month, value] of downloads.entries()) {
    await sleep(BAR_DELAY);
    const height = Math.round((value / max) * MAX_HEIGHT);
    const x = month * SLOT + (SLOT - BAR) / 2;
    yield (
      <g class="hs-bar">
        <rect
          x={x}
          y={BASELINE - height}
          width={BAR}
          height={height}
          rx="3"
          fill="url(#hs-gradient)"
        />
        <text x={x + BAR / 2} y={BASELINE - height - 4}>
          {value}k
        </text>
        <text class="hs-month" x={x + BAR / 2} y={BASELINE + 16}>
          {MONTHS[month]}
        </text>
      </g>
    );
  }
}

/** Rendered after the last bar, as JSX renders in order. */
function Summary({ downloads, max }) {
  const total = downloads.reduce((sum, value) => sum + value, 0);
  const growth = Math.round((downloads.at(-1) / downloads[0] - 1) * 100);
  return (
    <dl class="hs-summary">
      <div>
        <dt>Total</dt>
        <dd>{total}k</dd>
      </div>
      <div>
        <dt>Best month</dt>
        <dd>{MONTHS[downloads.indexOf(max)]}</dd>
      </div>
      <div>
        <dt>Growth</dt>
        <dd>
          {growth > 0 ? "+" : ""}
          {growth} %
        </dd>
      </div>
    </dl>
  );
}

/** A random walk that trends upwards, so every request draws a different chart. */
function randomDownloads() {
  let value = 20 + Math.random() * 20;
  return MONTHS.map(() => {
    value = Math.max(5, value * (0.85 + Math.random() * 0.4));
    return Math.round(value);
  });
}
