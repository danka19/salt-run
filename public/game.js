import { FINISH, axleHeight, pitchAt, surfaceAt } from "./track.js";
import { STEP, ECONOMY, DRIVE, SURFACES, BODY } from "./tuning.js";
import { advanceBody } from "./vehicle.js";

export { STEP };
export const TANK_COST = ECONOMY.tankPrice;
export const STANDARD_CAPACITY = ECONOMY.basicCapacity;

export class Game {
  phase = "ready";
  balance = 0;
  pendingReward = 0;
  upgraded = false;
  run = null;
  result = null;

  start() {
    if (this.phase !== "ready" && this.phase !== "garage") return false;
    this.beginRun();
    return true;
  }

  restart() {
    if (this.phase !== "racing" && this.phase !== "paused") return false;
    this.beginRun();
    return true;
  }

  beginRun() {
    const capacity = this.upgraded ? ECONOMY.upgradedCapacity : STANDARD_CAPACITY;
    this.run = {
      x: 0, speed: 0, fuel: capacity, capacity, pitch: pitchAt(0),
      y: axleHeight(0), vertical: 0, spin: 0, grounded: true, impactSpeed: 0, surface: surfaceAt(0),
    };
    this.result = null;
    this.phase = "racing";
  }

  pause() {
    if (this.phase === "racing") this.phase = "paused";
  }

  resume() {
    if (this.phase === "paused") this.phase = "racing";
  }

  resolveReward(collect) {
    if (this.phase !== "reward") return false;
    if (collect) {
      this.balance += this.pendingReward;
      this.pendingReward = 0;
    }
    this.phase = "garage";
    return true;
  }

  canPurchase() {
    return this.phase === "garage" && !this.upgraded && this.balance >= TANK_COST;
  }

  purchase() {
    if (!this.canPurchase()) return false;
    this.balance -= TANK_COST;
    this.upgraded = true;
    return true;
  }

  finish(reason) {
    if (this.phase !== "racing") return;
    const r = this.run;
    const reward = reason === "finish" ? ECONOMY.finishReward : 0;
    this.result = Object.freeze({ reason, distance: Math.max(0, Math.floor(r.x)), reward });
    this.pendingReward += reward;
    this.phase = reward > 0 ? "reward" : "garage";
  }

  step(gasHeld) {
    if (this.phase !== "racing") return;
    const r = this.run;
    r.surface = r.grounded ? surfaceAt(r.x) : "air";
    const material = SURFACES[r.surface] ?? SURFACES.salt;
    const speed = Math.abs(r.speed);
    const direction = Math.sign(r.speed);
    const slip = material.lowSpeedSlip * Math.max(0, 1 - speed / material.speedForFullTraction);
    const resistance = speed * (DRIVE.rollingDrag + material.speedDrag) + material.drag;
    const brakeFade = Math.min(1, speed / DRIVE.coastBrakeFullSpeed);
    const coastBrake = Math.min(speed / STEP, DRIVE.coastingDeceleration * brakeFade + resistance);
    const acceleration = r.grounded
      ? (gasHeld ? DRIVE.acceleration - slip - direction * resistance : -direction * coastBrake)
      : -r.speed * BODY.airDrag;
    const collision = advanceBody(r, acceleration);
    r.fuel = Math.max(0, r.fuel - (gasHeld ? material.fuelRate : DRIVE.coastFuelRate) * STEP);

    if (collision) {
      r.speed = 0;
      this.finish(collision);
    } else if (r.x >= FINISH || r.fuel <= 0) {
      r.x = Math.min(r.x, FINISH);
      this.finish(r.x >= FINISH ? "finish" : "fuel");
    }
  }
}