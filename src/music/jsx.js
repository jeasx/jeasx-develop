import { Fragment, isJsxNode } from "jsx-async-runtime";

/**
 * @typedef {{ pitch: number, start: number, beats: number, volume: number }} ScoreNote Pitch as MIDI number.
 * @typedef {{ name: string, instrument: string, volume: number, pan: number, notes: ScoreNote[] }} ScoreTrack
 * @typedef {{ title: string, tempos: import("./tempo").Tempos, beats: number, tracks: ScoreTrack[] }} Score
 */

/**
 * Reads a song written in JSX. The result is a plain list of notes with their start times,
 * from which the page draws the picture and the synthesizer makes the sound.
 *
 * JSX elements of jsx-async-runtime are plain objects like `{ tag, props }`, so the tree can
 * be walked without turning it into markup: components (also async ones) are called with
 * `this` as context, and these primitives are collected:
 *
 * - `<Song title tempo>`: the root element, with the tempo in beats per minute.
 * - `<Tempo to beats>`: changes the tempo evenly within some beats. The next one goes on from there.
 * - `<Track name instrument volume pan>`: all tracks start at the same time.
 * - `<Note pitch beats>`, `<Rest beats>`: play one after another, in the order of the markup.
 * - `<Chord>`: its children start together, and it ends with the longest one.
 * - `<Transpose by>`: moves its children up or down by semitones.
 * - `<Volume by>`: multiplies the volume of its children, so 0.5 is half as loud.
 *
 * @param {JSX.Element} element
 * @param {object} [context] Passed to components as `this`.
 * @returns {Promise<Score>}
 */
export async function readSong(element, context = {}) {
  /** @type {Score | undefined} */
  let score;

  /**
   * Returns the time at which the node ends.
   *
   * @param {any} node
   * @param {{ track?: ScoreTrack, time: number, shift: number, volume: number }} state
   * @returns {Promise<number>}
   */
  async function walk(node, state) {
    node = await node;
    if (node == null || typeof node === "boolean") {
      return state.time;
    }
    if (Array.isArray(node)) {
      let { time } = state;
      for (const child of node) {
        time = await walk(child, { ...state, time });
      }
      return time;
    }
    if (!isJsxNode(node) || node.type !== "tag") {
      throw new Error(`Text like ${JSON.stringify(node)} can't be played.`);
    }

    const { tag, props } = node;
    const { children } = props;
    const { track, time, shift, volume } = state;
    if (tag === Fragment) {
      return walk(children, state);
    }
    if (tag === Song) {
      score = { title: props.title, tempos: [[0, props.tempo]], beats: 0, tracks: [] };
      return walk(children, state);
    }
    if (tag === Tempo) {
      if (!score || track) {
        throw new Error("<Tempo> must be inside <Song>, but not in a <Track>.");
      }
      const [start] = score.tempos.at(-1);
      score.tempos.push([start + checkBeats(props.beats), props.to]);
      return time;
    }
    if (tag === Track) {
      if (!score || track) {
        throw new Error("<Track> must be inside <Song>, but not in another <Track>.");
      }
      const { name, instrument, volume = 1, pan = 0 } = props;
      const newTrack = { name, instrument, volume, pan, notes: [] };
      score.tracks.push(newTrack);
      const end = await walk(children, { track: newTrack, time: 0, shift: 0, volume: 1 });
      score.beats = Math.max(score.beats, end);
      return time;
    }
    if (PRIMITIVES.includes(tag) && !track) {
      throw new Error(`<${/** @type {Function} */ (tag).name}> must be inside <Track>.`);
    }
    switch (tag) {
      case Note:
        track.notes.push({
          pitch: parsePitch(props.pitch) + shift,
          start: time,
          beats: checkBeats(props.beats),
          volume,
        });
        return time + props.beats;
      case Rest:
        return time + checkBeats(props.beats);
      case Chord: {
        let end = time;
        for (const child of [children].flat()) {
          end = Math.max(end, await walk(child, state));
        }
        return end;
      }
      case Transpose:
        return walk(children, { ...state, shift: shift + props.by });
      case Volume:
        return walk(children, { ...state, volume: volume * props.by });
    }
    if (typeof tag === "function") {
      return walk(await tag.call(context, props), state);
    }
    throw new Error(`<${tag}> can't be played.`);
  }

  await walk(element, { time: 0, shift: 0, volume: 1 });
  if (!score) {
    throw new Error("The root element must be <Song>.");
  }
  return score;
}

const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Returns the MIDI number of a pitch like "C4" (60), "F#5" or "Bb3". */
export function parsePitch(pitch) {
  const match = /^([A-G])([#b]?)([0-8])$/.exec(pitch);
  if (!match) {
    throw new Error(`Unknown pitch ${JSON.stringify(pitch)}, use one like "F#4".`);
  }
  const [, letter, sign, octave] = match;
  return SEMITONES[letter] + { "": 0, "#": 1, b: -1 }[sign] + 12 * (Number(octave) + 1);
}

function checkBeats(beats) {
  if (!(beats > 0 && beats < Infinity)) {
    throw new Error(`The number of beats must be positive, not ${beats}.`);
  }
  return beats;
}

// The primitives are only markers for readSong(), which never calls them.
// Rendering them as HTML by mistake fails loudly instead of printing nothing.
const primitive = (name) =>
  Object.defineProperty(
    function () {
      throw new Error(`<${name}> only works inside readSong().`);
    },
    "name",
    { value: name },
  );

/** @type {(props: { title: string, tempo: number, children?: unknown }) => JSX.Element} */
export const Song = primitive("Song");
/** @type {(props: { to: number, beats: number }) => JSX.Element} */
export const Tempo = primitive("Tempo");
/** @type {(props: { name: string, instrument: import("./synth").Instrument, volume?: number, pan?: number, children?: unknown }) => JSX.Element} */
export const Track = primitive("Track");
/** @type {(props: { pitch: string, beats: number }) => JSX.Element} */
export const Note = primitive("Note");
/** @type {(props: { beats: number }) => JSX.Element} */
export const Rest = primitive("Rest");
/** @type {(props: { children?: unknown }) => JSX.Element} */
export const Chord = primitive("Chord");
/** @type {(props: { by: number, children?: unknown }) => JSX.Element} */
export const Transpose = primitive("Transpose");
/** @type {(props: { by: number, children?: unknown }) => JSX.Element} */
export const Volume = primitive("Volume");

/** @type {unknown[]} */
const PRIMITIVES = [Note, Rest, Chord, Transpose, Volume];
