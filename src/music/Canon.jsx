import { Chord, Note, Rest, Song, Track, Transpose } from "./jsx";
import { Notes, Repeat } from "./patterns";

/** Beats of the bass line, which repeats through the whole piece. */
const ROUND = 16;

/**
 * The beginning of the Canon in D by Johann Pachelbel (1653–1706), shortened to two violins.
 * In a canon, everyone plays the same tune, but starts at another time.
 *
 * @param {{ tempo: number, sound: import("./synth").Instrument }} props
 */
export default function Canon({ tempo, sound }) {
  // A music box is small, so it sounds an octave higher.
  const octave = sound === "music box" ? 12 : 0;
  return (
    <Song title="Canon in D" tempo={tempo}>
      <Track name="First voice" instrument={sound} pan={-0.6}>
        <Transpose by={octave}>
          <Melody />
          <Theme />
          <Note pitch="F#5" beats={6} />
        </Transpose>
      </Track>
      <Track name="Second voice" instrument={sound} pan={0.6}>
        <Transpose by={octave}>
          <Rest beats={ROUND} />
          <Melody />
          <Note pitch="D5" beats={6} />
        </Transpose>
      </Track>
      <Track name="Harp" instrument="harp" volume={0.55}>
        <Repeat times={5}>
          <Arpeggio>D3 A3 D4 F#4</Arpeggio>
          <Arpeggio>A2 E3 A3 C#4</Arpeggio>
          <Arpeggio>B2 F#3 B3 D4</Arpeggio>
          <Arpeggio>F#2 C#3 F#3 A3</Arpeggio>
          <Arpeggio>G2 D3 G3 B3</Arpeggio>
          <Arpeggio>D3 A3 D4 F#4</Arpeggio>
          <Arpeggio>G2 D3 G3 B3</Arpeggio>
          <Arpeggio>A2 E3 A3 C#4</Arpeggio>
        </Repeat>
        <Chord>
          <Note pitch="D3" beats={6} />
          <Note pitch="A3" beats={6} />
          <Note pitch="F#4" beats={6} />
        </Chord>
      </Track>
      <Track name="Bass" instrument="strings" volume={0.8}>
        <Repeat times={5}>
          <Notes beats={2}>D3 A2 B2 F#2 G2 D2 G2 A2</Notes>
        </Repeat>
        <Note pitch="D2" beats={6} />
      </Track>
    </Song>
  );
}

/** Four rounds: the notes get faster and faster. */
function Melody() {
  return (
    <>
      <Theme />
      <Notes beats={2}>D5 C#5 B4 A4 G4 F#4 G4 E4</Notes>
      <Notes beats={1}>D5 F#5 A5 G5 F#5 D5 F#5 E5 D5 B4 D5 A4 G4 B4 A4 G4</Notes>
      <Gallop>A5 F#5 G5 A5 F#5 G5</Gallop>
      <Notes beats={1 / 4}>A5 A4 B4 C#5 D5 E5 F#5 G5</Notes>
      <Gallop>F#5 D5 E5 F#5 F#4 G4</Gallop>
      <Notes beats={1 / 4}>A4 B4 A4 G4 A4 F#4 G4 A4</Notes>
      <Gallop>G4 B4 A4 G4 F#4 E4</Gallop>
      <Notes beats={1 / 4}>F#4 E4 D4 E4 F#4 G4 A4 B4</Notes>
      <Gallop>G4 B4 A4 B4 C#5 D5</Gallop>
      <Notes beats={1 / 4}>A4 B4 C#5 D5 E5 F#5 G5 A5</Notes>
    </>
  );
}

function Theme() {
  return <Notes beats={2}>F#5 E5 D5 C#5 B4 A4 B4 C#5</Notes>;
}

/** One long and two short notes, again and again. */
function Gallop({ children }) {
  return children
    .split(" ")
    .map((pitch, index) => <Note pitch={pitch} beats={index % 3 === 0 ? 1 / 2 : 1 / 4} />);
}

function Arpeggio({ children }) {
  return <Notes beats={1 / 2}>{children}</Notes>;
}
