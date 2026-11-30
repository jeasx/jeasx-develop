// A table of contents via the "this" context: heading components register themselves while they
// render, and the table of contents, rendered after them, reads the list.

/**
 * @typedef {{ level: 2 | 3, id: string, text: string }} Heading
 * @typedef {{ heading: Heading, children: Entry[] }} Entry an entry of the table of contents
 * @typedef {import("../types").ThisContext & { toc: Heading[] }} TocContext
 */

/**
 * Renders the content with a table of contents beside it.
 *
 * The runtime renders siblings in order, so <Contents> is only called once the content has been
 * rendered (and streamed): by then, all headings have registered. Until it arrives, a skeleton
 * holds its place.
 *
 * @this {TocContext}
 * @param {{ title?: string, children: JSX.Element }} props
 */
export function WithToc({ title = "Contents", children }) {
  // A fresh list for this request: "this" is shared by all components of one request.
  this.toc = [];
  return (
    <div class="toc-layout">
      <Skeleton title={title} />
      <div class="toc-content">{children}</div>
      <Contents title={title} />
    </div>
  );
}

/**
 * An h2 that registers itself for the table of contents.
 *
 * @this {TocContext}
 * @param {{ children: string }} props
 */
export function H2({ children }) {
  const id = register(2, children, this.toc);
  return <h2 id={id}>{children}</h2>;
}

/**
 * An h3 that registers itself for the table of contents.
 *
 * @this {TocContext}
 * @param {{ children: string }} props
 */
export function H3({ children }) {
  const id = register(3, children, this.toc);
  return <h3 id={id}>{children}</h3>;
}

/**
 * Adds a heading to the list and returns its id, made from its text: "What is Jeasx?" becomes
 * "what-is-jeasx". Headings must have different texts, so their ids differ, too.
 *
 * @param {2 | 3} level
 * @param {string} text
 * @param {Heading[]} headings the list to add the heading to
 */
function register(level, text, headings) {
  const id = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  headings.push({ level, id, text });
  return id;
}

/**
 * The table of contents: each h3 is nested below the h2 before it.
 *
 * @this {TocContext}
 * @param {{ title: string }} props
 */
function Contents({ title }) {
  /** @type {Entry[]} */
  const entries = [];
  for (const heading of this.toc) {
    const entry = { heading, children: [] };
    if (heading.level === 2) {
      // An h2 starts a new entry.
      entries.push(entry);
    } else {
      // An h3 goes below the last h2.
      entries.at(-1)?.children.push(entry);
    }
  }
  return (
    <nav class="toc" aria-label={title}>
      <h2>{title}</h2>
      <Entries entries={entries} />
    </nav>
  );
}

/**
 * A list of entries, each with its children as a nested list: a component that renders itself.
 *
 * @param {{ entries: Entry[] }} props
 */
function Entries({ entries }) {
  return (
    <ol>
      {entries.map(({ heading, children }) => (
        <li>
          <Link heading={heading} />
          {children.length > 0 && <Entries entries={children} />}
        </li>
      ))}
    </ol>
  );
}

/**
 * A link to a heading on this page.
 *
 * @this {TocContext}
 * @param {{ heading: Heading }} props
 */
function Link({ heading }) {
  // The layout sets <base href="/toc/">, so a bare "#id" would point to "/toc/#id", another URL
  // than "/toc", and reload the page. The URL of this page (with its query) keeps it in place.
  return <a href={`${this.request.url}#${heading.id}`}>{heading.text}</a>;
}

/**
 * A generic placeholder for the table of contents, sent before the content. CSS hides it once
 * <Contents> arrives after it.
 *
 * @param {{ title: string }} props
 */
function Skeleton({ title }) {
  return (
    <div class="toc toc-skeleton" aria-hidden="true">
      <h2>{title}</h2>
      {Array.from({ length: 8 }, () => (
        <div class="toc-sk"></div>
      ))}
    </div>
  );
}
