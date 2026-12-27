const HEADER = 44;

/**
 * Writes samples from -1 to 1 as a WAV file with 16 bits per sample: a short header, then the
 * samples of all channels in turns.
 *
 * @param {Float32Array[]} channels
 * @param {number} rate Samples per second.
 * @returns {Buffer<ArrayBuffer>}
 */
export function toWav(channels, rate) {
  const frame = channels.length * 2;
  const size = channels[0].length * frame;
  const file = Buffer.alloc(HEADER + size);
  file.write("RIFF", 0);
  file.writeUInt32LE(HEADER - 8 + size, 4);
  file.write("WAVEfmt ", 8);
  file.writeUInt32LE(16, 16); // Size of the format
  file.writeUInt16LE(1, 20); // Uncompressed
  file.writeUInt16LE(channels.length, 22);
  file.writeUInt32LE(rate, 24);
  file.writeUInt32LE(rate * frame, 28);
  file.writeUInt16LE(frame, 32);
  file.writeUInt16LE(16, 34); // Bits per sample
  file.write("data", 36);
  file.writeUInt32LE(size, 40);
  channels.forEach((samples, channel) => {
    let offset = HEADER + channel * 2;
    for (const sample of samples) {
      file.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sample)) * 32767), offset);
      offset += frame;
    }
  });
  return file;
}

/**
 * Reads a Range header like "bytes=0-1023". Browsers ask for a part of a file to jump to another
 * position, and Safari plays nothing without it.
 *
 * @param {string | undefined} header
 * @param {number} size
 * @returns {{ start: number, end: number } | "invalid" | undefined} `end` is included. Undefined
 *   means the whole file, which is also a valid answer to anything we don't understand.
 */
export function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header ?? "");
  if (!match || (!match[1] && !match[2])) {
    return undefined;
  }
  const [from, to] = [match[1], match[2]].map((value) => (value ? Number(value) : undefined));
  // "-500" means the last 500 bytes.
  const start = from ?? Math.max(0, size - to);
  const end = from === undefined ? size - 1 : Math.min(to ?? size - 1, size - 1);
  if (to < from) {
    return undefined;
  }
  return start < size && start <= end ? { start, end } : "invalid";
}
