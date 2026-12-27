/** The black keys of an octave, in semitones above C. */
const BLACK = [1, 3, 6, 8, 10];

/** Width of a black key, measured in white ones. */
const BLACK_WIDTH = 0.6;

/** @typedef {{ pitch: number, black: boolean, x: number, width: number }} Key */

/**
 * Returns the keys of a piano with whole octaves, so all pitches have a place. The positions and
 * widths are fractions of the keyboard.
 *
 * @param {number[]} pitches
 * @returns {Key[]}
 */
export default function layoutKeys(pitches) {
  const low = Math.floor(Math.min(...pitches) / 12) * 12;
  const high = Math.ceil(Math.max(...pitches) / 12) * 12;
  const all = Array.from({ length: high - low + 1 }, (_, index) => low + index);
  const isBlack = (pitch) => BLACK.includes(pitch % 12);
  const unit = 1 / all.filter((pitch) => !isBlack(pitch)).length;
  let whites = 0;
  return all.map((pitch) =>
    isBlack(pitch)
      ? // Centered on the gap between its white neighbors.
        {
          pitch,
          black: true,
          x: (whites - BLACK_WIDTH / 2) * unit,
          width: BLACK_WIDTH * unit,
        }
      : { pitch, black: false, x: whites++ * unit, width: unit },
  );
}
