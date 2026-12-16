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

// Hồ Tinh. The copies (aohotinh) are painted the same, except that nothing false casts a shadow.
export function drawHoTinh(ctx, m, t, dir, wind) {
  const b = m.boss ?? { phase: 1 };
  const lift = -6 - Math.sin(t * 3) * 2;
  if (m.type === "hotinh") shadow(ctx, 0, 0, 46, 17, 0.55);
  ctx.scale(dir, 1);
  // Nine tails in a fan, each swaying on its own.
  for (let k = 0; k < 9; k++) {
    const a = -Math.PI * 0.95 + (k / 8) * Math.PI * 0.8 + Math.sin(t * 2.4 + k) * 0.07;
    const len = 46 + (k % 2) * 10 + (b.phase >= 3 ? 14 : 0);
    const ex = -20 + Math.cos(a) * len;
    const ey = lift - 30 + Math.sin(a) * len;
    ctx.strokeStyle = k % 2 ? "#a8643a" : "#c48a58";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-18, lift - 24);
    ctx.quadraticCurveTo((ex - 18) / 2 - 12, (ey + lift - 24) / 2 - 8, ex, ey);
    ctx.stroke();
    oval(ctx, b.phase >= 2 ? "#d86aa8" : "#e8d8c0", ex, ey, 4);
  }
  ctx.lineCap = "butt";
  for (const x of [-20, -8, 10, 20]) shape(ctx, "#7a4a2a", [[x, lift - 18], [x + 7, lift - 18], [x + 5, 0], [x, 0]]);
  oval(ctx, "#c48a58", -2, lift - 28, 28, 17);
  oval(ctx, "#e8d8c0", 8, lift - 22, 14, 10);
  // Head.
  const hx = 26;
  const hy = lift - 48 - (wind ? 5 : 0);
  shape(ctx, "#c48a58", [[hx - 14, hy - 8], [hx - 10, hy - 30], [hx - 1, hy - 12]]);
  shape(ctx, "#c48a58", [[hx + 1, hy - 12], [hx + 9, hy - 30], [hx + 14, hy - 8]]);
  oval(ctx, "#c48a58", hx, hy, 16, 13);
  shape(ctx, "#e8d8c0", [[hx + 4, hy - 1], [hx + 30, hy + 7], [hx + 6, hy + 11]]);
  oval(ctx, "#3a1a20", hx + 29, hy + 7, 2.6);
  shape(ctx, "#e0409a", [[hx + 2, hy - 6], [hx + 12, hy - 7], [hx + 8, hy - 2]]);
  if (wind) glow(ctx, hx + 16, hy, 26, "#ff8ad0", 0.8);
}

export function drawMocCon(ctx, m, t, dir, wind) {
  const sway = Math.sin(t * 6 + m.x) * (m.moving ? 3 : 1);
  shadow(ctx, 0, 0, 12);
  ctx.scale(dir, 1);
  for (const x of [-9, -2, 5]) shape(ctx, "#4a3a1e", [[x, -10], [x + 5, -10], [x + 8, 0], [x - 3, 0]]);
  shape(ctx, "#6b5228", [[-8, -8], [8, -8], [6 + sway, -30], [-6 + sway, -30]]);
  oval(ctx, "#7aa02e", sway, -34, 12, 9);
  oval(ctx, "#9ac83a", sway - 6, -40, 6, 4, -0.6);
  oval(ctx, "#9ac83a", sway + 7, -40, 6, 4, 0.6);
  oval(ctx, "#ffe27a", sway + 4, -22, 2.4);
  if (wind) shape(ctx, "#6b5228", [[4, -20], [20, -30], [18, -22], [5, -15]]);
}

