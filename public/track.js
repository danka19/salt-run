import { AXLE_HALF_SPACING } from "./tuning.js";

export const FINISH = 2830;

export const SAND = Object.freeze({ start: 560, end: 855, signX: 473, cueStart: 445 });
export const WASHBOARD = Object.freeze({ start: 1130, end: 1302, signX: 941, cueStart: 907 });
export const RIDGES = Object.freeze([1151, 1180, 1215, 1253, 1290]);
export const RAMPS = Object.freeze([{ x: 1630, signX: 1435, cueStart: 1435 }, { x: 2320, signX: 2125, cueStart: 2125 }]);
export const GAP = Object.freeze({ start: 2650, end: 2716, nearRim: 142, farRim: 99, depth: 80, slope: 10, signX: 2475, cueStart: 2440 });
const profile = [
  [-250, 45], [0, 45], [150, 52], [360, 162], [435, 146],
  [565, 8], [680, 13], [855, 106], [968, 125], [1115, 105],
  [1320, 102], [1440, 53], [1520, 54], [1590, 106], [1630, 135],
  [1705, 125], [1790, 29], [1880, 34], [2000, 138], [2100, 171],
  [2200, 83], [2288, 119], [2320, 148], [2400, 101], [2475, 27],
  [2550, 38], [2578, 52, 1.12], [GAP.start, GAP.nearRim, 1.18], [GAP.end, GAP.farRim], [GAP.end + 28, GAP.farRim + 2], [2830, 135], [2930, 162], [3210, 124],
];

export function profileHeightAt(x) {
  let elevation = profile[0][1];
  for (let i = 1; i < profile.length; i++) {
    const [right, high, rightSlope = 0] = profile[i];
    const [left, low, leftSlope = 0] = profile[i - 1];
    elevation = high;
    if (x <= right) {
      const t = Math.max(0, (x - left) / (right - left));
            const t2 = t * t;
      const t3 = t2 * t;
      elevation = low + (high - low) * t2 * (3 - 2 * t)
        + (right - left) * (leftSlope * (t3 - 2 * t2 + t) + rightSlope * (t3 - t2));
      break;
    }
  }
  return elevation;
}

export function heightAt(x) {
  if (x > GAP.start && x < GAP.end) {
    const floor = Math.min(GAP.nearRim, GAP.farRim) - GAP.depth;
    const near = Math.max(0, 1 - (x - GAP.start) / GAP.slope);
    const far = Math.max(0, 1 - (GAP.end - x) / GAP.slope);
    return floor + (GAP.nearRim - floor) * near + (GAP.farRim - floor) * far;
  }
  let elevation = profileHeightAt(x);
  for (const ridge of RIDGES) {
    const distance = Math.abs(x - ridge);
    if (distance < 24) elevation += 6 * (1 + Math.cos(Math.PI * distance / 24));
  }
  return elevation;
}

export function axleHeight(x) {
  return (heightAt(x - AXLE_HALF_SPACING) + heightAt(x + AXLE_HALF_SPACING)) / 2;
}

export function pitchAt(x) {
  return Math.atan2(heightAt(x + AXLE_HALF_SPACING) - heightAt(x - AXLE_HALF_SPACING), 2 * AXLE_HALF_SPACING);
}

export function surfaceAt(x) {
  if (x >= SAND.start && x < SAND.end) return "sand";
  if (x >= WASHBOARD.start && x < WASHBOARD.end) return "washboard";
  return "salt";
}
