import * as runtime from "jsx-async-runtime";
import * as jsxRuntime from "jsx-async-runtime/jsx-runtime";

/** What the code can import. */
const MODULES = new Map(
  /** @type {[string, object][]} */ ([
    ["jsx-async-runtime", runtime],
    ["jsx-async-runtime/jsx-runtime", jsxRuntime],
  ]),
);

/** Endless output would fill the memory, e.g. of a generator which never stops to yield. */
const MAX_CHUNKS = 1000;
const MAX_LENGTH = 1_000_000;

/** Not a global, but every async function has it. It allows "await" outside of functions. */
const AsyncFunction = /** @type {FunctionConstructor} */ ((async () => {}).constructor);

/**
 * Runs compiled code (see "../compile.js") and streams the markup of its default export,
 * which is a component or an element.
 *
 * This doesn't isolate the code at all. Only call it in the sandbox, never on the server.
 *
 * @param {string} code
 * @returns {AsyncGenerator<string>}
 */
export default async function* run(code) {
  const exports = /** @type {{ default?: any }} */ ({});
  await new AsyncFunction("require", "exports", `"use strict";${code}`)(load, exports);

  const App = exports.default;
  if (App === undefined) {
    throw new Error('Nothing to show: add "export default" in front of a component.');
  }

  const stream = runtime.jsxToStream.call(
    {},
    typeof App === "function" ? jsxRuntime.jsx(App, {}) : App,
  );
  const reader = stream.getReader();
  let chunks = 0;
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      return;
    }
    length += value.length;
    if (++chunks > MAX_CHUNKS || length > MAX_LENGTH) {
      // Not awaited: the code may never react to it.
      reader.cancel().catch(() => {});
      throw new Error("Stopped: this is more output than the playground can show.");
    }
    yield value;
  }
}

/** @param {string} name */
function load(name) {
  if (!MODULES.has(name)) {
    throw new Error(`Can't import "${name}": the playground only knows "jsx-async-runtime".`);
  }
  return MODULES.get(name);
}