export function drawTimMoc(ctx, m, t) {
  const beat = 1 + Math.max(0, Math.sin(t * 5 + m.x)) * 0.14;
  shadow(ctx, 0, 0, 14);
  ctx.strokeStyle = "#4a3a1e";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (const x of [-13, 0, 13]) { ctx.moveTo(x, 0); ctx.quadraticCurveTo(x * 0.6, -10, 0, -14); }
  ctx.stroke();
  glow(ctx, 0, -24, 26, "#c8ff5a", 0.6);
  oval(ctx, "#7a1f34", -5 * beat, -28, 8 * beat, 9 * beat);
  oval(ctx, "#7a1f34", 5 * beat, -28, 8 * beat, 9 * beat);
  shape(ctx, "#7a1f34", [[-12 * beat, -25], [12 * beat, -25], [0, -10]]);
  oval(ctx, "#e86a5a", -5, -31, 3, 4);
}

// Mộc Tinh: a sandalwood gone to rot, rooted where it stands.
export function drawMocTinh(ctx, m, t, dir, wind) {
  const b = m.boss ?? { phase: 1 };
  shadow(ctx, 0, 0, 76, 28, 0.5);
  ctx.scale(dir, 1);
  ctx.strokeStyle = "#43321a";
  ctx.lineCap = "round";
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU + 0.3;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.quadraticCurveTo(Math.cos(a) * 30, -20 + Math.sin(a) * 8, Math.cos(a) * 66, 2 + Math.sin(a) * 22);
    ctx.stroke();
  }
  // Trunk.
  shape(ctx, "#5a4222", [[-30, -6], [30, -6], [18, -50], [24, -96], [-20, -100], [-16, -52]]);
  shape(ctx, "#70542c", [[-16, -12], [2, -10], [-2, -90], [-14, -92]]);
  // Branches and crown.
  ctx.strokeStyle = "#4a361c";
  for (const [x, y, w] of [[-58, -118, 12], [52, -126, 12], [-24, -144, 9], [22, -148, 9]]) {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(0, -88);
    ctx.quadraticCurveTo(x * 0.5, y + 30, x, y);
    ctx.stroke();
  }
  ctx.lineCap = "butt";
  const leaf = b.phase >= 3 ? ["#a8422a", "#c8682a"] : b.phase >= 2 ? ["#6a7a24", "#9a9a2e"] : ["#476a26", "#6a9030"];
  [[-58, -122, 24], [52, -130, 24], [-24, -150, 20], [22, -154, 20], [0, -124, 28]].forEach(([x, y, r], k) => {
    oval(ctx, leaf[0], x, y + Math.sin(t * 1.5 + k) * 2, r, r * 0.66);
    oval(ctx, leaf[1], x - 6, y - 6 + Math.sin(t * 1.5 + k) * 2, r * 0.6, r * 0.4);
  });
  // Face.
  const gape = wind ? 14 : 7;
  oval(ctx, "#1b1208", -8, -70, 6, 8, 0.3);
  oval(ctx, "#1b1208", 12, -70, 6, 8, -0.3);
  oval(ctx, "#d8ff5a", -7, -69, 2.6);
  oval(ctx, "#d8ff5a", 11, -69, 2.6);
  shape(ctx, "#1b1208", [[-12, -48], [-4, -52], [2, -46], [9, -53], [16, -47], [2, -48 + gape + 6]]);
  if (wind) glow(ctx, 2, -48, 30, "#c8ff5a", 0.7);
}

// One tile of the wall Mộc Tinh grows: a knot of thorned roots.
export function drawRoot(ctx, sx, sy, root, t) {
  ctx.save();
  ctx.translate(sx, sy);
  const rise = Math.min(1, root.t * 3);
  ctx.scale(1, rise);
  shadow(ctx, 0, 0, 24, 11);
  ctx.lineCap = "round";
  for (let k = 0; k < 4; k++) {
    const x = -18 + k * 12;
    const bend = (k % 2 ? 1 : -1) * 9;
    ctx.strokeStyle = k % 2 ? "#5a4222" : "#6e522a";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x, 4);
    ctx.quadraticCurveTo(x + bend, -18, x - bend * 0.4 + Math.sin(t * 2 + root.i + k), -34 - (k % 3) * 6);
    ctx.stroke();
    shape(ctx, "#c8b878", [[x + bend * 0.5 - 2, -20], [x + bend * 1.4, -27], [x + bend * 0.5 + 3, -15]]);
  }
  ctx.lineCap = "butt";
  oval(ctx, "#7aa02e", 4, -38, 5, 3, 0.5);
  ctx.restore();
}

