// The ring an aura lays on the ground, drawn at its true reach. (sx, sy) is the hero's feet.
// Each aura has its own pattern so it reads without colour: a turning bronze drum, rising
// flames, or opening lotus petals. Pass t = 0 to hold it still.

import { auraById } from "../core/auras.js";
import { TH, TW } from "./iso.js";
import { flame } from "./sprites.js";

const TAU = Math.PI * 2;

export function drawAura(ctx, sx, sy, id, rank, radius, t) {
  const def = auraById(id);
  if (!def) return;
  const rx = radius * (TW / 2) * Math.SQRT2;
  const k = TH / TW; // the ground is seen at half height
  const at = (a, u) => [sx + Math.cos(a) * rx * u, sy + Math.sin(a) * rx * u * k];
  const ring = (u, width, alpha) => {
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx * u, rx * u * k, 0, 0, TAU);
    ctx.stroke();
  };
  const line = (a, b) => {
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.stroke();
  };
  const bright = Math.min(1, 0.55 + 0.11 * rank); // stronger ranks glow brighter
  ctx.save();
  ctx.strokeStyle = def.color;
  ctx.fillStyle = def.color;
  ctx.globalAlpha = 0.08 + 0.02 * rank;
  ctx.beginPath();
  ctx.ellipse(sx, sy, rx, rx * k, 0, 0, TAU);
  ctx.fill();
  ring(1, 2.5, bright);
  ring(0.9, 1, bright * 0.7);
  if (id === "kimcang") {
    // A bronze drum face: rings, a turning band of strokes and a star in the middle.
    ring(0.62, 1, bright * 0.6);
    ring(0.4, 1, bright * 0.6);
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU + t * 0.5;
      line(at(a, 0.66), at(a + 0.08, 0.86));
    }
    ctx.globalAlpha = bright * 0.6;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU - t * 0.3;
      line(at(a, 0.14), at(a, i % 2 ? 0.28 : 0.38));
    }
  } else if (id === "hoaduong") {
    ring(0.6, 1.5, bright * 0.5);
    const count = 8 + rank;
    ctx.globalAlpha = bright;
    for (let i = 0; i < count; i++) {
      const [x, y] = at((i / count) * TAU + t * 0.7, 0.95);
      flame(ctx, x, y, 5 + Math.sin(t * 6 + i * 2) * 1.5, t + i);
    }
  } else {
    // Lotus petals that breathe in and out.
    const open = 0.5 + 0.08 * Math.sin(t * 2);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + t * 0.2;
      ctx.globalAlpha = bright * 0.8;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(...at(a - 0.2, 0.3));
      ctx.quadraticCurveTo(...at(a - 0.25, open + 0.2), ...at(a, open + 0.36));
      ctx.quadraticCurveTo(...at(a + 0.25, open + 0.2), ...at(a + 0.2, 0.3));
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Kim Chung Tráo: a golden bell standing over the hero while it lasts. (sx, sy) is the feet.
export function drawBell(ctx, sx, sy, t) {
  const swell = 1 + 0.02 * Math.sin(t * 6);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(swell, swell);
  ctx.beginPath();
  ctx.moveTo(-25, 0);
  ctx.bezierCurveTo(-21, -18, -23, -62, 0, -64);
  ctx.bezierCurveTo(23, -62, 21, -18, 25, 0);
  ctx.quadraticCurveTo(0, 11, -25, 0);
  ctx.fillStyle = "rgba(255,210,90,0.16)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,224,140,0.85)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.lineWidth = 1;
  for (const [y, w] of [[-12, 22], [-42, 17]]) {
    ctx.beginPath();
    ctx.moveTo(-w, y);
    ctx.quadraticCurveTo(0, y + 7, w, y);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, -68, 4, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

// Vạn Phật Chưởng: a great golden hand falling palm-down onto (sx, sy). `fall` runs from 1
// (high above) to 0 (landed); the circle underneath shows where it will strike.
export function drawPalm(ctx, sx, sy, radius, fall) {
  const rx = radius * (TW / 2) * Math.SQRT2;
  const k = TH / TW;
  ctx.save();
  ctx.fillStyle = `rgba(255,205,80,${0.12 + 0.2 * (1 - fall)})`;
  ctx.strokeStyle = "rgba(255,230,150,0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(sx, sy, rx, rx * k, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.translate(sx, sy - 12 - fall * 150);
  const s = rx / 44;
  ctx.scale(s, s * 0.8);
  ctx.globalAlpha = 0.55 + 0.4 * (1 - fall);
  ctx.fillStyle = "#f2c94c";
  ctx.strokeStyle = "#fff0b0";
  ctx.lineCap = "round";
  // Four fingers and a thumb, fingers pointing away from the viewer.
  const finger = (x0, y0, x1, y1, w) => {
    for (const [width, color] of [[w + 3, "#fff0b0"], [w, "#f2c94c"]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
  };
  finger(-15, -8, -21, -36, 9);
  finger(-5, -12, -7, -46, 9);
  finger(5, -12, 7, -46, 9);
  finger(15, -8, 21, -36, 9);
  finger(-18, 8, -36, -6, 10);
  ctx.beginPath();
  ctx.ellipse(0, 2, 23, 19, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "#8a5a1a";
  ctx.lineWidth = 2;
  for (const r of [9, 4]) {
    ctx.beginPath();
    ctx.arc(0, 2, r, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}
