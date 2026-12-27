import assert from "node:assert/strict";
import { test } from "node:test";
import Canon from "./Canon";
import {
  Chord,
  Note,
  parsePitch,
  readSong,
  Rest,
  Song,
  Tempo,
  Track,
  Transpose,
  Volume,
} from "./jsx";

/** Reads the notes of a single track as [pitch, start, beats]. */
async function notes(children, context) {
  const { tracks } = await readSong(
    <Song title="Test" tempo={60}>
      <Track name="Test" instrument="organ">
        {children}
      </Track>
    </Song>,
    context,
  );
  return tracks[0].notes.map(({ pitch, start, beats }) => [pitch, start, beats]);
}

test("parsePitch returns MIDI numbers", () => {
  assert.equal(parsePitch("C4"), 60);
  assert.equal(parsePitch("A4"), 69);
  assert.equal(parsePitch("F#5"), 78);
  assert.equal(parsePitch("Bb3"), parsePitch("A#3"));
  for (const pitch of ["H4", "c4", "C", "C9", "C##4", "", undefined]) {
    assert.throws(() => parsePitch(pitch), /Unknown pitch/);
  }
});

test("notes and rests follow each other", async () => {
  assert.deepEqual(
    await notes(
      <>
        <Note pitch="C4" beats={1} />
        <Rest beats={0.5} />
        {false}
        {[<Note pitch="D4" beats={2} />, null]}
        <Note pitch="E4" beats={1} />
      </>,
    ),
    [
      [60, 0, 1],
      [62, 1.5, 2],
      [64, 3.5, 1],
    ],
  );
});

test("a chord starts together and ends with its longest child", async () => {
  assert.deepEqual(
    await notes([
      <Chord>
        <Note pitch="C4" beats={3} />
        <>
          <Note pitch="E4" beats={1} />
          <Note pitch="G4" beats={1} />
        </>
      </Chord>,
      <Note pitch="C5" beats={1} />,
    ]),
    [
      [60, 0, 3],
      [64, 0, 1],
      [67, 1, 1],
      [72, 3, 1],
    ],
  );
});

test("transposes can be nested", async () => {
  assert.deepEqual(
    await notes(
      <Transpose by={12}>
        <Note pitch="C4" beats={1} />
        <Transpose by={-1}>
          <Note pitch="C4" beats={1} />
        </Transpose>
        <Note pitch="C4" beats={1} />
      </Transpose>,
    ),
    [
      [72, 0, 1],
      [71, 1, 1],
      [72, 2, 1],
    ],
  );
});

test("volumes multiply and tempo changes follow each other", async () => {
  const { tempos, tracks } = await readSong(
    <Song title="Test" tempo={60}>
      <Tempo to={90} beats={8} />
      <Track name="Test" instrument="organ">
        <Volume by={0.5}>
          <Note pitch="C4" beats={1} />
          <Volume by={0.5}>
            <Note pitch="C4" beats={1} />
          </Volume>
        </Volume>
        <Note pitch="C4" beats={1} />
      </Track>
      <Tempo to={120} beats={4} />
    </Song>,
  );
  assert.deepEqual(
    tracks[0].notes.map(({ volume }) => volume),
    [0.5, 0.25, 1],
  );
  assert.deepEqual(tempos, [
    [0, 60],
    [8, 90],
    [12, 120],
  ]);
  await assert.rejects(notes(<Tempo to={90} beats={1} />), /not in a <Track>/);
});

test("calls components, also async ones, with this as context", async () => {
  /** @returns {Promise<any>} */
  async function Favorite() {
    await Promise.resolve();
    return <Note pitch={this.favorite} beats={1} />;
  }
  assert.deepEqual(await notes(<Favorite />, { favorite: "A4" }), [[69, 0, 1]]);
});

test("reports mistakes", async () => {
  await assert.rejects(readSong(<Note pitch="C4" beats={1} />), /must be inside <Track>/);
  await assert.rejects(readSong(<Track name="" instrument="organ" />), /must be inside <Song>/);
  await assert.rejects(readSong(<></>), /root element must be <Song>/);
  await assert.rejects(notes("C4"), /Text like "C4" can't be played/);
  await assert.rejects(notes(<p>C4</p>), /<p> can't be played/);
  for (const beats of [0, -1, NaN, Infinity, undefined]) {
    await assert.rejects(notes(<Note pitch="C4" beats={beats} />), /must be positive/);
    await assert.rejects(notes(<Rest beats={beats} />), /must be positive/);
  }
});

test("the second voice of the canon plays the melody one round later", async () => {
  const score = await readSong(<Canon tempo={100} sound="strings" />);
  const [first, second, harp, bass] = score.tracks.map((track) => track.notes);
  const melody = second.slice(0, -1);
  assert.deepEqual(
    melody.map((note) => ({ ...note, start: note.start - 16 })),
    first.slice(0, melody.length),
  );
  // All voices meet in the last chord.
  for (const track of [first, second, harp, bass]) {
    assert.equal(track.at(-1).start, 80);
  }
  assert.equal(score.beats, 86);

  const high = await readSong(<Canon tempo={100} sound="music box" />);
  assert.equal(high.tracks[0].notes[0].pitch, first[0].pitch + 12);
  assert.equal(high.tracks[3].notes[0].pitch, bass[0].pitch);
});
