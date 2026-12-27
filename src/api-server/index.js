import Prism from "prismjs";
import "prismjs/components/prism-json.js";
import runCommand from "./runCommand";

// Sends the request of a curl command with fetch() and shows the answer below it.
for (const command of document.querySelectorAll("[data-command]")) {
  const { method, body } = /** @type {HTMLElement} */ (command).dataset;
  const button = /** @type {HTMLButtonElement} */ (command.querySelector("[data-run]"));
  const output = /** @type {HTMLElement} */ (command.querySelector("[data-output]"));
  const status = /** @type {HTMLElement} */ (output.querySelector("[data-response-status]"));
  const headers = /** @type {HTMLElement} */ (output.querySelector("[data-response-headers]"));
  const json = /** @type {HTMLElement} */ (output.querySelector("[data-response-body]"));

  // The button needs JavaScript, so it only shows up once this script runs.
  button.hidden = false;
  button.addEventListener("click", async () => {
    await runCommand({ method, body }, { button, output, status, headers, json });
    Prism.highlightElement(json);
  });
}
