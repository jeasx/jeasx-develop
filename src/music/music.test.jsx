import { jsxToString } from "jsx-async-runtime";
import assert from "node:assert/strict";
import { test } from "node:test";
import testServer from "../@helpers/testServer";
import page from "./[index]";
import wav from "./[song.wav]";
import { SEEDS, SONGS, SPEEDS } from "./songs";

const files = testServer(wav);
const pages = testServer(async (props) => jsxToString.call(props, await page(props)));

const load = (query = "", headers = {}) =>
  files.inject({ url: `/music/song.wav${query}`, headers });

test("returns the song as a WAV file", async () => {
  const response = await load();
  assert.equal(response.statusCode, 200);
  assert.equal(response.headers["content-type"], "audio/wav");
  assert.equal(response.headers["accept-ranges"], "bytes");
  assert.equal(Number(response.headers["content-length"]), response.rawPayload.length);
  assert.equal(response.headers["content-disposition"], undefined);
  assert.equal(response.rawPayload.toString("latin1", 0, 4), "RIFF");
  assert.equal(response.rawPayload.readUInt32LE(4), response.rawPayload.length - 8);

  const download = await load("?song=neon&download");
  assert.equal(download.headers["content-disposition"], 'attachment; filename="neon.wav"');
  assert.ok(!download.rawPayload.equals(response.rawPayload));
});

test("returns a part of the file", async () => {
  const { rawPayload } = await load();
  const part = await load("", { range: "bytes=40-1039" });
  assert.equal(part.statusCode, 206);
  assert.equal(part.headers["content-range"], `bytes 40-1039/${rawPayload.length}`);
  assert.equal(part.headers["content-length"], "1000");
  assert.ok(part.rawPayload.equals(rawPayload.subarray(40, 1040)));

  const outside = await load("", { range: `bytes=${rawPayload.length}-` });
  assert.equal(outside.statusCode, 416);
  assert.equal(outside.headers["content-range"], `bytes */${rawPayload.length}`);
});

test("unknown options get the default", async () => {
  const { rawPayload } = await load();
  for (const query of [
    "?speed=toString&sound=kazoo",
    "?speed=calm&speed=lively",
    "?speed=",
    "?song=toString",
    "?song=neon&song=neon",
    // This sound belongs to the other song.
    "?song=canon&sound=synth",
  ]) {
    assert.ok((await load(query)).rawPayload.equals(rawPayload), query);
  }
  assert.ok((await load("?speed=lively")).rawPayload.length < rawPayload.length);
});

test("the page plays and draws the chosen version", async () => {
  const { body } = await pages.inject("/music?sound=music+box&speed=calm");
  assert.match(
    body,
    /<audio[^>]* src="\/music\/song\.wav\?song=canon&amp;speed=calm&amp;sound=music\+box"/,
  );
  assert.match(body, /<option value="music box" selected/);
  assert.match(body, /data-tempos="\[\[0,78\]\]"/);
  assert.doesNotMatch(body, /NaN|undefined/);
  assert.equal(body.match(/<g data-track="\d">/g).length, 4);
  for (const name of [...SONGS.canon.sounds, ...Object.keys(SPEEDS)]) {
    assert.ok(body.includes(`<option value="${name}"`), name);
  }
});

test("the page switches to the other song and stays there", async () => {
  const { body } = await pages.inject("/music?song=neon&speed=lively");
  assert.match(body, /src="\/music\/song\.wav\?song=neon&amp;speed=lively&amp;sound=synth"/);
  assert.match(body, /data-scene="neon"/);
  assert.match(body, /<a href="\?song=neon#player" aria-current="page">/);
  assert.equal(body.match(/aria-current="page">[^<]*synthwave/g).length, 1);
  assert.match(body, /<input type="hidden" name="song" value="neon"/);
  assert.match(body, /data-tempos="\[\[0,140\]\]"/);
  assert.equal(body.match(/<g data-track="\d">/g).length, 5);
  // There is just one sound, so there is nothing to choose.
  assert.doesNotMatch(body, /<select[^>]*name="sound"/);
  assert.doesNotMatch(body, /NaN|undefined/);
});

test("the page passes the changing tempo to the script", async () => {
  const { body } = await pages.inject("/music?song=king");
  const [, json] = body.match(/data-tempos="([^"]*)"/);
  const tempos = JSON.parse(json);
  assert.equal(tempos.length, 4);
  assert.deepEqual(
    [tempos[0], tempos.at(-1)],
    [
      [0, 116],
      [148, 232],
    ],
  );
  assert.match(body, /src="\/music\/song\.wav\?song=king&amp;speed=normal"/);
  assert.match(body, /class="mu-eyes"/);
  assert.doesNotMatch(body, /NaN|undefined/);
});

test("the page shows a song which composes itself and leads to another one", async () => {
  const { body } = await pages.inject("/music?song=lofi&seed=7&speed=calm");
  assert.match(body, /src="\/music\/song\.wav\?song=lofi&amp;speed=calm&amp;seed=7"/);
  assert.match(body, /No\. 7</);
  assert.match(body, /<input type="hidden" name="seed" value="7"/);
  assert.doesNotMatch(body, /<select[^>]*name="sound"/);
  assert.doesNotMatch(body, /NaN|undefined/);
  // The rest is the same each time, only the number of the next song is random.
  const next = /<button class="mu-next" name="seed" value="(\d+)"/g;
  const [[, seed]] = [...body.matchAll(next)];
  assert.ok(seed !== "7" && Number(seed) >= 1 && Number(seed) <= SEEDS);
  const again = await pages.inject("/music?song=lofi&seed=7&speed=calm");
  assert.equal(again.body.replace(next, ""), body.replace(next, ""));

  // Crawlers follow links, so there are none to other songs or files.
  assert.doesNotMatch(body, /<a [^>]*href="[^"]*(seed=|song\.wav)/);

  const file = await load("?song=lofi&seed=7&speed=calm&download=");
  assert.equal(file.headers["content-disposition"], 'attachment; filename="lofi-7.wav"');
  assert.ok(!file.rawPayload.equals((await load("?song=lofi&seed=8")).rawPayload));
});

for (const id of Object.keys(SONGS)) {
  test(`the road leads each note of ${id} to its key`, async () => {
    const { body } = await pages.inject(`/music?song=${id}`);
    const attributes = (tag) =>
      Object.fromEntries(
        [...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, name, value]) => [name, value]),
      );
    const keys = new Map(
      [...body.matchAll(/<span class="mu-key[^>]*>/g)].map(([tag]) => {
        const { style, "data-pitch": pitch } = attributes(tag);
        const [left, width] = style.match(/[\d.]+/g).map(Number);
        return [pitch, { left, width }];
      }),
    );
    const notes = [...body.matchAll(/<rect data-track[^>]*>/g)].map(([tag]) => attributes(tag));
    assert.ok(notes.length > 300);
    for (const note of notes) {
      const { left, width } = keys.get(note["data-pitch"]);
      const center = (Number(note.x) + Number(note.width) / 2) / 10;
      assert.ok(Math.abs(center - left - width / 2) < 0.05, note["data-pitch"]);
      assert.ok(Number(note.y) >= 0 && Number(note.height) > 0);
      assert.ok(Number(note["data-end"]) > Number(note["data-start"]));
    }
  });
}
