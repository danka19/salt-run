import assert from "node:assert/strict";
import test from "node:test";
import { Game, STEP, TANK_COST } from "../public/game.js";
import { FINISH, SAND, WASHBOARD, GAP, axleHeight, pitchAt } from "../public/track.js";

import { drivingCue } from "../public/guidance.js";
import { COPY } from "../public/copy.js";

function careful(run) {
  return !drivingCue(run).includes(COPY.releaseGas);
}

function drive(game, gas = () => true) {
  let held;
  for (let tick = 0; tick < 4000 && game.phase === "racing"; tick++) {
    if (tick % 4 === 0) held = gas(game.run);
    game.step(held);
    for (const value of [game.run.x, game.run.y, game.run.speed, game.run.pitch, game.run.fuel]) assert.ok(Number.isFinite(value));
  }
  assert.ok(game.result);
  return game.result;
}

test("full throttle from the start overturns on the washboard and earns nothing", () => {
  const game = new Game();
  assert.equal(game.start(), true);
  assert.equal(game.start(), false);
  const result = drive(game);
  assert.equal(result.reason, "rollover");
  assert.ok(result.distance >= WASHBOARD.start && result.distance < WASHBOARD.end + 20);
  assert.equal(result.reward, 0);
  game.finish("finish");
  assert.equal(game.pendingReward, 0);
  assert.equal(game.balance, 0);
  assert.equal(game.resolveReward(true), false);
  assert.equal(game.purchase(), false);
});

test("a controlled first finish on the basic tank funds one purchase and a larger full tank", () => {
  const game = new Game();
  game.start();
  const baseCapacity = game.run.capacity;
  const result = drive(game, careful);
  assert.equal(result.reason, "finish");
  assert.ok(result.reward >= TANK_COST);
  assert.equal(game.balance, 0);
  assert.equal(game.start(), false);
  game.finish("finish");
  assert.equal(game.pendingReward, result.reward);
  assert.equal(game.resolveReward(true), true);
  assert.equal(game.resolveReward(true), false);
  assert.equal(game.balance, result.reward);
  assert.equal(game.purchase(), true);
  assert.equal(game.purchase(), false);
  assert.equal(game.balance, result.reward - TANK_COST);
  game.start();
  assert.ok(game.run.capacity > baseCapacity);
  assert.equal(game.run.fuel, game.run.capacity);
  assert.equal(drive(game, careful).reason, "finish");
});

test("deferred reward survives a failed run and can be claimed after a later finish", () => {
  const game = new Game();
  game.start();
  const first = drive(game, careful).reward;
  assert.equal(game.resolveReward(false), true);
  assert.equal(game.resolveReward(false), false);
  assert.equal(game.balance, 0);
  game.start();
  assert.equal(drive(game).reward, 0);
  assert.equal(game.pendingReward, first);
  assert.equal(game.resolveReward(true), false);
  game.start();
  const second = drive(game, careful).reward;
  assert.equal(game.pendingReward, first + second);
  assert.equal(game.resolveReward(true), true);
  assert.equal(game.balance, first + second);
  assert.equal(game.pendingReward, 0);
});

test("pause preserves fuel and pose until a deliberate resume", () => {
  const game = new Game();
  game.start();
  for (let i = 0; i < 60; i++) game.step(true);
  game.pause();
  const snapshot = { ...game.run };
  for (let i = 0; i < 60; i++) game.step(true);
  assert.deepEqual(game.run, snapshot);
  assert.equal(game.start(), false);
  game.resume();
  game.step(false);
  assert.ok(game.run.speed < snapshot.speed);
});

test("fuel exhaustion pays nothing and same-step finish takes precedence", () => {
  const game = new Game();
  game.start();
  game.run.fuel = STEP / 2;
  game.step(true);
  assert.equal(game.result.reason, "fuel");
  assert.equal(game.result.reward, 0);
  game.start();
  const x = FINISH - 0.5;
  Object.assign(game.run, { x, y: axleHeight(x), pitch: pitchAt(x), speed: 100, fuel: STEP / 2 });
  game.step(true);
  assert.equal(game.result.reason, "finish");
});

test("holding throttle crosses sand faster after an entry with momentum", () => {
  function cross(speed) {
    const game = new Game();
    game.start();
    const x = SAND.start + 30;
    Object.assign(game.run, { x, y: axleHeight(x), pitch: pitchAt(x), speed });
    let ticks = 0;
    while (game.run.x < SAND.end && game.phase === "racing" && ticks < 600) {
      game.step(true);
      ticks++;
    }
    assert.ok(game.run.x >= SAND.end);
    return { ticks, used: game.run.capacity - game.run.fuel };
  }
  const slow = cross(35);
  const fast = cross(150);
  assert.ok(slow.ticks - fast.ticks > 24);
  assert.ok(slow.used - fast.used > 0.6);
});

test("the washout requires a sustained run-up: slowing first fails without credit", () => {
  const game = new Game();
  game.start();
  const result = drive(game, run => run.x >= GAP.cueStart ? run.speed < 70 : careful(run));
  assert.equal(result.reason, "fuel");
  assert.ok(result.distance >= GAP.cueStart);
  assert.ok(result.distance < GAP.end);
  assert.equal(game.pendingReward, 0);
});

test("manual restart abandons a stuck attempt without touching the wallet or deferred reward", () => {
  const game = new Game();
  game.start();
  const finished = drive(game, careful);
  assert.equal(finished.reason, "finish");
  game.resolveReward(false);
  game.start();
  Object.assign(game.run, { x: GAP.start + 20, speed: 0, fuel: 2 });
  const pending = game.pendingReward;
  assert.equal(game.restart(), true);
  assert.equal(game.phase, "racing");
  assert.equal(game.run.x, 0);
  assert.equal(game.run.speed, 0);
  assert.equal(game.run.fuel, game.run.capacity);
  assert.equal(game.result, null);
  assert.equal(game.balance, 0);
  assert.equal(game.pendingReward, pending);
});

test("controlled washboard entry crosses the section upright", () => {
  const game = new Game();
  game.start();
  let held = true;
  let elapsed = 0;
  while (game.phase === "racing" && game.run.x < WASHBOARD.end && elapsed < 1500) {
    if (elapsed % 5 === 0) held = careful(game.run);
    game.step(held);
    elapsed++;
  }
  assert.equal(game.phase, "racing");
  assert.ok(game.run.x >= WASHBOARD.end);
  assert.ok(Math.cos(game.run.pitch) > 0);
});

test("gravity rolls an unpowered pickup backward on an uphill slope but not on flat ground", () => {
  for (const [x, uphill] of [[280, true], [-100, false]]) {
    const game = new Game();
    game.start();
    Object.assign(game.run, { x, y: axleHeight(x), pitch: pitchAt(x) });
    for (let i = 0; i < 65; i++) game.step(false);
    if (uphill) {
      assert.ok(game.run.x < x - 8);
      assert.ok(game.run.speed < 0);
    } else {
      assert.ok(Math.abs(game.run.x - x) < 0.01);
      assert.ok(Math.abs(game.run.speed) < 0.01);
    }
  }
});