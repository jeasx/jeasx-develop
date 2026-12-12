import { html, jsxToString } from "jsx-async-runtime";
import Prism from "prismjs";
import "prismjs/components/prism-jsx.js";
import Layout from "../Layout";

/**
 * Renders the same JSX twice, as HTML (default) and as XML (this.jsxXML = true).
 *
 * @param {import("../types").RouteProps} props
 */
export default function () {
  return (
    <Layout
      title="XML mode"
      description="Render RSS feeds, sitemaps and SVG files with this.jsxXML = true."
      css="/xml-mode/index.css"
    >
      <h1>XML mode</h1>
      <p class="lead">
        Set <code>this.jsxXML = true</code> in a route to render XML instead of HTML, e.g. for
        RSS/Atom feeds, sitemaps or SVG files.
      </p>
      <p>
        In XML mode there are no void tags, empty tags are self-closed and <code>true</code>{" "}
        attributes render as <code>name=""</code>. Each case below renders the same JSX with{" "}
        <code>jsxToString.call(&#123;&#125;, jsx)</code> and with{" "}
        <code>jsxToString.call(&#123; jsxXML: true &#125;, jsx)</code>. See it in action in a real
        feed: <a href="/xml-mode/feed.xml">/xml-mode/feed.xml</a>, or in{" "}
        <a href="/sitemap.xml">/sitemap.xml</a>.
      </p>

      {CASES.map((example) => (
        <Case {...example} />
      ))}

      <h2>Usage</h2>
      <pre class="language-jsx">
        <code>{html(Prism.highlight(USAGE.trim(), Prism.languages.jsx, "jsx"))}</code>
      </pre>
    </Layout>
  );
}

async function Case({ title, note, code, render }) {
  const [htmlMarkup, xmlMarkup] = await Promise.all([
    jsxToString.call({}, render()),
    jsxToString.call({ jsxXML: true }, render()),
  ]);
  return (
    <section class="xm-case">
      <h2>{title}</h2>
      <p>{note}</p>
      <pre class="language-jsx">
        <code>{html(Prism.highlight(code.trim(), Prism.languages.jsx, "jsx"))}</code>
      </pre>
      <div class="xm-columns">
        <Output label="Without flag (HTML)" markup={htmlMarkup} />
        <Output label="this.jsxXML = true" markup={xmlMarkup} />
      </div>
    </section>
  );
}

function Output({ label, markup }) {
  return (
    <div>
      <span class="xm-label">{label}</span>
      <pre class="language-markup">
        <code>{html(Prism.highlight(markup, Prism.languages.markup, "markup"))}</code>
      </pre>
    </div>
  );
}

const CASES = [
  {
    title: "Void tags",
    note: "<link> is a void tag in HTML, so its content is dropped. RSS needs it as a regular element.",
    code: `<link>https://expo.jeasx.dev</link>`,
    render: () => <link>https://expo.jeasx.dev</link>,
  },
  {
    title: "Empty tags",
    note: "HTML writes an open and a close tag, XML self-closes empty elements.",
    code: `<enclosure url="/podcast.mp3" length="1024" type="audio/mpeg"></enclosure>`,
    render: () => <enclosure url="/podcast.mp3" length="1024" type="audio/mpeg"></enclosure>,
  },
  {
    title: "Boolean attributes",
    note: 'HTML renders a bare attribute name, which is not well-formed XML. Where a format expects a value, e.g. isPermaLink="true" in RSS, pass it as a string.',
    code: `<task done>Release Jeasx 3.2.0</task>`,
    render: () => <task done>Release Jeasx 3.2.0</task>,
  },
  {
    title: "SVG",
    note: "A standalone .svg file is parsed as XML, so every empty element must be closed.",
    code: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
  <circle cx="5" cy="5" r="4"></circle>
  <path d="M1 1L9 9"></path>
</svg>`,
    render: () => (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
        <circle cx="5" cy="5" r="4"></circle>
        <path d="M1 1L9 9"></path>
      </svg>
    ),
  },
  {
    title: "Escaping, declaration & CDATA",
    note: "Text is escaped in both modes. Write the XML declaration and CDATA with html().",
    code: `<>
  {html('<?xml version="1.0" encoding="UTF-8"?>')}
  <title>Tom & Jerry</title>
  <description>{html("<![CDATA[<b>bold</b>]]>")}</description>
</>`,
    render: () => (
      <>
        {html('<?xml version="1.0" encoding="UTF-8"?>')}
        <title>Tom & Jerry</title>
        <description>{html("<![CDATA[<b>bold</b>]]>")}</description>
      </>
    ),
  },
];

const USAGE = `
// src/xml-mode/[feed.xml].jsx
export default function ({ reply }) {
  this.jsxXML = true;
  reply.type("application/rss+xml; charset=utf-8");
  return (
    <>
      {html(\`<?xml version="1.0" encoding="UTF-8"?>\`)}
      <rss version="2.0">
        <channel>
          <title>Jeasx Expo</title>
          <link>https://expo.jeasx.dev/xml-mode</link>
          {posts.map((post) => (
            <item>...</item>
          ))}
        </channel>
      </rss>
    </>
  );
}
`;
