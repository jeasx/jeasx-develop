import Prism from "prismjs";
import "prismjs/components/prism-jsx.js";

// In the browser, Prism would highlight the whole page on its own.
Prism.manual = true;

/**
 * Colors code on the server and in the browser. The result is safe to pass to html(), as
 * Prism escapes the code.
 *
 * @param {string} code
 * @param {"jsx" | "markup"} language
 */
export default function highlight(code, language) {
  return Prism.highlight(code, Prism.languages[language], language);
}
