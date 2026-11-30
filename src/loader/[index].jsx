import Layout from "../Layout";
import { findUser } from "./db";
import { withLoader } from "./loader";

/**
 * @typedef {import("../types").ThisContext & {
 *   user: (id: number) => Promise<import("./db").User | undefined>,
 *   queries: import("./db").Query[],
 *   start: number,
 * }} LoaderContext
 */

const ACTIVITY = [
  { author: 2, text: "opened issue #42: “Stream the sidebar, too”" },
  { author: 1, text: "commented on #42" },
  { author: 3, text: "merged pull request #41" },
  { author: 2, text: "closed issue #39" },
  { author: 1, text: "pushed 3 commits to main" },
  { author: 4, text: "approved the release plan" },
  { author: 3, text: "commented on #42" },
  { author: 2, text: "tagged release 2.4.0" },
];

const TEAM = [1, 2, 3, 4];

// Every component of the page finds a loader for users on "this.user".
export default withLoader("user", function (/** @type {number} */ id) {
  return findUser(id, this.queries);
})(Page);

/**
 * @this {LoaderContext}
 * @param {import("../types").RouteProps} props
 */
function Page({ request }) {
  const memo = request.query["memo"] !== "off";
  this.queries = [];
  this.start = performance.now();
  if (!memo) {
    // For comparison: each component runs its own query.
    this.user = (id) => findUser(id, this.queries);
  }

  return (
    <Layout
      title="Request-scoped data loading"
      description="Components load the same data independently, and a loader on 'this' runs each query only once per request."
      css="/loader/index.css"
    >
      <h1>Request-scoped data loading</h1>
      <p class="lead">
        Components load their own data, but the same user is only queried once per request: a small
        loader on <code>this</code> remembers what it has loaded.
      </p>
      <p>
        The page below asks for the same four users 17 times: the header, every activity and every
        team member each load the user they show. The loader keeps the promise of each query, so
        later calls for the same user share it. A higher-order component, <code>withLoader</code>,
        wraps the page and creates the loader on <code>this</code> for each request, so visitors
        never share data and nothing goes stale. Async components render one after another, so every
        query saved also saves time.
      </p>

      <nav class="sx-toggle" aria-label="Loader">
        <a href="?memo=on" aria-current={memo ? "page" : undefined}>
          With loader
        </a>
        <a href="?memo=off" aria-current={memo ? undefined : "page"}>
          Without loader
        </a>
      </nav>

      <div class="ld-demo">
        <header class="ld-header">
          <strong>Team dashboard</strong>
          <span>
            Signed in as <UserChip id={1} />
          </span>
        </header>
        <section>
          <h2>Activity</h2>
          <ul class="ld-activity">
            {ACTIVITY.map(({ author, text }) => (
              <li>
                <UserChip id={author} /> {text}
              </li>
            ))}
          </ul>
        </section>
        <aside>
          <h2>Team</h2>
          <ul class="ld-team">
            {TEAM.map((id) => (
              <li>
                <Member id={id} />
              </li>
            ))}
          </ul>
        </aside>
      </div>

      {/* Rendered after all components above, so it sees all their queries. */}
      <QueryLog />
    </Layout>
  );
}

/**
 * The name of a user with a colored avatar. Loads the user itself.
 *
 * @this {LoaderContext}
 * @param {{ id: number }} props
 */
async function UserChip({ id }) {
  const user = await this.user(id);
  if (!user) {
    return null;
  }
  return (
    <span class="ld-chip" style={`--hue: ${user.hue}`}>
      <span class="ld-avatar" aria-hidden="true">
        {user.name[0]}
      </span>
      {user.name}
    </span>
  );
}

/**
 * A team member with their role. Loads the user itself, too.
 *
 * @this {LoaderContext}
 * @param {{ id: number }} props
 */
async function Member({ id }) {
  const user = await this.user(id);
  if (!user) {
    return null;
  }
  return (
    <>
      <UserChip id={id} />
      <small>{user.role}</small>
    </>
  );
}

/** The time axis of the timeline: long enough for all queries without the loader. */
const SCALE = 1100;

/**
 * The queries this request ran, as numbers and as a timeline: one bar per query, placed at the
 * time it ran, in the color of its user.
 *
 * @this {LoaderContext}
 */
function QueryLog() {
  const total = this.queries.reduce((sum, { ms }) => sum + ms, 0);
  return (
    <section class="ld-log">
      <dl class="ld-stats">
        <div>
          <dt>Queries</dt>
          <dd>{this.queries.length}</dd>
        </div>
        <div>
          <dt>Waiting for the database</dt>
          <dd>
            {Math.round(total)}
            <small> ms</small>
          </dd>
        </div>
      </dl>
      <ol class="ld-timeline" aria-label="Queries over time">
        {this.queries.map(({ id, hue, start, ms }) => (
          <li
            style={`--hue: ${hue}; --left: ${((start - this.start) / SCALE) * 100}%; --width: ${(ms / SCALE) * 100}%`}
          >
            <code>users #{id}</code>
            <span class="ld-bar" title={`${Math.round(ms)} ms`}></span>
          </li>
        ))}
      </ol>
    </section>
  );
}
