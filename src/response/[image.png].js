import { crc32, deflateSync } from "node:zlib";

const SIZE = 256;

/**
 * Returns a PNG built in memory as a plain Uint8Array: no Response needed,
 * the bytes are sent as they are, with the content type set on the reply.
 */
export default function ({ reply }) {
  reply.header("content-type", "image/png");
  return png(SIZE, SIZE, (x, y) => [x, y, 255 - x]);
}

/**
 * Encodes an RGB image as PNG.
 * @param {number} width
 * @param {number} height
 * @param {(x: number, y: number) => number[]} pixel RGB color of a pixel
 * @returns {Uint8Array}
 */
function png(width, height, pixel) {
  // Each row starts with filter type 0 (none), followed by RGB triples.
  const rows = new Uint8Array(height * (1 + width * 3));
  let offset = 0;
  for (let y = 0; y < height; y++) {
    rows[offset++] = 0;
    for (let x = 0; x < width; x++) {
      rows.set(pixel(x, y), offset);
      offset += 3;
    }
  }

  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header.set([8, 2, 0, 0, 0], 8); // 8 bits per channel, truecolor RGB

  return concat([
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", new Uint8Array(0)),
  ]);
}

/** Wraps data into a PNG chunk: length, type, data and CRC of type and data. */
function chunk(type, data) {
  const result = new Uint8Array(12 + data.length);
  const view = new DataView(result.buffer);
  view.setUint32(0, data.length);
  result.set(new TextEncoder().encode(type), 4);
  result.set(data, 8);
  view.setUint32(8 + data.length, crc32(result.subarray(4, 8 + data.length)));
  return result;
}

/** @param {Uint8Array[]} parts */
function concat(parts) {
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}
