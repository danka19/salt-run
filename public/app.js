import { COPY, STATIC_COPY, formatPercent, formatReward, formatRewardDetails } from "./copy.js";
import { garageView } from "./garage.js";
import { Game, STEP, STANDARD_CAPACITY } from "./game.js";
import { FINISH } from "./track.js";
import { MAX_FRAME_SECONDS } from "./tuning.js";
import { drivingCue } from "./guidance.js";
import { draw, fitCanvas, LANDING_EFFECT, landingSquash } from "./render.js";

const game = new Game();
const byId = id => document.getElementById(id);
const canvas = byId("scene");
const gas = byId("gas");
const overlay = byId("overlay");
const restart = byId("restart");
const headline = byId("headline");
const description = byId("description");
const action = byId("action");
const purchase = byId("purchase");
const fuel = byId("fuel");
const skip = byId("skip");
const rewardAmount = byId("reward-amount");
fuel.max = STANDARD_CAPACITY;
fuel.value = STANDARD_CAPACITY;
const cue = byId("cue");
const orientation = matchMedia("(orientation: portrait) and (max-width: 720px)");
const ctx = canvas.getContext("2d");
let frame = fitCanvas(canvas, ctx);
let keyboardGas = false;
let touchPointer = null;
let accumulator = 0;
let last = null;
let shownPhase;
let impactAt = null;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

function clearInput() {
  keyboardGas = false;
  const activePointer = touchPointer;
  touchPointer = null;
  if (activePointer !== null && gas.hasPointerCapture(activePointer)) gas.releasePointerCapture(activePointer);
  gas.classList.remove("held");
}

function updateScreen(focus = false) {
  const phase = game.phase;
  shownPhase = phase;
  overlay.hidden = phase === "racing";
  overlay.inert = phase === "racing" || orientation.matches;
  gas.disabled = phase !== "racing" || orientation.matches;
  restart.hidden = phase !== "racing" || orientation.matches;
  rewardAmount.hidden = phase !== "reward";
  skip.hidden = phase !== "reward";
  purchase.hidden = true;
  purchase.disabled = true;
  byId("balance").textContent = game.balance;
  byId("tank-name").textContent = game.upgraded ? COPY.upgradedTank : COPY.basicTank;
  if (phase === "ready") {
    headline.textContent = COPY.readyTitle;
    description.textContent = COPY.readyDescription;
    action.textContent = COPY.start;
  } else if (phase === "reward") {
    const result = game.result;
    headline.textContent = COPY[result.reason];
    rewardAmount.textContent = formatReward(game.pendingReward);
    const carried = game.pendingReward - result.reward;
    const progress = Math.floor(result.distance * 100 / FINISH);
    description.textContent = formatRewardDetails(progress, result.reward, carried);
    action.textContent = COPY.claim;
  } else if (phase === "garage") {
    const garage = garageView(game);
    headline.textContent = garage.title;
    description.textContent = garage.description;
    action.textContent = garage.action;
    purchase.textContent = garage.purchaseLabel;
    purchase.hidden = !garage.showPurchase;
    purchase.disabled = !garage.canPurchase;
  } else if (phase === "paused") {
    headline.textContent = COPY.pauseTitle;
    description.textContent = COPY.pauseDescription;
    action.textContent = COPY.resume;
  }
  if (focus && !overlay.hidden && !overlay.inert) headline.focus({ preventScroll: true });
}

function resetControls() {
  impactAt = null;
  clearInput();
  accumulator = 0;
  last = null;
}

function interrupt() {
  resetControls();
  game.pause();
  updateScreen();
}

action.addEventListener("click", event => {
  if (event.detail > 1 || orientation.matches || document.hidden) return;
  if (game.phase === "reward") game.resolveReward(true);
  else if (game.phase === "paused") game.resume();
  else if (!game.start()) return;
  resetControls();
  updateScreen();
  document.activeElement?.blur();
});
restart.addEventListener("click", () => {
  if (orientation.matches || document.hidden || !game.restart()) return;
  resetControls();
  updateScreen();
  document.activeElement?.blur();
});
skip.addEventListener("click", () => {
  if (game.resolveReward(false)) updateScreen(true);
});
purchase.addEventListener("click", () => {
  if (game.purchase()) {
    updateScreen();
    action.focus();
  }
});
document.addEventListener("keydown", event => {
  if (event.code !== "Space") return;
  if (game.phase !== "racing") {
    const menuHasOneAction = !overlay.inert && !orientation.matches && !action.disabled
      && [action, skip, purchase].filter(button => !button.hidden).length === 1;
    if (menuHasOneAction) {
      event.preventDefault();
      if (!event.repeat) action.click();
    }
    return;
  }
  event.preventDefault();
  if (!event.repeat) keyboardGas = true;
});
document.addEventListener("keyup", event => {
  if (event.code === "Space") keyboardGas = false;
});
gas.addEventListener("pointerdown", event => {
  if (gas.disabled || touchPointer !== null || event.button !== 0) return;
  event.preventDefault();
  touchPointer = event.pointerId;
  gas.setPointerCapture(event.pointerId);
});
for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
  gas.addEventListener(name, event => {
    if (event.pointerId === touchPointer) touchPointer = null;
  });
}
window.addEventListener("blur", interrupt);
window.addEventListener("pagehide", interrupt);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) interrupt();
});
orientation.addEventListener("change", interrupt);
new ResizeObserver(() => { frame = fitCanvas(canvas, ctx); }).observe(canvas);

function tick(time) {
  const delta = last === null ? 0 : Math.min(MAX_FRAME_SECONDS, Math.max(0, (time - last) / 1000));
  last = time;
  const held = keyboardGas || touchPointer !== null;
  if (game.phase === "racing") {
    accumulator += delta;
    while (accumulator >= STEP && game.phase === "racing") {
      const wasAirborne = !game.run.grounded;
      game.step(held);
      const landed = wasAirborne && game.run.grounded;
      const rollover = game.result?.reason === "rollover";
      if (!reduceMotion.matches && (rollover || (landed && game.run.impactSpeed > LANDING_EFFECT.minimumImpactSpeed))) {
        impactAt = time;
        if (rollover) overlay.animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: LANDING_EFFECT.duration });
      }
      accumulator -= STEP;
    }
  }
  if (shownPhase !== game.phase) {
    clearInput();
    updateScreen(true);
  }
  const r = game.run;
  if (r) {
    fuel.max = r.capacity;
    fuel.value = r.fuel;
    byId("distance").textContent = formatPercent(Math.max(0, Math.floor(r.x * 100 / FINISH)));
  }
  const text = game.phase === "racing" ? drivingCue(r) : "";
  if (cue.textContent !== text) cue.textContent = text;
  cue.hidden = !text;
  gas.classList.toggle("held", game.phase === "racing" && (keyboardGas || touchPointer !== null));
  const squash = reduceMotion.matches || impactAt === null ? 0 : landingSquash(time - impactAt);
  draw(ctx, frame, r, time, held, squash);
  requestAnimationFrame(tick);
}

for (const element of document.querySelectorAll("[data-copy]")) {
  element.textContent = STATIC_COPY[element.dataset.copy];
}
for (const element of document.querySelectorAll("[data-copy-label]")) {
  element.setAttribute("aria-label", STATIC_COPY[element.dataset.copyLabel]);
}
byId("distance").textContent = formatPercent(0);
updateScreen();
requestAnimationFrame(tick);
