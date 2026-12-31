import assert from "node:assert/strict";
import { test } from "node:test";
import { Chord, Note, readSong, Song, Track } from "./jsx";
import { Notes, Repeat, Tune } from "./patterns";
import { readChoice, SEEDS, SONGS } from "./songs";

const choose = (query) => readChoice(/** @type {any} */ ({ query }));

test("patterns turn into notes", async () => {
  const { beats, tracks } = await readSong(
    <Song title="Test" tempo={60}>
      <Track name="A" instrument="organ">
        <Repeat times={2}>
          <Tune>A4*1.5 - B4*2</Tune>
        </Repeat>
        <Notes beats={1}>C4 D4</Notes>
      </Track>
      <Track name="B" instrument="organ">
        <Chord>
          <Tune>-*1 C4*1</Tune>
          <Note pitch="E4" beats={1} />
        </Chord>
      </Track>
    </Song>,
  );
  assert.equal(beats, 10);
  assert.deepEqual(
    tracks[0].notes.map(({ pitch, start }) => [pitch, start]),
    [
      [69, 0],
      [71, 2],
      [69, 4],
      [71, 6],
      [60, 8],
      [62, 9],
    ],
  );
  assert.deepEqual(
    tracks[1].notes.map(({ pitch, start }) => [pitch, start]),
    [
      [60, 1],
      [64, 0],
    ],
  );
});

test("all parts of Neon Tide meet in the last bar", async () => {
  const { title, tempos, beats, tracks } = await readSong(choose({ song: "neon" }).song);
  assert.equal(title, "Neon Tide");
  assert.deepEqual(tempos, [[0, 112]]);
  assert.equal(beats, 100);
  for (const { name, notes } of tracks) {
    assert.equal(Math.max(...notes.map(({ start }) => start)), 96, name);
  }
});

test("the Mountain King gets faster and louder, and everybody arrives together", async () => {
  const { tempos, beats, tracks } = await readSong(choose({ song: "king" }).song);
  assert.equal(beats, 208);
  assert.deepEqual(
    tempos.map(([beat]) => beat),
    [0, 52, 100, 148],
  );
  assert.ok(tempos.every(([, tempo], index) => index === 0 || tempo > tempos[index - 1][1]));

  for (const { name, notes } of tracks) {
    // The last blow is on the second beat of the last bar, only the bass is done by then.
    assert.equal(notes.at(-1).start, name === "Low strings" ? 204 : 205, name);
    // In the last round, all are louder than in the ones before.
    const volumes = (from, to) =>
      notes.filter(({ start }) => start >= from && start < to).map(({ volume }) => volume);
    assert.ok(Math.min(...volumes(100, 148)) >= Math.max(0, ...volumes(4, 100)), name);
  }

  // The violins play the tune two octaves above the first round of the bassoon.
  const tune = (track, from) =>
    tracks[track].notes
      .filter(({ start }) => start >= from && start < from + 48)
      .map(({ pitch, start }) => [pitch, start - from]);
  assert.deepEqual(
    tune(0, 52),
    tune(1, 4).map(([pitch, start]) => [pitch + 24, start]),
  );
  assert.deepEqual(
    tune(1, 4)
      .slice(0, 13)
      .map(([pitch]) => pitch),
    [47, 49, 50, 52, 54, 50, 54, 53, 49, 53, 52, 48, 52],
  );
});

test("each song offers its own sounds", () => {
  assert.deepEqual(
    Object.keys(SONGS).map((song) => choose({ song, sound: "organ" }).sound),
    ["organ", undefined, "synth", undefined],
  );
});

const lofi = (seed) => readSong(choose({ song: "lofi", seed: String(seed) }).song);

test("the same seed always gives the same song", async () => {
  assert.deepEqual(await lofi(7), await lofi(7));
  const songs = await Promise.all(Array.from({ length: SEEDS }, (_, index) => lofi(index + 1)));
  assert.equal(new Set(songs.map((song) => JSON.stringify(song.tracks))).size, SEEDS);
});

test("unknown seeds get the first song", () => {
  assert.equal(choose({ song: "lofi", seed: "10" }).params, "song=lofi&speed=normal&seed=10");
  for (const seed of [undefined, "", "0", "11", "-1", "1.5", "1e2", "99999", ["2", "3"]]) {
    assert.equal(choose({ song: "lofi", seed }).params, "song=lofi&speed=normal&seed=1");
  }
  // The other songs have no seed.
  assert.equal(choose({ seed: "5" }).params, "song=canon&speed=normal&sound=strings");
});

test("every song which composes itself is complete", async () => {
  for (let seed = 1; seed <= SEEDS; seed++) {
    const { title, tempos, beats, tracks } = await lofi(seed);
    const [[, tempo]] = tempos;
    const [melody, piano, bass, drums] = tracks.map(({ notes }) => notes);
    assert.match(title, /^\w+ \w+$/);
    assert.ok(tempo >= 70 && tempo <= 82);
    assert.ok(Math.abs(beats - 84) < 1e-6, `${seed}: ${beats} beats`);
    for (const { name, notes } of tracks) {
      assert.ok(Math.abs(notes.at(-1).start - 80) < 1e-6, `${seed}: ${name}`);
    }
    // The first two verses sound the same (AABA).
    const verse = (bar) =>
      melody
        .filter(({ start }) => start > bar * 4 - 0.01 && start < bar * 4 + 15.99)
        .map(({ pitch, start }) => [pitch, (start - bar * 4).toFixed(3)]);
    assert.deepEqual(verse(4), verse(8), String(seed));
    assert.deepEqual(verse(4), verse(16), String(seed));
    // On strong beats, the melody plays a tone of the chord.
    for (const { pitch, start } of melody) {
      if (Math.abs(start / 2 - Math.round(start / 2)) < 1e-6) {
        const bar = Math.floor(start / 4 + 1e-6);
        const chord = [...piano, ...bass]
          .filter((note) => Math.floor(note.start / 4 + 1e-6) === bar)
          .map((note) => note.pitch % 12);
        assert.ok(chord.includes(pitch % 12), `${seed}: ${pitch} at ${start}`);
      }
    }
    // The drums have their keys for themselves.
    const highest = Math.max(...drums.map(({ pitch }) => pitch));
    assert.ok(
      bass.every(({ pitch }) => pitch > highest),
      String(seed),
    );
  }
});
