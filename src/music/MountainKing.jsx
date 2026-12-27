import { Chord, Note, Rest, Song, Tempo, Track, Transpose, Volume } from "./jsx";
import { Repeat, Tune } from "./patterns";

const BAR = 4;
/** A round has three parts with four bars each. */
const ROUND = 3 * 4 * BAR;

const KICK = "C2";
const SNARE = "D2";
const CYMBAL = "C#3";

/**
 * "In the Hall of the Mountain King" by Edvard Grieg (1843–1907), arranged after his own piano
 * version. It's the same tune in each round, but it gets faster, louder and higher, until
 * everything collapses. Each part is played once instead of twice.
 *
 * @param {{ tempo: number }} props
 */
export default function MountainKing({ tempo }) {
  return (
    <Song title="In the Hall of the Mountain King" tempo={tempo}>
      <Tempo to={tempo * 1.08} beats={BAR + ROUND} />
      <Tempo to={tempo * 1.35} beats={ROUND} />
      <Tempo to={tempo * 2} beats={ROUND} />
      <Track name="Violins" instrument="violins" pan={-0.4}>
        <Rest beats={BAR + ROUND} />
        <Transpose by={12}>
          <Round a={<Theme />} b={<Reply />} from={0.4} to={0.6} />
          <Round a={<Theme />} b={<Reply />} from={0.8} to={1} />
          <Finale />
        </Transpose>
      </Track>
      <Track name="Bassoon" instrument="bassoon" pan={0.3}>
        <Rest beats={BAR} />
        <Transpose by={-12}>
          <Round a={<Theme />} b={<Reply />} from={0.4} to={0.45} />
        </Transpose>
        <Round a={<ThemeTrills />} b={<ReplyTrills />} from={0.35} to={0.5} />
        <Round a={<Theme />} b={<Reply />} from={0.8} to={1} />
        <Finale />
      </Track>
      <Track name="Brass" instrument="brass" volume={0.8} pan={0.5}>
        <Volume by={0.7}>
          <Hit pitches="F#3 F#4" beats={BAR} />
        </Volume>
        <Rest beats={2 * ROUND} />
        <Round a={<ThemeHits />} b={<ReplyHits />} from={0.7} to={1} />
        <FinaleHits />
      </Track>
      <Track name="Low strings" instrument="pizzicato">
        <Rest beats={BAR} />
        <Round a={<ThemeSteps />} b={<ReplySteps />} from={0.4} to={0.45} />
        <Round a={<ThemeSteps />} b={<ReplySteps />} from={0.55} to={0.7} />
        <Round a={<ThemeRuns />} b={<ReplyRuns />} from={0.85} to={1} />
        <FinaleBass />
      </Track>
      <Track name="Drums" instrument="drums" volume={0.8}>
        <Rest beats={BAR + ROUND} />
        <Round a={<March />} b={<March />} from={0.25} to={0.45} />
        <Round a={<March cymbal />} b={<March cymbal />} from={0.7} to={1} />
        <FinaleDrums />
      </Track>
    </Song>
  );
}

/** The form of each round, which gets louder from part to part. */
function Round({ a, b, from, to }) {
  return (
    <>
      <Volume by={from}>{a}</Volume>
      <Volume by={(from + to) / 2}>{b}</Volume>
      <Volume by={to}>{a}</Volume>
    </>
  );
}

/** Notes which are struck together. */
function Hit({ pitches, beats }) {
  return (
    <Chord>
      {pitches.split(" ").map((pitch) => (
        <Note pitch={pitch} beats={beats} />
      ))}
    </Chord>
  );
}

function Theme() {
  return (
    <Tune>
      B3 C#4 D4 E4 F#4 D4 F#4*1 F4 C#4 F4*1 E4 C4 E4*1 B3 C#4 D4 E4 F#4 D4 F#4 B4 A4 F#4 D4 F#4 A4*2
    </Tune>
  );
}

function Reply() {
  return (
    <Tune>
      F#4 G#4 A#4 B4 C#5 A#4 C#5*1 D5 A#4 D5*1 C#5 A#4 C#5*1 F#4 G#4 A#4 B4 C#5 A#4 C#5*1 D5 A#4
      D5*1 C#5*2
    </Tune>
  );
}

// First round and second round: the bass walks in quarter notes.
function ThemeSteps() {
  return (
    <>
      <Repeat times={6}>
        <Tune>B1*1 F#2*1</Tune>
      </Repeat>
      <Tune>D2*1 A2*1 D2*1 A2*1</Tune>
    </>
  );
}

function ReplySteps() {
  return (
    <Repeat times={2}>
      <Tune>F#2*1 C#3*1 F#2*1 C#3*1 D2*1 A#2*1 F#2*1 C#3*1</Tune>
    </Repeat>
  );
}

// Third round: the bass runs.
function ThemeRuns() {
  return (
    <>
      <Repeat times={6}>
        <Tune>B2 A2 G2 F#2</Tune>
      </Repeat>
      <Repeat times={2}>
        <Tune>D3 C#3 B2 A2</Tune>
      </Repeat>
    </>
  );
}

function ReplyRuns() {
  return (
    <Repeat times={2}>
      <Tune>F#3 E3 D3 C#3 F#3 E3 D3 C#3 D3 C#3 D3 E3 F#3 E3 D3 C#3</Tune>
    </Repeat>
  );
}

/** Between two steps of the bass: a chord and a quick turn. */
function Trill({ high, low, below }) {
  return (
    <>
      <Rest beats={1} />
      <Hit pitches={`${low} ${high}`} beats={1 / 4} />
      <Note pitch={below} beats={1 / 4} />
      <Note pitch={low} beats={1 / 2} />
    </>
  );
}

