// Every figure in the game, drawn with Canvas 2D paths. (sx, sy) is the point on the ground
// under the figure; figures are drawn upward from there. No image files anywhere.

import { CLASSES } from "../core/classes.js";
import { drawAshEmperor, drawHoTinh, drawMocCon, drawMocTinh, drawNguTinh, drawRoot, drawThuyQuai, drawTimMoc } from "./bossart.js";
import { heroLook } from "./look.js";
import { TH, TW, WALL_H } from "./iso.js";

const TAU = Math.PI * 2;

// Screen direction of a world angle, and whether the figure faces left.
export function screenFacing(angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const dx = (c - s) * (TW / 2);
  const dy = (c + s) * (TH / 2);
  const len = Math.hypot(dx, dy) || 1;
  return { dx: dx / len, dy: dy / len, left: dx < 0 };
}

export function shadow(ctx, sx, sy, rx, ry = rx * 0.42, alpha = 0.35) {
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(sx, sy, rx, ry, 0, 0, TAU);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glow(ctx, x, y, r, color, alpha = 0.6) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function flame(ctx, x, y, size, t, colors = ["#fff1b0", "#ffb03a", "#e2421b"]) {
  const flick = Math.sin(t * 17 + x) * 0.15 + Math.sin(t * 11 + y) * 0.1;
  for (let k = 0; k < 3; k++) {
    const s = size * (1 - k * 0.28) * (1 + flick);
    ctx.fillStyle = colors[2 - k];
    ctx.beginPath();
    ctx.moveTo(x - s * 0.5, y);
    ctx.quadraticCurveTo(x - s * 0.55, y - s * 0.9, x + flick * s, y - s * 1.6);
    ctx.quadraticCurveTo(x + s * 0.55, y - s * 0.9, x + s * 0.5, y);
    ctx.closePath();
    ctx.fill();
  }
}

// ---- heroes -------------------------------------------------------------------------------

function poly(ctx, color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

function dot(ctx, color, x, y, r) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

// A cloak marks Thần Khí armour from any distance; it trails when walking.
function cape(ctx, m, walk) {
  poly(ctx, m.dark, [[-7, -35], [3, -35], [-3, -4], [-17 - Math.abs(walk) * 3, -5]]);
  ctx.strokeStyle = m.bright;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-3, -4);
  ctx.lineTo(-17 - Math.abs(walk) * 3, -5);
  ctx.stroke();
}

function legs(ctx, look, walk) {
  for (const x of [-6 + walk * 3, 1 - walk * 3]) {
    ctx.fillStyle = "#2a1f19";
    ctx.fillRect(x, -14, 5, 14);
    const boot = look.feet;
    if (!boot) { ctx.fillStyle = "#c89668"; ctx.fillRect(x, -3, 6, 3); continue; }
    const top = boot.rank >= 2 ? -10 : -7;
    ctx.fillStyle = boot.metal;
    ctx.fillRect(x - 0.5, top, 6, -top);
    ctx.fillRect(x + 4, -3.5, 4, 3.5);
    ctx.fillStyle = boot.bright;
    ctx.fillRect(x - 0.5, top, 6, 1.8);
  }
}

function torso(ctx, h, c, look) {
  const chest = look.chest;
  const robe = h.classId === "phapsu";
  if (robe) poly(ctx, c.cloth, [[-11, -2], [11, -2], [8, -34], [-8, -34]]);
  else { ctx.fillStyle = c.cloth; roundRect(ctx, -9, -20, 18, 8, 2); ctx.fill(); }

  if (!chest) {
    // Bare-chested: skin and a sash of the class colour.
    ctx.fillStyle = c.skin;
    roundRect(ctx, -8, -36, 16, 18, 5);
    ctx.fill();
    poly(ctx, c.cloth, [[-8, -33], [-4, -36], [8, -22], [8, -18]]);
  } else {
    ctx.fillStyle = chest.metal;
    roundRect(ctx, -9, -36, 18, 18, 5);
    ctx.fill();
    ctx.strokeStyle = chest.dark;
    ctx.lineWidth = 1;
    if (chest.base === "giap") {
      // Rows of scales.
      for (let row = 0; row < 3; row++) {
        for (let x = -7 + (row % 2) * 2.5; x < 8; x += 5) {
          ctx.beginPath();
          ctx.arc(x, -32 + row * 4.6, 2.6, 0, Math.PI);
          ctx.stroke();
        }
      }
    } else {
      // Quilted cloth: crossed stitching and a collar.
      for (const d of [-8, 0, 8]) {
        ctx.beginPath();
        ctx.moveTo(d - 5, -34);
        ctx.lineTo(d + 5, -21);
        ctx.moveTo(d + 5, -34);
        ctx.lineTo(d - 5, -21);
        ctx.stroke();
      }
      poly(ctx, chest.bright, [[-4, -36], [5, -36], [0.5, -30]]);
    }
    if (chest.rank >= 1) {
      for (const x of [-9.5, 9.5]) {
        const r = 3.2 + chest.rank * 0.8;
        dot(ctx, chest.dark, x, -32.5, r);
        dot(ctx, chest.bright, x, -33.5, r * 0.5);
        if (chest.rank >= 2) poly(ctx, chest.bright, [[x - 2, -35.5], [x + Math.sign(x) * 3, -42], [x + 2, -35.5]]);
      }
    }
  }
  ctx.fillStyle = chest ? chest.bright : c.trim;
  ctx.fillRect(-9, -21, 18, 2.5);

  if (look.amulet) {
    ctx.strokeStyle = look.amulet.bright;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-3, -36);
    ctx.lineTo(1, -29);
    ctx.lineTo(5, -36);
    ctx.stroke();
    dot(ctx, look.amulet.metal, 1, -28, 2.6);
    dot(ctx, "#ffffff", 0.3, -28.8, 0.8);
  } else {
    // Bronze-drum sun on the chest.
    ctx.strokeStyle = c.trim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(1, -28, 3.2, 0, TAU);
    ctx.stroke();
  }
}

