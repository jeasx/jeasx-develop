import { PARTS, seconds, verdict } from "./lanes";

const race = /** @type {HTMLElement} */ (document.getElementById("race"));
const message = /** @type {HTMLElement} */ (document.getElementById("verdict"));
const again = /** @type {HTMLButtonElement} */ (document.getElementById("again"));
const lanes = [.../** @type {NodeListOf<HTMLElement>} */ (race.querySelectorAll("[data-lane]"))];

/** The time at the end of the chart. */
const SCALE = Number(race.dataset.scale);

/** A page which isn't complete by then has failed. */
const TIMEOUT = SCALE + 10_000;

/** Counts the races, so an old one stops as soon as a new one starts. */
let current = 0;

function start() {
  const id = ++current;
  message.textContent = "";
  const runners = lanes.map(prepare);
  // Let the browser show the empty lanes first, as that would delay the pages.
  requestAnimationFrame(() => {
    const begin = performance.now();
    runners.forEach((runner) => runner.go());
    requestAnimationFrame(function update() {
      if (id !== current) {
        return;
      }
      const time = performance.now() - begin;
      // Not every(), as it stops at the first page which is still running.
      const running = runners.filter((runner) => runner.update(time));
      if (running.length) {
        requestAnimationFrame(update);
      } else {
        message.textContent = verdict(
          Object.fromEntries(runners.map(({ lane, result }) => [lane, result])),
        );
      }
    });
  });
}

/**
 * Resets a lane and prepares its page.
 *
 * The pages know nothing about the race: this looks into them on every frame and notes which
 * parts are there. That's possible as they belong to the same site.
 *
 * @param {HTMLElement} element
 */
function prepare(element) {
  const lane = /** @type {string} */ (element.dataset.lane);
  const screen = /** @type {HTMLElement} */ (element.querySelector(".race-screen"));
  const clock = /** @type {HTMLElement} */ (element.querySelector("output"));
  const first = /** @type {HTMLElement} */ (element.querySelector("[data-first]"));
  const complete = /** @type {HTMLElement} */ (element.querySelector("[data-complete]"));
  const track = /** @type {HTMLElement} */ (race.querySelector(`[data-track="${lane}"]`));

  /** @type {import("./lanes").Result} */
  const result = {};
  const open = new Set(PARTS.map(({ id }) => id));
  let running = true;
  let loaded = false;

  element.dataset.state = "running";
  first.textContent = complete.textContent = "–";
  track.style.cssText = "";
  track.querySelectorAll("i").forEach((marker) => (marker.hidden = true));

  // A new <iframe> for each race: loading another page into the old one would add an entry to
  // the history, and the back button would go through all races.
  const frame = document.createElement("iframe");
  frame.title = `Page: ${element.querySelector("h2")?.textContent}`;
  frame.tabIndex = -1;
  if (screen.dataset.js === "off") {
    // Blocks scripts, but still allows to look into the page.
    frame.setAttribute("sandbox", "allow-same-origin");
  }

  /** @param {number} time */
  function update(time) {
    if (!running) {
      return false;
    }
    for (const id of open) {
      if (frame.contentDocument?.querySelector(`[data-part="${id}"]`)) {
        open.delete(id);
        if (result.first === undefined) {
          result.first = time;
          first.textContent = seconds(time);
          track.style.setProperty("--first", String(time / SCALE));
        }
        const marker = /** @type {HTMLElement} */ (track.querySelector(`[data-marker="${id}"]`));
        marker.hidden = false;
        marker.style.left = `${Math.min(1, time / SCALE) * 100}%`;
      }
    }
    if (open.size === 0) {
      result.complete = time;
      complete.textContent = seconds(time);
    }
    // Without scripts, nothing is added after the page has been loaded.
    const stuck = (loaded && screen.dataset.js === "off") || time > TIMEOUT;
    running = open.size > 0 && !stuck;
    clock.textContent = seconds(time);
    track.style.setProperty("--now", String(Math.min(1, time / SCALE)));
    if (!running) {
      element.dataset.state = open.size ? "failed" : "complete";
      if (open.size) {
        complete.textContent = "never";
        first.textContent = result.first === undefined ? "never" : first.textContent;
      }
    }
    return running;
  }

  function go() {
    frame.src = /** @type {string} */ (element.dataset.src);
    screen.replaceChildren(frame);
    frame.addEventListener("load", () => (loaded = true));
  }

  return { lane, result, go, update };
}

again.disabled = false;
again.addEventListener("click", start);

// Starts as soon as the race can be seen, otherwise it might be over before that.
const observer = new IntersectionObserver(
  (entries) => {
    if (entries.some(({ isIntersecting }) => isIntersecting)) {
      observer.disconnect();
      start();
    }
  },
  { threshold: 0.5 },
);
observer.observe(/** @type {HTMLElement} */ (race.querySelector(".race-screen")));
