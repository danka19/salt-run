import assert from "node:assert/strict";
import test from "node:test";
import { advanceBody } from "../public/vehicle.js";
import { BODY } from "../public/tuning.js";

const flat = () => 0;
function body(overrides = {}) {
  return { x: 0, y: 0, pitch: 0, speed: 0, vertical: 0, spin: 0, grounded: true, impactSpeed: 0, ...overrides };
}

test("inverted flight survives until descending roof contact", () => {
  const pickup = body({ y: BODY.roofHeight + 38, pitch: Math.PI, vertical: -25, grounded: false });
  let collision;
  for (let i = 0; i < 80 && !collision; i++) {
    collision = advanceBody(pickup, 0, flat);
    if (!collision) assert.ok(pickup.y > BODY.roofHeight);
  }
  assert.equal(collision, "rollover");
  assert.ok(pickup.y <= BODY.roofHeight);
});

test("an inverted body already moving up does not trigger a roof impact", () => {
  const pickup = body({ y: BODY.roofHeight - 1, pitch: Math.PI, vertical: 36, grounded: false });
  assert.equal(advanceBody(pickup, 0, flat), null);
  assert.ok(pickup.vertical > 0);
  assert.equal(pickup.grounded, false);
});

test("the same launch emerges when a terrain profile is relocated", () => {
  const slope = x => x < 0 ? 0 : x < 130 ? x * 0.6 : 42;
  function run(offset) {
    const pickup = body({ x: offset - 50, speed: 138 });
    const frames = [];
    for (let i = 0; i < 100; i++) {
      const outcome = advanceBody(pickup, 350, x => slope(x - offset), () => "salt");
      frames.push({ outcome, x: Math.round((pickup.x - offset) * 1e6), y: Math.round(pickup.y * 1e6),
        vertical: Math.round(pickup.vertical * 1e6), grounded: pickup.grounded });
      if (outcome) break;
    }
    return frames;
  }
  const original = run(0);
  assert.deepEqual(run(1170), original);
  assert.ok(original.some(frame => !frame.grounded && frame.vertical > 30000000));
});

test("a steep bank blocks a low flight without ending the run", () => {
  const bank = x => Math.min(70, Math.max(0, (x - 40) * 6));
  const low = body({ y: 16, speed: 150, grounded: false });
  const high = body({ y: 115, speed: 150, grounded: false });
  for (let i = 0; i < 25; i++) {
    assert.equal(advanceBody(low, 0, bank), null);
    assert.equal(advanceBody(high, 0, bank), null);
  }
  assert.ok(low.x < 40);
  assert.ok(high.x > 55);
});

test("rear wheel hits the steep face while the upright pickup remains in play", () => {
  const bank = x => Math.min(55, Math.max(0, x * 5));
  const pickup = body({ x: 26, y: 44, pitch: 0.35, speed: 55, vertical: -18, grounded: false });
  assert.equal(advanceBody(pickup, 0, bank), null);
  assert.ok(pickup.impactSpeed > 30);
  assert.ok(Math.cos(pickup.pitch) > 0);
  assert.ok(pickup.speed < 55);
});