/** Height of a semitone in the picture, a beat is one unit wide. */
const SEMITONE = 2;

/**
 * Draws a whole score as a small piano roll: time runs to the right, and higher notes are
 * further up.
 *
 * @param {{ score: import("./jsx").Score }} props
 */
export default function PianoRoll({ score }) {
  const { title, beats, tracks } = score;
  const pitches = tracks.flatMap((track) => track.notes.map((note) => note.pitch));
  const [low, high] = [Math.min(...pitches) - 2, Math.max(...pitches) + 2];
  return (
    <div class="mu-roll">
      <svg
        viewBox={`0 0 ${beats} ${(high - low + 1) * SEMITONE}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Overview of ${title}`}
      >
        {tracks.map((track, index) => (
          <g data-track={index}>
            {track.notes.map((note) => (
              <rect
                x={note.start}
                y={(high - note.pitch) * SEMITONE}
                width={note.beats * 0.9}
                height={SEMITONE}
              />
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
}
