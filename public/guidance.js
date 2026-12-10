import { COPY, formatApproach } from "./copy.js";
import { GAP, RAMPS, SAND, WASHBOARD } from "./track.js";

const CONTROLLED_APPROACH_SPEED = 70;
const LOW_SAND_TRACTION_SPEED = 55;

function approachCue(obstacle, speed) {
  return formatApproach(obstacle, speed > CONTROLLED_APPROACH_SPEED ? COPY.releaseGas : COPY.shortPresses);
}

export function drivingCue(run) {
  if (!run) return "";

  if (run.x >= GAP.cueStart && run.x < GAP.start) return COPY.gapAhead;
  if (RAMPS.some(ramp => run.x >= ramp.cueStart && run.x < ramp.x)) {
    return approachCue(COPY.ramp, run.speed);
  }
  if (run.x >= WASHBOARD.cueStart && run.x < WASHBOARD.end) {
    return approachCue(COPY.washboard, run.speed);
  }
  if (run.x >= SAND.start && run.x < SAND.end && run.surface === "sand") {
    return run.speed < LOW_SAND_TRACTION_SPEED ? COPY.sandSlip : COPY.sandHold;
  }
  if (run.x >= SAND.cueStart && run.x < SAND.start) return COPY.sandAhead;
  return "";
}
