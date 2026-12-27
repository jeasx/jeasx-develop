import { seededRandom } from "../@helpers/random";
import { toSeconds } from "./tempo";

/** Samples per second: half of a CD, which is enough here and halves the file. */
export const RATE = 22050;

/** Seconds for the last notes to fade out. */
const TAIL = 2.5;
const TABLE = 2048;

/** Strength of the overtones: the first one is the note itself. They make the sound. */
export const INSTRUMENTS = {
  strings: {
    overtones: [1, 0.5, 0.34, 0.24, 0.17, 0.1, 0.07, 0.05],
    attack: 0.09,
    release: 0.35,
    fade: 0.25,
    vibrato: 0.0035,
    volume: 0.5,
  },
  "music box": {
    overtones: [1, 0, 0, 0.35],
    attack: 0.002,
    release: 0.6,
    fade: 3.2,
    vibrato: 0,
    volume: 0.75,
  },
  organ: {
    overtones: [1, 0.8, 0.45, 0.4, 0, 0.2, 0, 0.18],
    attack: 0.02,
    release: 0.12,
    fade: 0,
    vibrato: 0,
    volume: 0.32,
  },
  harp: {
    overtones: [1, 0.45, 0.2, 0.12, 0.05],
    attack: 0.004,
    release: 0.8,
    fade: 2.4,
    vibrato: 0,
    volume: 0.6,
  },
  "electric piano": {
    overtones: [1, 0.3, 0.06, 0.1, 0, 0.03],
    attack: 0.006,
    release: 0.3,
    fade: 0.9,
    vibrato: 0.002,
    volume: 0.5,
  },
  flute: {
    overtones: [1, 0.28, 0.12, 0.04],
    attack: 0.06,
    release: 0.18,
    fade: 0.2,
    vibrato: 0.004,
    volume: 0.45,
  },
  bass: {
    overtones: [1, 0.45, 0.16, 0.05],
    attack: 0.01,
    release: 0.12,
    fade: 1.1,
    vibrato: 0,
    volume: 0.7,
  },
  violins: {
    overtones: [1, 0.55, 0.42, 0.3, 0.2, 0.13, 0.08, 0.05],
    attack: 0.015,
    release: 0.12,
    fade: 1.5,
    vibrato: 0.0025,
    volume: 0.45,
  },
  pizzicato: {
    overtones: [1, 0.6, 0.35, 0.2, 0.1, 0.05],
    attack: 0.003,
    release: 0.2,
    fade: 6,
    vibrato: 0,
    volume: 0.8,
  },
  bassoon: {
    overtones: [0.7, 1, 0.65, 0.4, 0.22, 0.12, 0.06],
    attack: 0.02,
    release: 0.08,
    fade: 1.5,
    vibrato: 0.001,
    volume: 0.45,
  },
  brass: {
    overtones: [1, 0.9, 0.75, 0.55, 0.4, 0.28, 0.18, 0.1],
    attack: 0.025,
    release: 0.15,
    fade: 1,
    vibrato: 0.001,
    volume: 0.3,
  },
  // Synthesizers: a second, slightly higher wave (detune) makes them sound wide.
  synth: {
    overtones: [1, 0.5, 0.36, 0.27, 0.2, 0.15, 0.1],
    attack: 0.012,
    release: 0.3,
    fade: 0.5,
    vibrato: 0.003,
    detune: 1.007,
    volume: 0.4,
  },
  pad: {
    overtones: [1, 0.4, 0.22, 0.12, 0.06],
    attack: 0.35,
    release: 0.7,
    fade: 0,
    vibrato: 0,
    detune: 1.005,
    volume: 0.35,
  },
  pluck: {
    overtones: [1, 0.6, 0.42, 0.28, 0.18, 0.1],
    attack: 0.003,
    release: 0.25,
    fade: 6,
    vibrato: 0,
    detune: 1.004,
    volume: 0.5,
  },
  "synth bass": {
    overtones: [1, 0.8, 0.6, 0.45, 0.33, 0.24, 0.16, 0.1],
    attack: 0.004,
    release: 0.06,
    fade: 3.5,
    vibrato: 0,
    volume: 0.6,
  },
};

/** @typedef {keyof typeof INSTRUMENTS | "drums"} Instrument */

/** Each drum sits on its key of the MIDI standard. */
const DRUMS = {
  /** Kick: a tone that falls quickly */
  36: {
    seconds: 0.4,
    sample: (time) =>
      Math.sin(2 * Math.PI * (45 * time + 5 * (1 - Math.exp(-30 * time)))) * Math.exp(-8 * time),
  },
  /** Snare: mostly noise with a short tone */
  38: {
    seconds: 0.3,
    sample: (time, noise) =>
      noise * 0.6 * Math.exp(-16 * time) +
      0.5 * Math.sin(2 * Math.PI * 190 * time) * Math.exp(-28 * time),
  },
  /** Hi-hat: a hiss, the change of the noise leaves out its low part */
  42: {
    seconds: 0.1,
    sample: (time, noise, before) => (noise - before) * 0.16 * Math.exp(-55 * time),
  },
  /** Cymbal: a hiss which rings on */
  49: {
    seconds: 1.4,
    sample: (time, noise, before) => (noise - before) * 0.3 * Math.exp(-4.5 * time),
  },
};

