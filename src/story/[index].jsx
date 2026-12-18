import sleep from "../@helpers/sleep";
import Layout from "../Layout";

/** Time each scene stays on stage before the server sends the next one, in ms. */
const PAUSE = 5500;

/**
 * @typedef {object} Look What a scene's picture shows; every element is optional.
 * @property {[string, string]} sky Gradient from top to horizon.
 * @property {boolean} [stars]
 * @property {boolean} [moon]
 * @property {boolean} [sun]
 * @property {boolean} [storm]
 * @property {boolean} [beam] Lighthouse lamp is lit.
 * @property {boolean} [ship]
 * @property {boolean} [harbor]
 * @property {boolean} [window] Lit window in the tower.
 */

/**
 * An original short story. Each scene describes its picture with a few flags,
 * so all illustrations are composed from the same server-side SVG parts.
 */
/** @type {(Look & { text: string[] })[]} */
const SCENES = [
  {
    sky: ["#0b1026", "#1c2550"],
    stars: true,
    moon: true,
    beam: false,
    text: [
      "On the last rock before the open sea stood a lighthouse that no ship needed anymore.",
      "Satellites guided them now. Still, every evening, old Ilse climbed the 132 steps.",
    ],
  },
  {
    sky: ["#0b1026", "#2a1f4d"],
    stars: true,
    moon: true,
    beam: true,
    text: [
      "She lit the lamp because her mother had, and her mother's father before her.",
      "The beam swept the empty water like a hand smoothing a bedsheet.",
    ],
  },
  {
    sky: ["#05070f", "#1a1d2b"],
    storm: true,
    beam: true,
    text: [
      "Then, one night in November, the storm came, and with it, the darkness.",
      "Every screen on every bridge went black at once. The satellites had gone silent.",
    ],
  },
  {
    sky: ["#05070f", "#1a1d2b"],
    storm: true,
    beam: true,
    ship: true,
    text: [
      "Out in the gale, a ferry turned in circles, blind, two hundred souls aboard.",
      "Until someone on deck pointed: a light. Turning. Patient. Exactly where it had always been.",
    ],
  },
  {
    sky: ["#3b2a5c", "#f59e0b"],
    sun: true,
    ship: true,
    harbor: true,
    text: [
      "At dawn the ferry slid into the harbor, and the town came down to the water.",
      "Nobody said much. They just looked up at the tower on the rock.",
    ],
  },
  {
    sky: ["#0b1026", "#1c2550"],
    stars: true,
    moon: true,
    beam: true,
    window: true,
    text: [
      "Ilse still climbs the 132 steps every evening.",
      "These days, she is never alone on the stairs.",
    ],
  },
];

export default function () {
  return (
    <Layout
      title="A streamed story"
      description="A short illustrated story streamed scene by scene from the server, without client-side JavaScript."
      css="/story/index.css"
    >
      <h1>The Last Lamp</h1>
      <p class="lead">
        This story isn't animated by JavaScript: the server streams it. Each scene is a JSX
        component yielded by an async generator, then the server <em>waits</em> before sending the
        next. CSS fades every new scene over the previous one as its bytes arrive.
      </p>
      <div class="st-stage" role="region" aria-label="Story" aria-live="polite">
        <Scenes />
      </div>
      <p class="st-again">
        <a class="sx-button" href="">
          Watch again
        </a>
      </p>
    </Layout>
  );
}

/** Streams one scene after another, pausing in between like a projectionist. */
async function* Scenes() {
  for (const [index, scene] of SCENES.entries()) {
    if (index > 0) {
      await sleep(PAUSE);
    }
    yield <Scene {...scene} number={index + 1} />;
  }
  await sleep(PAUSE);
  yield (
    <section class="st-scene st-end">
      <p>The End</p>
    </section>
  );
}

