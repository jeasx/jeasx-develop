import { Chord, Note, Rest, Song, Track } from "./jsx";
import { Repeat, Tune } from "./patterns";

const BAR = 4;

/** One chord per bar: these four bars repeat through the whole song. */
const CHORDS = [
  { bass: "F#1", tones: ["F#3", "A3", "C#4", "F#4"] },
  { bass: "D1", tones: ["D3", "F#3", "A3", "D4"] },
  { bass: "A1", tones: ["E3", "A3", "C#4", "E4"] },
  { bass: "E1", tones: ["E3", "G#3", "B3", "E4"] },
];

// Drums have no pitch, so each one gets a key. This is the order that MIDI uses.
const KICK = "C2";
const SNARE = "D2";
const HIHAT = "F#2";

/**
 * A synthwave track, written for this page. The parts come in one after another: arpeggio and
 * bass, drums and chords, the melody, then a break without drums and the finale.
 *
 * @param {{ tempo: number, sound: import("./synth").Instrument }} props
 */
export default function NeonTide({ tempo, sound }) {
  return (
    <Song title="Neon Tide" tempo={tempo}>
      <Track name="Melody" instrument={sound} volume={0.8}>
        <Rest beats={8 * BAR} />
        <Verse />
        <Answer />
        <Verse />
        <Answer />
        <Note pitch="F#5" beats={BAR} />
      </Track>
      <Track name="Arpeggio" instrument="pluck" volume={0.5} pan={-0.5}>
        <Repeat times={4}>
          <Arpeggio steps={8} />
        </Repeat>
        <Repeat times={2}>
          <Arpeggio steps={16} />
        </Repeat>
        <Note pitch="F#4" beats={BAR} />
      </Track>
      <Track name="Chords" instrument="pad" volume={0.55} pan={0.4}>
        <Rest beats={4 * BAR} />
        <Repeat times={5}>
          {CHORDS.map(({ tones }) => (
            <FullChord tones={tones.slice(0, 3)} />
          ))}
        </Repeat>
        <FullChord tones={CHORDS[0].tones} />
      </Track>
      <Track name="Bass" instrument="synth bass" volume={0.9}>
        <Repeat times={6}>
          {CHORDS.map(({ bass }) => (
            <Repeat times={8}>
              <Note pitch={bass} beats={1 / 2} />
            </Repeat>
          ))}
        </Repeat>
        <Note pitch="F#1" beats={BAR} />
      </Track>
      <Track name="Drums" instrument="drums">
        <Rest beats={4 * BAR} />
        <Repeat times={12}>
          <Beat />
        </Repeat>
        <Rest beats={3 * BAR} />
        <Fill />
        <Repeat times={4}>
          <Beat />
        </Repeat>
        <Note pitch={KICK} beats={1} />
      </Track>
    </Song>
  );
}

function Verse() {
  return (
    <Tune>
      F#5*1.5 E5*0.5 C#5*2 D5*1.5 C#5*0.5 A4*2 C#5*1 E5*1 A5*1.5 G#5*0.5 G#5*1.5 F#5*0.5 E5*1 B4*1
    </Tune>
  );
}

function Answer() {
  return (
    <Tune>
      F#5*0.5 -*0.5 F#5*0.5 E5*0.5 F#5*1 A5*1 A5*1.5 F#5*0.5 D5*2 E5*0.5 C#5*0.5 E5*0.5 A5*0.5 B5*1
      A5*1 G#5*2 E5*1 G#5*1
    </Tune>
  );
}

/** Goes up and down through the tones of each chord. */
function Arpeggio({ steps }) {
  const order = [0, 1, 2, 3, 2, 1, 3, 2];
  return CHORDS.map(({ tones }) =>
    Array.from({ length: steps }, (_, step) => (
      <Note pitch={tones[order[step % order.length]]} beats={BAR / steps} />
    )),
  );
}

function FullChord({ tones }) {
  return (
    <Chord>
      {tones.map((pitch) => (
        <Note pitch={pitch} beats={BAR} />
      ))}
    </Chord>
  );
}

/** One bar: the kick on each beat, the snare on every second one, and hi-hats in between. */
function Beat() {
  return (
    <Chord>
      <Tune>{`${KICK}*1 ${KICK}*1 ${KICK}*1 ${KICK}*1`}</Tune>
      <Tune>{`-*1 ${SNARE}*1 -*1 ${SNARE}*1`}</Tune>
      <Repeat times={4}>
        <Tune>{`-*0.5 ${HIHAT}*0.5`}</Tune>
      </Repeat>
    </Chord>
  );
}

/** Leads from the break into the finale. */
function Fill() {
  return (
    <>
      <Rest beats={2} />
      <Repeat times={8}>
        <Note pitch={SNARE} beats={1 / 4} />
      </Repeat>
    </>
  );
}
