import { AXLE_HALF_SPACING } from "./tuning.js";
import { FINISH, SAND, WASHBOARD, RIDGES, RAMPS, GAP, heightAt, profileHeightAt, axleHeight } from "./track.js";

export const LANDING_EFFECT = Object.freeze({
  minimumImpactSpeed: 155,
  compressionTime: 50,
  duration: 350,
  horizontalStretch: 0.20,
  verticalCompression: 0.36,
});

export function landingSquash(elapsed) {
  if (elapsed <= 0 || elapsed >= LANDING_EFFECT.duration) return 0;
  if (elapsed <= LANDING_EFFECT.compressionTime) return elapsed / LANDING_EFFECT.compressionTime;
  const recovery = (LANDING_EFFECT.duration - elapsed)
    / (LANDING_EFFECT.duration - LANDING_EFFECT.compressionTime);
  return recovery * recovery;
}

export function fitCanvas(canvas, ctx) {
  const { width, height } = canvas.getBoundingClientRect();
  const ratio = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { width, height };
}

function polygon(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
}

function line(ctx, x, y, toX, toY, color, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(toX, toY);
  ctx.stroke();
}

function background(ctx, width, height, camera) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#628e89");
  sky.addColorStop(0.6, "#abc5ad");
  sky.addColorStop(1, "#eacba2");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  ctx.beginPath();
  ctx.fillStyle = "#ffe2a9";
  ctx.arc(width * 0.78, height * 0.23, Math.min(height * 0.11, 65), 0, Math.PI * 2);
  ctx.fill();
  for (let layer = 0; layer < 2; layer++) {
    const ridge = [[-30, height], [width + 30, height]];
    for (let x = width + 30; x >= -55; x -= 22) {
      const along = x + camera * (layer === 0 ? 0.18 : 0.34);
      const y = height * (0.57 + layer * 0.12)
        + Math.sin(along / 103) * height * .043
        + Math.sin(along / 49 + layer) * height * .026
        + Math.cos(along / 230 + layer * 2) * height * .039;
      ridge.push([x, y]);
    }
    polygon(ctx, ridge, layer === 0 ? "#788f7d" : "#aca188");
  }
}

function ground(ctx, camera, span, bottom) {
  const left = Math.floor(camera / 4) * 4;
  const points = [];
  for (let x = left; x <= camera + span + 6; x += 4) points.push([x, -heightAt(x)]);
  polygon(ctx, [...points, [points.at(-1)[0], bottom], [left, bottom]], "#e6c699");
  for (const [zone, color] of [[SAND, "#cc9760"], [WASHBOARD, "#ad805f"]]) {
    const a = Math.max(left, zone.start);
    const b = Math.min(camera + span + 6, zone.end);
    if (a >= b) continue;
    const strip = [];
    for (let x = a; x <= b; x += 3) strip.push([x, -heightAt(x)]);
    polygon(ctx, [...strip, [b, -heightAt(b) + 16], ...strip.reverse().map(([x, y]) => [x, y + 20])], color);
  }

  ctx.strokeStyle = "#504539";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.stroke();
  for (let x = Math.floor(left / 15) * 15; x < camera + span; x += 15) {
    const sample = 0.5 + 0.5 * Math.sin(x * 18.151);
    const y = -heightAt(x) + 9 + sample * 31;
    line(ctx, x, y, x + 3 + sample * 13, y + sample * 2, sample > .5 ? "#f4dcb5" : "#b99771");
    if (sample > .89) line(ctx, x, y + 55, x + 8, y + 56, "#cfaa80");
  }
  for (const x of RIDGES) {
    const y = -heightAt(x);
    line(ctx, x - 4, y + 7, x + 4, y + 7, "#684a3a", 2);
  }
}

function sign(ctx, x, kind) {
  const y = -heightAt(x);
  line(ctx, x, y, x, y - 37, "#51483a", 3);
  polygon(ctx, [[x - 16, y - 25], [x, y - 55], [x + 16, y - 25]], "#432c22");
  polygon(ctx, [[x - 12, y - 28], [x, y - 50], [x + 12, y - 28]], "#ffdc87");
  const ridge = kind === "rough" ? [1, -3, 1, -3, 1]
    : kind === "gap" ? [-2, -2, 4, -2, -2] : [1, 1, -3, -3, 1];
  for (let i = 1; i < ridge.length; i++) {
    line(ctx, x + (i - 3) * 4, y - 33 + ridge[i - 1], x + (i - 2) * 4, y - 33 + ridge[i], "#533d2e", 1.6);
  }
}

function relay(ctx, x, time) {
  const y = -heightAt(x);
  const steel = "#333f3a";
  const footOffset = 18;
  const leftFoot = x - footOffset;
  const rightFoot = x + footOffset;
  line(ctx, leftFoot, -heightAt(leftFoot), x, y - 112, steel, 3);
  line(ctx, rightFoot, -heightAt(rightFoot), x, y - 112, steel, 3);
  for (let h = 9; h < 97; h += 15) {
    const half = 17 * (1 - h / 112);
    line(ctx, x - half, y - h, x + half, y - h, steel, 2);
    line(ctx, x - half, y - h, x + half - 2, y - h - 15, steel, 2);
  }
  line(ctx, x, y - 112, x, y - 132, steel, 2);
  ctx.fillStyle = Math.sin(time / 350) > 0 ? "#ff7a50" : "#ad523c";
  ctx.fillRect(x - 3, y - 133, 6, 5);
  ctx.fillStyle = "#806249";
  ctx.fillRect(x + 22, y - 25, 29, 25);
  ctx.fillStyle = "#3d4940";
  ctx.fillRect(x + 19, y - 28, 36, 5);
}

