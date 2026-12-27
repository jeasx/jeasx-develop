import Canon from "./Canon";
import LoFi from "./LoFi";
import MountainKing from "./MountainKing";
import NeonTide from "./NeonTide";

/** Factors for the tempo of a song. */
export const SPEEDS = { calm: 0.75, normal: 1, lively: 1.25 };

/** Number of songs which compose themselves. */
export const SEEDS = 999;

/**
 * @typedef {{ label: string, tempo: number, sounds: import("./synth").Instrument[], Song: (props: { tempo: number, sound: import("./synth").Instrument, seed: number }) => JSX.Element }} Entry
 * @type {Record<"canon" | "king" | "neon" | "lofi", Entry>}
 */
export const SONGS = {
  canon: {
    label: "Canon in D · 1680s",
    tempo: 104,
    sounds: ["strings", "music box", "organ"],
    Song: Canon,
  },
  // An orchestra has its sounds.
  king: { label: "Mountain King · 1875", tempo: 116, sounds: [], Song: MountainKing },
  neon: { label: "Neon Tide · synthwave", tempo: 112, sounds: ["synth"], Song: NeonTide },
  // The seed also decides about the sound.
  lofi: { label: "Lo-fi · composes itself", tempo: 76, sounds: [], Song: LoFi },
};

/**
 * Reads the choice from the query. Only known values get through, so the number of different
 * versions is limited.
 *
 * @param {import("fastify").FastifyRequest} request
 */
export function readChoice(request) {
  const query = /** @type {Record<string, any>} */ (request.query);
  const id = pick(query.song, SONGS, "canon");
  const speed = pick(query.speed, SPEEDS, "normal");
  const { sounds, tempo, Song } = SONGS[id];
  const sound = sounds.includes(query.sound) ? query.sound : sounds[0];
  const seed = id === "lofi" ? readSeed(query.seed) : undefined;
  return {
    id,
    speed,
    sound,
    seed,
    song: <Song tempo={tempo * SPEEDS[speed]} sound={sound} seed={seed} />,
    /** The query which leads to this choice again. */
    params: String(
      new URLSearchParams({
        song: id,
        speed,
        ...(sound && { sound }),
        ...(seed && { seed: String(seed) }),
      }),
    ),
  };
}

/** @returns {number} */
function readSeed(text) {
  const seed = typeof text === "string" && /^\d{1,4}$/.test(text) ? Number(text) : 1;
  return seed >= 1 && seed <= SEEDS ? seed : 1;
}

/**
 * @template {string} Name
 * @param {unknown} name
 * @param {Record<Name, unknown>} options
 * @param {NoInfer<Name>} fallback
 */
function pick(name, options, fallback) {
  return typeof name === "string" && Object.hasOwn(options, name)
    ? /** @type {Name} */ (name)
    : fallback;
}
