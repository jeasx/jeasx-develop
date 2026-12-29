import { transform } from "sucrase";

/**
 * Turns JSX into plain JavaScript. This is the only file which knows the compiler, so it's the
 * only one to change for another one. Imports become calls of require(), so the sandbox decides
 * what can be loaded (see "./worker/run.js").
 *
 * @param {string} code
 * @returns {string}
 * @throws {SyntaxError} The message ends with the position, e.g. "(3:14)".
 */
export default function compile(code) {
  return transform(code, {
    transforms: ["jsx", "imports"],
    jsxRuntime: "automatic",
    jsxImportSource: "jsx-async-runtime",
    production: true,
    // Browsers know modern JavaScript, so leave everything else as it was written.
    disableESTransforms: true,
  }).code;
}