// Tro Đế unmasked: a tall robe of falling ash under a crown of split bronze drums.
export function drawAshEmperor(ctx, m, t, dir, wind) {
  const lift = -10 - Math.sin(t * 1.8) * 4;
  if (m.type === "trode") {
    shadow(ctx, 0, 0, 46, 17, 0.55);
    // A ring of ash runes on the floor marks his court.
    ctx.save();
    ctx.scale(1, 0.42);
    ctx.strokeStyle = "rgba(190,150,255,0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([6, 10]);
    ctx.lineDashOffset = -t * 14;
    ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  ctx.scale(dir, 1);
  // He stands taller than the heroes and the lesser demons: scale the whole figure up.
  ctx.scale(1.4, 1.4);
  glow(ctx, 0, lift - 50, 80, "#7a3aa8", 0.5);
  // Split bronze-drum shards orbit him.
  for (let k = 0; k < 4; k++) {
    const a = t * 0.9 + (k * Math.PI) / 2;
    const ox = Math.cos(a) * 34, oy = lift - 56 + Math.sin(a) * 9;
    ctx.strokeStyle = "#a07a36";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(ox, oy, 5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    oval(ctx, "rgba(220,170,255,0.55)", ox, oy + 2, 1.6);
  }
  // Robe with a ragged hem that never stops falling.
  shape(ctx, "#2a2432", [[-12, lift - 72], [12, lift - 72], [26, lift - 6], [17, lift - 14], [9, lift], [0, lift - 12], [-9, lift + 2], [-18, lift - 13], [-27, lift - 4]]);
  shape(ctx, "#463a58", [[-6, lift - 68], [6, lift - 68], [10, lift - 18], [-10, lift - 18]]);
  for (let k = 0; k < 7; k++) {
    const u = (t * 0.5 + k / 7) % 1;
    oval(ctx, `rgba(180,165,200,${0.6 * (1 - u)})`, -24 + k * 8, lift - 6 + u * 16, 2);
  }
  // Shoulders and arms.
  shape(ctx, "#5a4a72", [[-30, lift - 74], [-8, lift - 76], [-12, lift - 62]]);
  shape(ctx, "#5a4a72", [[30, lift - 74], [8, lift - 76], [12, lift - 62]]);
  const reach = wind ? 16 : 0;
  ctx.strokeStyle = "#3a3048";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-18, lift - 68); ctx.quadraticCurveTo(-36, lift - 46, -30 - reach, lift - 30 - reach);
  ctx.moveTo(18, lift - 68); ctx.quadraticCurveTo(36, lift - 46, 30 + reach, lift - 30 - reach);
  ctx.stroke();
  for (const x of [-30 - reach, 30 + reach]) flame(ctx, x, lift - 26 - reach, 6, t + x, ["#f0e0ff", "#c98aff", "#6a2a9a"]);
  // Mask and crown.
  oval(ctx, "#d8d0dc", 0, lift - 84, 9, 11);
  oval(ctx, "#2a1030", -3.5, lift - 85, 2.2, 1.4);
  oval(ctx, "#2a1030", 3.5, lift - 85, 2.2, 1.4);
  ctx.strokeStyle = "#8a6a2e";
  ctx.lineWidth = 2;
  for (const r of [18, 13]) {
    for (const [a, b] of [[1.05, 1.45], [1.55, 1.95]]) {
      ctx.beginPath();
      ctx.arc(0, lift - 90, r, Math.PI * a, Math.PI * b);
      ctx.stroke();
    }
  }
  if (wind) glow(ctx, 0, lift - 84, 22, "#e0a0ff", 0.8);
}
