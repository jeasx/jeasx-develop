// Moves the notes to the piano while the song plays. The page also works without it.
import { toBeat, toSeconds } from "./tempo";

/** @type {HTMLElement} */
const player = document.querySelector(".mu-player");
const audio = player.querySelector("audio");
/** @type {HTMLButtonElement} */
const button = player.querySelector(".mu-play");
const roll = player.querySelector(".mu-roll");
const tempos = JSON.parse(player.dataset.tempos);
const beats = Number(player.dataset.beats);

/** @type {NodeListOf<HTMLElement>} */
const keys = player.querySelectorAll(".mu-keys [data-pitch]");
/** @type {NodeListOf<SVGElement>} */
const rects = player.querySelectorAll(".mu-notes [data-pitch]");
const notes = Array.from(rects, (element) => {
  const { pitch, track, start, end } = element.dataset;
  // A key goes up a moment early, so the same note can be seen twice in a row.
  return { element, pitch, track, start: Number(start), end: Number(end) - 0.1 };
});

let frame = 0;

function update() {
  const beat = Math.min(beats, toBeat(tempos, audio.currentTime));
  player.style.setProperty("--progress", String(beat / beats));

  const sounding = new Map();
  for (const { element, pitch, track, start, end } of notes) {
    const isOn = audio.currentTime > 0 && start <= beat && beat < end;
    element.classList.toggle("mu-on", isOn);
    if (isOn) {
      sounding.set(pitch, track);
    }
  }
  for (const key of keys) {
    const track = sounding.get(key.dataset.pitch);
    key.classList.toggle("mu-on", track !== undefined);
    // Only changes are written, as each one is work for the browser. The color of a key stays
    // while its light fades out.
    if (track !== undefined && track !== key.dataset.track) {
      key.dataset.track = track;
    }
  }

  player.classList.toggle("mu-playing", !audio.paused);
  button.setAttribute("aria-label", audio.paused ? "Play" : "Pause");
  // A jump also calls this function, so make sure that there is only one loop.
  cancelAnimationFrame(frame);
  if (!audio.paused) {
    frame = requestAnimationFrame(update);
  }
}

for (const event of ["play", "pause", "seeked"]) {
  audio.addEventListener(event, update);
}

button.hidden = false;
button.addEventListener("click", () => (audio.paused ? audio.play() : audio.pause()));

// Jumps to the clicked place. With the keyboard, the audio element does the same.
roll.addEventListener("click", (/** @type {MouseEvent} */ event) => {
  const { left, width } = roll.getBoundingClientRect();
  audio.currentTime = toSeconds(tempos, ((event.clientX - left) / width) * beats);
});
