import CodeBlock from "../@helpers/CodeBlock";
import Layout from "../Layout";
import Cavern from "./Cavern";
import { readSong } from "./jsx";
import NightSky from "./NightSky";
import PianoRoll from "./PianoRoll";
import { readChoice, SEEDS, SONGS, SPEEDS } from "./songs";
import Stage from "./Stage";

// Shortened versions of the songs.
const SNIPPETS = {
  canon: /*jsx*/ `function Canon() {
  return (
    <Song title="Canon in D" tempo={104}>
      <Track name="First voice" instrument="strings">
        <Melody />
      </Track>
      <Track name="Second voice" instrument="strings">
        <Rest beats={16} />
        <Melody />
      </Track>
      <Track name="Bass" instrument="strings">
        <Repeat times={5}>
          <Notes beats={2}>D3 A2 B2 F#2 G2 D2 G2 A2</Notes>
        </Repeat>
      </Track>
    </Song>
  );
}

function Notes({ beats, children }) {
  return children.split(" ").map((pitch) => <Note pitch={pitch} beats={beats} />);
}

function Repeat({ times, children }) {
  return Array.from({ length: times }, () => children);
}`,
  king: /*jsx*/ `function MountainKing({ tempo }) {
  return (
    <Song title="In the Hall of the Mountain King" tempo={tempo}>
      <Tempo to={tempo * 1.08} beats={52} />
      <Tempo to={tempo * 1.35} beats={48} />
      <Tempo to={tempo * 2} beats={48} />
      <Track name="Bassoon" instrument="bassoon">
        <Rest beats={4} />
        <Transpose by={-12}>
          <Round a={<Theme />} b={<Reply />} from={0.4} to={0.45} />
        </Transpose>
        …
      </Track>
    </Song>
  );
}

// The form of each round, which gets louder from part to part.
function Round({ a, b, from, to }) {
  return (
    <>
      <Volume by={from}>{a}</Volume>
      <Volume by={(from + to) / 2}>{b}</Volume>
      <Volume by={to}>{a}</Volume>
    </>
  );
}`,
  neon: /*jsx*/ `function NeonTide() {
  return (
    <Song title="Neon Tide" tempo={112}>
      <Track name="Melody" instrument="synth">
        <Rest beats={32} />
        <Verse />
        <Answer />
      </Track>
      <Track name="Drums" instrument="drums">
        <Rest beats={16} />
        <Repeat times={12}>
          <Beat />
        </Repeat>
      </Track>
    </Song>
  );
}

// Inside of a <Chord>, everything starts at the same time.
function Beat() {
  return (
    <Chord>
      <Tune>{\`\${KICK}*1 \${KICK}*1 \${KICK}*1 \${KICK}*1\`}</Tune>
      <Tune>{\`-*1 \${SNARE}*1 -*1 \${SNARE}*1\`}</Tune>
      <Repeat times={4}>
        <Tune>{\`-*0.5 \${HIHAT}*0.5\`}</Tune>
      </Repeat>
    </Chord>
  );
}`,
  lofi: /*jsx*/ `function LoFi({ tempo, seed }) {
  const pick = createPick(seed);
  const verse = pick(PROGRESSIONS); // like ["Dm", "G", "C", "Am"]
  const bridge = pick(PROGRESSIONS);
  const [tuneA, tuneB] = [seed + 10_000, seed + 20_000];
  return (
    <Song title={TITLES.map(pick).join(" ")} tempo={tempo}>
      <Track name="Melody" instrument={pick(["flute", "music box", "harp"])}>
        <Transpose by={pick([2, 3, 4, 5, 6])}>
          <Tune seed={tuneA} chords={verse} />
          <Tune seed={tuneA} chords={verse} />
          <Tune seed={tuneB} chords={bridge} />
          <Tune seed={tuneA} chords={verse} />
        </Transpose>
      </Track>
    </Song>
  );
}

// The same seed always leads to the same picks.
function createPick(seed) {
  const random = seededRandom(seed);
  return (list) => list[Math.floor(random() * list.length)];
}`,
};

const STORIES = {
  canon: (
    <p>
      Johann Pachelbel wrote his canon more than 300 years ago. In a canon, everyone plays the same
      tune, but starts at a different time. That's easy with components: both voices render the same{" "}
      <code>&lt;Melody /&gt;</code>, and the second one begins with a <code>&lt;Rest /&gt;</code>.
    </p>
  ),
  king: (
    <p>
      Edvard Grieg wrote this music in 1875 for the play Peer Gynt, and this version follows his own
      arrangement for piano. It's the same tune again and again, but each round is faster, louder
      and higher. The tune is a component, so <code>&lt;Transpose /&gt;</code> and{" "}
      <code>&lt;Volume /&gt;</code> change it from the outside, and <code>&lt;Tempo /&gt;</code>{" "}
      speeds up the whole orchestra. Keep an eye on the trolls: they notice that you are here.
    </p>
  ),
  neon: (
    <p>
      This track was written for this page, in the style of the eighties. Modern music is built from
      loops, and so is this one: a <code>&lt;Beat /&gt;</code> is one bar of drums, and{" "}
      <code>&lt;Repeat /&gt;</code> plays it as often as needed. The four chords are an array, which
      the bass, the chords and the arpeggio share.
    </p>
  ),
  lofi: (
    <p>
      Nobody wrote this song. Its number is the seed for random picks: the chords, the beat, the
      instruments, the title and even the sky. So the same number always gives the same song, and
      there are {SEEDS} of them. A <code>&lt;Tune /&gt;</code> walks up and down a scale and moves
      to a tone of the chord on the strong beats. Random notes alone don't make a song, though: we
      like to hear a tune again. So each song follows the form AABA, and a tune comes back when it
      is rendered with the same seed.
    </p>
  ),
};

