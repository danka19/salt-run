import assert from "node:assert/strict";
import test from "node:test";
import { LANDING_EFFECT, landingSquash, cameraElevationAt } from "../public/render.js";
import { GAP, RAMPS, heightAt } from "../public/track.js";

test("visual landing compression eases in and recovers to the original silhouette", () => {
  const { compressionTime, duration } = LANDING_EFFECT;
  assert.equal(landingSquash(-10), 0);
  assert.equal(landingSquash(0), 0);
  assert.ok(landingSquash(compressionTime / 2) > 0);
  assert.equal(landingSquash(compressionTime), 1);
  assert.ok(landingSquash(duration - 20) < landingSquash(compressionTime + 20));
  assert.equal(landingSquash(duration), 0);
});

test("the camera follows the banks while collision terrain retains the full washout", () => {
  const middle = (GAP.start + GAP.end) / 2;
  assert.equal(heightAt(middle), Math.min(GAP.nearRim, GAP.farRim) - GAP.depth);
  assert.ok(cameraElevationAt(middle) >= GAP.farRim);
  assert.ok(Math.abs(cameraElevationAt(GAP.start + 3) - cameraElevationAt(GAP.start)) < 2);
  assert.ok(Math.abs(cameraElevationAt(GAP.end) - cameraElevationAt(GAP.end - 3)) < 2);
});

test("camera terrain changes smoothly across ordinary ramp lips too", () => {
  for (const { x } of RAMPS) {
    assert.ok(Math.abs(cameraElevationAt(x + 3) - cameraElevationAt(x)) < 2);
  }
});
