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
