import sharp from "sharp";
import limiter, { QueueFullError } from "../sharp/limiter";

export const FORMATS = ["avif", "webp"];

// The accepted image formats with the bytes their files start with ("." is any byte). Checking
// them first keeps everything else away from sharp: even reading the metadata of an SVG would
// run the SVG parser, and rendering one can be costly.
// "heif" is AVIF, as the prebuilt sharp binaries don't decode HEIC.
/** @type {Record<string, RegExp>} */
const SIGNATURES = {
  jpeg: /^\xff\xd8\xff/,
  png: /^\x89PNG\r\n.\n/s,
  webp: /^RIFF.{4}WEBP/s,
  gif: /^GIF8[79]a/,
  tiff: /^(II[*+]\0|MM\0[*+])/,
  heif: /^.{4}ftyp/s,
};

export const SIZES = [160, 320, 640];

// How sharp picks the part to keep when cropping to a square.
export const STRATEGIES = ["entropy", "attention", "centre", "north", "south", "east", "west"];

export const ROTATIONS = [0, 30, 45, 60, 75, 90, 180];

export const MAX_UPLOAD_MB = 8;

// A small file can still decode to a huge image (a "decompression bomb"),
// so limit the pixels (sharp's default is 268 megapixels) and the parallel work.
const MAX_INPUT_PIXELS = 25_000_000;

// Waiting uploads keep their file in memory (up to MAX_UPLOAD_MB each), so limit the line too.
const limit = limiter(2, 8);

/**
 * Detects the image format from the content of a file, as its name could be anything.
 * Returns undefined if the format isn't accepted.
 *
 * @param {Buffer} buffer
 */
export function detectFormat(buffer) {
  const start = buffer.toString("latin1", 0, 12);
  return Object.keys(SIGNATURES).find((format) => SIGNATURES[format].test(start));
}

/** An error with a message meant for the visitor and the HTTP status to answer with. */
export class ConvertError extends Error {
  /**
   * @param {number} status
   * @param {string} message
   */
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/**
 * Validates the form fields and converts the uploaded image.
 * Throws a ConvertError for invalid input or when the server is busy.
 *
 * @param {FormData} form
 */
export async function convert(form) {
  const upload = form.get("upload");
  const format = String(form.get("format"));
  const size = Number(form.get("size"));
  const rotate = Number(form.get("rotate"));
  const strategy = String(form.get("strategy"));

  // Only accept the values the form offers.
  if (
    !(upload instanceof File) ||
    upload.size === 0 ||
    !FORMATS.includes(format) ||
    !SIZES.includes(size) ||
    !ROTATIONS.includes(rotate) ||
    !STRATEGIES.includes(strategy)
  ) {
    throw new ConvertError(
      400,
      "Please choose an image, a format, a size, a strategy and a rotation.",
    );
  }

  const buffer = Buffer.from(await upload.arrayBuffer());
  const detected = detectFormat(buffer);
  try {
    if (!detected) {
      throw new Error("Unsupported format");
    }
    return await limit(async () => {
      const input = sharp(buffer, { limitInputPixels: MAX_INPUT_PIXELS });
      // Sharp detects the format on its own, so make sure it agrees.
      const original = await input.metadata();
      if (original.format !== detected) {
        throw new Error(`Unsupported format: ${original.format}`);
      }
      const { data, info } = await input
        .resize({ width: size, height: size, position: strategy })
        .rotate(rotate)
        .toFormat(/** @type {"avif" | "webp"} */ (format), { quality: 70 })
        .toBuffer({ resolveWithObject: true });
      return {
        original: {
          format: original.format,
          bytes: upload.size,
          width: original.width,
          height: original.height,
        },
        result: {
          format,
          bytes: data.length,
          width: info.width,
          height: info.height,
        },
        rotated: rotate % 90 !== 0,
        dataUri: `data:image/${format};base64,${data.toString("base64")}`,
      };
    });
  } catch (error) {
    if (error instanceof QueueFullError) {
      throw new ConvertError(
        503,
        "Too many images are being converted right now. Please try again in a moment.",
      );
    }
    // Sharp throws for files that are broken, unsupported or have too many pixels.
    throw new ConvertError(
      400,
      "The file couldn't be read as a supported image or is larger than 25 megapixels.",
    );
  }
}