function headgear(ctx, h, c, look) {
  const helm = look.head;
  if (!helm && h.classId === "votang") {
    // Shaved head with the ordination marks.
    for (const x of [-1.5, 1.5, 4.5]) dot(ctx, "#8a5a32", x, -47 + Math.abs(x - 1.5) * 0.2, 0.8);
    return;
  }
  if (!helm) {
    // No hat: hair and a plain band.
    ctx.fillStyle = "#211711";
    ctx.beginPath();
    ctx.arc(0.5, -43.5, 6.8, Math.PI * 0.85, TAU - 0.15);
    ctx.fill();
    if (h.classId === "xathu") dot(ctx, "#211711", -5.5, -46, 3.8);
    ctx.fillStyle = c.cloth;
    ctx.fillRect(-5.5, -47, 12.5, 2);
    return;
  }
  if (h.classId === "votang") {
    // A monk's five-petal crown, taller on better helms. No plumes.
    const tall = 8 + helm.rank * 1.4;
    for (const [dx, k] of [[-6, 0.6], [6, 0.6], [-3.2, 0.82], [3.2, 0.82], [0, 1]]) {
      poly(ctx, helm.metal, [[1 + dx - 2.6, -46], [1 + dx * 1.15, -46 - tall * k], [1 + dx + 2.6, -46]]);
      dot(ctx, helm.bright, 1 + dx, -49, 1);
    }
    ctx.fillStyle = helm.dark;
    ctx.fillRect(-6.6, -46.5, 15.2, 2.8);
    return;
  }
  // The feathered crown: more and longer feathers on better helms.
  const half = helm.rank >= 2 ? 3 : 2;
  const reach = 1 + helm.rank * 0.12;
  ctx.strokeStyle = helm.bright;
  ctx.lineWidth = 2.2;
  for (let k = -half; k <= half; k++) {
    ctx.beginPath();
    ctx.moveTo(1 + k * 2.2, -48);
    ctx.quadraticCurveTo(1 + k * 4.5, -47 - 11 * reach, -3 + k * 6.2, -47 - 17 * reach + Math.abs(k) * 2);
    ctx.stroke();
  }
  ctx.fillStyle = helm.metal;
  ctx.beginPath();
  ctx.arc(1, -44, 7.4, Math.PI, TAU);
  ctx.fill();
  ctx.fillStyle = helm.dark;
  ctx.fillRect(-6.6, -46, 15.2, 2.6);
  ctx.fillRect(-6.6, -45, 2.8, 7);
  if (helm.rank >= 2) dot(ctx, helm.bright, 2, -48.5, 1.8);
}

// An arm from the shoulder to the hand, gloved when gloves are worn.
function arm(ctx, c, look, fromX, fromY, toX, toY) {
  ctx.lineCap = "round";
  ctx.strokeStyle = look.chest ? look.chest.dark : c.skin;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();
  const glove = look.hands;
  if (glove) {
    ctx.strokeStyle = glove.metal;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo((fromX + toX * 2) / 3, (fromY + toY * 2) / 3);
    ctx.lineTo(toX, toY);
    ctx.stroke();
  }
  dot(ctx, glove ? glove.bright : c.skin, toX, toY, glove ? 2.9 : 2.3);
  ctx.lineCap = "butt";
}

function weapon(ctx, w, swing) {
  if (!w) return;
  ctx.save();
  if (w.base === "chuy") {
    ctx.translate(9, -27);
    ctx.rotate(0.5 + swing * 1.5);
    if (w.glow) glow(ctx, 0, -18, 16, w.glow, 0.55);
    ctx.fillStyle = "#5a3a1a";
    ctx.fillRect(-1.6, -16, 3.2, 22);
    const r = 5.5 + w.rank * 0.6;
    for (let k = 0; k < 4 + w.rank; k++) {
      const a = (k / (4 + w.rank)) * TAU;
      poly(ctx, w.bright, [[Math.cos(a - 0.35) * r, -19 + Math.sin(a - 0.35) * r], [Math.cos(a) * (r + 3.5), -19 + Math.sin(a) * (r + 3.5)], [Math.cos(a + 0.35) * r, -19 + Math.sin(a + 0.35) * r]]);
    }
    dot(ctx, w.metal, 0, -19, r);
    dot(ctx, w.bright, -1.6, -20.6, 1.6);
  } else if (w.base === "con") {
    ctx.translate(9, -26);
    ctx.rotate(0.35 + swing * 1.9);
    if (w.glow) glow(ctx, 0, -18, 16, w.glow, 0.55);
    ctx.fillStyle = w.rank === 0 ? "#7a4a22" : w.dark;
    ctx.fillRect(-1.7, -26, 3.4, 44);
    ctx.fillStyle = w.bright;
    for (const y of [-27, 15]) ctx.fillRect(-2.4, y, 4.8, 4);
    ctx.fillStyle = w.metal;
    for (let k = 0; k < w.rank; k++) ctx.fillRect(-2.2, -20 + k * 5, 4.4, 2);
  } else if (w.base === "kiem" || w.base === "riu") {
    ctx.translate(9, -27);
    ctx.rotate(0.5 + swing * 1.5);
    if (w.glow) glow(ctx, 0, -15, 16, w.glow, 0.55);
    ctx.fillStyle = "#5a3a1a";
    if (w.base === "kiem") {
      const tip = -26 - w.rank * 2;
      ctx.fillRect(-1.5, -2, 3, 7);
      poly(ctx, w.metal, [[-2.8, -2], [-2.2, tip + 6], [0, tip], [2.2, tip + 6], [2.8, -2]]);
      poly(ctx, w.bright, [[0, -2], [0, tip], [1.6, tip + 6], [1.6, -2]]);
      ctx.fillStyle = w.bright;
      ctx.fillRect(-5 - w.rank * 0.5, -3, 10 + w.rank, 2);
    } else {
      ctx.fillRect(-1.6, -22, 3.2, 29);
      const r = 8 + w.rank;
      poly(ctx, w.metal, [[1, -22], [r, -26], [r + 2, -18], [r, -10], [1, -14]]);
      poly(ctx, w.bright, [[r, -26], [r + 2, -18], [r, -10], [r - 2.5, -18]]);
      if (w.rank >= 2) poly(ctx, w.metal, [[-1, -20], [-8, -23], [-8, -13], [-1, -16]]);
    }
  } else if (w.base === "truong") {
    const lean = 0.24 + swing * 0.5;
    ctx.translate(10, -24);
    ctx.save();
    ctx.rotate(lean);
    ctx.fillStyle = "#6b4a24";
    ctx.fillRect(-1.5, -26, 3, 36);
    ctx.fillStyle = w.metal;
    ctx.fillRect(-3, -27, 6, 3);
    ctx.fillRect(-2, -8, 4, 2);
    if (w.rank >= 2) {
      poly(ctx, w.metal, [[-2, -25], [-7, -34], [-3, -28]]);
      poly(ctx, w.metal, [[2, -25], [7, -34], [3, -28]]);
    }
    ctx.restore();
    const ox = Math.sin(lean) * 31;
    const orb = w.rank === 0 ? "#7fc8ff" : w.bright;
    glow(ctx, ox, -30, 11 + w.rank * 2, orb, 0.8);
    dot(ctx, orb, ox, -30, 3.5 + w.rank * 0.4);
    dot(ctx, "#ffffff", ox - 1, -31, 1.2);
  } else {
    ctx.translate(10, -27);
    ctx.rotate(-swing * 0.15);
    if (w.glow) glow(ctx, 9, 0, 16, w.glow, 0.55);
    ctx.fillStyle = w.rank === 0 ? "#6b4a24" : w.dark;
    ctx.fillRect(-2, -2, 16, 4);
    const span = 9 + w.rank;
    ctx.strokeStyle = w.rank === 0 ? "#c9a24a" : w.metal;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(12, -span);
    ctx.quadraticCurveTo(7, 0, 12, span);
    ctx.stroke();
    ctx.strokeStyle = w.bright;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(12, -span);
    ctx.lineTo(4 - swing * 3, 0);
    ctx.lineTo(12, span);
    ctx.stroke();
  }
  ctx.restore();
}

