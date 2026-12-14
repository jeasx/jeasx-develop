import { escapeEntities, html, jsxToString } from "jsx-async-runtime";
import Prism from "prismjs";
import "prismjs/components/prism-jsx.js";
import Layout from "../Layout";

const PAYLOAD = `<img src=x onerror="alert('xss')">`;

/**
 * Shows what jsx-async-runtime escapes for you and where you still have to check input yourself.
 * Every case renders an unsafe and a safe variant with jsxToString and shows the resulting markup
 * as highlighted text: nothing from the payloads is ever injected into this page.
 *
 */
export default function () {
  const all = cases(PAYLOAD);

  return (
    <Layout
      title="Escaping and XSS"
      description="What jsx-async-runtime escapes by default, and what you still have to check yourself."
      css="/escaping/index.css"
    >
      <h1>Escaping and XSS</h1>
      <p class="lead">
        Cross-site scripting (XSS) happens when user input ends up in your page as code: a
        comment like <code>{PAYLOAD}</code> then runs a script in every visitor's browser.
      </p>
      <p>
        jsx-async-runtime escapes all text and attribute values by default, so{" "}
        <code>&lt;p&gt;&#123;comment&#125;&lt;/p&gt;</code> is always safe. Escaping stops input from
        becoming markup, but it doesn't check what a value <em>means</em>. These are the places
        where you still have to take care:
      </p>
      <nav aria-label="Cases">
        <ol class="es-toc">
          {all.map(({ id, title, rule }, index) => (
            <li>
              <a href={`#${id}`}>
                <span class="es-number">{index + 1}</span>
                <span>
                  <strong>{title}</strong>
                  <small>{rule}</small>
                </span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <h2>How to read this page</h2>
      <p>
        Each case shows a mistake on the left and the fix on the right. Under each snippet you
        see the HTML it renders, as text: this page never runs the examples. In the unsafe
        column, look for tags or attributes that came from the injected code, e.g. an{" "}
        <code>&lt;img onerror&gt;</code> or a <code>javascript:</code> link.
      </p>

      <aside class="es-payload">
        <span class="es-payload-icon" aria-hidden="true">
          ⚠
        </span>
        <div>
          <strong>Code injection used as input</strong>
          <p>
            Cases 1, 2 and 3 use this string as untrusted input, e.g. a comment submitted by a
            user. If it ends up in the page as markup, the browser runs the{" "}
            <code>onerror</code> handler:
          </p>
          <pre class="language-markup">
            <code>{highlight(PAYLOAD, "markup")}</code>
          </pre>
        </div>
      </aside>

      {all.map((example, index) => (
        <Case number={index + 1} {...example} />
      ))}
    </Layout>
  );
}

async function Case({ id, number, title, problem, rule, unsafeCode, safeCode, unsafe, safe }) {
  const [unsafeMarkup, safeMarkup] = await Promise.all([
    jsxToString(unsafe()),
    jsxToString(safe()),
  ]);
  return (
    <article id={id} class="es-case">
      <header>
        <h2>
          <span class="es-number">{number}</span> {title}
        </h2>
      </header>
      <p>{problem}</p>
      <div class="es-columns">
        <Variant label="✗ Unsafe" kind="error" code={unsafeCode} markup={unsafeMarkup} />
        <Variant label="✓ Safe" kind="success" code={safeCode} markup={safeMarkup} />
      </div>
      <footer>
        <strong>Rule:</strong> {rule}
      </footer>
    </article>
  );
}

function Variant({ label, kind, code, markup }) {
  return (
    <article class={`es-variant card-${kind}`}>
      <header>{label}</header>
      <span class="es-caption">Code</span>
      <pre class="language-jsx">
        <code>{highlight(code.trim(), "jsx")}</code>
      </pre>
      <span class="es-caption">Renders</span>
      <pre class="language-markup">
        <code>{markup ? highlight(markup, "markup") : "(nothing)"}</code>
      </pre>
    </article>
  );
}

function highlight(code, language) {
  return html(Prism.highlight(code, Prism.languages[language], language));
}

/** Allows only http(s) URLs; everything else becomes a harmless "#". */
function safeUrl(value) {
  try {
    const url = new URL(value, "https://expo.jeasx.dev");
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : "#";
  } catch {
    return "#";
  }
}

const COLORS = ["red", "green", "blue"];
const HEADINGS = ["h1", "h2", "h3"];
const SCRIPT_DATA = { comment: "</script><script>alert(1)//" };
const EVIL_TAG = "script";
const EVIL_TAG_TEXT = "alert(1)";
const SPREAD_BODY = { HREF: "javascript:alert(1)", ONCLICK: "alert(1)", title: "Hello" };
const EVIL_URL = "javascript:alert(1)";
const EVIL_COLOR = "red; background: url(https://evil.example)";

/** @param {string} input */
function cases(input) {
  // Data as it might arrive in a parsed JSON request body.
  const body = JSON.parse(`{"tag":"script","props":{},"html":${JSON.stringify(input)}}`);

  return [
    {
      id: "text",
      title: "Text and attributes",
      problem:
        "Values in JSX are escaped, so the input shows up as harmless text. html() turns escaping off, so the input becomes real markup.",
      rule: "never wrap user input in html().",
      unsafeCode: `<p>{html(input)}</p>`,
      safeCode: `<p title={input}>{input}</p>`,
      unsafe: () => <p>{html(input)}</p>,
      safe: () => <p title={input}>{input}</p>,
    },
    {
      id: "strings",
      title: "Markup built as a string",
      problem:
        "A template string inside html() is rendered as is, including any user input in it.",
      rule: "escape every untrusted value in a markup string with escapeEntities().",
      unsafeCode: `html(\`<b>\${input}</b>\`)`,
      safeCode: `import { escapeEntities, html } from "jsx-async-runtime";

html(\`<b>\${escapeEntities(input)}</b>\`)`,
      unsafe: () => html(`<b>${input}</b>`),
      safe: () => html(`<b>${escapeEntities(input)}</b>`),
    },
    {
      id: "json",
      title: "JSON that looks like an element",
      problem:
        'A request body like {"tag": "script", "html": "..."} looks like an element, but only real elements from JSX or createElement are rendered. Passed as a child, it renders nothing.',
      rule: "pass parsed JSON as a child, never pick markup out of it for html().",
      unsafeCode: `const body = JSON.parse(requestBody);
// { "tag": "script", "props": {}, "html": input }
<div>{html(body.html)}</div>`,
      safeCode: `const body = JSON.parse(requestBody);
// { "tag": "script", "props": {}, "html": input }
<div>{body}</div>`,
      unsafe: () => <div>{html(body.html)}</div>,
      safe: () => <div>{body}</div>,
    },
    {
      id: "scripts",
      title: "Data in inline scripts",
      problem:
        "Inline scripts must use html(). A value containing </script> then ends the script early, and the rest runs as a new script.",
      rule: 'escape "<" when you put JSON into a script.',
      unsafeCode: `const data = { comment: "</script><script>alert(1)//" };
<script>
  {html(\`const data = \${JSON.stringify(data)};\`)}
</script>`,
      safeCode: `const data = { comment: "</script><script>alert(1)//" };
<script>
  {html(\`const data = \${JSON.stringify(data)
    .replaceAll("<", "\\\\u003c")};\`)}
</script>`,
      unsafe: () => <script>{html(`const data = ${JSON.stringify(SCRIPT_DATA)};`)}</script>,
      safe: () => (
        <script>
          {html(`const data = ${JSON.stringify(SCRIPT_DATA).replaceAll("<", "\\u003c")};`)}
        </script>
      ),
    },
    {
      id: "urls",
      title: "Links",
      problem: `A URL like "${EVIL_URL}" is escaped correctly, but clicking the link still runs the script.`,
      rule: "allow only http: and https: URLs from users.",
      unsafeCode: `const url = "${EVIL_URL}";
<a href={url}>Profile</a>`,
      safeCode: `const url = "${EVIL_URL}";
// Allows only http: and https:, everything else becomes "#".
function safeUrl(value) {
  try {
    const { protocol, href } = new URL(value, "https://example.com");
    return protocol === "http:" || protocol === "https:" ? href : "#";
  } catch {
    return "#";
  }
}
<a href={safeUrl(url)}>Profile</a>`,
      unsafe: () => <a href={EVIL_URL}>Profile</a>,
      safe: () => <a href={safeUrl(EVIL_URL)}>Profile</a>,
    },
    {
      id: "spread",
      title: "Spreading user data onto an element",
      problem:
        'Spreading a request body adds every key as an attribute, including event handlers like ONCLICK. Browsers also keep the first of "HREF" and "href", so the link points to the script.',
      rule: "pick the attributes you expect instead of spreading user data.",
      unsafeCode: `const body = JSON.parse(requestBody);
// { "HREF": "javascript:alert(1)", "ONCLICK": "alert(1)", "title": "Hello" }
<a {...body} href="/home">Home</a>`,
      safeCode: `const body = JSON.parse(requestBody);
// { "HREF": "javascript:alert(1)", "ONCLICK": "alert(1)", "title": "Hello" }
<a title={body.title} href="/home">Home</a>`,
      unsafe: () => (
        <a {...SPREAD_BODY} href="/home">
          Home
        </a>
      ),
      safe: () => (
        <a title={SPREAD_BODY.title} href="/home">
          Home
        </a>
      ),
    },
    {
      id: "tags",
      title: "Tag names from user input",
      problem: 'If a user can choose the tag, they can choose "script" and run its content as code.',
      rule: "allow only a fixed list of tags.",
      unsafeCode: `const level = "script";
const text = "alert(1)";
const Tag = level;
<Tag>{text}</Tag>`,
      safeCode: `const level = "script";
const text = "alert(1)";
const Tag = ["h1", "h2", "h3"].includes(level) ? level : "h2";
<Tag>{text}</Tag>`,
      unsafe: () => {
        const Tag = EVIL_TAG;
        return <Tag>{EVIL_TAG_TEXT}</Tag>;
      },
      safe: () => {
        const Tag = HEADINGS.includes(EVIL_TAG) ? EVIL_TAG : "h2";
        return <Tag>{EVIL_TAG_TEXT}</Tag>;
      },
    },
    {
      id: "styles",
      title: "Styles",
      problem: `Style values are escaped as HTML, but not checked as CSS. A color like "${EVIL_COLOR}" adds a second property.`,
      rule: "allow only known values in styles.",
      unsafeCode: `const color = "${EVIL_COLOR}";
<p style={\`color: \${color}\`}>Text</p>`,
      safeCode: `const color = "${EVIL_COLOR}";
const safe = ["red", "green", "blue"]
  .includes(color) ? color : "inherit";
<p style={\`color: \${safe}\`}>Text</p>`,
      unsafe: () => <p style={`color: ${EVIL_COLOR}`}>Text</p>,
      safe: () => (
        <p style={`color: ${COLORS.includes(EVIL_COLOR) ? EVIL_COLOR : "inherit"}`}>Text</p>
      ),
    },
  ];
}
