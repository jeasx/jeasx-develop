import layoutKeys from "./keys";

/** Size of the road in the units of its image. */
const WIDTH = 1000;
const BEAT = 62;
const BAR = 4;

/**
 * Draws a score as a road that leads to a piano: the notes arrive at the keys when it's their
 * turn. The road is a flat SVG image, tilted by CSS. The script only moves it and lights up what
 * is playing. Without a script, it shows the beginning of the song.
 *
 * @param {{ score: import("./jsx").Score, scene: string, children?: JSX.Element }} props `scene` selects the scenery,
 *   and children are drawn into it.
 */
export default function Stage({ score, scene, children }) {
  const { title, beats, tracks } = score;
  const keys = layoutKeys(tracks.flatMap(({ notes }) => notes.map(({ pitch }) => pitch)));
  const keyOf = new Map(keys.map((key) => [key.pitch, key]));
  const height = beats * BEAT;
  return (
    <div
      class="mu-stage"
      data-scene={scene}
      role="img"
      aria-label={`The notes of ${title} on their way to a piano`}
    >
      <div class="mu-horizon">{children}</div>
      <div class="mu-road">
        <div class="mu-plane">
          <svg class="mu-notes" viewBox={`0 0 ${WIDTH} ${height}`}>
            {keys
              .filter(({ pitch }) => pitch % 12 === 0)
              .map(({ x }) => (
                <path class="mu-lane" d={`M${round(x * WIDTH)} 0V${height}`} />
              ))}
            {Array.from({ length: Math.ceil(beats / BAR) }, (_, bar) => (
              <path class="mu-lane" d={`M0 ${height - bar * BAR * BEAT}H${WIDTH}`} />
            ))}
            {tracks.map((track, index) =>
              track.notes.map(({ pitch, start, beats }) => {
                const { x, width } = keyOf.get(pitch);
                return (
                  <rect
                    data-track={index}
                    data-pitch={pitch}
                    data-start={start}
                    data-end={start + beats}
                    x={round(x * WIDTH + 2)}
                    y={round(height - (start + beats) * BEAT + 2)}
                    width={round(width * WIDTH - 4)}
                    height={round(beats * BEAT - 4)}
                    rx="5"
                  />
                );
              }),
            )}
          </svg>
        </div>
      </div>
      <div class="mu-keys">
        {keys.map(({ pitch, black, x, width }) => (
          <span
            class={black ? "mu-key mu-black" : "mu-key"}
            data-pitch={pitch}
            style={`left: ${round(x * 100)}%; width: ${round(width * 100)}%`}
          ></span>
        ))}
      </div>
    </div>
  );
}

function round(number) {
  return Math.round(number * 100) / 100;
}
