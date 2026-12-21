// The server rendered the first results. The browser recalculates them while typing with the
// same calculation module and JSX component, without a request or a page reload.
import { jsxToString } from "jsx-async-runtime";
import { Results } from "./Calculator";
import { calculatePace } from "./pace";

const form = /** @type {HTMLFormElement} */ (document.querySelector("form.pace-form"));

// Enhance the native inputs with custom steppers. Without JavaScript, the buttons stay
// hidden and the browser's native controls and GET form remain available.
form.classList.add("pace-enhanced");
for (const stepper of document.querySelectorAll("[data-pace-stepper]")) {
  if (stepper instanceof HTMLElement) {
    stepper.hidden = false;
  }
}

/** The inputs hold the current pace, so there is no separate copy in JavaScript. */
const read = () => {
  const data = new FormData(form);
  return {
    minutes: String(data.get("minutes") ?? ""),
    seconds: String(data.get("seconds") ?? ""),
  };
};

// With JavaScript, results update on input and Enter never reloads the page.
form.addEventListener("submit", (event) => event.preventDefault());

/**
 * Steps an input, carrying seconds across minute boundaries.
 *
 * @param {HTMLInputElement} input
 * @param {number} direction
 */
function stepInput(input, direction) {
  if (input.name === "seconds") {
    const minutesInput = document.getElementById("pace-minutes");
    const seconds = Number(input.value);
    const minutesValue = minutesInput instanceof HTMLInputElement ? Number(minutesInput.value) : 0;
    const minutes = Number.isFinite(minutesValue) ? Math.max(0, Math.trunc(minutesValue)) : 0;

    if (direction === 1 && seconds === 59) {
      input.value = "0";
      if (minutesInput instanceof HTMLInputElement) {
        minutesInput.value = String(minutes + 1);
      }
      return;
    }
    if (direction === -1 && seconds === 0 && minutes > 0) {
      input.value = "59";
      if (minutesInput instanceof HTMLInputElement) {
        minutesInput.value = String(minutes - 1);
      }
      return;
    }
  }

  if (direction === 1) {
    input.stepUp();
  } else {
    input.stepDown();
  }
}

form.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const button = target.closest("button[data-pace-step]");
  if (!(button instanceof HTMLButtonElement)) return;
  const input = document.getElementById(button.dataset.target ?? "");
  if (!(input instanceof HTMLInputElement)) return;

  stepInput(input, button.dataset.paceStep === "up" ? 1 : -1);
  input.dispatchEvent(new Event("input", { bubbles: true }));
});

let update = Promise.resolve();
form.addEventListener("input", () => {
  update = update
    .then(async () => {
      const current = document.querySelector("[data-pace-results]");
      if (current) {
        const { minutes, seconds } = read();
        current.outerHTML = await jsxToString(<Results result={calculatePace(minutes, seconds)} />);
      }
    })
    .catch((error) => console.error(error));
});
