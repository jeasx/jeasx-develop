import { isJsxNode } from "jsx-async-runtime";
import streamHtml from "../@helpers/streamHtml";

// The server fetches fragments from a fixed origin, never from a host taken from the request:
// the fetched markup is rendered without escaping. Vercel runs the app as a function which
// listens on no port, so there fragments are fetched from the production deployment
// (the variable is set by Vercel), everywhere else from the server itself.
const ORIGIN = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : `http://localhost:${process.env.PORT || 3000}`;

/** How long the page waits for a service to answer before it uses the fallback. */
export const TIMEOUT = 1500;

/**
 * @typedef {{ path: string, href: string, response?: Response, status: string, ok: boolean, time: number }} FragmentResult
 */

/**
 * Fetches started by <Fragments>, by the props of the <Fragment> they belong to.
 * Components get the props object of their element, so each fragment finds its own fetch,
 * and the props of a page are dropped with it after the request.
 *
 * @type {WeakMap<object, Promise<FragmentResult>>}
 */
const loads = new WeakMap();

/**
 * Starts fetching a fragment right away. Never rejects: a failure becomes a result of its own,
 * so one broken service doesn't break the page.
 *
 * The timeout only covers the time until the headers arrive. Once a service answers,
 * its body is streamed into the page as it comes: aborting it halfway would fail the render,
 * as part of its markup is sent already.
 *
 * @param {string} path Path of a fragment route of this example, never text from the request.
 * @param {Record<string, boolean>} [switches] Passed on as fixed values, e.g. `?slow=1`.
 * @returns {Promise<FragmentResult>}
 */
function loadFragment(path, switches = {}) {
  const query = new URLSearchParams();
  for (const [name, on] of Object.entries(switches)) {
    if (on) {
      query.set(name, "1");
    }
  }
  const href = query.size ? `${path}?${query}` : path;
  const start = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  return fetch(new URL(href, ORIGIN), { signal: controller.signal }).then(
    async (response) => {
      clearTimeout(timer);
      const time = Date.now() - start;
      const status = `${response.status} ${response.statusText}`;
      if (!response.ok) {
        // Error pages must not be embedded: release the connection and use the fallback.
        await response.body?.cancel();
        return { path, href, status, ok: false, time };
      }
      return { path, href, response, status, ok: true, time };
    },
    (error) => {
      clearTimeout(timer);
      return {
        path,
        href,
        status: controller.signal.aborted ? `No answer within ${TIMEOUT} ms` : String(error),
        ok: false,
        time: Date.now() - start,
      };
    },
  );
}

/**
 * Requests all <Fragment> elements among its children at once, before rendering gets to them.
 * Rendering calls components in order, so a fragment which fetches itself would wait for the
 * fragments before it: with this wrapper, the slowest service sets the pace, not their sum.
 *
 * It sees the elements as written in the JSX, also nested in tags, but not those that other
 * components return.
 *
 * @param {{ children?: JSX.Element }} props
 */
export function Fragments({ children }) {
  for (const props of findFragments(children)) {
    loads.set(props, loadFragment(props.src, props.switches));
  }
  return children;
}

/**
 * Yields the props of all <Fragment> elements in the given children.
 *
 * @param {unknown} node
 * @returns {Generator<FragmentProps>}
 */
function* findFragments(node) {
  if (Array.isArray(node)) {
    for (const item of node) {
      yield* findFragments(item);
    }
  } else if (isJsxNode(node) && node.type === "tag") {
    if (node.tag === Fragment) {
      yield /** @type {FragmentProps} */ (node.props);
    } else {
      yield* findFragments(node.props.children);
    }
  }
}

/**
 * @typedef {{ team: string, src: string, switches?: Record<string, boolean>, fallback?: JSX.Element }} FragmentProps
 */

/**
 * Embeds a fragment of another team. The frame is sent right away,
 * the fragment's markup streams in as soon as its service answers.
 * Inside <Fragments>, its fetch is already on its way, otherwise it starts it now.
 *
 * @param {FragmentProps} props
 */
export default function Fragment(props) {
  const { team, src, switches, fallback } = props;
  const load = loads.get(props) ?? loadFragment(src, switches);
  return (
    <section class="mf-fragment mf-remote" data-team={team.toLowerCase()}>
      <header class="mf-label">
        <strong>Team {team}</strong>
        <Status load={load} />
      </header>
      <Body load={load} fallback={fallback} />
    </section>
  );
}

/** @param {{ load: Promise<FragmentResult> }} props */
async function Status({ load }) {
  const { path, href, status, ok, time } = await load;
  return (
    <>
      <a href={href}>{path}</a>
      <small class="mf-status" data-ok={String(ok)}>
        {status} · {time} ms
      </small>
    </>
  );
}

/**
 * Streams the fragment's markup into the page chunk by chunk.
 * A 204 response has no body: streamHtml(null) renders nothing, so it needs no check.
 *
 * @param {{ load: Promise<FragmentResult>, fallback?: JSX.Element }} props
 */
async function Body({ load, fallback }) {
  const { response } = await load;
  return response ? streamHtml(response.body) : fallback;
}
