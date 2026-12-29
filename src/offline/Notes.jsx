import NetworkMap from "./NetworkMap";
import { COLORS, MAX_LENGTH } from "./state";

/**
 * The notes with their forms. The same component runs on the server and in the service worker.
 * There is no client-side rendering: every button submits a plain form, and whoever is
 * in charge answers with a new page.
 *
 * @param {{
 *   notes: import("./state").Note[],
 *   worker?: boolean,
 *   paused?: boolean,
 *   outbox?: import("./state").Change[],
 * }} props
 *   - worker: rendered by the service worker instead of the server
 *   - paused: the visitor switched the network off with the button
 *   - outbox: changes the server doesn't know yet
 */
export default function Notes({ notes, worker = false, paused = false, outbox = [] }) {
  const unsynced = new Set(outbox.map((change) => "id" in change && change.id));

  return (
    <section class="on-app">
      <Status worker={worker} paused={paused} waiting={outbox.length} />
      <div class="on-board">
        <form method="post" class="on-new">
          <textarea
            name="text"
            rows="4"
            maxlength={MAX_LENGTH}
            placeholder="Write a note…"
            aria-label="New note"
            required
          />
          <fieldset class="on-colors" aria-label="Color">
            {COLORS.map((color, index) => (
              <input
                type="radio"
                name="color"
                value={color}
                class={`on-${color}`}
                aria-label={color}
                checked={index === 0}
              />
            ))}
          </fieldset>
          <button>Add note</button>
        </form>
        <form method="post" id="notes">
          {notes.length === 0 ? (
            <p class="on-empty">The board is empty.</p>
          ) : (
            <ul class="on-notes">
              {notes.map(({ id, text, color }) => (
                <li
                  class={`on-note on-${color} ${unsynced.has(id) ? "on-unsynced" : ""}`}
                  style={`view-transition-name: note-${id}; --tilt: ${tilt(id)}deg`}
                >
                  <p>{text}</p>
                  {unsynced.has(id) && <small>Only on this device</small>}
                  <button name="remove" value={id} aria-label={`Delete "${text}"`}>
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </form>
      </div>
    </section>
  );
}

/** Tells who rendered the page and lets the visitor switch the network off and on. */
function Status({ worker, paused, waiting }) {
  return (
    <form method="post" id="status" class={`on-status ${worker ? "on-worker" : "on-server"}`}>
      <NetworkMap worker={worker} waiting={waiting} />
      <div class="on-message">
        <p role="status">
          <strong>Rendered by the {worker ? "service worker" : "server"}</strong>
          <span>
            {!worker && "You are online, and all notes are synced."}
            {worker && (paused ? "You are offline on purpose." : "The server can't be reached.")}
            {waiting > 0 &&
              ` ${waiting} ${waiting === 1 ? "change waits" : "changes wait"} to be synced.`}
          </span>
        </p>
        {/* Filled by index.js, as only the browser knows how long the page took. */}
        <span class="on-time" />
        {worker && !paused ? (
          <a href="/offline" role="button" class="on-switch">
            Try again
          </a>
        ) : (
          // Only the service worker understands this button. The server doesn't know if there is
          // one, so index.js shows the button as soon as the service worker is ready.
          <button name="network" value={paused ? "on" : "off"} class="on-switch" hidden={!worker}>
            {paused ? "Go online" : "Go offline"}
          </button>
        )}
      </div>
    </form>
  );
}

/** Each note hangs a bit askew. The angle depends on its id, so it stays the same everywhere. */
function tilt(id) {
  const sum = Array.from(id).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return ((sum % 9) - 4) / 2;
}
