import cache from "../@helpers/cache";
import { readSong } from "./jsx";
import { readChoice } from "./songs";
import { play, RATE } from "./synth";
import { parseRange, toWav } from "./wav";

// Playing takes a moment. The written songs have only fifteen versions, so each is played just once.
const written = cache({ ttl: Infinity });
// There are thirty versions of the others with some megabytes each, so only the latest stay in memory.
const composed = cache({ ttl: Infinity, max: 8 });

/**
 * Plays the chosen JSX song and returns it as a WAV file.
 *
 * @param {import("../types").RouteProps} props
 */
export default async function ({ request }) {
  const { id, seed, song, params } = readChoice(request);
  const file = await (seed ? composed : written)(params, async () =>
    toWav(play(await readSong(song)), RATE),
  );

  const headers = {
    "content-type": "audio/wav",
    "accept-ranges": "bytes",
    "cache-control": "public, max-age=3600",
    ...("download" in /** @type {object} */ (request.query) && {
      "content-disposition": `attachment; filename="${id}${seed ? `-${seed}` : ""}.wav"`,
    }),
  };
  const range = parseRange(request.headers.range, file.length);
  if (range === "invalid") {
    return new Response(null, {
      status: 416,
      headers: { "content-range": `bytes */${file.length}` },
    });
  }
  if (range) {
    const { start, end } = range;
    return new Response(file.subarray(start, end + 1), {
      status: 206,
      headers: {
        ...headers,
        "content-length": String(end - start + 1),
        "content-range": `bytes ${start}-${end}/${file.length}`,
      },
    });
  }
  return new Response(file, {
    headers: { ...headers, "content-length": String(file.length) },
  });
}
