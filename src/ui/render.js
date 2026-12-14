// The isometric canvas renderer: floor, ground effects, depth-sorted walls and figures,
// effects, darkness and torchlight, plus the minimap.

import { auraRadius } from "../core/auras.js";
import { BOSSES } from "../core/bosses.js";
import { drawAura, drawBell, drawPalm } from "./aura.js";
import { isDark } from "../core/world.js";
import { MONSTERS } from "../core/monsters.js";
import { CLASSES } from "../core/classes.js";
import { rarityById } from "../core/loot.js";
import { isEdgeWall } from "../core/grid.js";
import { TH, TW, WALL_H, toScreen, visibleTiles } from "./iso.js";
import {
  drawChest, drawDecor, drawDrop, drawHero, drawMonster, drawRoot, drawNpc, drawPillar, drawPortal, drawProjectile,
  drawStairs, drawWallBlock, flame, glow, MONSTER_HEIGHT, shade, shadow,
} from "./sprites.js";
import { LOOKS } from "./fx.js";

const TAU = Math.PI * 2;
const Z = 26; // pixels per world unit of height

const tileHash = (i, j) => ((i * 73856093) ^ (j * 19349663)) >>> 0;

export function createRenderer(canvas, mini) {
  const ctx = canvas.getContext("2d");
  const mctx = mini.getContext("2d");
  const cam = { x: 0, y: 0, w: 1, h: 1, dpr: 1 };
  let pillarSet = null;
  let pillarMap = null;

  function resize(low) {
    const dpr = low ? 1 : Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    cam.w = w;
    cam.h = h;
    cam.dpr = dpr;
    mini.width = mini.clientWidth * dpr || 160;
    mini.height = mini.clientHeight * dpr || 160;
  }

  function poly(points) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let k = 1; k < points.length; k++) ctx.lineTo(points[k].x, points[k].y);
    ctx.closePath();
  }

  // Ground ellipse/arc of a world-space circle, drawn as a polygon so it follows the iso skew.
  function groundCircle(x, y, r, steps = 36) {
    const pts = [];
    for (let k = 0; k < steps; k++) {
      const a = (k / steps) * TAU;
      pts.push(toScreen(x + Math.cos(a) * r, y + Math.sin(a) * r, cam));
    }
    poly(pts);
  }

  function groundCone(x, y, angle, range, arc, steps = 18) {
    const pts = [toScreen(x, y, cam)];
    for (let k = 0; k <= steps; k++) {
      const a = angle - arc / 2 + (arc * k) / steps;
      pts.push(toScreen(x + Math.cos(a) * range, y + Math.sin(a) * range, cam));
    }
    poly(pts);
  }

  // The water creeps in as the flood comes; the dry stones are the only way through.
  function drawFlood(g, k, pulse) {
    groundCircle(g.x, g.y, g.r, 48);
    ctx.fillStyle = `rgba(40,140,210,${0.16 + 0.34 * k})`;
    ctx.fill();
    for (const ring of [0.35, 0.65, 0.95]) {
      groundCircle(g.x, g.y, g.r * ((ring + k) % 1), 48);
      ctx.strokeStyle = "rgba(190,240,255,0.35)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    for (const s of g.safe) {
      groundCircle(s.x, s.y, s.r);
      ctx.fillStyle = "#8b8272";
      ctx.fill();
      ctx.strokeStyle = `rgba(255,235,170,${0.7 + 0.3 * pulse})`;
      ctx.lineWidth = 3;
      ctx.stroke();
      groundCircle(s.x, s.y, s.r * 0.6);
      ctx.fillStyle = "#a59b88";
      ctx.fill();
    }
  }

  function draw(state, fx, view) {
    const { t, low, hoverId } = view;
    const map = state.map;
    const theme = map.theme;
    if (pillarMap !== map) {
      pillarMap = map;
      pillarSet = new Set(map.decor.filter((d) => d.kind === "pillar").map((d) => `${Math.floor(d.x)},${Math.floor(d.y)}`));
    }
    const h = state.hero;
    const shakeX = fx.shake ? (Math.random() - 0.5) * fx.shake : 0;
    const shakeY = fx.shake ? (Math.random() - 0.5) * fx.shake : 0;
    cam.x = view.cam.x + shakeX;
    cam.y = view.cam.y + shakeY - 20;
    ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
    ctx.fillStyle = theme.fog;
    ctx.fillRect(0, 0, cam.w, cam.h);

    const vt = visibleTiles(cam, map);
    const rootSet = new Set(state.roots.map((root) => root.j * map.w + root.i));
    const explored = state.explored;
    const visible = state.visible;
    const W = map.w;

    // 1. Floor.
    for (let j = vt.j0; j <= vt.j1; j++) {
      for (let i = vt.i0; i <= vt.i1; i++) {
        const k = j * W + i;
        if ((map.tiles[k] !== 1 && !rootSet.has(k)) || !explored[k]) continue;
        const vis = visible[k] === 1;
        const hsh = tileHash(i, j);
        const dim = vis ? 1.12 : 0.5;
        const c = toScreen(i, j, cam);
        const base = (i + j) % 2 === 0 ? theme.floor : theme.floorAlt;
        ctx.fillStyle = shade(base, dim * (0.92 + (hsh % 7) * 0.025));
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(c.x + TW / 2, c.y + TH / 2);
        ctx.lineTo(c.x, c.y + TH);
        ctx.lineTo(c.x - TW / 2, c.y + TH / 2);
        ctx.closePath();
        ctx.fill();
        if (hsh % 5 === 0) {
          const lava = state.floor === 2 || state.floor === 4;
          ctx.strokeStyle = lava && vis ? `rgba(255,${90 + 40 * Math.sin(t * 2 + i)},30,0.55)` : shade(theme.crack, dim);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(c.x - 12, c.y + TH / 2 - 2);
          ctx.lineTo(c.x - 2, c.y + TH / 2 + 3);
          ctx.lineTo(c.x + 10, c.y + TH / 2 - 1);
          ctx.stroke();
        }
      }
    }

    // 2. Things flat on the ground.
    for (const e of state.exits) {
      const s = toScreen(e.x, e.y, cam);
      if (e.kind === "stairs") drawStairs(ctx, s.x, s.y, theme);
      else drawPortal(ctx, s.x, s.y, t, e.id === "exit" ? "#ffcf7a" : "#5ad8ff");
    }
    for (const f of state.fields) {
      const fade = Math.min(1, f.t / 0.3, (f.dur - f.t) / 0.2 + 0.3);
      if (f.shape === "cone") {
        groundCone(f.x, f.y, f.angle, f.range, f.arc);
        const g = ctx.createRadialGradient(...Object.values(toScreen(f.x, f.y, cam)), 4, ...Object.values(toScreen(f.x, f.y, cam)), f.range * TW * 0.5);
        g.addColorStop(0, `rgba(255,230,150,${0.9 * fade})`);
        g.addColorStop(0.5, `rgba(255,120,30,${0.7 * fade})`);
        g.addColorStop(1, `rgba(200,40,10,${0.2 * fade})`);
        ctx.fillStyle = g;
        ctx.fill();
      } else if (f.look !== "palm") {
        groundCircle(f.x, f.y, f.r);
        ctx.fillStyle = f.look === "storm" ? `rgba(120,170,255,${0.18 * fade})` : `rgba(255,120,40,${0.2 * fade})`;
        ctx.fill();
        ctx.strokeStyle = f.look === "storm" ? `rgba(190,220,255,${0.7 * fade})` : `rgba(255,170,80,${0.6 * fade})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    for (const tr of state.traps) {
      const s = toScreen(tr.x, tr.y, cam);
      ctx.fillStyle = tr.arm > 0 ? "rgba(140,160,90,0.4)" : "rgba(160,190,90,0.75)";
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * TAU;
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(a) * 8 - 2, s.y + Math.sin(a) * 4);
        ctx.lineTo(s.x + Math.cos(a) * 8, s.y + Math.sin(a) * 4 - 9);
        ctx.lineTo(s.x + Math.cos(a) * 8 + 2, s.y + Math.sin(a) * 4);
        ctx.fill();
      }
    }
    for (const g of state.telegraphs) {
      const k = 1 - Math.max(0, g.t) / g.dur;
      const warn = g.look === "breath" || g.look === "meteor" || g.look === "nova" ? "255,90,40" : g.look === "lightning" ? "150,190,255" : g.look === "water" ? "80,200,255" : g.look === "charm" ? "240,110,200" : g.look === "root" || g.look === "spikes" ? "160,210,70" : "255,60,50";
      const pulse = 0.5 + 0.5 * Math.sin(t * 14);
      if (g.shape === "flood") {
        drawFlood(g, k, pulse);
      } else if (g.shape === "cone") {
        // A cone that charges from its tip outwards: dim at the root, a bright front edge that
        // sweeps to the rim as the strike gets closer.
        groundCone(g.x, g.y, g.angle, g.range, g.arc);
        const o = toScreen(g.x, g.y, cam);
        const far = toScreen(g.x + Math.cos(g.angle) * g.range, g.y + Math.sin(g.angle) * g.range, cam);
        const reach = Math.hypot(far.x - o.x, far.y - o.y) || 1;
        const grad = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, reach);
        grad.addColorStop(0, `rgba(${warn},${0.05 + 0.1 * k})`);
        grad.addColorStop(Math.max(0.02, k * 0.95), `rgba(${warn},${0.18 + 0.3 * k})`);
        grad.addColorStop(Math.min(1, k * 0.95 + 0.04), `rgba(${warn},${0.1 + 0.08 * k})`);
        grad.addColorStop(1, `rgba(${warn},${0.08 + 0.1 * k})`);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = `rgba(${warn},${0.6 + 0.3 * pulse * k})`;
        ctx.lineWidth = 1.5 + 1.5 * k;
        ctx.setLineDash([10, 7]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        groundCircle(g.x, g.y, g.r);
        ctx.fillStyle = `rgba(${warn},${0.1 + 0.25 * k})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(${warn},0.85)`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      if (g.shape === "circle") {
        groundCircle(g.x, g.y, g.r * k);
        ctx.fillStyle = `rgba(${warn},0.25)`;
        ctx.fill();
        groundCircle(g.x, g.y, g.r * k);
        ctx.strokeStyle = `rgba(255,235,200,${0.3 + 0.4 * pulse * k})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      if (g.look === "meteor" && g.t < 0.6) {
        const s = toScreen(g.x, g.y, cam);
        const fall = g.t / 0.6;
        flame(ctx, s.x + fall * 60, s.y - fall * 260, 16, t, ["#fff1b0", "#ff9a3a", "#c9301a"]);
      }
    }
    // Hover ring under the target.
    if (hoverId) {
      const m = state.monsters.find((x) => x.id === hoverId);
      if (m && !m.dead) {
        groundCircle(m.x, m.y, m.r + 0.15, 24);
        ctx.strokeStyle = "rgba(255,80,60,0.9)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // The hero's auras lie on the ground under everyone.
    if (!h.dead) {
      const s = toScreen(h.x, h.y, cam);
      for (const a of h.auras) drawAura(ctx, s.x, s.y, a.id, a.rank, auraRadius(a.rank, h.stats.bonuses), view.still ? 0 : t);
    }

    // 3. Depth-sorted scenery and figures.
    const items = [];
    const hk = h.x + h.y;
    for (let j = vt.j0; j <= vt.j1; j++) {
      for (let i = vt.i0; i <= vt.i1; i++) {
        const k = j * W + i;
        if (map.tiles[k] === 1 || rootSet.has(k) || !explored[k] || !isEdgeWall(map, i, j)) continue;
        const key = i + j + 1;
        const front = key > hk && key - hk < 4.2 && Math.abs((i + 0.5 - h.x) - (j + 0.5 - h.y)) < 2.6;
        items.push({ key, kind: "wall", i, j, vis: visible[k] === 1, alpha: front ? 0.32 : 1 });
      }
    }
    for (const d of map.decor) {
      if (d.kind === "portal" || d.kind === "pillar") continue;
      const k = Math.floor(d.y) * W + Math.floor(d.x);
      if (!explored[k]) continue;
      items.push({ key: d.x + d.y + (d.kind === "torch" ? 0.6 : 0), kind: "decor", d, vis: visible[k] === 1 });
    }
    for (const c of state.chests) if (explored[Math.floor(c.y) * W + Math.floor(c.x)]) items.push({ key: c.x + c.y, kind: "chest", c });
    if (map.npcs) for (const n of map.npcs) items.push({ key: n.x + n.y, kind: "npc", n });
    for (const d of state.drops) if (visible[Math.floor(d.y) * W + Math.floor(d.x)]) items.push({ key: d.x + d.y - 0.2, kind: "drop", d });
    for (const m of state.monsters) if (m.boss || m.decoy || visible[Math.floor(m.y) * W + Math.floor(m.x)]) items.push({ key: m.x + m.y, kind: "monster", m });
    items.push({ key: hk, kind: "hero" });
    for (const root of state.roots) items.push({ key: root.i + root.j + 1, kind: "root", root });
    if (state.decoy) items.push({ key: state.decoy.x + state.decoy.y - 0.1, kind: "decoy" });
    for (const p of state.projectiles) items.push({ key: p.x + p.y, kind: "proj", p });
    items.sort((a, b) => a.key - b.key);

    for (const it of items) {
      switch (it.kind) {
        case "wall": {
          const s = toScreen(it.i + 1, it.j + 1, cam);
          const dim = it.vis ? 1 : 0.45;
          if (pillarSet.has(`${it.i},${it.j}`)) {
            const c = toScreen(it.i + 0.5, it.j + 0.5, cam);
            drawPillar(ctx, c.x, c.y + TH / 2, theme, dim, it.alpha);
          } else {
            drawWallBlock(ctx, s.x, s.y, theme, { dim, alpha: it.alpha, height: map.town ? WALL_H * 0.9 : WALL_H, seedHash: tileHash(it.i, it.j) });
          }
          break;
        }
        case "decor": {
          const s = toScreen(it.d.x, it.d.y, cam);
          drawDecor(ctx, s.x, s.y, it.d, t, theme, it.vis ? 1 : 0.45);
          break;
        }
        case "chest": {
          const s = toScreen(it.c.x, it.c.y, cam);
          drawChest(ctx, s.x, s.y, it.c.opened, t);
          break;
        }
        case "npc": {
          const s = toScreen(it.n.x, it.n.y, cam);
          drawNpc(ctx, s.x, s.y, it.n, t);
          label(s.x, s.y - 78, it.n.name, "#f2e6c8", 12, hoverId === it.n.id);
          break;
        }
        case "drop": {
          const s = toScreen(it.d.x, it.d.y, cam);
          const color = it.d.kind === "item" ? rarityById(it.d.item.rarity).color : "#ffd24a";
          drawDrop(ctx, s.x, s.y, it.d, t, color);
          if (it.d.kind === "item" && (it.d.item.rarity !== "thuong" || hoverId === it.d.id || view.showLabels)) {
            label(s.x, s.y - 16, it.d.item.name, color, 11, hoverId === it.d.id);
          }
          break;
        }
        case "monster": {
          const m = it.m;
          const s = toScreen(m.x, m.y, cam);
          drawMonster(ctx, s.x, s.y, m, t);
          if (!m.dead && !m.boss && !m.decoy && (m.hp < m.stats.maxHp || m.elite || hoverId === m.id)) {
            const top = s.y - (MONSTER_HEIGHT[m.type] ?? 50) - 8;
            const w = m.elite ? 44 : 30;
            ctx.fillStyle = "rgba(0,0,0,0.7)";
            ctx.fillRect(s.x - w / 2 - 1, top - 1, w + 2, 5);
            ctx.fillStyle = m.elite ? "#f2c94c" : "#d8432c";
            ctx.fillRect(s.x - w / 2, top, w * Math.max(0, m.hp / m.stats.maxHp), 3);
            if (m.elite || hoverId === m.id) {
              const def = MONSTERS[m.type];
              label(s.x, top - 6, m.elite ? `${def.name} · ${m.affixes.map(affixName).join(", ")}` : def.name, m.elite ? "#f2c94c" : "#f2ede4", 11, false);
            }
          }
          break;
        }
        case "hero": {
          const s = toScreen(h.x, h.y, cam);
          if (!h.dead) {
            drawHero(ctx, s.x, s.y, h, t);
            if (h.bell) drawBell(ctx, s.x, s.y, view.still ? 0 : t);
          }
          else {
            shadow(ctx, s.x, s.y, 16);
            ctx.fillStyle = CLASSES[h.classId].colors.body;
            ctx.fillRect(s.x - 16, s.y - 8, 32, 8);
          }
          break;
        }
        case "decoy": {
          const s = toScreen(state.decoy.x, state.decoy.y, cam);
          ctx.globalAlpha = 0.4;
          drawHero(ctx, s.x, s.y, { classId: h.classId, equip: h.equip, facing: state.decoy.facing, moving: false, attackAnim: 0, shield: 0 }, t);
          ctx.globalAlpha = 1;
          break;
        }
        case "root": {
          const s = toScreen(it.root.i + 0.5, it.root.j + 0.5, cam);
          drawRoot(ctx, s.x, s.y, it.root, t);
          break;
        }
        case "proj": {
          const s = toScreen(it.p.x, it.p.y, cam);
          drawProjectile(ctx, s.x, s.y, it.p, t);
          break;
        }
        default:
          break;
      }
    }

    for (const f of state.fields) {
      if (f.look !== "palm") continue;
      // It hovers, then drops in the last third, landing as the blow does (t = 0.2).
      const s = toScreen(f.x, f.y, cam);
      drawPalm(ctx, s.x, s.y, f.r, view.still ? 0 : Math.max(0, Math.min(1, (f.t - 0.2) / (f.dur - 0.2))) ** 0.5);
    }

    // 4. Effects.
    drawFx(fx, t, low);

    // 5. Darkness with a torch around the hero, then additive glows on top.
    const hs = toScreen(h.x, h.y, cam);
    // Mão Tro narrows the torch; Tro Đế's last phase all but puts it out.
    const lightsOut = !map.town && isDark(state);
    const ashen = h.stats.uniques.includes("maotro") ? 0.65 : 1;
    const radius = map.town ? Math.max(cam.w, cam.h) * 0.9 : (lightsOut ? 210 : Math.max(380, Math.min(cam.w, cam.h) * 0.62) + (state.floor === 4 ? 40 : 0)) * ashen;
    const dark = ctx.createRadialGradient(hs.x, hs.y - 20, radius * 0.15, hs.x, hs.y - 20, radius);
    dark.addColorStop(0, "rgba(0,0,0,0)");
    dark.addColorStop(0.6, map.town ? "rgba(10,8,20,0.05)" : "rgba(0,0,0,0.18)");
    dark.addColorStop(1, map.town ? "rgba(10,8,25,0.35)" : lightsOut ? "rgba(0,0,0,0.95)" : "rgba(0,0,0,0.7)");
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, cam.w, cam.h);
    if (lightsOut) drumEchoes(state, t);
    if (!low) {
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, hs.x, hs.y - 30, 160, shadeRgba(theme.light, 0.22), 1);
      for (const d of map.decor) {
        if (d.kind !== "torch" && d.kind !== "brazier" && d.kind !== "campfire" && d.kind !== "lantern") continue;
        const k = Math.floor(d.y) * W + Math.floor(d.x);
        if (!explored[k]) continue;
        const s = toScreen(d.x, d.y, cam);
        if (s.x < -200 || s.y < -200 || s.x > cam.w + 200 || s.y > cam.h + 200) continue;
        const flick = 0.85 + 0.15 * Math.sin(t * 9 + d.x * 3);
        glow(ctx, s.x, s.y - 30, (d.kind === "brazier" ? 130 : 90) * flick, d.kind === "lantern" ? "rgba(255,80,60,0.35)" : "rgba(255,150,60,0.32)", 1);
      }
      for (const p of state.projectiles) {
        if (p.look === "bolt") continue;
        const s = toScreen(p.x, p.y, cam);
        glow(ctx, s.x, s.y - 26, 50, p.look === "spirit" ? "rgba(110,190,255,0.4)" : "rgba(255,130,40,0.45)", 1);
      }
      for (const f of state.fields) {
        const s = toScreen(f.x, f.y, cam);
        glow(ctx, s.x, s.y, 90, f.look === "storm" ? "rgba(120,170,255,0.25)" : f.look === "palm" ? "rgba(255,205,80,0.35)" : "rgba(255,110,30,0.35)", 1);
      }
      const boss = state.monsters.find((m) => m.boss && !m.dead);
      if (boss) {
        const s = toScreen(boss.x, boss.y, cam);
        glow(ctx, s.x, s.y - 60, 180, BOSSES[boss.type].glow, 1);
      }
      ctx.globalCompositeOperation = "source-over";
    }
    if (fx.flash > 0) {
      ctx.globalAlpha = fx.flash * 0.45;
      ctx.fillStyle = fx.flashColor;
      ctx.fillRect(0, 0, cam.w, cam.h);
      ctx.globalAlpha = 1;
    }
    drawMinimap(state, view);
  }

  // In the dark every warning still rings out as a bronze outline, so the fight stays fair
  // with the sound off.
  function drumEchoes(state, t) {
    ctx.strokeStyle = `rgba(233,196,106,${0.4 + 0.25 * Math.sin(t * 9)})`;
    ctx.lineWidth = 2;
    for (const g of state.telegraphs) {
      if (g.shape === "flood") {
        for (const s of g.safe) { groundCircle(s.x, s.y, s.r); ctx.stroke(); }
        continue;
      }
      if (g.shape === "cone") groundCone(g.x, g.y, g.angle, g.range, g.arc);
      else groundCircle(g.x, g.y, g.r);
      ctx.stroke();
    }
  }

  function label(x, y, text, color, size, strong) {
    ctx.font = `${strong ? "700 " : "600 "}${size}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = "center";
    const w = ctx.measureText(text).width;
    ctx.fillStyle = "rgba(10,8,6,0.72)";
    ctx.fillRect(x - w / 2 - 4, y - size + 1, w + 8, size + 4);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y + 1);
  }

  function drawFx(fx, t, low) {
    for (const sl of fx.slashes) {
      const k = sl.age / sl.life;
      const c = toScreen(sl.x, sl.y, cam);
      ctx.save();
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = sl.foe ? "rgba(255,90,60,0.8)" : sl.cls === "lactuong" ? "#ffe2a0" : "#cfe6ff";
      ctx.lineWidth = sl.big ? 5 : 3;
      ctx.beginPath();
      const steps = 14;
      for (let s = 0; s <= steps; s++) {
        const a = sl.angle - sl.arc / 2 + (sl.arc * s) / steps;
        const r = sl.range * (0.65 + 0.35 * k);
        const p = toScreen(sl.x + Math.cos(a) * r, sl.y + Math.sin(a) * r, cam);
        if (s === 0) ctx.moveTo(p.x, p.y - 22); else ctx.lineTo(p.x, p.y - 22);
      }
      ctx.stroke();
      ctx.restore();
      void c;
    }
    for (const r of fx.rings) {
      const k = r.age / r.life;
      const colors = LOOKS[r.look] ?? LOOKS.fire;
      ctx.globalAlpha = 1 - k;
      if (r.cone) {
        groundCone(r.x, r.y, r.angle, r.range, r.arc);
        ctx.fillStyle = colors[1];
        ctx.fill();
      } else if (r.pillar) {
        const s = toScreen(r.x, r.y, cam);
        const g = ctx.createLinearGradient(0, s.y, 0, s.y - 220);
        g.addColorStop(0, "rgba(255,220,120,0.8)");
        g.addColorStop(1, "rgba(255,220,120,0)");
        ctx.fillStyle = g;
        ctx.fillRect(s.x - 26, s.y - 220, 52, 220);
      } else {
        groundCircle(r.x, r.y, r.r * (0.3 + 0.7 * k));
        ctx.strokeStyle = colors[0];
        ctx.lineWidth = 4 * (1 - k) + 1;
        ctx.stroke();
        ctx.fillStyle = colors[1];
        ctx.globalAlpha = (1 - k) * 0.25;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    for (const b of fx.bolts) {
      ctx.globalAlpha = 1 - b.age / b.life;
      ctx.strokeStyle = "#e8f4ff";
      ctx.lineWidth = 2.5;
      ctx.shadowColor = "#7fb8ff";
      ctx.shadowBlur = low ? 0 : 12;
      ctx.beginPath();
      b.pts.forEach((p, k) => {
        const s = toScreen(p.x, p.y, cam);
        const y = s.y - (p.z ?? 1) * Z;
        if (k === 0) { ctx.moveTo(s.x, y); return; }
        const prev = b.pts[k - 1];
        const ps = toScreen(prev.x, prev.y, cam);
        const py = ps.y - (prev.z ?? 1) * Z;
        for (let q = 1; q <= 4; q++) {
          const u = q / 4;
          const jx = q < 4 ? (Math.random() - 0.5) * 14 : 0;
          const jy = q < 4 ? (Math.random() - 0.5) * 14 : 0;
          ctx.lineTo(ps.x + (s.x - ps.x) * u + jx, py + (y - py) * u + jy);
        }
      });
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
    for (const p of fx.parts) {
      const s = toScreen(p.x, p.y, cam);
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.fillStyle = p.color;
      ctx.fillRect(s.x - p.size / 2, s.y - p.z * Z - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "center";
    for (const tx of fx.texts) {
      const s = toScreen(tx.x, tx.y, cam);
      const k = tx.age / tx.life;
      ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      ctx.font = `800 ${tx.size}px "Segoe UI", system-ui, sans-serif`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(0,0,0,0.75)";
      ctx.strokeText(tx.text, s.x, s.y - tx.z * Z - 30);
      ctx.fillStyle = tx.color;
      ctx.fillText(tx.text, s.x, s.y - tx.z * Z - 30);
    }
    ctx.globalAlpha = 1;
    void t;
  }

  function drawMinimap(state, view) {
    const map = state.map;
    const w = mini.width;
    const h = mini.height;
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.clearRect(0, 0, w, h);
    mctx.fillStyle = "rgba(8,6,5,0.78)";
    mctx.fillRect(0, 0, w, h);
    const big = view.bigMap;
    const span = big ? Math.max(map.w, map.h) : 26;
    const scale = w / (span * 1.42);
    const hero = state.hero;
    const cx = big ? map.w / 2 : hero.x;
    const cy = big ? map.h / 2 : hero.y;
    // Diamond projection to match the main view.
    const P = (x, y) => ({ x: w / 2 + ((x - cx) - (y - cy)) * scale, y: h / 2 + ((x - cx) + (y - cy)) * scale * 0.5 });
    const theme = map.theme;
    for (let j = 0; j < map.h; j++) {
      for (let i = 0; i < map.w; i++) {
        const k = j * map.w + i;
        if (!state.explored[k]) continue;
        const p = P(i + 0.5, j + 0.5);
        if (p.x < -4 || p.y < -4 || p.x > w + 4 || p.y > h + 4) continue;
        if (map.tiles[k] === 1) mctx.fillStyle = state.visible[k] ? shade(theme.wallTop, 1.2) : shade(theme.wallTop, 0.75);
        else if (isEdgeWall(map, i, j)) mctx.fillStyle = shade(theme.wallSide, 0.6);
        else continue;
        mctx.fillRect(p.x - scale * 0.75, p.y - scale * 0.4, scale * 1.5, scale * 0.8);
      }
    }
    const dot = (x, y, color, r) => {
      const p = P(x, y);
      mctx.fillStyle = color;
      mctx.beginPath();
      mctx.arc(p.x, p.y, r, 0, TAU);
      mctx.fill();
    };
    for (const e of state.exits) if (state.explored[Math.floor(e.y) * map.w + Math.floor(e.x)]) dot(e.x, e.y, e.kind === "stairs" ? "#ffd24a" : "#5ad8ff", 3.2 * (big ? 1 : 1.2));
    if (map.npcs) for (const n of map.npcs) dot(n.x, n.y, "#f2e6c8", 3);
    for (const m of state.monsters) {
      if (m.dead) continue;
      const big = m.boss || m.decoy;
      if (!big && !state.visible[Math.floor(m.y) * map.w + Math.floor(m.x)]) continue;
      dot(m.x, m.y, big ? "#ff5a2a" : m.elite ? "#f2c94c" : "#d8432c", big ? 5 : 2);
    }
    dot(hero.x, hero.y, "#ffffff", 3.2);
  }

  function screenOf(x, y) { return toScreen(x, y, cam); }

  return { resize, draw, cam, screenOf };
}

function shadeRgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function affixName(id) {
  return { hoanguc: "Hỏa Ngục", phongtoc: "Phong Tốc", thachbi: "Thạch Bì", huthuyet: "Hút Huyết", loidien: "Lôi Điện" }[id] ?? id;
}
