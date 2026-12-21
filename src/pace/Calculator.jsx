import { calculatePace, formatDuration, formatSpeed } from "./pace";

/**
 * The calculator and its results use the same component on the server and in the browser.
 * The GET form also works without JavaScript.
 *
 * @param {{ minutes: string | number, seconds: string | number }} props
 */
export default function Calculator({ minutes, seconds }) {
  const result = calculatePace(minutes, seconds);
  const invalid = !result.valid;

  return (
    <div class="pace-calculator">
      <form class="pace-form" method="get" action="/pace" autocomplete="off" novalidate>
        <fieldset>
          <legend>Pace per kilometer</legend>
          <div class="pace-inputs">
            <label for="pace-minutes">Minutes</label>
            <input
              id="pace-minutes"
              type="number"
              name="minutes"
              min="0"
              step="1"
              required
              value={minutes}
              aria-invalid={invalid ? "true" : undefined}
              aria-describedby={invalid ? "pace-error" : undefined}
            />
            <Stepper name="minutes" />
            <span class="pace-separator" aria-hidden="true">
              :
            </span>
            <label for="pace-seconds">Seconds</label>
            <input
              id="pace-seconds"
              type="number"
              name="seconds"
              min="0"
              max="59"
              step="1"
              required
              value={seconds}
              aria-invalid={invalid ? "true" : undefined}
              aria-describedby={invalid ? "pace-error" : undefined}
            />
            <Stepper name="seconds" />
          </div>
          <noscript>
            <button type="submit" class="btn btn-primary">
              Calculate
            </button>
          </noscript>
        </fieldset>
      </form>
      <Results result={result} />
    </div>
  );
}

/** @param {{ name: "minutes" | "seconds" }} props */
function Stepper({ name }) {
  const target = `pace-${name}`;
  return (
    <span class="pace-stepper" data-pace-stepper data-field={name} hidden>
      <button
        type="button"
        class="pace-step"
        tabindex={-1}
        data-pace-step="up"
        data-target={target}
        aria-label={`Increase ${name}`}
        aria-controls={target}
      >
        +
      </button>
      <button
        type="button"
        class="pace-step"
        tabindex={-1}
        data-pace-step="down"
        data-target={target}
        aria-label={`Decrease ${name}`}
        aria-controls={target}
      >
        -
      </button>
    </span>
  );
}

/** @param {{ result: import("./pace").PaceResult }} props */
export function Results({ result }) {
  if (result.valid === false) {
    return (
      <div class="pace-results" data-pace-results>
        <p class="alert alert-error pace-error" id="pace-error" role="alert">
          {result.error}
        </p>
      </div>
    );
  }

  return (
    <div class="pace-results" data-pace-results>
      <output class="pace-speed" aria-live="polite">
        <span>Speed</span>
        <strong>
          {formatSpeed(result.speed)} <small>km/h</small>
        </strong>
        <span>Pace {formatDuration(result.paceInSeconds)} min/km</span>
      </output>
      <table class="pace-table">
        <thead>
          <tr>
            <th scope="col">Distance</th>
            <th scope="col">Estimated time</th>
          </tr>
        </thead>
        <tbody>
          {result.times.map(({ label, detail, seconds }) => (
            <tr>
              <th scope="row">
                {label}
                {detail && <small>{detail}</small>}
              </th>
              <td>{formatDuration(seconds)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
