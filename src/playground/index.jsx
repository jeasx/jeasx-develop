import { html, jsxToString } from "jsx-async-runtime";
import compile from "./compile";
import highlight from "./highlight";
import Sandbox from "./Sandbox";

/** Wait until nobody typed for this long, in ms. */
const DELAY = 350;

/** The page only shows the beginning of very long results. */
const MAX_ENTRIES = 100;
const MAX_LENGTH = 4000;

const editor = /** @type {HTMLTextAreaElement} */ (document.getElementById("code"));
const colors = document.querySelector(".pl-code code");
const preview = document.getElementById("preview");
const output = document.getElementById("output");
const summary = document.getElementById("summary");
const problem = document.getElementById("problem");

/** The iframe you see, and one which didn't send any markup yet. */
/** @type {HTMLIFrameElement | undefined} */
let shown;
/** @type {HTMLIFrameElement | undefined} */
let pending;
let chunks = 0;

/**
 * Every run gets a new iframe, so nothing of the last one is left. The old preview stays until
 * the first markup arrives, so the page doesn't flicker while you type.
 */
async function run() {
  pending?.remove();
  pending = undefined;

  let code;
  try {
    code = compile(editor.value);
  } catch (error) {
    showProblem(error.message);
    return;
  }

  const toUrl = (path) => new URL(path, location.href).href;
  const { frame, worker } = preview.dataset;
  const iframe = document.createElement("iframe");
  iframe.title = "Preview";
  iframe.setAttribute("sandbox", "allow-scripts");
  iframe.srcdoc = await jsxToString(
    <Sandbox frame={toUrl(frame)} worker={toUrl(worker)} code={code} />,
  );
  pending = iframe;
  preview.append(iframe);
}

// The code could send messages, too. So only trust them to be some text of one of the iframes.
addEventListener("message", ({ source, data }) => {
  if (!source || (source !== pending?.contentWindow && source !== shown?.contentWindow)) {
    return;
  }
  if (source === pending?.contentWindow) {
    if (data?.type === "error") {
      // Keep the last preview which worked.
      pending.remove();
      pending = undefined;
      showProblem(String(data.message));
      return;
    }
    shown?.remove();
    shown = pending;
    pending = undefined;
    chunks = 0;
    output.replaceChildren();
    showProblem("");
    preview.dataset.state = "running";
  }

  switch (data?.type) {
    case "chunk":
      chunks++;
      summary.textContent = count(chunks);
      addEntry(String(data.html), Number(data.time), "markup");
      break;
    case "log":
      addEntry(String(data.text), Number(data.time));
      break;
    case "done":
      preview.dataset.state = "done";
      summary.textContent = `${count(chunks)} in ${Number(data.time)} ms`;
      break;
    case "error":
      preview.dataset.state = "done";
      showProblem(String(data.message));
      break;
  }
});

/**
 * Adds a piece of markup or a message of the console to the list.
 *
 * @param {string} text
 * @param {number} time
 * @param {"markup"} [language]
 */
async function addEntry(text, time, language) {
  if (output.children.length >= MAX_ENTRIES) {
    return;
  }
  const short = text.length > MAX_LENGTH ? `${text.slice(0, MAX_LENGTH)}…` : text;
  output.insertAdjacentHTML(
    "beforeend",
    await jsxToString(
      <li class={language ? "" : "pl-log"}>
        <span>{language ? `+${time} ms` : "console"}</span>
        <pre>
          <code>{language ? html(highlight(short, language)) : short}</code>
        </pre>
      </li>,
    ),
  );
  // Follow the list, but show long entries from their beginning.
  output.scrollTop = /** @type {HTMLElement} */ (output.lastElementChild).offsetTop;
}

const count = (n) => `${n} ${n === 1 ? "chunk" : "chunks"}`;

/** @param {string} message */
function showProblem(message) {
  problem.textContent = message;
  problem.hidden = message === "";
}

/** The text of the field is transparent. You see the colored copy behind it. */
function paint() {
  // A last empty line would have no height.
  colors.innerHTML = highlight(`${editor.value}\n`, "jsx");
}

/** @type {ReturnType<typeof setTimeout> | undefined} */
let timer;

editor.addEventListener("input", () => {
  paint();
  clearTimeout(timer);
  timer = setTimeout(run, DELAY);
});

/** Set by Escape: the next Tab leaves the field, so the keyboard doesn't get stuck in it. */
let leave = false;

editor.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    clearTimeout(timer);
    run();
  } else if (event.key === "Enter" && !event.isComposing) {
    event.preventDefault();
    const line = editor.value.slice(0, editor.selectionStart).split("\n").at(-1);
    insert(`\n${line.match(/^ */)[0]}`);
  } else if (event.key === "Tab" && !event.shiftKey && !leave) {
    event.preventDefault();
    insert("  ");
  }
  leave = event.key === "Escape";
});

/** Types text at the cursor. The command is old, but the only way which keeps the undo history. */
function insert(text) {
  if (!document.execCommand("insertText", false, text)) {
    editor.setRangeText(text, editor.selectionStart, editor.selectionEnd, "end");
    editor.dispatchEvent(new Event("input"));
  }
}

document.getElementById("run").addEventListener("click", run);

// On small screens, the examples are in one long row: show the current one.
const current = /** @type {HTMLElement} */ (document.querySelector(".pl-examples [aria-current]"));
const examples = current.parentElement;
examples.scrollLeft = current.offsetLeft - (examples.clientWidth - current.offsetWidth) / 2;

/** Marks the sides with hidden examples, where the stylesheet shows a fade and an arrow. */
function hintScroll() {
  const { scrollLeft, scrollWidth, clientWidth } = examples;
  examples.parentElement.toggleAttribute("data-before", scrollLeft > 4);
  examples.parentElement.toggleAttribute("data-after", scrollWidth - clientWidth - scrollLeft > 4);
}
examples.addEventListener("scroll", hintScroll, { passive: true });
new ResizeObserver(hintScroll).observe(examples);

// Browsers keep the text of the field on a reload, so it may differ from the one of the server.
paint();
run();
