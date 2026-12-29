// The code visitors start with. Everything here runs in the sandbox of the playground, which
// only knows "jsx-async-runtime". A test makes sure that all of them render.

/** @type {{ id: string, title: string, code: string }[]} */
export const EXAMPLES = [
  {
    id: "hello",
    title: "Hello JSX",
    code: /*jsx*/ `const planets = [
  { name: "Mercury", moons: 0 },
  { name: "Earth", moons: 1 },
  { name: "Mars", moons: 2 },
];

function Planet({ name, moons }) {
  return (
    <li>
      <b>{name}</b> {moons > 0 ? "🌑".repeat(moons) : <i>no moons</i>}
    </li>
  );
}

export default function App() {
  return (
    <>
      <h1>Hello, JSX!</h1>
      <p>Add your own planet and watch the page change.</p>
      <ul>
        {planets.map((planet) => (
          <Planet {...planet} />
        ))}
      </ul>
    </>
  );
}
`,
  },
  {
    id: "recursion",
    title: "Recursion",
    code: /*jsx*/ `const files = {
  src: {
    "@helpers": { "KeepScroll.js": 78, "sleep.js": 9 },
    playground: { "compile.js": 27, "index.jsx": 214 },
    "Layout.jsx": 118,
  },
  "package.json": 52,
};

// A component can render itself, so any depth works.
function Tree({ entries }) {
  return (
    <ul>
      {Object.entries(entries).map(([name, value]) => (
        <li>
          {typeof value === "number" ? (
            <>📄 {name} <small>{value} lines</small></>
          ) : (
            <details open>
              <summary>📁 {name}</summary>
              <Tree entries={value} />
            </details>
          )}
        </li>
      ))}
    </ul>
  );
}

export default (
  <>
    <style>{"ul { list-style: none; padding-left: 1.25rem } small { opacity: 0.6 }"}</style>
    <h1>Files</h1>
    <Tree entries={files} />
  </>
);
`,
  },
  {
    id: "chart",
    title: "SVG chart",
    code: /*jsx*/ `const visitors = {
  Mon: 42, Tue: 65, Wed: 51, Thu: 88, Fri: 97, Sat: 30, Sun: 24,
};

const WIDTH = 420;
const HEIGHT = 220;

// SVG is markup, too: no library and no script needed.
function BarChart({ data }) {
  const entries = Object.entries(data);
  const max = Math.max(...Object.values(data));
  const step = WIDTH / entries.length;
  return (
    <svg viewBox={[0, 0, WIDTH, HEIGHT + 25].join(" ")} role="img" aria-label="Visitors per day">
      {entries.map(([day, value], index) => {
        const height = (value / max) * (HEIGHT - 25);
        const middle = (index + 0.5) * step;
        return (
          <g text-anchor="middle" fill="currentColor" font-size="14">
            <rect
              x={index * step + 6}
              y={HEIGHT - height}
              width={step - 12}
              height={height}
              rx="6"
              fill={value === max ? "#ed2aac" : "#60a5fa"}
              style={"animation-delay: " + index * 80 + "ms"}
            />
            <text x={middle} y={HEIGHT - height - 8}>{value}</text>
            <text x={middle} y={HEIGHT + 20} opacity="0.6">{day}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default (
  <>
    <style>
      {"rect { animation: grow 0.6s both; transform-origin: 0 220px } @keyframes grow { from { transform: scaleY(0) } }"}
    </style>
    <h1>Visitors</h1>
    <BarChart data={visitors} />
  </>
);
`,
  },
  {
    id: "art",
    title: "Generative art",
    code: /*jsx*/ `const random = (min, max) => min + Math.random() * (max - min);

// Every run paints another picture: press "Run again".
const hue = random(0, 360);

function* Petals({ count, radius, hue }) {
  for (let i = 0; i < count; i++) {
    const angle = (360 / count) * i;
    yield (
      <ellipse
        cx={radius}
        rx={radius * 0.7}
        ry={radius * 0.18}
        transform={\`rotate(\${angle.toFixed(1)})\`}
        fill={\`hsl(\${(hue + angle / 4).toFixed()} 90% 65% / 0.35)\`}
      />
    );
  }
}

function Flower() {
  const layers = [120, 85, 55, 30];
  return (
    <svg viewBox="-220 -220 440 440">
      {layers.map((radius, index) => (
        <g style={\`animation: turn \${20 + index * 15}s linear infinite \${index % 2 ? "reverse" : ""}\`}>
          <Petals count={Math.round(random(5, 24))} radius={radius} hue={hue + index * 40} />
        </g>
      ))}
    </svg>
  );
}

export default (
  <>
    <style>
      {"body { margin: 0; background: #0b0d14 } svg { height: 98vh; width: 100% } @keyframes turn { to { rotate: 360deg } }"}
    </style>
    <Flower />
  </>
);
`,
  },
  {
    id: "piano",
    title: "Piano",
    code: /*jsx*/ `import { html } from "jsx-async-runtime";

const NAMES = "C C♯ D D♯ E F F♯ G G♯ A A♯ B".split(" ");

const keys = Array.from({ length: 17 }, (_, index) => ({
  name: NAMES[index % 12],
  hertz: (440 * 2 ** ((index - 9) / 12)).toFixed(1),
}));

// These two run in the browser: the page gets their source,
// so they can't use anything else of this file.
function play(key, hertz) {
  const audio = (window.audio = window.audio || new AudioContext());
  const end = audio.currentTime + 1.5;
  const tone = new OscillatorNode(audio, {
    type: "triangle",
    frequency: hertz,
  });
  const volume = new GainNode(audio);
  volume.gain.setValueAtTime(0.4, audio.currentTime);
  volume.gain.exponentialRampToValueAtTime(0.001, end);
  tone.connect(volume).connect(audio.destination);
  tone.start();
  tone.stop(end);
  const glow = { backgroundColor: "#ed2aac", boxShadow: "0 0 30px #ed2aac" };
  key.animate([glow, {}], 900);
}

function playElise() {
  const keys = document.querySelectorAll(".piano button");
  // The numbers of the keys from left to right, a dot is a pause.
  const notes = [
    "16 15 16 15 16 11 14 12 9 . . 0 4 9 11 . . 4 8 11 12 . . 4",
    "16 15 16 15 16 11 14 12 9 . . 0 4 9 11 . . 4 12 11 9",
  ].join(" ").split(" ");
  // Starts over if it's still playing.
  clearInterval(window.melody);
  window.melody = setInterval(() => {
    const note = notes.shift();
    if (note !== ".") keys[note].click();
    if (notes.length === 0) clearInterval(window.melody);
  }, 230);
}

// Sounds when the mouse goes down. Only clicks without a mouse,
// e.g. with the Enter key, have the detail 0.
function Key({ name, hertz }) {
  return (
    <button
      type="button"
      class={name.includes("♯") ? "black" : "white"}
      onmousedown={\`play(this, \${hertz})\`}
      onclick={\`event.detail || play(this, \${hertz})\`}
    >
      {name}
    </button>
  );
}

export default (
  <>
    <script>{html(\`\${play} \${playElise}\`)}</script>
    <style>
      {html(\`
        .piano {
          display: flex;
          box-sizing: border-box;
          height: clamp(150px, 65vh, 270px);
          padding: 26px 14px 14px;
          border-radius: 14px;
          background: linear-gradient(#3b3f4d, #14161d 26px);
          box-shadow: 0 20px 40px #0008, inset 0 1px #fff3;
        }
        .piano button {
          flex: 1;
          min-width: 0;
          padding: 0 0 10px;
          display: grid;
          place-items: end center;
          border: 1px solid #999;
          border-top: 4px solid #b91c1c;
          border-radius: 0 0 8px 8px;
          font-size: 0.9rem;
          color: #777;
          background: #fff linear-gradient(#0003, #0000 15% 90%, #0002);
        }
        .piano .black {
          flex: 0 0 7%;
          height: 60%;
          margin: 0 -3.5%;
          z-index: 1;
          border-color: #b91c1c #000 #000;
          font-size: 0.65rem;
          color: #aaa;
          background: #16181f linear-gradient(90deg, #fff1, #fff3 20%, #0000 40%);
        }
        .piano button:active { translate: 0 2px }
      \`)}
    </style>
    <div class="piano">
      {keys.map((key) => (
        <Key {...key} />
      ))}
    </div>
    <p>
      <button type="button" onclick="playElise()">▶ Für Elise</button>
    </p>
  </>
);
`,
  },
  {
    id: "escaping",
    title: "Escaping",
    code: /*jsx*/ `import { html } from "jsx-async-runtime";

// Somebody wrote this into a guest book.
const entry = \`Nice site! <img src="x" onerror="document.body.style.background = 'darkred'">\`;

export default function App() {
  return (
    <>
      <h1>Guest book</h1>

      <h2>As text</h2>
      <p title={entry}>{entry}</p>

      <h2>As markup</h2>
      <p>
        {/* html() doesn't escape. Try html(entry) to see why
            it must never get the text of a guest. */}
        {html("This is <b>our own</b> markup.")}
      </p>
    </>
  );
}
`,
  },
  {
    id: "context",
    title: "Context",
    code: /*jsx*/ `// "this" is shared by all components of a page, so nobody has to pass props down.
// Components which use it are regular functions, no arrow functions.
function Price({ amount }) {
  const { locale, currency } = this;
  return <b>{new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount)}</b>;
}

function Menu() {
  return (
    <ul>
      <li>Espresso <Price amount={2.4} /></li>
      <li>Cheesecake <Price amount={4.9} /></li>
    </ul>
  );
}

export default function App() {
  // Try "de-DE" and "EUR".
  this.locale = "en-US";
  this.currency = "USD";
  return (
    <>
      <h1>Café Jeasx</h1>
      <Menu />
    </>
  );
}
`,
  },
  {
    id: "async",
    title: "Async components",
    code: /*jsx*/ `const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// A component may be async and simply await its data.
async function User({ id }) {
  await sleep(700);
  const name = ["Ada", "Grace", "Linus"][id];
  return <p>👋 {name} has arrived.</p>;
}

export default function App() {
  return (
    <>
      <h1>The guest list</h1>
      <p>This text doesn't have to wait for the guests.</p>
      <User id={0} />
      <User id={1} />
      <User id={2} />
    </>
  );
}
`,
  },
  {
    id: "parallel",
    title: "Parallel loading",
    code: /*jsx*/ `const start = Date.now();

async function cook(dish) {
  await new Promise((resolve) => setTimeout(resolve, 900));
  return \`\${dish} is ready after \${((Date.now() - start) / 1000).toFixed(1)} s\`;
}

// Starts once everything in front of it is rendered,
// so these dishes are cooked one by one.
async function Dish({ name }) {
  return <li>{await cook(name)}</li>;
}

export default function App() {
  return (
    <>
      <h1>Dinner</h1>

      <h2>👨‍🍳👩‍🍳🧑‍🍳 Three cooks</h2>
      {/* Calls cook() for all dishes at once.
          JSX awaits the promises. */}
      <ul>
        {["Soup", "Pasta", "Cake"].map((name) => (
          <li>{cook(name)}</li>
        ))}
      </ul>

      <h2>👨‍🍳 One cook</h2>
      <ul>
        {["Salad", "Pizza", "Ice cream"].map((name) => (
          <Dish name={name} />
        ))}
      </ul>
    </>
  );
}
`,
  },
  {
    id: "typewriter",
    title: "Typewriter",
    code: /*jsx*/ `const answer =
  "JSX is only a way to write markup. Here, it streams: " +
  "each word is sent the moment it is ready, like the " +
  "answer of a chatbot. The browser shows it right away, " +
  "without any script on the page.";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function* Typewriter({ text }) {
  for (const word of text.split(" ")) {
    yield <span>{word} </span>;
    await sleep(40 + Math.random() * 120);
  }
}

export default function App() {
  return (
    <>
      <style>
        {"p { font-size: 1.4rem } span { animation: appear 0.6s } @keyframes appear { from { opacity: 0; color: #ed2aac } }"}
      </style>
      <h1>🤖 What is JSX?</h1>
      <p>
        <Typewriter text={answer} />
      </p>
    </>
  );
}
`,
  },
  {
    id: "countdown",
    title: "Countdown",
    code: /*jsx*/ `import { html } from "jsx-async-runtime";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Every item of an async generator is sent as soon as it is ready. Each one is a new
// style rule, which replaces the text of the one before. There is no script in this page.
async function* Countdown({ from }) {
  for (let n = from; n > 0; n--) {
    yield <style>{html(\`.count::after { content: "\${n}" }\`)}</style>;
    await sleep(700);
  }
  yield <style>{html(\`.count::after { content: "🚀" } .count { translate: 0 -40vh }\`)}</style>;
}

export default function App() {
  return (
    <>
      <style>
        {html(\`
          body { display: grid; place-items: center; min-height: 90vh; margin: 0 }
          .count { font-size: 9rem; font-weight: 800; transition: translate 2s ease-in 0.4s }
        \`)}
      </style>
      <div class="count" />
      <Countdown from={5} />
    </>
  );
}
`,
  },
  {
    id: "sorting",
    title: "Live sorting",
    code: /*jsx*/ `const COUNT = 20;
const WIDTH = 100 / COUNT;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const bars = Array.from({ length: COUNT }, (_, index) => index + 1)
  .map((size) => ({ size, order: Math.random() }))
  .sort((a, b) => a.order - b.order)
  .map(({ size }) => size);

// Selection sort: finds the smallest bar of the rest and
// swaps it to the front. Each swap is sent as a style rule.
async function* Sort({ bars }) {
  const list = [...bars];
  for (let i = 0; i < list.length; i++) {
    const min = list.indexOf(Math.min(...list.slice(i)));
    if (min === i) continue;
    await sleep(300);
    [list[i], list[min]] = [list[min], list[i]];
    yield (
      <style>
        {\`#bar\${list[i]} { left: \${i * WIDTH}%; background: #ed2aac }\`}
        {\`#bar\${list[min]} { left: \${min * WIDTH}% }\`}
      </style>
    );
  }
}

export default (
  <>
    <style>
      {"main { position: relative; height: 300px }"}
      {"i { position: absolute; bottom: 0; border-radius: 4px 4px 0 0 }"}
      {"i { background: #60a5fa; transition: 0.3s }"}
    </style>
    <h1>Selection sort</h1>
    <main>
      {bars.map((size, index) => (
        <>
          <style>{\`#bar\${size} { left: \${index * WIDTH}% }\`}</style>
          <i id={"bar" + size} style={\`width: \${WIDTH - 1}%; height: \${size * WIDTH}%\`} />
        </>
      ))}
    </main>
    <Sort bars={bars} />
  </>
);
`,
  },
  {
    id: "out-of-order",
    title: "Out of order",
    code: /*jsx*/ `const cities = [
  { id: "oslo", name: "Oslo", weather: "❄️ -4°", delay: 2400 },
  { id: "lima", name: "Lima", weather: "⛅ 19°", delay: 800 },
  { id: "cairo", name: "Cairo", weather: "☀️ 31°", delay: 1600 },
];

async function load(city) {
  await new Promise((resolve) => setTimeout(resolve, city.delay));
  return city;
}

// Yields the cities in the order they answer.
async function* Answers() {
  const open = new Map(cities.map((city) => [city.id, load(city)]));
  while (open.size > 0) {
    const { id, name, weather } = await Promise.race(open.values());
    open.delete(id);
    yield <p slot={id}>{name}: <b>{weather}</b></p>;
  }
}

// The browser moves each answer into the slot with the same name, wherever that is.
export default function App() {
  return (
    <main>
      <template shadowrootmode="open">
        <h1>Weather</h1>
        {cities.map(({ id, name }) => (
          <slot name={id}>
            <p>{name}: asking…</p>
          </slot>
        ))}
      </template>
      <Answers />
    </main>
  );
}
`,
  },
  {
    id: "boundary",
    title: "Error boundary",
    code: /*jsx*/ `import { html, jsxToString } from "jsx-async-runtime";

// Renders its children, and the fallback if they fail.
async function ErrorBoundary({ fallback, children }) {
  try {
    return html(await jsxToString.call(this, children));
  } catch (error) {
    console.warn(error.message);
    return fallback;
  }
}

async function Stock({ symbol }) {
  await new Promise((resolve) => setTimeout(resolve, 500));
  if (symbol === "OOPS") {
    throw new Error("Nobody knows " + symbol);
  }
  return <p>📈 {symbol}: <b>{(Math.random() * 100).toFixed(2)}</b></p>;
}

export default function App() {
  return (
    <>
      <h1>Stocks</h1>
      {["JSX", "OOPS", "HTML"].map((symbol) => (
        <ErrorBoundary fallback={<p>🤷 {symbol} isn't available right now.</p>}>
          <Stock symbol={symbol} />
        </ErrorBoundary>
      ))}
    </>
  );
}
`,
  },
  {
    id: "intercept",
    title: "Intercept JSX",
    code: /*jsx*/ `import { html, jsxToString } from "jsx-async-runtime";

// Its children are rendered by another jsxToString, which
// sees each element and text before it turns into markup.
async function Censored({ children }) {
  const context = Object.create(this);
  context.jsxToString = (node) => {
    if (typeof node === "string") {
      node = node.replace(/\\w{7,}/g, (word) => "█".repeat(word.length));
    }
    return jsxToString.call(context, node);
  };
  return html(await jsxToString.call(context, <>{children}</>));
}

function Report() {
  return (
    <p>
      Agent Jeasx met the <b>ambassador</b> at midnight. The documents were hidden in a{" "}
      <i>strawberry</i> cake, which nobody touched.
    </p>
  );
}

export default function App() {
  return (
    <>
      <h1>Top secret</h1>
      <h2>For the public</h2>
      <Censored>
        <Report />
      </Censored>
      <h2>For your eyes only</h2>
      <Report />
    </>
  );
}
`,
  },
];