// Hộ Pháp's round drum-faced shield, worn on the near side. It takes the chest armour's metal.
function shield(ctx, c, look) {
  const metal = look.chest?.metal ?? c.body;
  const rim = look.chest?.bright ?? c.trim;
  dot(ctx, rim, -9, -23, 8.5);
  dot(ctx, metal, -9, -23, 6.8);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(-9, -23, 3.8, 0, TAU);
  ctx.stroke();
  dot(ctx, rim, -9, -23, 1.6);
}

// Võ Tăng's string of wooden beads, worn over whatever is on the chest.
function beads(ctx) {
  for (let k = 0; k <= 6; k++) {
    const a = Math.PI * (0.08 + (0.84 * k) / 6);
    dot(ctx, "#4a2410", 0.5 + Math.cos(a) * 6.5, -36 + Math.sin(a) * 7, 1.6);
  }
}

export function drawHero(ctx, sx, sy, h, t) {
  const c = CLASSES[h.classId].colors;
  const look = heroLook(h);
  const f = screenFacing(h.facing);
  const dir = f.left ? -1 : 1;
  const walk = h.moving ? Math.sin(t * 13) : 0;
  const bob = h.moving ? Math.abs(Math.sin(t * 13)) * 2 : Math.sin(t * 2) * 0.6;
  const swing = h.attackAnim > 0 ? Math.min(1, h.attackAnim / 0.3) : 0;
  shadow(ctx, sx, sy, 15);
  if (h.shield > 0) {
    ctx.strokeStyle = "rgba(255,214,120,0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sx, sy - 22, 20, 28, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(sx, sy - bob);
  ctx.scale(dir, 1);

  // Back items first.
  if (look.chest?.rank === 3) cape(ctx, look.chest, walk);
  if (h.classId === "phapsu") {
    ctx.fillStyle = "#8a6a2e";
    ctx.beginPath();
    ctx.ellipse(-8, -30, 9, 11, -0.2, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#e7c76a";
    ctx.lineWidth = 1.2;
    for (const r of [7, 4.5, 2]) { ctx.beginPath(); ctx.ellipse(-8, -30, r, r * 1.2, -0.2, 0, TAU); ctx.stroke(); }
  }
  arm(ctx, c, look, -7, -32, -10 - walk * 2, -20);

  legs(ctx, look, walk);
  torso(ctx, h, c, look);

  // Head.
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(1, -42, 6.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#1b1410";
  ctx.fillRect(3.5, -43.5, 2, 2);
  headgear(ctx, h, c, look);
  if (h.classId === "votang") beads(ctx);

  weapon(ctx, look.weapon, swing);
  arm(ctx, c, look, 6, -32, 10, -26 + swing * 2);
  if (h.classId === "hophap") shield(ctx, c, look);
  ctx.restore();
}

// ---- creatures ------------------------------------------------------------------------------

/** The dressed hero standing still, large, for the inventory. */
export function drawDoll(canvas, hero) {
  const ctx = canvas.getContext("2d");
  const k = canvas.height / 88;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const still = { classId: hero.classId, equip: hero.equip, facing: 0, moving: false, attackAnim: 0, shield: 0 };
  drawHero(ctx, canvas.width / k / 2, 80, still, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

export function drawMonster(ctx, sx, sy, m, t) {
  const f = screenFacing(m.facing);
  const dir = f.left ? -1 : 1;
  const wind = m.action ? 1 : 0;
  const fade = m.dead ? Math.max(0, 1 - m.deathT / 1.1) : 1;
  ctx.globalAlpha = fade;
  if (m.elite && !m.dead) {
    ctx.strokeStyle = "rgba(242,201,76,0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sx, sy, m.r * 48, m.r * 22, 0, 0, TAU);
    ctx.stroke();
  }
  const lift = MONSTER_DRAW[m.type] ? 0 : 0;
  ctx.save();
  ctx.translate(sx, sy - lift);
  (MONSTER_DRAW[m.type] ?? drawLinhGom)(ctx, m, t, dir, wind);
  if (m.hitFlash > 0 && !m.dead) {
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = `rgba(255,255,255,${m.hitFlash * 5})`;
    ctx.fillRect(-60, -120, 120, 130);
    ctx.globalCompositeOperation = "source-over";
  }
  ctx.restore();
  if (m.stunT > 0 && !m.dead) {
    for (let k = 0; k < 3; k++) {
      const a = t * 5 + (k * TAU) / 3;
      ctx.fillStyle = "#ffe27a";
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * 10, sy - m.r * 110 - 6 + Math.sin(a) * 3, 2, 0, TAU);
      ctx.fill();
    }
  }
  if (m.rootT > 0 && !m.dead) {
    ctx.strokeStyle = "#a6c46a";
    ctx.lineWidth = 2;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(sx + k * 7, sy + 2);
      ctx.lineTo(sx + k * 9, sy - 12);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawLinhGom(ctx, m, t, dir, wind) {
  const walk = m.moving ? Math.sin(t * 10 + m.x) : 0;
  shadow(ctx, 0, 0, 14);
  ctx.scale(dir, 1);
  ctx.fillStyle = "#5e3420";
  ctx.fillRect(-6 + walk * 2, -12, 5, 12);
  ctx.fillRect(1 - walk * 2, -12, 5, 12);
  ctx.fillStyle = "#b5623a";
  roundRect(ctx, -10, -34, 20, 23, 3);
  ctx.fill();
  ctx.strokeStyle = "#ff8a3c";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-6, -30); ctx.lineTo(-1, -24); ctx.lineTo(-4, -16);
  ctx.moveTo(5, -32); ctx.lineTo(3, -22);
  ctx.stroke();
  ctx.fillStyle = "#c97a4e";
  ctx.beginPath();
  ctx.arc(0, -40, 7, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#8c4a2a";
  ctx.fillRect(-8, -48, 16, 5);
  ctx.fillStyle = "#ffb04a";
  ctx.fillRect(2, -42, 3, 2);
  // Spear.
  ctx.save();
  ctx.translate(9, -26);
  ctx.rotate(-0.4 + wind * 0.8);
  ctx.fillStyle = "#4a2e1a";
  ctx.fillRect(-1, -30, 2.5, 40);
  ctx.fillStyle = "#9aa0a6";
  ctx.beginPath();
  ctx.moveTo(-3, -30); ctx.lineTo(0.25, -40); ctx.lineTo(3.5, -30);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawDoiTro(ctx, m, t, dir) {
  const flap = Math.sin(t * 22 + m.x * 3);
  const hover = -26 + Math.sin(t * 4 + m.y) * 3;
  shadow(ctx, 0, 0, 9, 4, 0.25);
  ctx.translate(0, hover);
  ctx.scale(dir, 1);
  ctx.fillStyle = "#3b3633";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(side * 16, -8 - flap * 8);
    ctx.lineTo(side * 11, 0);
    ctx.lineTo(side * 6, -1 + flap * 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#4d4642";
  ctx.beginPath();
  ctx.ellipse(0, 0, 6, 7, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#ff7a2a";
  ctx.fillRect(1, -3, 2, 2);
  ctx.fillRect(-3, -3, 2, 2);
  ctx.fillStyle = "rgba(255,120,40,0.5)";
  ctx.beginPath();
  ctx.arc(0, 6, 2 + Math.random() * 1.5, 0, TAU);
  ctx.fill();
}

function drawRanHoa(ctx, m, t, dir, wind) {
  shadow(ctx, 0, 0, 16, 6);
  ctx.scale(dir, 1);
  for (let k = 5; k >= 0; k--) {
    const x = -16 + k * 5;
    const y = -4 - Math.sin(t * 5 + k * 0.9 + m.x) * 2 - (k > 3 ? (k - 3) * 7 : 0);
    ctx.fillStyle = k % 2 ? "#a3341c" : "#c7462a";
    ctx.beginPath();
    ctx.arc(x, y, 5.5 - k * 0.25, 0, TAU);
    ctx.fill();
  }
  const hy = -24 - (wind ? 4 : 0);
  ctx.fillStyle = "#d8532c";
  ctx.beginPath();
  ctx.ellipse(12, hy, 8, 6, 0.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#ffcf5a";
  ctx.fillRect(14, hy - 3, 2.5, 2.5);
  if (wind) glow(ctx, 20, hy + 2, 10, "#ffb03a", 0.9);
}

function drawDongTuong(ctx, m, t, dir, wind) {
  shadow(ctx, 0, 0, 24, 10);
  ctx.scale(dir, 1);
  const raise = wind ? -10 : 0;
  ctx.fillStyle = "#3f6158";
  ctx.fillRect(-12, -16, 9, 16);
  ctx.fillRect(3, -16, 9, 16);
  ctx.fillStyle = "#4f7a6d";
  roundRect(ctx, -18, -54, 36, 40, 6);
  ctx.fill();
  ctx.strokeStyle = "#b99a4a";
  ctx.lineWidth = 1.4;
  for (const r of [12, 8, 4]) { ctx.beginPath(); ctx.arc(0, -36, r, 0, TAU); ctx.stroke(); }
  ctx.fillStyle = "#5c8c7d";
  roundRect(ctx, -11, -70, 22, 17, 4);
  ctx.fill();
  ctx.fillStyle = "#7affd0";
  ctx.fillRect(-6, -64, 4, 3);
  ctx.fillRect(3, -64, 4, 3);
  ctx.fillStyle = "#4f7a6d";
  roundRect(ctx, 16, -50 + raise, 9, 26, 4);
  ctx.fill();
  roundRect(ctx, -25, -50 + raise, 9, 26, 4);
  ctx.fill();
  if (wind) glow(ctx, 0, -64, 18, "#7affd0", 0.5);
}

function drawPhapSuTro(ctx, m, t, dir, wind) {
  const hover = Math.sin(t * 3 + m.x) * 2;
  shadow(ctx, 0, 0, 13);
  ctx.translate(0, hover - 2);
  ctx.scale(dir, 1);
  ctx.fillStyle = "#2b2a2e";
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(12, 0);
  ctx.lineTo(7, -40);
  ctx.lineTo(-7, -40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#4b4850";
  ctx.beginPath();
  ctx.moveTo(-9, -36);
  ctx.quadraticCurveTo(0, -60, 9, -36);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e8e2d4";
  ctx.beginPath();
  ctx.ellipse(1, -42, 4.5, 5.5, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#c22";
  ctx.fillRect(-1, -44, 1.6, 1.6);
  ctx.fillRect(2.5, -44, 1.6, 1.6);
  for (let k = 0; k < 3; k++) {
    const a = t * 2 + (k * TAU) / 3;
    const ox = Math.cos(a) * 14;
    const oy = -28 + Math.sin(a) * 5;
    glow(ctx, ox, oy, 8, "#6fffd0", 0.7);
  }
  if (wind) glow(ctx, 10, -36, 16, "#ff9a3a", 0.9);
}

function drawMaTroi(ctx, m, t) {
  const hover = -18 + Math.sin(t * 6 + m.x * 2) * 4;
  shadow(ctx, 0, 0, 7, 3, 0.2);
  glow(ctx, 0, hover, 20, "#56f0c8", 0.55);
  flame(ctx, 0, hover + 6, 9, t + m.x, ["#e8fff6", "#7affd8", "#1ea887"]);
  ctx.fillStyle = "#0b3d33";
  ctx.fillRect(-3, hover - 3, 2, 2);
  ctx.fillRect(1.5, hover - 3, 2, 2);
}

// Xích Diệm: a serpentine river dragon of the old tales, its scales burnt to ember.
function drawXichDiem(ctx, m, t, dir, wind) {
  const b = m.boss ?? { phase: 1 };
  const flying = b.invuln > 0 ? 1 : 0;
  const lift = -10 - flying * 30 - Math.sin(t * 1.6) * 4;
  shadow(ctx, 0, 0, 70, 24, 0.45);
  ctx.scale(dir, 1);
  // Fire wings from phase 2 (Cánh Lửa).
  if (b.phase >= 2) {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(-6, -70 + lift);
      ctx.scale(1, side === -1 ? 1 : 0.85);
      const beat = Math.sin(t * 5 + side) * 0.25;
      ctx.rotate(side * 0.25 + beat);
      const g = ctx.createLinearGradient(0, 0, -70, -60);
      g.addColorStop(0, "rgba(255,200,80,0.95)");
      g.addColorStop(1, "rgba(255,60,20,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-40, -70, -90 * (side === -1 ? 1 : 0.8), -60);
      ctx.quadraticCurveTo(-60, -30, -70, -10);
      ctx.quadraticCurveTo(-40, -15, 0, 10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  // Coiled body: a chain of segments behind the head.
  const segs = 14;
  for (let k = segs; k >= 0; k--) {
    const u = k / segs;
    const x = -90 * u + 10;
    const y = lift - 40 + Math.sin(t * 2.2 + u * 6) * 14 * u - Math.sin(u * Math.PI) * 30;
    const r = 18 - u * 9;
    ctx.fillStyle = k % 2 ? "#5d1610" : "#7a1f14";
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.15, r, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#d9a441";
    ctx.beginPath();
    ctx.moveTo(x - 3, y - r);
    ctx.lineTo(x, y - r - 7 + Math.sin(t * 3 + k) * 1.5);
    ctx.lineTo(x + 3, y - r);
    ctx.fill();
    // Ember cracks.
    ctx.strokeStyle = `rgba(255,${120 + 60 * Math.sin(t * 4 + k)},40,0.9)`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.6, y + 2);
    ctx.lineTo(x - 2, y - 3);
    ctx.lineTo(x + r * 0.5, y + 3);
    ctx.stroke();
  }
  // Legs.
  ctx.fillStyle = "#5d1610";
  for (const lx of [-10, -60]) {
    ctx.fillRect(lx - 4, lift - 30, 8, 30 - lift);
    ctx.fillStyle = "#d9a441";
    ctx.fillRect(lx - 6, -4, 12, 4);
    ctx.fillStyle = "#5d1610";
  }
  // Head.
  const hx = 34;
  const hy = lift - 62 - (wind ? 6 : 0);
  ctx.fillStyle = "#8a2416";
  ctx.beginPath();
  ctx.ellipse(hx, hy, 24, 15, -0.15, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#6b1a10";
  ctx.beginPath();
  ctx.moveTo(hx + 8, hy + 2);
  ctx.lineTo(hx + 34, hy + 8 + (wind ? 8 : 2));
  ctx.lineTo(hx + 6, hy + 14);
  ctx.closePath();
  ctx.fill();
  // Horns, mane and whiskers.
  ctx.strokeStyle = "#e9c46a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(hx - 8, hy - 10); ctx.quadraticCurveTo(hx - 24, hy - 34, hx - 36, hy - 30);
  ctx.moveTo(hx + 2, hy - 13); ctx.quadraticCurveTo(hx - 6, hy - 40, hx - 18, hy - 44);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#ffcf7a";
  ctx.beginPath();
  ctx.moveTo(hx + 22, hy + 4); ctx.quadraticCurveTo(hx + 40, hy + 18 + Math.sin(t * 3) * 5, hx + 30, hy + 34);
  ctx.moveTo(hx + 18, hy - 2); ctx.quadraticCurveTo(hx + 44, hy - 10 + Math.sin(t * 3 + 1) * 5, hx + 52, hy + 6);
  ctx.stroke();
  for (let k = 0; k < 5; k++) flame(ctx, hx - 18 - k * 7, hy - 6 + k * 2, 7, t + k, ["#ffe7a0", "#ff9a3a", "#c9301a"]);
  ctx.fillStyle = b.phase >= 3 ? "#fff" : "#ffd24a";
  ctx.beginPath();
  ctx.ellipse(hx + 8, hy - 4, 4, 2.5, -0.2, 0, TAU);
  ctx.fill();
  if (wind || b.phase >= 3) glow(ctx, hx + 28, hy + 8, 26, "#ff8a3a", 0.75);
}

// Tro Đế first wears the hero's own shape and gear, drained of colour; then its true form.
function drawTroDe(ctx, m, t, dir, wind) {
  if (m.mirror && (m.boss?.phase ?? 1) === 1) {
    ctx.save();
    glow(ctx, 0, -34, 52, "#7a3aa8", 0.5);
    ctx.scale(1.4, 1.4);
    ctx.filter = "brightness(0.45) saturate(0.55)";
    drawHero(ctx, 0, 0, { classId: m.mirror.classId, equip: m.mirror.equip, facing: m.facing, moving: m.moving, attackAnim: wind ? 0.25 : 0, shield: 0 }, t);
    ctx.filter = "none";
    ctx.fillStyle = "#e0a0ff";
    ctx.fillRect(dir * 2, -44, 3, 2);
    ctx.fillRect(dir * 6, -44, 2, 2);
    ctx.restore();
    return;
  }
  drawAshEmperor(ctx, m, t, dir, wind);
}

const MONSTER_DRAW = {
  linhgom: drawLinhGom,
  doitro: drawDoiTro,
  ranhoa: drawRanHoa,
  dongtuong: drawDongTuong,
  phapsutro: drawPhapSuTro,
  matroi: drawMaTroi,
  xichdiem: drawXichDiem,
  thuyquai: drawThuyQuai,
  ngutinh: drawNguTinh,
  moccon: drawMocCon,
  hotinh: drawHoTinh,
  aohotinh: drawHoTinh,
  moctinh: drawMocTinh,
  timmoc: drawTimMoc,
  trode: drawTroDe,
  aotrode: drawAshEmperor,
};
export { drawRoot };

// Height (px above the ground point) for health bars and name labels.
export const MONSTER_HEIGHT = { linhgom: 56, doitro: 44, ranhoa: 36, dongtuong: 80, phapsutro: 58, matroi: 36, xichdiem: 150, thuyquai: 50, ngutinh: 120, moccon: 46, hotinh: 110, aohotinh: 110, moctinh: 160, timmoc: 44, trode: 100, aotrode: 100 };

// ---- scenery ------------------------------------------------------------------------------

// A wall block on tile (i, j) with its ground front corner at screen (sx, sy).
export function drawWallBlock(ctx, sx, sy, theme, opts) {
  const { dim, alpha, height = WALL_H, seedHash = 0 } = opts;
  const hw = TW / 2;
  const hh = TH / 2;
  ctx.globalAlpha = alpha;
  // Left face (+y side) and right face (+x side).
  ctx.fillStyle = shade(theme.wallSide, dim * 0.8);
  ctx.beginPath();
  ctx.moveTo(sx - hw, sy - hh); ctx.lineTo(sx, sy); ctx.lineTo(sx, sy - height); ctx.lineTo(sx - hw, sy - hh - height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shade(theme.wall, dim);
  ctx.beginPath();
  ctx.moveTo(sx + hw, sy - hh); ctx.lineTo(sx, sy); ctx.lineTo(sx, sy - height); ctx.lineTo(sx + hw, sy - hh - height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shade(theme.wallTop, dim);
  ctx.beginPath();
  ctx.moveTo(sx, sy - height); ctx.lineTo(sx + hw, sy - hh - height); ctx.lineTo(sx, sy - TH - height); ctx.lineTo(sx - hw, sy - hh - height);
  ctx.closePath();
  ctx.fill();
  // Stone courses.
  ctx.strokeStyle = shade(theme.wallSide, dim * 0.6);
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let k = 1; k < 3; k++) {
    const y = (height / 3) * k;
    ctx.moveTo(sx - hw, sy - hh - y); ctx.lineTo(sx, sy - y); ctx.lineTo(sx + hw, sy - hh - y);
  }
  const off = (seedHash % 3) * 8 - 8;
  ctx.moveTo(sx - hw / 2 + off / 2, sy - hh / 2 - height / 3); ctx.lineTo(sx - hw / 2 + off / 2, sy - hh / 2 - (2 * height) / 3);
  ctx.moveTo(sx + hw / 2 - off / 2, sy - hh / 2); ctx.lineTo(sx + hw / 2 - off / 2, sy - hh / 2 - height / 3);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

export function drawPillar(ctx, sx, sy, theme, dim, alpha) {
  ctx.globalAlpha = alpha;
  shadow(ctx, sx, sy - TH / 2, 18, 8, 0.3 * dim);
  const g = ctx.createLinearGradient(sx - 12, 0, sx + 12, 0);
  g.addColorStop(0, shade(theme.wallSide, dim));
  g.addColorStop(0.6, shade(theme.wallTop, dim));
  g.addColorStop(1, shade(theme.wallSide, dim * 0.8));
  ctx.fillStyle = g;
  ctx.fillRect(sx - 12, sy - TH / 2 - WALL_H - 18, 24, WALL_H + 18);
  ctx.fillStyle = shade(theme.wallTop, dim * 1.1);
  ctx.fillRect(sx - 16, sy - TH / 2 - WALL_H - 24, 32, 7);
  ctx.fillRect(sx - 15, sy - TH / 2 - 6, 30, 6);
  ctx.globalAlpha = 1;
}

export function drawDecor(ctx, sx, sy, d, t, theme, dim = 1) {
  switch (d.kind) {
    case "torch": {
      ctx.fillStyle = "#3a2a1a";
      ctx.fillRect(sx - 2, sy - 34, 4, 12);
      flame(ctx, sx, sy - 34, 7, t + sx);
      break;
    }
    case "rubble":
      ctx.fillStyle = shade(theme.wallSide, dim);
      for (const [ox, oy, r] of [[-6, 0, 4], [3, 2, 3], [6, -2, 2.5], [-1, -3, 2]]) {
        ctx.beginPath(); ctx.ellipse(sx + ox, sy + oy, r * 1.3, r, 0, 0, TAU); ctx.fill();
      }
      break;
    case "bones":
      ctx.strokeStyle = shade("#d8cfbd", dim);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - 8, sy + 2); ctx.lineTo(sx + 6, sy - 2);
      ctx.moveTo(sx - 3, sy - 4); ctx.lineTo(sx + 2, sy + 5);
      ctx.stroke();
      ctx.fillStyle = shade("#d8cfbd", dim);
      ctx.beginPath(); ctx.arc(sx + 9, sy - 3, 3.5, 0, TAU); ctx.fill();
      break;
    case "ashpile":
      ctx.fillStyle = shade("#2a2522", dim);
      ctx.beginPath(); ctx.ellipse(sx, sy, 12, 5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = `rgba(255,110,40,${0.4 + 0.3 * Math.sin(t * 3 + sx)})`;
      ctx.beginPath(); ctx.arc(sx + 2, sy - 1, 2, 0, TAU); ctx.fill();
      break;
    case "brazier":
      shadow(ctx, sx, sy, 14);
      ctx.fillStyle = "#4b3a2a";
      ctx.fillRect(sx - 3, sy - 18, 6, 18);
      ctx.fillStyle = "#8a6a3a";
      ctx.beginPath(); ctx.ellipse(sx, sy - 20, 13, 5, 0, 0, Math.PI); ctx.fill();
      flame(ctx, sx, sy - 20, 12, t + sy);
      break;
    case "tree": {
      shadow(ctx, sx, sy, 26, 10);
      ctx.fillStyle = "#4a3322";
      ctx.fillRect(sx - 5, sy - 40, 10, 40);
      ctx.strokeStyle = "#4a3322";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx - 4, sy - 30); ctx.lineTo(sx - 14, sy); ctx.moveTo(sx + 4, sy - 26); ctx.lineTo(sx + 12, sy); ctx.stroke();
      for (const [ox, oy, r, c] of [[-14, -52, 18, "#2f5a2a"], [12, -56, 20, "#2a5226"], [0, -72, 22, "#386b31"], [-4, -58, 16, "#43793a"]]) {
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.arc(sx + ox, sy + oy + Math.sin(t + sx) * 0.8, r, 0, TAU); ctx.fill();
      }
      break;
    }
    case "campfire":
      shadow(ctx, sx, sy, 16);
      ctx.fillStyle = "#4a3322";
      ctx.save(); ctx.translate(sx, sy - 3); ctx.rotate(0.4); ctx.fillRect(-12, -2, 24, 4); ctx.rotate(-0.8); ctx.fillRect(-12, -2, 24, 4); ctx.restore();
      flame(ctx, sx, sy - 4, 13, t);
      break;
    case "lantern":
      ctx.fillStyle = "#3a2a1a";
      ctx.fillRect(sx - 2, sy - 52, 4, 52);
      ctx.fillRect(sx - 2, sy - 52, 14, 3);
      glow(ctx, sx + 11, sy - 40, 22, "#ff5a3a", 0.6);
      ctx.fillStyle = "#d8342a";
      ctx.beginPath(); ctx.ellipse(sx + 11, sy - 40, 7, 9, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = "#f2c94c";
      ctx.fillRect(sx + 8, sy - 50, 6, 2);
      ctx.fillRect(sx + 8, sy - 31, 6, 2);
      break;
    default:
      break;
  }
}

export function drawChest(ctx, sx, sy, opened, t) {
  shadow(ctx, sx, sy, 16);
  ctx.fillStyle = "#6b4426";
  roundRect(ctx, sx - 14, sy - 18, 28, 16, 2);
  ctx.fill();
  ctx.fillStyle = "#c9a24a";
  ctx.fillRect(sx - 14, sy - 12, 28, 2);
  ctx.fillRect(sx - 2, sy - 14, 4, 6);
  if (opened) {
    ctx.fillStyle = "#4e301a";
    ctx.beginPath(); ctx.moveTo(sx - 14, sy - 18); ctx.lineTo(sx - 10, sy - 30); ctx.lineTo(sx + 18, sy - 30); ctx.lineTo(sx + 14, sy - 18); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = "#7d5230";
    ctx.beginPath(); ctx.ellipse(sx, sy - 18, 14, 6, 0, Math.PI, TAU); ctx.fill();
    glow(ctx, sx, sy - 14, 18, "#ffd27a", 0.25 + 0.15 * Math.sin(t * 3));
  }
}

export function drawNpc(ctx, sx, sy, npc, t) {
  switch (npc.id) {
    case "vendor":
      // Anvil and the smith Bà Lụa.
      ctx.fillStyle = "#3a3a40";
      ctx.fillRect(sx + 10, sy - 12, 20, 7);
      ctx.fillRect(sx + 16, sy - 6, 8, 6);
      person(ctx, sx - 4, sy, t, { robe: "#6b2f2a", top: "#a2463a", skin: "#cf9a6c", hair: "#2a1d16", apron: "#5b4a3a" });
      break;
    case "elder":
      person(ctx, sx, sy, t, { robe: "#d9d2c2", top: "#b8ad96", skin: "#c99a74", hair: "#eeeeee", beard: true, staff: true });
      break;
    case "stash": {
      shadow(ctx, sx, sy, 22);
      ctx.fillStyle = "#5a3a20";
      roundRect(ctx, sx - 20, sy - 26, 40, 24, 3);
      ctx.fill();
      ctx.fillStyle = "#6e4828";
      ctx.beginPath(); ctx.ellipse(sx, sy - 26, 20, 8, 0, Math.PI, TAU); ctx.fill();
      ctx.strokeStyle = "#d9b44a";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(sx - 20, sy - 26, 40, 24);
      ctx.beginPath(); ctx.arc(sx, sy - 16, 5, 0, TAU); ctx.stroke();
      break;
    }
    case "well": {
      shadow(ctx, sx, sy, 30, 13);
      ctx.fillStyle = "#6c645a";
      ctx.beginPath(); ctx.ellipse(sx, sy - 6, 28, 12, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = "#575047";
      ctx.fillRect(sx - 28, sy - 18, 56, 12);
      ctx.fillStyle = "#7c7468";
      ctx.beginPath(); ctx.ellipse(sx, sy - 18, 28, 12, 0, 0, TAU); ctx.fill();
      const pulse = 0.6 + 0.3 * Math.sin(t * 2);
      ctx.fillStyle = `rgba(80,220,255,${pulse})`;
      ctx.beginPath(); ctx.ellipse(sx, sy - 18, 21, 8, 0, 0, TAU); ctx.fill();
      glow(ctx, sx, sy - 24, 40, "#5ad8ff", 0.35 * pulse);
      ctx.fillStyle = "#4a3322";
      ctx.fillRect(sx - 26, sy - 54, 4, 38);
      ctx.fillRect(sx + 22, sy - 54, 4, 38);
      ctx.fillStyle = "#7a2e1f";
      ctx.beginPath(); ctx.moveTo(sx - 34, sy - 52); ctx.lineTo(sx, sy - 70); ctx.lineTo(sx + 34, sy - 52); ctx.closePath(); ctx.fill();
      break;
    }
    default:
      break;
  }
}

function person(ctx, sx, sy, t, o) {
  shadow(ctx, sx, sy, 13);
  const breathe = Math.sin(t * 2 + sx) * 0.8;
  ctx.fillStyle = o.robe;
  ctx.beginPath();
  ctx.moveTo(sx - 10, sy); ctx.lineTo(sx + 10, sy); ctx.lineTo(sx + 7, sy - 32); ctx.lineTo(sx - 7, sy - 32);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = o.top;
  roundRect(ctx, sx - 8, sy - 36 - breathe, 16, 16, 4);
  ctx.fill();
  if (o.apron) { ctx.fillStyle = o.apron; ctx.fillRect(sx - 6, sy - 24, 12, 20); }
  ctx.fillStyle = o.skin;
  ctx.beginPath(); ctx.arc(sx, sy - 42 - breathe, 6, 0, TAU); ctx.fill();
  ctx.fillStyle = o.hair;
  ctx.beginPath(); ctx.arc(sx, sy - 45 - breathe, 6, Math.PI, TAU); ctx.fill();
  if (o.beard) {
    ctx.beginPath(); ctx.moveTo(sx - 4, sy - 39); ctx.lineTo(sx, sy - 28); ctx.lineTo(sx + 4, sy - 39); ctx.closePath(); ctx.fill();
  }
  if (o.staff) {
    ctx.fillStyle = "#5a3a1a";
    ctx.fillRect(sx + 11, sy - 50, 3, 50);
  }
}

export function drawPortal(ctx, sx, sy, t, color = "#5ad8ff") {
  for (let k = 0; k < 3; k++) {
    const r = 20 + k * 6 + Math.sin(t * 3 + k) * 2;
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.7 - k * 0.2;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(sx, sy, r, r * 0.45, 0, 0, TAU); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  glow(ctx, sx, sy - 10, 40, color, 0.35);
  for (let k = 0; k < 6; k++) {
    const a = t * 1.5 + k;
    const y = sy - ((t * 30 + k * 13) % 50);
    ctx.fillStyle = color;
    ctx.fillRect(sx + Math.cos(a) * 14, y, 2, 2);
  }
}

export function drawStairs(ctx, sx, sy, theme) {
  const hw = TW / 2;
  const hh = TH / 2;
  ctx.fillStyle = "#050404";
  ctx.beginPath();
  ctx.moveTo(sx, sy - hh); ctx.lineTo(sx + hw, sy); ctx.lineTo(sx, sy + hh); ctx.lineTo(sx - hw, sy);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = shade(theme.wallTop, 1);
  ctx.lineWidth = 2;
  for (let k = 1; k <= 3; k++) {
    const s = 1 - k * 0.22;
    ctx.beginPath();
    ctx.moveTo(sx - hw * s, sy + 2 * k); ctx.lineTo(sx, sy + hh * s + 2 * k); ctx.lineTo(sx + hw * s, sy + 2 * k);
    ctx.stroke();
  }
}

export function drawDrop(ctx, sx, sy, d, t, color) {
  if (d.kind === "gold") {
    ctx.fillStyle = "#b8860b";
    for (const [ox, oy] of [[-4, 0], [3, 1], [0, -3], [5, -2]].slice(0, 2 + Math.min(2, Math.floor(d.v / 10)))) {
      ctx.beginPath(); ctx.ellipse(sx + ox, sy + oy, 4, 2.4, 0, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = "#ffd75a";
    ctx.beginPath(); ctx.ellipse(sx, sy - 3, 4, 2.4, 0, 0, TAU); ctx.fill();
    return;
  }
  if (d.kind === "potion") {
    ctx.fillStyle = "#3a7a3a";
    ctx.beginPath(); ctx.arc(sx, sy - 6, 5.5, 0, TAU); ctx.fill();
    ctx.fillStyle = "#c9a24a";
    ctx.fillRect(sx - 2, sy - 15, 4, 5);
    glow(ctx, sx, sy - 6, 12, "#7aff8a", 0.35);
    return;
  }
  // Items: a short beam of light in the rarity colour.
  const beam = d.item.rarity === "thuong" ? 0 : d.item.rarity === "tinh" ? 26 : 60;
  if (beam) {
    const g = ctx.createLinearGradient(0, sy, 0, sy - beam - 20);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.45 + 0.15 * Math.sin(t * 3);
    ctx.fillStyle = g;
    ctx.fillRect(sx - 4, sy - beam - 20, 8, beam + 20);
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = "#2a2420";
  ctx.beginPath(); ctx.ellipse(sx, sy, 9, 4, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(sx - 6, sy - 2); ctx.lineTo(sx, sy - 9); ctx.lineTo(sx + 6, sy - 2); ctx.lineTo(sx, sy + 2); ctx.closePath(); ctx.fill();
}

export function drawProjectile(ctx, sx, sy, p, t) {
  const lift = 26;
  const y = sy - lift;
  const look = p.look;
  if (look === "bolt") {
    const f = screenFacing(Math.atan2(p.vy, p.vx));
    ctx.strokeStyle = "#e9c46a";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(sx - f.dx * 14, y - f.dy * 14); ctx.lineTo(sx + f.dx * 6, y + f.dy * 6); ctx.stroke();
    return;
  }
  const palette = {
    spirit: ["#e6f6ff", "#6fc0ff"],
    fire: ["#fff1b0", "#ff7a2a"],
    ranhoa: ["#ffe7a0", "#ff5a2a"],
    phapsutro: ["#e8fff6", "#ff7a2a"],
  }[look] ?? ["#fff", "#ff7a2a"];
  const r = look === "phapsutro" ? 8 : look === "fire" ? 7 : 5;
  glow(ctx, sx, y, r * 3, palette[1], 0.7);
  ctx.fillStyle = palette[0];
  ctx.beginPath(); ctx.arc(sx, y, r * 0.6 + Math.sin(t * 30) * 0.6, 0, TAU); ctx.fill();
  shadow(ctx, sx, sy, r, r * 0.4, 0.25);
}

// Darken or lighten a #rrggbb colour by factor k (0 = black, 1 = as is).
const shadeCache = new Map();
export function shade(hex, k) {
  const key = `${hex}|${k.toFixed(2)}`;
  let v = shadeCache.get(key);
  if (!v) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.round(((n >> 16) & 255) * k));
    const g = Math.min(255, Math.round(((n >> 8) & 255) * k));
    const b = Math.min(255, Math.round((n & 255) * k));
    v = `rgb(${r},${g},${b})`;
    if (shadeCache.size > 4000) shadeCache.clear();
    shadeCache.set(key, v);
  }
  return v;
}

export { glow };
