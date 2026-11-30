import Layout from "../Layout";
import Article from "./Article";
import { WithToc } from "./Toc";

export default function () {
  return (
    <Layout
      title="Table of contents"
      description="Build a table of contents from heading components that register themselves in the 'this' context, while the page streams."
      css="/toc/index.css"
    >
      <h1>Table of contents</h1>
      <p class="lead">
        Heading components register themselves in the <code>this</code> context while they render.
        The table of contents, rendered after them, reads the list.
      </p>
      <p>
        The runtime renders siblings in order, so the table of contents, placed after the article,
        is only rendered once all headings have registered, even those from async components: one
        section of the article is "loaded from a CMS" with a delay. The article still streams right
        away, and a skeleton holds the place of the table of contents until it arrives.
      </p>
      <p>
        The article uses <code>&lt;H2&gt;</code> and <code>&lt;H3&gt;</code> components for its
        headings. If you'd rather keep plain <code>&lt;h2&gt;</code> and <code>&lt;h3&gt;</code>{" "}
        tags, you can <a href="/interceptor">intercept the JSX</a> and register them while they
        render.
      </p>

      <WithToc title="Jeasx in 2 minutes">
        <Article />
      </WithToc>
    </Layout>
  );
}
