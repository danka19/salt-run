import assert from "node:assert/strict";
import test from "node:test";
import { drivingCue } from "../public/guidance.js";
import { SAND, WASHBOARD, RAMPS, GAP } from "../public/track.js";

const run = (x, values = {}) => ({ x, speed: 70, surface: "salt", ...values });

test("washboard cue starts before the sign, uses the strict speed threshold and ends at the boundary", () => {
  assert.equal(drivingCue(run(WASHBOARD.cueStart - 1)), "");
  assert.equal(drivingCue(run(WASHBOARD.cueStart)), "Гребёнка · короткие нажатия");
  assert.equal(drivingCue(run(WASHBOARD.cueStart, { speed: 71 })), "Гребёнка · отпусти газ");
  assert.equal(drivingCue(run(WASHBOARD.end)), "");
});

test("ramp cues use half-open bounds and ordinary impacts show no cue", () => {
  const ramp = RAMPS[0];
  assert.equal(drivingCue(run(ramp.cueStart - 1)), "");
  assert.equal(drivingCue(run(ramp.cueStart)), "Трамплин · короткие нажатия");
  assert.equal(drivingCue(run(ramp.cueStart, { speed: 71 })), "Трамплин · отпусти газ");
  assert.equal(drivingCue(run(ramp.x + 20, { impactSpeed: 130 })), "");
  assert.equal(drivingCue(run(ramp.x)), "");
});

test("sand approach and stored contact surface describe different cues", () => {
  assert.equal(drivingCue(null), "");
  assert.equal(drivingCue(run(SAND.cueStart - 1)), "");
  assert.equal(drivingCue(run(SAND.cueStart)), "Песок впереди · набери ход");
  assert.equal(drivingCue(run(SAND.start)), "");
  assert.equal(drivingCue(run(SAND.end - 1, { surface: "sand", speed: 54 })), "Песок · пикап теряет тягу");
  assert.equal(drivingCue(run(SAND.end - 1, { surface: "sand", speed: 55 })), "Песок · держи газ");
  assert.equal(drivingCue(run(SAND.end, { surface: "sand" })), "");
});

test("washout cue asks for speed before the lip and clears at launch", () => {
  assert.equal(drivingCue(run(GAP.cueStart - 1)), "");
  assert.equal(drivingCue(run(GAP.cueStart)), "Промоина впереди · разгонись и держи газ");
  assert.equal(drivingCue(run(GAP.start)), "");
});
