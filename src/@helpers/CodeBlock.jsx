import { html } from "jsx-async-runtime";
import Prism from "prismjs";
import "prismjs/components/prism-bash.js";
import "prismjs/components/prism-jsx.js";

/**
 * Renders a block of code with syntax highlighting on the server, so the browser gets
 * colored markup and needs no script. Style it with a Prism theme (see src/index.css).
 *
 * Prism's core knows markup (HTML, XML, SVG), CSS and JavaScript. Import more languages
 * above, e.g. "prismjs/components/prism-typescript.js".
 *
 * Prism escapes the code while highlighting, so its markup is safe to pass to html().
 *
 * @param {{ language: string, class?: string, children: string }} props
 */
export default function CodeBlock({ language, class: className, children }) {
  const grammar = Prism.languages[language];
  if (!grammar) {
    throw new Error(`Prism doesn't know "${language}": import its component in CodeBlock.jsx.`);
  }
  return (
    <pre class={className ? `${className} language-${language}` : `language-${language}`}>
      <code class={`language-${language}`}>
        {html(Prism.highlight(String(children).trim(), grammar, language))}
      </code>
    </pre>
  );
}
