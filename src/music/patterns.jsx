import { Note, Rest } from "./jsx";

// Building blocks for songs. They are normal components, which return notes.

/** Notes of the same length, written as text. */
export function Notes({ beats, children }) {
  return children.split(" ").map((pitch) => <Note pitch={pitch} beats={beats} />);
}

/**
 * Notes with their lengths in beats, e.g. "A4*1.5 - C#5*2". Without a length, it's half a beat,
 * and a dash is a rest.
 */
export function Tune({ children }) {
  return children
    .trim()
    .split(/\s+/)
    .map((text) => {
      const [pitch, beats = 0.5] = text.split("*");
      return pitch === "-" ? (
        <Rest beats={Number(beats)} />
      ) : (
        <Note pitch={pitch} beats={Number(beats)} />
      );
    });
}

export function Repeat({ times, children }) {
  return Array.from({ length: times }, () => children);
}