function ThemeTrills() {
  return ["D4", "D4", "C#4", "C4", "D4", "D4", "F#4", "F#4"].map((high, index) =>
    index < 6 ? (
      <Trill high={high} low="F#3" below="F3" />
    ) : (
      <Trill high={high} low="A3" below="G#3" />
    ),
  );
}

function ReplyTrills() {
  return (
    <Repeat times={2}>
      <Trill high="A#4" low="C#4" below="C4" />
      <Trill high="A#4" low="C#4" below="C4" />
      <Trill high="A#4" low="D4" below="C#4" />
      <Trill high="A#4" low="C#4" below="C4" />
    </Repeat>
  );
}

/** A chord on every second beat. */
function OffBeats({ chords }) {
  return chords.map((pitches) => (
    <>
      <Rest beats={1} />
      <Hit pitches={pitches} beats={1} />
    </>
  ));
}

const B_MINOR = "D4 F#4 B4";
const F_SHARP = "C#4 F#4 A#4";
/** The chord of the collapse, which belongs to no key. */
const DIMINISHED = "D4 F4 G#4 B4";

function ThemeHits() {
  const [bar, third] = [[B_MINOR, B_MINOR], "D4 F#4 A4"];
  return <OffBeats chords={[...bar, "B3 C#4 F4", "B3 C4 E4", ...bar, third, third]} />;
}

function ReplyHits() {
  const chords = [F_SHARP, F_SHARP, "D4 F#4 A#4", F_SHARP];
  return <OffBeats chords={[...chords, ...chords]} />;
}

/** One bar for each half of the part, with a cymbal between the steps when it gets wild. */
function March({ cymbal = false }) {
  return (
    <Repeat times={8}>
      <Tune>{`${KICK} -`}</Tune>
      {cymbal ? <Tune>{`${CYMBAL} -`}</Tune> : <Rest beats={1} />}
    </Repeat>
  );
}

// The finale has 15 bars: two blows and a run, three times. Then the blows get faster, the drums
// roll, and a last blow ends it.

/** A blow, which starts with a short slide. */
function Blow({ times = 1 }) {
  return (
    <Repeat times={times}>
      <Tune>G#4*0.125 A4*0.125 A#4*0.125</Tune>
      <Hit pitches="D4 B4" beats={5 / 8} />
    </Repeat>
  );
}

function Finale() {
  const twoBlows = (
    <Repeat times={2}>
      <Rest beats={5 / 8} />
      <Blow />
      <Rest beats={2 + 3 / 8} />
    </Repeat>
  );
  return (
    <>
      <Repeat times={2}>
        {twoBlows}
        <Tune>B3 C#4 D4 E4 F#4 D4 F#4 B4 A#4 F#4 A#4 C#5 B4*2</Tune>
      </Repeat>
      {twoBlows}
      <Rest beats={5 / 8} />
      <Volume by={0.4}>
        <Blow times={3} />
      </Volume>
      <Volume by={0.7}>
        <Blow times={4} />
      </Volume>
      <Rest beats={2 * BAR + 1} />
      <Blow />
      <Rest beats={2 + 3 / 8} />
    </>
  );
}

function FinaleHits() {
  const twoBlows = <OffBeatBlows />;
  return (
    <>
      <Repeat times={2}>
        {twoBlows}
        <OffBeats chords={["D4 G4 B4", B_MINOR, F_SHARP, B_MINOR]} />
      </Repeat>
      {twoBlows}
      <Rest beats={1} />
      <Volume by={0.4}>
        <Repeat times={3}>
          <Hit pitches={DIMINISHED} beats={1} />
        </Repeat>
      </Volume>
      <Volume by={0.7}>
        <Repeat times={4}>
          <Hit pitches={DIMINISHED} beats={1} />
        </Repeat>
      </Volume>
      <Rest beats={2 * BAR + 1} />
      <Hit pitches={`B3 ${B_MINOR}`} beats={1} />
      <Rest beats={2} />
    </>
  );
}

function OffBeatBlows() {
  return (
    <Repeat times={2}>
      <OffBeats chords={[DIMINISHED]} />
      <Rest beats={2} />
    </Repeat>
  );
}

function FinaleBass() {
  const twoBlows = (
    <Repeat times={2}>
      <Hit pitches="B1 B2" beats={1} />
      <Rest beats={3} />
    </Repeat>
  );
  return (
    <>
      <Repeat times={2}>
        {twoBlows}
        <Tune>G2*1 -*1 F#2*1 -*1 F#2*1 -*1 B1*1 -*1</Tune>
      </Repeat>
      {twoBlows}
      <Tune>B1*1 -*7</Tune>
      <Rest beats={2} />
      <Roll pitches={["B1", "B2"]} />
      <Hit pitches="B1 B2" beats={1} />
      <Rest beats={3} />
    </>
  );
}

function FinaleDrums() {
  const twoBlows = (
    <Repeat times={2}>
      <Tune>{`${KICK} - ${CYMBAL}*1 -*2`}</Tune>
    </Repeat>
  );
  return (
    <>
      <Repeat times={2}>
        {twoBlows}
        <Repeat times={4}>
          <Tune>{`${KICK} -*1.5`}</Tune>
        </Repeat>
      </Repeat>
      {twoBlows}
      <Rest beats={2 * BAR + 2} />
      <Roll pitches={[SNARE]} />
      <Tune>{`${KICK} - ${CYMBAL}*1 -*2`}</Tune>
    </>
  );
}

/** Six beats of sixteenth notes, from very quiet to very loud. */
function Roll({ pitches }) {
  const count = 24;
  return Array.from({ length: count }, (_, index) => (
    <Volume by={0.15 + (0.85 * index) / (count - 1)}>
      <Note pitch={pitches[index % pitches.length]} beats={1 / 4} />
    </Volume>
  ));
}
