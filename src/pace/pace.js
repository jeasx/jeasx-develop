export const DEFAULT_PACE = { minutes: "7", seconds: "30" };

export const DISTANCES = [
  { label: "1 km", distance: 1 },
  { label: "5 km", distance: 5 },
  { label: "10 km", distance: 10 },
  { label: "Half-marathon", distance: 21.0975, detail: "21.0975 km" },
  { label: "Marathon", distance: 42.195, detail: "42.195 km" },
  { label: "50 km", distance: 50 },
];

/**
 * @typedef {{ label: string, distance: number, detail?: string, seconds: number }} DistanceTime
 * @typedef {{ valid: true, paceInSeconds: number, speed: number, times: DistanceTime[] } | { valid: false, error: string }} PaceResult
 */

/**
 * Calculates speed and finish times from a pace per kilometer.
 *
 * @param {string | number} minutes
 * @param {string | number} seconds
 * @returns {PaceResult}
 */
export function calculatePace(minutes, seconds) {
  const rawMinutes = String(minutes ?? "").trim();
  const rawSeconds = String(seconds ?? "").trim();
  if (!rawMinutes || !rawSeconds) {
    return { valid: false, error: "Enter both minutes and seconds." };
  }

  const minutesValue = Number(rawMinutes);
  const secondsValue = Number(rawSeconds);
  if (!Number.isInteger(minutesValue) || minutesValue < 0) {
    return { valid: false, error: "Minutes must be a non-negative whole number." };
  }
  if (!Number.isInteger(secondsValue) || secondsValue < 0 || secondsValue > 59) {
    return { valid: false, error: "Seconds must be a whole number between 0 and 59." };
  }

  const paceInSeconds = minutesValue * 60 + secondsValue;
  if (!Number.isSafeInteger(paceInSeconds)) {
    return { valid: false, error: "Enter a smaller pace." };
  }
  if (paceInSeconds === 0) {
    return { valid: false, error: "Pace must be greater than zero." };
  }

  return {
    valid: true,
    paceInSeconds,
    speed: 3600 / paceInSeconds,
    times: DISTANCES.map(({ label, distance, detail }) => ({
      label,
      distance,
      detail,
      seconds: paceInSeconds * distance,
    })),
  };
}

/** @param {number} value */
export function formatDuration(value) {
  const rounded = Math.round(value);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const seconds = rounded % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${minutes}:${ss}`;
}

/** @param {number} speed */
export function formatSpeed(speed) {
  return String(Number(speed.toFixed(2)));
}