const PRIMITIVES = [
  ["<Song title tempo>", "The root element, with the tempo in beats per minute."],
  ["<Tempo to beats>", "Speeds up or slows down within some beats."],
  ["<Track name instrument volume pan>", "One voice. All tracks start together."],
  ["<Note pitch beats>", "A note like F#5. Notes play one after another."],
  ["<Rest beats>", "Silence."],
  ["<Chord>", "Its children start at the same time."],
  ["<Transpose by>", "Moves its children up or down by semitones."],
  ["<Volume by>", "Makes its children louder or quieter."],
];

/**
 * @param {import("../types").RouteProps} props
 */
export default async function ({ request }) {
  const { id, speed, sound, seed, song, params } = readChoice(request);
  const score = await readSong(song);
  const src = `/music/song.wav?${params}`;

  return (
    <Layout
      title="Music with JSX"
      description="Compose music with JSX components: the server plays them as a WAV file and draws the notes as SVG."
      css="/music/index.css"
      script="/music/index.js"
    >
      <h1>Music with JSX</h1>
      <p class="lead">
        JSX describes a tree, and a tree can also be a piece of music. These songs are made of
        components. The server plays them as a WAV file and draws the notes on their way to the
        piano.
      </p>

      {/* The anchors bring the next page back to the player instead of the top. */}
      <nav class="mu-songs" id="player" aria-label="Songs">
        {Object.entries(SONGS).map(([key, { label }]) => (
          <a href={`?song=${key}#player`} aria-current={key === id ? "page" : undefined}>
            {label}
          </a>
        ))}
      </nav>

      <section
        class="mu-player"
        aria-label="Player"
        data-tempos={JSON.stringify(score.tempos)}
        data-beats={score.beats}
      >
        <div class="mu-view">
          <Stage score={score} scene={id}>
            {id === "king" && <Cavern />}
            {seed && <NightSky seed={seed} />}
          </Stage>
          {seed && (
            <p class="mu-caption">
              {score.title} <small>No. {seed}</small>
            </p>
          )}
          {/* Shown by the script, as it needs one. */}
          <button type="button" class="mu-play" aria-label="Play" hidden>
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="48" fill="#ed2aac" />
              <path d="M40 29v42l34-21z" fill="#fff" />
            </svg>
          </button>
          {seed && (
            // No link on purpose: crawlers would follow it from song to song, even with "nofollow".
            <form method="get" action="/music#player" class="mu-new">
              <input type="hidden" name="song" value={id} />
              <input type="hidden" name="speed" value={speed} />
              <button class="mu-next" name="seed" value={anotherSeed(seed)}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 7h3.5c5 0 6 10 11 10H21M3 17h3.5c1.6 0 2.8-1 3.7-2.4M13.8 9.4C14.7 8 15.9 7 17.5 7H21M18 4l3 3-3 3M18 14l3 3-3 3" />
                </svg>
                New song
              </button>
            </form>
          )}
        </div>
        <PianoRoll score={score} />
        <p class="mu-names">
          {score.tracks.map(({ name }, index) => (
            <span class="mu-name" data-track={index}>
              {name}
            </span>
          ))}
        </p>
        <audio controls preload="none" src={src}></audio>
        <form method="get" action="/music#player" class="mu-options">
          <input type="hidden" name="song" value={id} />
          {SONGS[id].sounds.length > 1 && (
            <Choice name="sound" label="Sound" options={SONGS[id].sounds} selected={sound} />
          )}
          {seed && <input type="hidden" name="seed" value={seed} />}
          <Choice name="speed" label="Tempo" options={Object.keys(SPEEDS)} selected={speed} />
          <button type="submit">Change</button>
          {/* Also no link, as each file has some megabytes. */}
          <button class="btn secondary" formaction="/music/song.wav" name="download" value="">
            Download
          </button>
        </form>
      </section>

      <h2>The song is a component</h2>
      {STORIES[id]}
      <CodeBlock language="jsx">{SNIPPETS[id]}</CodeBlock>
      <p>
        <code>readSong()</code> walks the tree, calls the components and collects the notes. The
        pictures and the sound are made from the same list, so they always match. It knows eight
        elements, everything else is a normal component:
      </p>
      <dl class="mu-primitives">
        {PRIMITIVES.map(([tag, description]) => (
          <div>
            <dt>
              <code>{tag}</code>
            </dt>
            <dd>{description}</dd>
          </div>
        ))}
      </dl>
      <p>
        The sound comes from a small synthesizer without any dependency: each instrument is a mix of
        sine waves, and the drums are mostly noise. The song also plays without JavaScript: a small
        script only moves the notes and lights up the keys.
      </p>
    </Layout>
  );
}

/** Returns the number of a random song, but never the same again. */
function anotherSeed(seed) {
  return ((seed + Math.floor(Math.random() * (SEEDS - 1))) % SEEDS) + 1;
}

function Choice({ name, label, options, selected }) {
  return (
    <label>
      {label}
      <select name={name}>
        {options.map((option) => (
          <option value={option} selected={option === selected}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}
