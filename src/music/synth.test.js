import assert from "node:assert/strict";
import { test } from "node:test";
import { INSTRUMENTS, play, RATE } from "./synth";
import { parseRange, toWav } from "./wav";

/**
 * One note, one second long.
 *
 * @returns {import("./jsx").Score}
 */
const score = (track) => ({
  title: "Test",
  tempos: [[0, 60]],
  beats: 1,
  tracks: [
    {
      name: "Test",
      instrument: "organ",
      volume: 1,
      pan: 0,
      notes: [{ pitch: 69, start: 0, beats: 1, volume: 1 }],
      ...track,
    },
  ],
});

/** Strength of a frequency in the samples. */
function strength(samples, frequency) {
  let [sin, cos] = [0, 0];
  samples.forEach((sample, i) => {
    sin += sample * Math.sin((2 * Math.PI * frequency * i) / RATE);
    cos += sample * Math.cos((2 * Math.PI * frequency * i) / RATE);
  });
  return Math.hypot(sin, cos) / samples.length;
}

test("plays the right pitch", () => {
  const [a4] = play(score({}));
  const [a5] = play(score({ notes: [{ pitch: 81, start: 0, beats: 1, volume: 1 }] }));
  const second = (samples) => samples.subarray(0, RATE);
  assert.ok(strength(second(a4), 440) > 50 * strength(second(a4), 415));
  assert.ok(strength(second(a5), 880) > 50 * strength(second(a5), 440));
});

test("starts notes on time and fades out", () => {
  const [left] = play(score({ notes: [{ pitch: 69, start: 0.5, beats: 0.5, volume: 1 }] }));
  assert.ok(left.subarray(0, RATE / 2).every((sample) => sample === 0));
  assert.ok(left.subarray(RATE / 2, RATE).some((sample) => Math.abs(sample) > 0.3));
  assert.ok(left.subarray(-100).every((sample) => Math.abs(sample) < 0.01));
});

test("places a track on a side and is loud, but not too loud", () => {
  const peak = (samples) => samples.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0);
  for (const instrument of Object.keys(INSTRUMENTS)) {
    const [left, right] = play(score({ instrument, pan: -1 }));
    assert.ok(Math.abs(peak(left) - 0.9) < 0.001, instrument);
    assert.ok(peak(right) < 0.001, instrument);
  }
  // Silence stays silent.
  assert.equal(peak(play(score({ notes: [] }))[0]), 0);
  assert.throws(() => play(score({ instrument: "kazoo" })), /Unknown instrument "kazoo"/);
});

test("plays drums, which sound the same each time", () => {
  const drum = (pitch) =>
    play(score({ instrument: "drums", notes: [{ pitch, start: 0, beats: 1, volume: 1 }] }))[0];
  const [kick, snare, hihat] = [36, 38, 42].map(drum);
  assert.deepEqual(drum(38), snare);
  // The kick is a low tone, the hi-hat is over quickly.
  assert.ok(strength(kick, 50) > 10 * strength(kick, 2000));
  // Only a quiet echo is left after a tenth of a second.
  const energy = (samples) => samples.reduce((sum, sample) => sum + sample ** 2, 0);
  assert.ok(energy(hihat.subarray(0, RATE / 10)) > 0.9 * energy(hihat));
  assert.throws(() => drum(60), /There is no drum on key 60/);
});

test("follows the tempo and the volume", () => {
  // The tempo doubles within four beats, so they take 60 / 15 * ln(2) seconds.
  const [samples] = play({
    ...score({
      instrument: "music box",
      notes: [
        { pitch: 69, start: 0, beats: 0.1, volume: 0.25 },
        { pitch: 69, start: 4, beats: 0.1, volume: 1 },
      ],
    }),
    tempos: [
      [0, 60],
      [4, 120],
    ],
    beats: 4.1,
  });
  const second = Math.round(4 * Math.LN2 * RATE);
  const peak = (from, to) =>
    samples.subarray(from, to).reduce((max, sample) => Math.max(max, Math.abs(sample)), 0);
  assert.ok(peak(second - 2000, second - 1) < 0.01);
  assert.ok(peak(second, second + 500) > 0.8);
  assert.ok(Math.abs(peak(0, 500) / peak(second, second + 500) - 0.25) < 0.02);
});

test("writes a WAV file", () => {
  const file = toWav([new Float32Array([0, 1, -2]), new Float32Array([0.5, 0, -1])], 8000);
  assert.equal(file.length, 44 + 12);
  assert.equal(file.toString("latin1", 0, 4) + file.toString("latin1", 8, 16), "RIFFWAVEfmt ");
  assert.equal(file.readUInt32LE(4), file.length - 8);
  assert.equal(file.readUInt16LE(22), 2);
  assert.equal(file.readUInt32LE(24), 8000);
  assert.equal(file.readUInt32LE(40), 12);
  // Left and right in turns, and nothing wraps around.
  const samples = [0, 1, 2, 3, 4, 5].map((index) => file.readInt16LE(44 + index * 2));
  assert.deepEqual(samples, [0, 16384, 32767, 0, -32767, -32767]);
});

test("parses Range headers", () => {
  assert.deepEqual(parseRange("bytes=0-1", 100), { start: 0, end: 1 });
  assert.deepEqual(parseRange("bytes=50-", 100), { start: 50, end: 99 });
  assert.deepEqual(parseRange("bytes=50-1000", 100), { start: 50, end: 99 });
  assert.deepEqual(parseRange("bytes=-10", 100), { start: 90, end: 99 });
  assert.deepEqual(parseRange("bytes=-1000", 100), { start: 0, end: 99 });
  for (const header of ["bytes=100-", "bytes=200-300", "bytes=-0"]) {
    assert.equal(parseRange(header, 100), "invalid", header);
  }
  for (const header of [undefined, "", "bytes=-", "bytes=5-2", "bytes=0-1,5-6", "lines=0-1"]) {
    assert.equal(parseRange(header, 100), undefined, header);
  }
});
