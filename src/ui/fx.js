// Visual effects spawned from simulation events: floating numbers, slashes, bursts, lightning,
// rings and sparks. Lives only in the UI; the simulation never reads it.

import { MONSTER_HEIGHT } from "./sprites.js";
import { RARITIES } from "../core/loot.js";

const TAU = Math.PI * 2;

const LOOKS = {
  fire: ["#ffe7a0", "#ff9a3a", "#e2421b"],
  meteor: ["#fff1b0", "#ff7a2a", "#9a1a0a"],
  nova: ["#ffe7a0", "#ff5a2a", "#7a1a0a"],
  breath: ["#ffe7a0", "#ff9a3a", "#e2421b"],
  spirit: ["#e6f6ff", "#6fc0ff", "#2f6fbf"],
  lightning: ["#ffffff", "#a8d8ff", "#6f8cff"],
  storm: ["#ffffff", "#a8d8ff", "#6f8cff"],
  slam: ["#cdb79a", "#8a7356", "#4a3b2a"],
  diachan: ["#e0c08a", "#a07a4a", "#5a4026"],
  vongtrong: ["#e7f3ff", "#9fd0ff", "#e9c46a"],
  smoke: ["#d8d2c8", "#8f8a82", "#4f4b46"],
  spikes: ["#d9c48a", "#8aa05a", "#5a6a2a"],
  bite: ["#ffd0a0", "#c94a2a", "#6a1a0a"],
  blood: ["#ff6a5a", "#c22a2a", "#6a0a0a"],
  gold: ["#fff3b0", "#ffd24a", "#b8860b"],
  heal: ["#e8ffe0", "#7aff8a", "#2a9a3a"],
  charm: ["#ffe6f6", "#f07ac8", "#8a2a6a"],
  root: ["#d8e89a", "#8aa83a", "#4a3a1a"],
  water: ["#eafcff", "#7fd8ee", "#2a7fa0"],
  flood: ["#eafcff", "#7fd8ee", "#2a7fa0"],
};

export function createFx() {
  return { parts: [], texts: [], rings: [], bolts: [], slashes: [], shake: 0, flash: 0, flashColor: "#ff3d1a", hurt: 0 };
}

const rand = (a, b) => a + Math.random() * (b - a);

function burst(fx, x, y, look, n, opts = {}) {
  const colors = LOOKS[look] ?? LOOKS.fire;
  for (let k = 0; k < n; k++) {
    const a = Math.random() * TAU;
    const sp = rand(opts.minSpeed ?? 1, opts.speed ?? 4);
    fx.parts.push({
      x, y, z: opts.z ?? rand(0.1, 0.6),
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: rand(opts.up ?? 1, (opts.up ?? 1) * 3),
      life: rand(0.35, opts.life ?? 0.9), age: 0, size: rand(1.5, opts.size ?? 3.5),
      color: colors[Math.floor(Math.random() * colors.length)], grav: opts.grav ?? 6,
    });
  }
}

