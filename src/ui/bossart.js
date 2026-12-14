// The demons of the lairs and their broods. Same convention as sprites.js: the context is
// already at the ground point under the creature, and figures are drawn upward.

import { flame, glow, shadow } from "./sprites.js";

const TAU = Math.PI * 2;

const oval = (ctx, color, x, y, rx, ry = rx, rot = 0) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  ctx.fill();
};

const shape = (ctx, color, points) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
};

export function drawThuyQuai(ctx, m, t, dir, wind) {
  const hop = m.moving ? Math.abs(Math.sin(t * 9 + m.x)) * 4 : 0;
  shadow(ctx, 0, 0, 13);
  ctx.scale(dir, 1);
  ctx.translate(0, -hop);
  for (const x of [-7, 5]) shape(ctx, "#1d5a62", [[x, -8], [x + 5, -8], [x + 7, 0], [x - 3, 0]]);
  oval(ctx, "#2f8a8f", 0, -20, 11, 14);
  oval(ctx, "#bfe8d8", 2, -16, 6, 9);
  shape(ctx, "#1d5a62", [[-4, -34], [-12, -44], [-2, -40], [1, -48], [6, -34]]);
  oval(ctx, "#ffe27a", 4, -26, 3);
  oval(ctx, "#0b2226", 5, -26, 1.4);
  const reach = wind ? 9 : 3;
  shape(ctx, "#2f8a8f", [[5, -20], [14 + reach, -24], [12 + reach, -16], [5, -14]]);
}

// Ngư Tinh: a fish old enough to swallow boats, hung with their ropes and its own barbels.
export function drawNguTinh(ctx, m, t, dir, wind) {
  const b = m.boss ?? { phase: 1 };
  const swim = Math.sin(t * 2.4) * 5;
  const lift = -18 - (b.invuln > 0 ? 22 : 0) + swim * 0.4;
  shadow(ctx, 0, 0, 72, 25, 0.45);
  ctx.scale(dir, 1);
  // The water it drags with it.
  ctx.strokeStyle = "rgba(150,225,240,0.55)";
  ctx.lineWidth = 2;
  for (let k = 0; k < 3; k++) {
    const u = (t * 0.6 + k / 3) % 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 40 + u * 45, 14 + u * 16, 0, 0, TAU);
    ctx.stroke();
  }
  // Tail.
  const flick = Math.sin(t * 3) * 10;
  shape(ctx, "#1c5d70", [[-52, lift - 30], [-104, lift - 62 + flick], [-86, lift - 30], [-104, lift + 2 + flick], [-52, lift - 14]]);
  // Body and belly.
  oval(ctx, "#2a7d8c", -8, lift - 36, 56, 34, -0.06);
  oval(ctx, "#cfeede", 0, lift - 20, 40, 15, -0.04);
  // Scales.
  ctx.strokeStyle = "rgba(8,40,48,0.65)";
  ctx.lineWidth = 1.4;
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < 6; k++) {
      ctx.beginPath();
      ctx.arc(-44 + k * 13 + row * 6, lift - 54 + row * 11, 8, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
  }
  // Back spines, taller each phase.
  const tall = 10 + b.phase * 6;
  for (let k = 0; k < 6; k++) {
    const x = -46 + k * 15;
    const y = lift - 66 + Math.abs(k - 3) * 2.5;
    shape(ctx, b.phase >= 3 ? "#ff8a5a" : "#7fe0d0", [[x - 6, y + 4], [x - 4, y - tall - Math.sin(t * 4 + k) * 2], [x + 6, y + 4]]);
  }
  // Fins.
  shape(ctx, "#1c5d70", [[-6, lift - 18], [-30, lift + 8 + swim], [12, lift - 6]]);
  // Head: a jaw full of teeth, open while it winds up.
  const gape = wind ? 16 : 6;
  shape(ctx, "#2a7d8c", [[24, lift - 62], [70, lift - 44], [72, lift - 36], [30, lift - 30]]);
  shape(ctx, "#1c5d70", [[28, lift - 26], [68, lift - 34 + gape], [30, lift - 8]]);
  shape(ctx, "#06181c", [[30, lift - 30], [70, lift - 37], [66, lift - 34 + gape], [30, lift - 24]]);
  for (let k = 0; k < 5; k++) {
    const x = 36 + k * 7;
    shape(ctx, "#f2f6e8", [[x, lift - 31 - k], [x + 3, lift - 24 - k], [x + 6, lift - 32 - k]]);
  }
  oval(ctx, b.phase >= 3 ? "#ff6a4a" : "#ffe27a", 40, lift - 48, 8);
  oval(ctx, "#08191d", 43, lift - 48, 3.5);
  // Barbels.
  ctx.strokeStyle = "#e9c46a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(68, lift - 40); ctx.quadraticCurveTo(94, lift - 34 + swim, 82, lift - 8);
  ctx.moveTo(62, lift - 52); ctx.quadraticCurveTo(92, lift - 66 + swim, 100, lift - 40);
  ctx.stroke();
  if (wind) glow(ctx, 62, lift - 30, 30, "#7fe8ff", 0.8);
  if (b.phase >= 3) for (let k = 0; k < 3; k++) flame(ctx, -30 + k * 22, lift - 72, 6, t + k, ["#ffffff", "#9fe8ff", "#2f9fbf"]);
}
