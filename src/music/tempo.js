// The server plays the notes at these times and the browser moves them to the piano. As both use
// the same formulas, sound and picture stay together, no matter how the tempo changes.

/**
 * The tempo of a song as points `[beat, beats per minute]`. In between, it changes evenly, and
 * after the last point it stays the same.
 *
 * @typedef {[beat: number, tempo: number][]} Tempos
 */

/**
 * Returns the time at which a beat is played.
 *
 * @param {Tempos} tempos
 * @param {number} beat
 */
export function toSeconds(tempos, beat) {
  let seconds = 0;
  for (const { start, end, tempo, change } of sections(tempos)) {
    if (beat > start) {
      seconds += duration(Math.min(beat, end) - start, tempo, change);
    }
  }
  return seconds;
}

/**
 * Returns the beat which is played at a time.
 *
 * @param {Tempos} tempos
 * @param {number} seconds
 */
export function toBeat(tempos, seconds) {
  for (const { start, end, tempo, change } of sections(tempos)) {
    const length = duration(end - start, tempo, change);
    if (seconds < length) {
      const minutes = seconds / 60;
      return start + (change ? (tempo / change) * Math.expm1(change * minutes) : tempo * minutes);
    }
    seconds -= length;
  }
}

/** @param {Tempos} tempos */
function sections(tempos) {
  return tempos.map(([start, tempo], index) => {
    const [end, next] = tempos[index + 1] ?? [Infinity, tempo];
    return { start, end, tempo, change: (next - tempo) / (end - start) };
  });
}

/** Seconds for some beats, while the tempo changes by the same amount with each of them. */
function duration(beats, tempo, change) {
  return 60 * (change ? Math.log1p((change * beats) / tempo) / change : beats / tempo);
}