/**
 * Plays a score. Returns the samples of the left and the right channel, from -1 to 1.
 *
 * @param {import("./jsx").Score} score
 * @returns {[Float32Array, Float32Array]}
 */
export function play({ tempos, beats, tracks }) {
  const length = Math.ceil((toSeconds(tempos, beats) + TAIL) * RATE);
  const left = new Float32Array(length);
  const right = new Float32Array(length);

  for (const { instrument, volume, pan, notes } of tracks) {
    const sound = INSTRUMENTS[instrument];
    if (!sound && instrument !== "drums") {
      throw new Error(`Unknown instrument "${instrument}".`);
    }
    const wave = sound && createWave(sound.overtones);
    // Constant power: a sound is as loud in the middle as on a side.
    const angle = ((pan + 1) * Math.PI) / 4;
    const gains = [Math.cos(angle), Math.sin(angle)].map(
      (gain) => gain * volume * (sound?.volume ?? 1),
    );
    // Songs repeat themselves, so the same note is calculated only once.
    const played = new Map();
    for (const note of notes) {
      const { pitch } = note;
      const time = toSeconds(tempos, note.start);
      const start = Math.round(time * RATE);
      // Nobody hears a difference of a few milliseconds, but it saves most of the work.
      const seconds = Math.round((toSeconds(tempos, note.start + note.beats) - time) * 200) / 200;
      const key = `${pitch}/${seconds}`;
      const samples =
        played.get(key) ?? (sound ? playNote(sound, wave, pitch, seconds) : playDrum(pitch));
      played.set(key, samples);
      for (let i = 0; i < samples.length && start + i < length; i++) {
        left[start + i] += samples[i] * gains[0] * note.volume;
        right[start + i] += samples[i] * gains[1] * note.volume;
      }
    }
  }

  // Slightly different echoes on both sides give the room some width.
  addEcho(left, [0.0297, 0.0371, 0.0411, 0.0437]);
  addEcho(right, [0.0307, 0.0353, 0.0419, 0.0443]);
  normalize([left, right]);
  return [left, right];
}

/** One period of the sound. Reading it at different speeds gives the different pitches. */
function createWave(overtones) {
  const wave = new Float32Array(TABLE);
  overtones.forEach((strength, index) => {
    for (let i = 0; strength && i < TABLE; i++) {
      wave[i] += strength * Math.sin((2 * Math.PI * (index + 1) * i) / TABLE);
    }
  });
  return wave;
}

function playNote({ attack, release, fade, vibrato, detune = 0 }, wave, pitch, seconds) {
  // Pitch 69 is the A with 440 Hz, and twelve semitones double the frequency.
  const step = (440 * 2 ** ((pitch - 69) / 12) * TABLE) / RATE;
  const samples = new Float32Array(Math.ceil((seconds + release) * RATE));
  let position = 0;
  for (let i = 0; i < samples.length; i++) {
    const time = i / RATE;
    const rise = Math.min(1, time / attack);
    const fall = time < seconds ? 1 : 1 - (time - seconds) / release;
    const tone = wave[position & (TABLE - 1)] + (detune && wave[(position * detune) & (TABLE - 1)]);
    samples[i] = tone * rise * fall * fall * Math.exp(-fade * time);
    position += step * (1 + vibrato * Math.sin(2 * Math.PI * 5.5 * time) * rise);
  }
  return samples;
}

function playDrum(pitch) {
  const drum = DRUMS[pitch];
  if (!drum) {
    throw new Error(`There is no drum on key ${pitch}.`);
  }
  // The same noise each time, so a song always gives the same file.
  const random = seededRandom(pitch);
  let before = 0;
  return Float32Array.from({ length: Math.ceil(drum.seconds * RATE) }, (_, i) => {
    const noise = random() * 2 - 1;
    const sample = drum.sample(i / RATE, noise, before);
    before = noise;
    return sample;
  });
}

/** Mixes in echoes which get quieter with each round, like in a large room. */
function addEcho(samples, delays) {
  const dry = samples.slice();
  for (const seconds of delays) {
    const delay = Math.round(seconds * RATE);
    const line = new Float32Array(delay);
    for (let i = 0; i < samples.length; i++) {
      const echo = line[i % delay];
      line[i % delay] = dry[i] + echo * 0.8;
      samples[i] += echo * 0.09;
    }
  }
}

/** Makes the loudest moment nearly as loud as possible. */
function normalize(channels) {
  let peak = 0;
  for (const samples of channels) {
    for (const sample of samples) {
      peak = Math.max(peak, Math.abs(sample));
    }
  }
  for (const samples of channels) {
    for (let i = 0; peak && i < samples.length; i++) {
      samples[i] *= 0.9 / peak;
    }
  }
}
