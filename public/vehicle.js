import { heightAt, surfaceAt } from "./track.js";
import { AXLE_HALF_SPACING, BODY, STEP, SURFACES } from "./tuning.js";

const wheels = [-AXLE_HALF_SPACING, AXLE_HALF_SPACING];
const roof = [-10, 11];

function contact(body, offsetX, offsetY, sample) {
  const cos = Math.cos(body.pitch);
  const sin = Math.sin(body.pitch);
  const x = cos * offsetX - sin * offsetY;
  const y = sin * offsetX + cos * offsetY;
  const worldX = body.x + x;
  const depth = sample(worldX) - body.y - y;
  if (depth < 0) return null;
  const slope = (sample(worldX + BODY.normalSample) - sample(worldX - BODY.normalSample))
    / (2 * BODY.normalSample);
  const norm = Math.hypot(slope, 1);
  const nx = -slope / norm;
  const ny = 1 / norm;
  const lever = x * ny - y * nx;
  const normalSpeed = body.speed * nx + body.vertical * ny + body.spin * lever;
  return { depth, slope, nx, ny, lever, normalSpeed, worldX };
}

export function advanceBody(body, acceleration, sample = heightAt, materialAt = surfaceAt) {
  body.speed = Math.max(-BODY.maxReverseSpeed, Math.min(BODY.maxSpeed, body.speed + acceleration * STEP));
  body.vertical -= BODY.gravity * STEP;
  body.x += body.speed * STEP;
  body.y += body.vertical * STEP;
  body.pitch += body.spin * STEP;
  body.spin *= BODY.airRotationalRetention;
  body.grounded = false;
  body.impactSpeed = 0;

  if (Math.cos(body.pitch) < BODY.invertedCosine && roof.some(x => {
    const hit = contact(body, x, BODY.roofHeight, sample);
    return hit && hit.normalSpeed < 0;
  })) return "rollover";

  for (let pass = 0; pass < BODY.contactPasses; pass++) {
    for (const x of wheels) {
      const hit = contact(body, x, 0, sample);
      if (!hit) continue;
      const wall = Math.abs(hit.slope) > BODY.maximumDrivableGrade;
      if (wall) {
        // Resolve a forward-facing bank sideways. Raising the whole chassis here
        // would let it climb even a near-vertical face.
        body.x -= Math.sign(hit.slope) * Math.min(BODY.maxWallCorrection, hit.depth / Math.abs(hit.slope));
      } else {
        body.grounded = true;
        body.y += hit.depth * BODY.contactCorrection;
      }
      if (hit.normalSpeed >= 0) continue;
      const material = SURFACES[materialAt(hit.worldX)] ?? SURFACES.salt;
      const restitution = !wall && -hit.normalSpeed > BODY.restitutionThreshold ? material.restitution : 0;
      const impulse = -(1 + restitution) * hit.normalSpeed / (1 + hit.lever ** 2 * BODY.inverseInertia);
      body.speed += impulse * hit.nx;
      body.vertical += impulse * hit.ny;
      body.spin += impulse * hit.lever * BODY.inverseInertia;
      body.impactSpeed = Math.max(body.impactSpeed, -hit.normalSpeed);
    }
  }
  if (body.grounded) body.spin *= BODY.groundRotationalRetention;
  return null;
}
