import { seededRandom } from "../@helpers/random";
import { Chord, Note, Rest, Song, Track, Transpose } from "./jsx";
import { Repeat } from "./patterns";

/** Lo-fi swings: of two eighth notes, the first one is a bit longer. */
const LONG = 0.6;
const SHORT = 0.4;

/** Everything is written in C and moved to the key of the song. */
const CHORDS = {
  C: { bass: "C3", tones: ["E3", "G3", "B3", "D4"] },
  Dm: { bass: "D3", tones: ["F3", "A3", "C4", "E4"] },
  Em: { bass: "E3", tones: ["G3", "B3", "D4"] },
  F: { bass: "F2", tones: ["E3", "A3", "C4"] },
  G: { bass: "G2", tones: ["F3", "B3", "E4"] },
  Am: { bass: "A2", tones: ["G3", "C4", "E4"] },
};
const PROGRESSIONS = [
  ["Dm", "G", "C", "Am"],
  ["F", "Em", "Dm", "C"],
  ["F", "G", "Em", "Am"],
  ["Am", "Dm", "G", "C"],
  ["C", "Am", "Dm", "G"],
  ["Am", "F", "C", "G"],
];

/** Notes of the melody. With these five tones, hardly anything sounds wrong. */
const SCALE = ["G4", "A4", "C5", "D5", "E5", "G5", "A5"];
const JUMPS = [-2, -1, -1, 1, 1, 2];

// Rhythms of one bar in beats, negative numbers are rests.
const RHYTHMS = [
  [1 + LONG, SHORT, 1, -1],
  [LONG, SHORT, 1, LONG, SHORT, -1],
  [-LONG, SHORT, LONG, SHORT, 2],
  [1, LONG, SHORT, 1 + LONG, -SHORT],
  [-1, 1, LONG, SHORT, 1],
];
const ENDINGS = [
  [2, -2],
  [LONG, SHORT, 2, -1],
  [3, -1],
];
const CHORD_RHYTHMS = [[4], [1 + LONG, 2 + SHORT], [2 + LONG, 1 + SHORT], [-1, 3]];
const BASS_RHYTHMS = [
  [2 + LONG, 1 + SHORT],
  [1 + LONG, SHORT, 2],
  [1, -LONG, SHORT, 2],
];

// The drums are written like on a drum machine: eight steps per bar.
const KICKS = ["x..xx...", "x...x..x", "x..x.x..", "x....x.."];
const HIHATS = ["xxxxxxxx", "x.xxx.xx", "xxx.xxx.", "x.x.x.xx"];

const TITLES = [
  [
    "Late",
    "Quiet",
    "Paper",
    "Silver",
    "Slow",
    "Blue",
    "Distant",
    "Velvet",
    "Rainy",
    "Amber",
    "Faded",
    "Hazy",
    "Lost",
    "Golden",
    "Hidden",
    "Winter",
    "Sleepy",
    "Crystal",
    "Northern",
    "Lazy",
  ],
  [
    "Lantern",
    "Window",
    "Tram",
    "Harbor",
    "Garden",
    "Radio",
    "Moon",
    "Station",
    "Rooftop",
    "Letter",
    "River",
    "Kitchen",
    "Cassette",
    "Balcony",
    "Notebook",
    "Island",
    "Comet",
    "Library",
    "Signal",
    "Teapot",
  ],
];

/** Returns a function which picks from lists. The same seed always leads to the same picks. */
export function createPick(seed) {
  const random = seededRandom(seed);
  return (list) => list[Math.floor(random() * list.length)];
}

/**
 * A song that composes itself: the seed decides about everything, from the key to the title.
 * The form is that of countless songs, AABA: a verse, the same again, something else, and the
 * verse once more. Hearing a tune again is what makes it a tune.
 *
 * @param {{ tempo: number, seed: number }} props
 */
