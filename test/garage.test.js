import assert from "node:assert/strict";
import test from "node:test";
import { Game } from "../public/game.js";
import { garageView } from "../public/garage.js";
import { COPY } from "../public/copy.js";

test("failed garage shows the cause and retry without enabling the tank", () => {
  for (const reason of ["rollover", "fuel"]) {
    const game = new Game();
    game.start();
    game.finish(reason);
    const view = garageView(game);
    assert.equal(view.title, COPY[reason]);
    assert.equal(view.description, `${COPY.failed} ${COPY.tankOffer}`);
    assert.equal(view.action, COPY.retry);
    assert.equal(view.showPurchase, true);
    assert.equal(view.canPurchase, false);
  }
});

test("garage copy and purchase follow deferred, claimed and installed states", () => {
  const game = new Game();
  game.start();
  game.finish("finish");
  game.resolveReward(false);
  assert.equal(garageView(game).description, `${COPY.tankOffer} ${COPY.deferred}`);
  assert.equal(garageView(game).canPurchase, false);
  game.start();
  game.finish("finish");
  game.resolveReward(true);
  assert.equal(garageView(game).title, COPY.garageTitle);
  assert.equal(garageView(game).canPurchase, true);
  game.purchase();
  assert.equal(garageView(game).description, COPY.tankInstalled);
  assert.equal(garageView(game).showPurchase, false);
});