export function fxFromEvents(fx, events, settings, low) {
  const scale = low ? 0.4 : 1;
  const n = (k) => Math.max(1, Math.round(k * scale));
  for (const e of events) {
    switch (e.k) {
      case "dmg":
        if (settings.numbers) {
          fx.texts.push({
            x: e.x + rand(-0.2, 0.2), y: e.y + rand(-0.2, 0.2), z: e.foe ? 1.4 : 1.6, text: String(e.v),
            color: e.foe ? (e.crit ? "#ffd24a" : e.element === "fire" ? "#ffb36b" : e.element === "lightning" ? "#bfe3ff" : "#f2ede4") : "#ff5a4a",
            size: e.crit ? 22 : e.dot ? 12 : 15, life: e.crit ? 1.1 : 0.8, age: 0, vz: 1.6,
          });
        }
        if (e.foe) burst(fx, e.x, e.y, e.element === "fire" ? "fire" : e.element === "lightning" ? "lightning" : "blood", n(e.crit ? 8 : 4), { z: 0.8, speed: 2.5, life: 0.5 });
        else { fx.hurt = Math.min(1, fx.hurt + 0.35); if (settings.shake) fx.shake = Math.max(fx.shake, 3); }
        break;
      case "swing":
        fx.slashes.push({ x: e.x, y: e.y, angle: e.angle, arc: e.arc, range: e.range, age: 0, life: e.big ? 0.32 : 0.22, big: e.big, cls: e.cls });
        break;
      case "foeSwing":
        fx.slashes.push({ x: e.x, y: e.y, angle: e.angle, arc: 1.4, range: 1.2, age: 0, life: 0.18, foe: true });
        break;
      case "chain":
        fx.bolts.push({ pts: e.pts, age: 0, life: 0.28 });
        for (const p of e.pts.slice(1)) burst(fx, p.x, p.y, "lightning", n(6), { z: 0.8, speed: 3, life: 0.4 });
        break;
      case "nova":
        fx.rings.push({ x: e.x, y: e.y, r: e.r, age: 0, life: 0.45, look: e.look });
        burst(fx, e.x, e.y, LOOKS[e.look] ? e.look : "slam", n(22), { speed: e.r * 2.2, life: 0.6 });
        if (settings.shake && e.look !== "vongtrong") fx.shake = Math.max(fx.shake, 6);
        break;
      case "explode": {
        const look = e.look ?? "fire";
        if (e.shape === "cone") {
          fx.rings.push({ x: e.x, y: e.y, cone: true, angle: e.angle, range: e.range, arc: e.arc, age: 0, life: 0.35, look });
        } else {
          fx.rings.push({ x: e.x, y: e.y, r: e.r ?? 1.5, age: 0, life: 0.4, look });
          burst(fx, e.x, e.y, look, n(look === "meteor" || look === "nova" ? 30 : 16), { speed: (e.r ?? 1.5) * 3, life: 0.8, up: 2 });
        }
        if (settings.shake && (look === "meteor" || look === "nova" || look === "slam")) fx.shake = Math.max(fx.shake, look === "slam" ? 4 : 8);
        break;
      }
      case "fieldTick":
        if (e.look === "storm") {
          const a = Math.random() * TAU;
          const d = Math.random() * e.r;
          const x = e.x + Math.cos(a) * d;
          const y = e.y + Math.sin(a) * d;
          fx.bolts.push({ pts: [{ x, y, z: 6 }, { x, y }], age: 0, life: 0.2, sky: true });
          burst(fx, x, y, "lightning", n(5), { speed: 2, life: 0.4 });
        }
        break;
      case "die":
        burst(fx, e.x, e.y, e.boss ? "nova" : e.elite ? "gold" : "smoke", n(e.boss ? 80 : e.elite ? 26 : 12), { speed: e.boss ? 7 : 3, life: e.boss ? 1.6 : 0.8, up: 1.5, z: 0.6 });
        if (e.boss) { fx.flash = 1; fx.flashColor = "#ffcf7a"; if (settings.shake) fx.shake = 14; }
        break;
      case "pickup":
        if (e.kind === "gold") fx.texts.push({ x: e.x, y: e.y, z: 0.8, text: `+${e.v} vàng`, color: "#ffd24a", size: 13, life: 0.9, age: 0, vz: 1.2 });
        if (e.kind === "item") {
          const r = RARITIES.find((x) => x.id === e.rarity);
          fx.texts.push({ x: e.x, y: e.y, z: 1, text: e.name, color: r?.color ?? "#fff", size: 13, life: 1.3, age: 0, vz: 1 });
        }
        burst(fx, e.x, e.y, "gold", n(6), { speed: 1.5, life: 0.5 });
        break;
      case "potion":
        burst(fx, e.x, e.y, "heal", n(18), { speed: 1.5, up: 2, life: 0.9, grav: -1 });
        fx.texts.push({ x: e.x, y: e.y, z: 1.8, text: `+${e.v}`, color: "#7aff8a", size: 15, life: 0.9, age: 0, vz: 1.3 });
        break;
      case "level":
        fx.rings.push({ x: e.x, y: e.y, r: 2.2, age: 0, life: 1.0, look: "gold", pillar: true });
        burst(fx, e.x, e.y, "gold", n(40), { speed: 2, up: 3, life: 1.4, grav: -2 });
        break;
      case "phase":
        fx.flash = 0.9;
        fx.flashColor = "#ff5a2a";
        if (settings.shake) fx.shake = 12;
        burst(fx, e.x, e.y, "nova", n(50), { speed: 6, up: 2, life: 1.2 });
        break;
      case "bossWake":
        if (settings.shake) fx.shake = 10;
        break;
      case "dash":
        for (let k = 0; k <= 6; k++) {
          const u = k / 6;
          burst(fx, e.x0 + (e.x1 - e.x0) * u, e.y0 + (e.y1 - e.y0) * u, e.cls === "xathu" ? "smoke" : "slam", n(2), { speed: 1, life: 0.5 });
        }
        break;
      case "buff":
        fx.rings.push({ x: e.x, y: e.y, r: 1.6, age: 0, life: 0.6, look: "diachan" });
        burst(fx, e.x, e.y, "gold", n(16), { speed: 2, up: 2.5, life: 0.8 });
        break;
      case "summon":
      case "summoning":
        burst(fx, e.x, e.y, "spirit", n(10), { speed: 2, life: 0.7, up: 2 });
        break;
      case "lastStand":
      case "shield":
        fx.rings.push({ x: e.x, y: e.y, r: 1.2, age: 0, life: 0.7, look: "gold" });
        break;
      case "chest":
        burst(fx, e.x, e.y, "gold", n(24), { speed: 2.5, up: 3, life: 1 });
        break;
      default:
        break;
    }
  }
}

export function tickFx(fx, dt) {
  for (const p of fx.parts) {
    p.age += dt;
    p.x += p.vx * dt * 0.3;
    p.y += p.vy * dt * 0.3;
    p.z = Math.max(0, p.z + p.vz * dt);
    p.vz -= p.grav * dt;
  }
  fx.parts = fx.parts.filter((p) => p.age < p.life).slice(-900);
  for (const t of fx.texts) { t.age += dt; t.z += t.vz * dt; t.vz *= 0.96; }
  fx.texts = fx.texts.filter((t) => t.age < t.life).slice(-80);
  for (const list of [fx.rings, fx.bolts, fx.slashes]) for (const r of list) r.age += dt;
  fx.rings = fx.rings.filter((r) => r.age < r.life);
  fx.bolts = fx.bolts.filter((r) => r.age < r.life);
  fx.slashes = fx.slashes.filter((r) => r.age < r.life);
  fx.shake = Math.max(0, fx.shake - dt * 30);
  fx.flash = Math.max(0, fx.flash - dt * 2);
  fx.hurt = Math.max(0, fx.hurt - dt * 1.8);
}

export { LOOKS, MONSTER_HEIGHT };