function markers(ctx) {
  for (let x = 0; x <= FINISH; x += 112) {
    const y = -heightAt(x);
    line(ctx, x, y, x + 1, y - 12, "#594e3c", 3);
    line(ctx, x + 1, y - 8, x + 1, y - 12, "#e8e6ca", 3);
  }
  sign(ctx, SAND.signX, "sand");
  sign(ctx, WASHBOARD.signX, "rough");
  sign(ctx, GAP.signX, "gap");
  for (const ramp of RAMPS) sign(ctx, ramp.signX, "rough");
  const y = -heightAt(FINISH);
  line(ctx, FINISH, y, FINISH, y - 51, "#3f4739", 3);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      ctx.fillStyle = (row + col) % 2 ? "#4b5146" : "#fff5dc";
      ctx.fillRect(FINISH + 2 + col * 5, y - 51 + row * 5, 5, 5);
    }
  }
}

function buggy(ctx, run, time, held, squash) {
  const x = run?.x ?? 0;
  const groundY = -axleHeight(x);
  const y = run ? -run.y : groundY;
  const speed = run?.speed ?? 0;
  if (held && speed > 24 && (run?.grounded ?? true)) {
    for (let i = 0; i < 5; i++) {
      const age = (time / 320 + i * .19) % 1;
      ctx.fillStyle = `rgba(231,202,157,${0.26 * (1 - age)})`;
      ctx.beginPath();
      ctx.ellipse(x - 29 - age * 49, groundY - 6 - age * 20, 5 + age * (run?.surface === "sand" ? 20 : 10), 2 + age * 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = "#4c3b2d32";
  ctx.beginPath();
  ctx.ellipse(x, groundY + 2, 32, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  if (squash > 0) {
    // Squash in world axes around the road contact, including when upside down.
    ctx.translate(x, groundY);
    ctx.scale(1 + squash * LANDING_EFFECT.horizontalStretch, 1 - squash * LANDING_EFFECT.verticalCompression);
    ctx.translate(-x, -groundY);
  }
  ctx.translate(x, y);
  ctx.rotate(-(run?.pitch ?? 0));
  const frame = "#25312d";
  line(ctx, -22, -15, 23, -15, frame, 6);
  polygon(ctx, [[-33, -26], [-11, -26], [-11, -39], [9, -39], [17, -28], [30, -27], [33, -20], [29, -14], [-33, -14]], frame);
  polygon(ctx, [[-30, -23], [-8, -23], [-8, -36], [8, -36], [15, -25], [28, -24], [30, -19], [27, -17], [-30, -17]], "#e7803f");
  polygon(ctx, [[-5, -34], [6, -34], [12, -26], [-5, -26]], "#b2d1bd");
  line(ctx, -28, -23, -12, -23, "#ffb567", 2);
  line(ctx, 10, -24, 10, -18, "#9f4c2c", 1);
  line(ctx, 24, -23, 30, -22, "#ffe4a4", 2);
  line(ctx, -32, -20, -29, -20, "#f25c42", 2);
  for (const wheel of [-AXLE_HALF_SPACING, AXLE_HALF_SPACING]) {
    ctx.save();
    ctx.translate(wheel, -9);
    ctx.rotate(x / 9);
    ctx.beginPath();
    ctx.fillStyle = "#29302c";
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.fillStyle = "#968e79";
    ctx.arc(0, 0, 4.3, 0, Math.PI * 2);
    ctx.fill();
    line(ctx, -3, -2, 3, 2, "#4d5146", 1);
    ctx.restore();
  }
  ctx.restore();
}

const CAMERA_TERRAIN_SAMPLE = 48;

export function cameraElevationAt(x) {
  // Follow the surrounding bank height, leaving narrow dips and bumps in world space.
  return (profileHeightAt(x - CAMERA_TERRAIN_SAMPLE)
    + 2 * profileHeightAt(x)
    + profileHeightAt(x + CAMERA_TERRAIN_SAMPLE)) / 4;
}

export function draw(ctx, frame, run, time, held, squash = 0) {
  const { width, height } = frame;
  if (width < 1 || height < 1) return;
  const scale = Math.min(width / 790, height / 264, 1.5);
  const x = run?.x ?? 0;
  const camera = x - width * .25 / scale;
  const baseline = height * .54 + cameraElevationAt(x) * scale;
  background(ctx, width, height, camera);
  ctx.save();
  ctx.translate(-camera * scale, baseline);
  ctx.scale(scale, scale);
  ground(ctx, camera, width / scale, (height - baseline) / scale + 5);
  markers(ctx);
  relay(ctx, FINISH + 66, time);
  buggy(ctx, run, time, held, squash);
  ctx.restore();
}
