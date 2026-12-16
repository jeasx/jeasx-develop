import { html, jsxToString } from "jsx-async-runtime";
import Prism from "prismjs";
import "prismjs/components/prism-jsx.js";
import Layout from "../Layout";

/**
 * Shows that JSX renders markup which is valid HTML and well-formed XML at the same time.
 *
 * @param {import("../types").RouteProps} props
 */
export default function () {
  return (
    <Layout
      title="XML output"
      description="Render RSS feeds, sitemaps and SVG files with the same JSX as HTML pages."
      css="/xml/index.css"
    >
      <h1>XML output</h1>
      <p class="lead">
        JSX renders markup which is valid HTML and well-formed XML at the same time, so RSS/Atom
        feeds, sitemaps and SVG files need no extra setting.
      </p>
      <p>
        Void tags without children are self-closed, void tags with children keep them, all other
        tags are always closed and <code>true</code> attributes render as <code>name=""</code>. Each
        case below shows the JSX and the markup <code>jsxToString</code> returns. See it in action
        in a real feed: <a href="/xml/feed.xml">/xml/feed.xml</a>, or in{" "}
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
  const markup = await jsxToString(render());
  return (
    <section class="xm-case">
      <h2>{title}</h2>
      <p>{note}</p>
      <div class="xm-columns">
        <div>
          <span class="xm-label">JSX</span>
          <pre class="language-jsx">
            <code>{html(Prism.highlight(code.trim(), Prism.languages.jsx, "jsx"))}</code>
          </pre>
        </div>
        <div>
          <span class="xm-label">Output</span>
          <pre class="language-markup">
            <code>{html(Prism.highlight(markup, Prism.languages.markup, "markup"))}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}

const CASES = [
  {
    title: "Void tags with children",
    note: "<link> is a void tag in HTML, but a void tag with children keeps them, as RSS needs it.",
    code: `<link>https://expo.jeasx.dev</link>`,
    render: () => <link>https://expo.jeasx.dev</link>,
  },
  {
    title: "Void tags without children",
    note: "Void tags without children are self-closed, which HTML and XML both accept.",
    code: `<link rel="alternate" type="application/rss+xml" href="/xml/feed.xml" />`,
    render: () => <link rel="alternate" type="application/rss+xml" href="/xml/feed.xml" />,
  },
  {
    title: "Empty tags",
    note: "All other tags are always closed, also when empty: well-formed in XML, and safe in HTML, where only void tags may self-close.",
    code: `<enclosure url="/podcast.mp3" length="1024" type="audio/mpeg"></enclosure>`,
    render: () => <enclosure url="/podcast.mp3" length="1024" type="audio/mpeg"></enclosure>,
  },
  {
    title: "Boolean attributes",
    note: 'true renders name="", which is well-formed XML. Where a format expects a value, e.g. isPermaLink="true" in RSS, pass it as a string.',
    code: `<task done>Release Jeasx 3.3.0</task>`,
    render: () => <task done>Release Jeasx 3.3.0</task>,
  },
  {
    title: "SVG",
    note: "A standalone .svg file is parsed as XML: every element is closed.",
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
    note: "Text is escaped. Write the XML declaration and CDATA with html(), and strip control characters XML 1.0 forbids from untrusted text.",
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
// src/xml/[feed.xml].jsx
export default function ({ reply }) {
  reply.type("application/rss+xml; charset=utf-8");
  return (
    <>
      {html(\`<?xml version="1.0" encoding="UTF-8"?>\`)}
      <rss version="2.0">
        <channel>
          <title>Jeasx Expo</title>
          <link>https://expo.jeasx.dev/xml</link>
          {posts.map((post) => (
            <item>...</item>
          ))}
        </channel>
      </rss>
    </>
  );
}
`;