export default function LoFi({ tempo, seed }) {
  const pick = createPick(seed);
  const title = TITLES.map(pick).join(" ");
  const key = pick([2, 3, 4, 5, 6]);
  const verse = pick(PROGRESSIONS);
  const bridge = pick(PROGRESSIONS.filter((chords) => chords !== verse));
  const intro = verse;
  const chords = [...intro, ...verse, ...verse, ...bridge, ...verse];

  // Each tune has its own seed. Rendering it again with the same seed repeats it.
  const [tuneA, tuneB] = [seed + 10_000, seed + 20_000];
  const [kick, hihat] = [pick(KICKS), pick(HIHATS)];

  return (
    <Song title={title} tempo={Math.round(tempo * pick([0.92, 1, 1.08]))}>
      <Track name="Melody" instrument={pick(["flute", "music box", "harp"])} pan={0.2}>
        <Transpose by={key}>
          <Rest beats={16} />
          <Tune seed={tuneA} chords={verse} />
          <Tune seed={tuneA} chords={verse} />
          <Tune seed={tuneB} chords={bridge} />
          <Tune seed={tuneA} chords={verse} />
          <Note pitch="C5" beats={4} />
        </Transpose>
      </Track>
      <Track name="Electric piano" instrument="electric piano" volume={0.45} pan={-0.3}>
        <Transpose by={key}>
          <Chords chords={chords} rhythm={pick(CHORD_RHYTHMS)} />
          <Chords chords={["C"]} rhythm={[4]} />
        </Transpose>
      </Track>
      <Track name="Bass" instrument="bass" volume={0.8}>
        <Transpose by={key}>
          <Bass chords={chords} rhythm={pick(BASS_RHYTHMS)} />
          <Bass chords={["C"]} rhythm={[4]} />
        </Transpose>
      </Track>
      <Track name="Drums" instrument="drums" volume={0.6}>
        <Rest beats={8} />
        <Repeat times={10}>
          <Beat kick={kick} snare="..x...x." hihat={hihat} />
        </Repeat>
        <Repeat times={4}>
          <Beat kick="x......." snare="........" hihat={hihat} />
        </Repeat>
        <Repeat times={4}>
          <Beat kick={kick} snare="..x...x." hihat={hihat} />
        </Repeat>
        <Beat kick="x......." snare="........" hihat="........" />
      </Track>
    </Song>
  );
}

/**
 * Four bars: a question, an answer, the question again and an ending. The melody walks up and
 * down the scale, and on the strong beats it moves to a tone of the chord.
 */
function Tune({ seed, chords }) {
  const pick = createPick(seed);
  const compose = (rhythms) => pick(rhythms).map((beats) => ({ beats, jump: pick(JUMPS) }));
  const [question, answer, ending] = [RHYTHMS, RHYTHMS, ENDINGS].map(compose);

  let step = pick([2, 3, 4]);
  return [question, answer, question, ending].map((bar, index) => {
    let time = 0;
    return bar.map(({ beats, jump }) => {
      const isStrong = time % 2 === 0;
      time += Math.abs(beats);
      if (beats < 0) {
        return <Rest beats={-beats} />;
      }
      // At the end of the scale, the melody turns around.
      step = SCALE[step + jump] ? step + jump : step - jump;
      if (isStrong) {
        step = nearestTone(step, CHORDS[chords[index]]);
      }
      return <Note pitch={SCALE[step]} beats={beats} />;
    });
  });
}

/** Returns the step of the scale which is closest and belongs to the chord. */
function nearestTone(step, { bass, tones }) {
  const letters = [bass, ...tones].map((pitch) => pitch[0]);
  return SCALE.map((pitch, index) => ({ index, letter: pitch[0] }))
    .filter(({ letter }) => letters.includes(letter))
    .sort((a, b) => Math.abs(a.index - step) - Math.abs(b.index - step))[0].index;
}

function Chords({ chords, rhythm }) {
  return chords.map((name) =>
    rhythm.map((beats) =>
      beats < 0 ? (
        <Rest beats={-beats} />
      ) : (
        <Chord>
          {CHORDS[name].tones.map((pitch) => (
            <Note pitch={pitch} beats={beats} />
          ))}
        </Chord>
      ),
    ),
  );
}

function Bass({ chords, rhythm }) {
  return chords.map((name) =>
    rhythm.map((beats) =>
      beats < 0 ? <Rest beats={-beats} /> : <Note pitch={CHORDS[name].bass} beats={beats} />,
    ),
  );
}

/** One bar of drums. */
function Beat({ kick, snare, hihat }) {
  return (
    <Chord>
      <Steps pitch="C2">{kick}</Steps>
      <Steps pitch="D2">{snare}</Steps>
      <Steps pitch="F#2">{hihat}</Steps>
    </Chord>
  );
}

function Steps({ pitch, children }) {
  return Array.from(children, (step, index) => {
    const beats = index % 2 ? SHORT : LONG;
    return step === "x" ? <Note pitch={pitch} beats={beats} /> : <Rest beats={beats} />;
  });
}
