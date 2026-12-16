import toInt from "../@helpers/toInt";
import Chunk from "./Chunk";
import { validSeed } from "./course";

/** Chunks per request; the browser asks again from where it left off. */
const COUNT = 200;
/** Courses are long, but not endless. */
const LAST = 100000;

/**
 * Streams the course from the requested chunk on, one chunk per line. The
 * runtime has no backpressure, so a response is limited to COUNT chunks: markup
 * a slow client hasn't read yet stays small, and the browser asks for more.
 *
 * @param {import("../types").RouteProps} props
 */
export default function ({ request, reply }) {
  const query = /** @type {Record<string, string>} */ (request.query);
  const seed = validSeed(query.seed);
  const from = toInt(query.from, { min: 0, max: LAST });
  reply.header("cache-control", "no-store");
  return <Course seed={seed} from={from} />;
}

/** Yields chunk after chunk; each one is flushed while the generator waits for the next. */
async function* Course({ seed, from }) {
  for (let index = from; index < Math.min(from + COUNT, LAST); index++) {
    yield (
      <>
        <Chunk seed={seed} index={index} />
        {"\n"}
      </>
    );
  }
}