/** @param {Look & { number: number, text: string[] }} props */
function Scene({ number, text, ...picture }) {
  return (
    <section class="st-scene">
      <Picture {...picture} number={number} />
      <div class="st-text">
        {text.map((line, i) => (
          <p style={`--i: ${i}`}>{line}</p>
        ))}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------------------------
// Illustration parts. The viewBox is 400 × 225 (16:9), the horizon lies at y = 150.

/** Deterministic pseudo-random numbers, so stars stay in place from scene to scene. */
function random(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

const STARS = (() => {
  const r = random(7);
  return Array.from({ length: 70 }, () => ({
    x: r() * 400,
    y: r() * 130,
    size: 0.3 + r() * 0.9,
    delay: r() * 4,
  }));
})();

/** Raindrops start above the view at random positions, speeds and phases. */
const RAIN = (() => {
  const r = random(42);
  return Array.from({ length: 90 }, () => ({
    x: Math.round(r() * 460),
    duration: (0.45 + r() * 0.35).toFixed(2),
    delay: (r() * 1).toFixed(2),
  }));
})();

/**
 * The sun's reflection: short horizontal streaks below it, as light breaks on moving water.
 * Near the horizon they are dense and narrow; towards the viewer they spread out and fade.
 */
const GLITTER = (() => {
  const r = random(3);
  const streaks = [];
  for (let y = 152; y < 225; y += 2.2 + (y - 150) * 0.04) {
    const depth = (y - 150) / 75;
    for (let n = 0; n < 2; n++) {
      streaks.push({
        x: 300 + (r() - 0.5) * (40 + depth * 40),
        y: y.toFixed(1),
        w: 3 + r() * (10 + depth * 18),
        opacity: (0.9 - depth * 0.6).toFixed(2),
        delay: (r() * 2.5).toFixed(2),
      });
    }
  }
  return streaks;
})();

/** A wave line across the view, doubled in width so it can slide seamlessly. */
function wave(y, amplitude, length) {
  let d = `M -400 ${y}`;
  for (let x = -400; x < 800; x += length) {
    d += ` q ${length / 4} ${-amplitude} ${length / 2} 0 t ${length / 2} 0`;
  }
  return d;
}

/** @param {Look & { number: number }} props */
function Picture({ number, sky, stars, moon, sun, storm, beam, ship, harbor, window }) {
  const id = `st-sky-${number}`;
  return (
    <svg class="st-picture" viewBox="0 0 400 225" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stop-color={sky[0]} />
          <stop offset="1" stop-color={sky[1]} />
        </linearGradient>
        <linearGradient id={`${id}-beam`} x1="0" x2="1">
          <stop offset="0" stop-color="#fde68a" stop-opacity="0.75" />
          <stop offset="1" stop-color="#fde68a" stop-opacity="0" />
        </linearGradient>
      </defs>
      <rect width="400" height="225" fill={`url(#${id})`} />

      {stars &&
        STARS.map((s) => (
          <circle
            class="st-star"
            cx={s.x.toFixed(1)}
            cy={s.y.toFixed(1)}
            r={s.size.toFixed(2)}
            style={`animation-delay: -${s.delay.toFixed(2)}s`}
          />
        ))}
      {moon && (
        <g class="st-moon">
          <circle cx="320" cy="45" r="16" fill="#fef3c7" />
          <circle cx="327" cy="40" r="14" fill={sky[0]} />
        </g>
      )}
      {sun && <circle class="st-sun" cx="300" cy="150" r="30" fill="#fde68a" />}
      {storm && (
        <>
          <g class="st-clouds">
            <ellipse cx="80" cy="40" rx="110" ry="30" />
            <ellipse cx="260" cy="30" rx="140" ry="34" />
            <ellipse cx="420" cy="50" rx="100" ry="28" />
          </g>
          <rect class="st-lightning" width="400" height="225" />
          <g class="st-rain">
            {RAIN.map((d) => (
              <line
                x1={d.x}
                y1="-14"
                x2={d.x - 4}
                y2="0"
                style={`animation-duration: ${d.duration}s; animation-delay: -${d.delay}s`}
              />
            ))}
          </g>
        </>
      )}

      {/* Sea */}
      <rect y="150" width="400" height="75" fill={sun ? "#3b2a5c" : "#070b1a"} />
      {sun && (
        <g class="st-glitter">
          {GLITTER.map((g) => (
            <line
              x1={g.x - g.w / 2}
              x2={g.x + g.w / 2}
              y1={g.y}
              y2={g.y}
              stroke-opacity={g.opacity}
              style={`animation-delay: -${g.delay}s`}
            />
          ))}
        </g>
      )}
      <g class={storm ? "st-sea st-rough" : "st-sea"}>
        <path d={wave(158, storm ? 8 : 2, 40)} />
        <path d={wave(175, storm ? 10 : 3, 60)} />
        <path d={wave(198, storm ? 12 : 3, 80)} />
      </g>

      {harbor && (
        <g class="st-harbor">
          <rect x="0" y="132" width="150" height="18" />
          {[10, 30, 52, 70, 95, 118].map((x, i) => (
            <rect x={x} y={132 - 6 - (i % 3) * 6} width="14" height={6 + (i % 3) * 6} />
          ))}
        </g>
      )}

      {ship && (
        <g class={storm ? "st-ship st-tossed" : "st-ship st-arriving"}>
          <path d="M -22 0 L 22 0 L 16 9 L -18 9 Z" fill="#111827" />
          <rect x="-12" y="-8" width="22" height="8" fill="#1f2937" />
          <rect x="-3" y="-15" width="5" height="7" fill="#1f2937" />
          {[-9, -3, 3].map((x) => (
            <rect x={x} y="-6" width="3" height="3" fill="#fde68a" />
          ))}
        </g>
      )}

      {/* Rock and lighthouse */}
      <path
        d="M 300 160 Q 320 132 345 136 Q 375 128 400 150 L 400 170 L 300 170 Z"
        fill="#0a0f1f"
      />
      <g class="st-tower">
        <path d="M 338 136 L 344 70 L 360 70 L 366 136 Z" fill="#e5e7eb" />
        <path d="M 340.5 112 L 363.5 112 L 364.6 124 L 339.4 124 Z" fill="#b91c1c" />
        <path d="M 342.6 88 L 361.4 88 L 362.4 98 L 341.6 98 Z" fill="#b91c1c" />
        <rect x="341" y="64" width="22" height="6" fill="#111827" />
        <rect
          x="345"
          y="54"
          width="14"
          height="10"
          fill={beam ? "#fde68a" : "#374151"}
          class={beam ? "st-lamp" : ""}
        />
        <path d="M 343 54 L 352 46 L 361 54 Z" fill="#111827" />
        {window && <rect class="st-window" x="349" y="100" width="6" height="8" fill="#fde68a" />}
      </g>
      {beam && (
        <g class="st-beam" style="transform-origin: 352px 59px">
          <path d="M 352 59 L -60 20 L -60 100 Z" fill={`url(#${id}-beam)`} />
        </g>
      )}
    </svg>
  );
}
