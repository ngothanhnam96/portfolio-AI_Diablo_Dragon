// The game simulation. Everything that happens in a run goes through step(state, dt, input):
// hero orders and skills, monster AI, projectiles, ground effects, loot, vision and floors.
// It mutates `state` in place (it runs 60 times a second) but is fully deterministic: all
// randomness comes from state.rng, so the same seed and the same inputs replay the same game.
// The UI only reads state and drains state.events (hits, deaths, pickups, sounds to play).

import { AGGRO_RANGE, bossPhase, choosePattern, decide } from "./ai.js";
import { AURA_TICK, auraEffect, auraRadius, auraSlots, toggleAura } from "./auras.js";
import { BOSSES, patternsFor } from "./bosses.js";
import { uniqueFrom } from "./uniques.js";
import { CLASSES, MAX_LEVEL, MAX_RANK, rankMult, skillCost, skillUnlocked, xpToNext } from "./classes.js";
import { generateFloor } from "./dungeon.js";
import { BOSS_FLOOR, floorDef, floorOpen, floorTier, LAST_FLOOR } from "./floors.js";
import { angleDiff, angleTo, clamp, dist, fits, flood, floorAt, FLOOR, idx, isFloor, lineClear, moveCircle, WALL } from "./grid.js";
import { EQUIP_SLOTS, itemSlotFits, makeItem, rollDrops } from "./loot.js";
import { MONSTERS, monsterStats } from "./monsters.js";
import { pickSetPiece, setById } from "./sets.js";
import { findPath, wideClear } from "./pathfind.js";
import { chance, hashSeed, int, makeRng, next, range } from "./rng.js";
import { heroStats, mitigate, rollHeroHit, rollMonsterHit } from "./stats.js";
import { buildTown } from "./town.js";

export const INVENTORY_SIZE = 30;
export const STASH_SIZE = 40;
export const MAX_POTIONS = 12;
export const POTION_HEAL = 0.45;
export const POTION_CD = 1.2;
export const POTION_PRICE = 20;
export const VISION = 8.5;
export const VISION_ASH = 5.5; // with Mão Tro on
export const DECOY_TIME = 3;
export const INTERACT_RANGE = 1.5;
export const MAX_TRAPS = 3;
export const COMBO_HOLD = 2.5; // seconds a punch combo survives without a swing

// ---- creation -----------------------------------------------------------------------------

export function newProfile(classId, name, r) {
  const cls = CLASSES[classId];
  if (!cls) throw new Error(`unknown class ${classId}`);
  return {
    classId,
    name: String(name ?? "").slice(0, 16) || cls.name,
    level: 1,
    xp: 0,
    gold: 25,
    potions: 4,
    skillPoints: 0,
    ranks: [1, 0, 0, 0],
    rmb: 0,
    equip: {
      weapon: makeItem(r, { ilvl: 1, rarity: "thuong", base: cls.starter, id: "start-w" }),
      chest: makeItem(r, { ilvl: 1, rarity: "thuong", base: "aodan", id: "start-c" }),
    },
    inventory: [],
  };
}

export function createGame({ seed = 1, classId = "lactuong", name = "" } = {}) {
  const rng = makeRng(hashSeed(seed, "run"));
  const profile = newProfile(classId, name, rng);
  const state = {
    seed: seed >>> 0,
    rng,
    t: 0,
    nextId: 1,
    hero: { ...profile, x: 0, y: 0, r: 0.32, hp: 1, res: 0, stats: null },
    stash: [],
    maxFloor: 0,
    floor: 0,
    map: null,
    monsters: [],
    projectiles: [],
    fields: [],
    traps: [],
    telegraphs: [],
    roots: [],
    decoy: null,
    drops: [],
    chests: [],
    exits: [],
    events: [],
    explored: null,
    visible: null,
    visionT: 0,
    vendor: { visit: 0, stock: [] },
    bossDefeated: false,
    slain: [],
    lastBoss: null,
    phase: "play",
    deadT: 0,
    victoryT: 0,
    options: { pickupCommon: false },
    record: { kills: 0, deaths: 0, gold: 0, playTime: 0, bossKills: 0 },
  };
  refreshStats(state);
  resetHeroRuntime(state.hero, true);
  enterTown(state);
  return state;
}

const uid = (state, prefix) => `${prefix}${state.nextId++}`;
const emit = (state, e) => { state.events.push(e); };

export function refreshStats(state) {
  const h = state.hero;
  h.stats = heroStats(h);
  if (h.auras && h.auras.length > auraSlots(h.stats.bonuses)) {
    h.auras = h.auras.slice(-auraSlots(h.stats.bonuses));
    h.stats = heroStats(h);
  }
  h.hp = Math.min(h.hp, h.stats.maxHp);
  h.res = Math.min(h.res, h.stats.maxRes);
  return h.stats;
}

function resetHeroRuntime(h, full) {
  const cls = CLASSES[h.classId];
  h.cds = { basic: 0, 0: 0, 1: 0, 2: 0, 3: 0 };
  h.buffs = [];
  h.busy = 0;
  h.order = null;
  h.path = null;
  h.dash = null;
  h.echo = null;
  h.casts = 0;
  h.lastStand = false;
  h.auras ??= []; // an aura stays on from floor to floor
  h.auraT = 0;
  h.combo = 0;
  h.comboT = 0;
  h.flurry = null;
  if (h.bell) h.shield = Math.max(0, h.shield - h.bell.left);
  h.bell = null;
  h.iframes = 0;
  h.potionCd = 0;
  h.shield = h.shield ?? 0;
  h.shieldCd = h.shieldCd ?? 0;
  h.stuckT = 0;
  h.facing = h.facing ?? Math.PI / 4;
  h.moving = false;
  h.attackAnim = 0;
  h.hurtT = 0;
  h.dead = false;
  if (full) {
    h.hp = h.stats.maxHp;
    h.res = cls.resource.start;
    h.shield = 0;
  }
}

function clearLevel(state) {
  state.monsters = [];
  state.projectiles = [];
  state.fields = [];
  state.traps = [];
  state.telegraphs = [];
  state.roots = [];
  state.decoy = null;
  state.drops = [];
  state.chests = [];
  state.exits = [];
}

export function enterTown(state) {
  clearLevel(state);
  state.floor = 0;
  state.map = buildTown();
  const h = state.hero;
  h.x = state.map.start.x;
  h.y = state.map.start.y;
  refreshStats(state);
  resetHeroRuntime(h, true);
  state.explored = new Uint8Array(state.map.w * state.map.h).fill(1);
  state.visible = new Uint8Array(state.map.w * state.map.h).fill(1);
  restockVendor(state);
  emit(state, { k: "town" });
}

export function restockVendor(state) {
  state.vendor.visit += 1;
  const r = makeRng(hashSeed(state.seed, "vendor", state.vendor.visit));
  const lvl = Math.max(1, state.hero.level);
  const cls = CLASSES[state.hero.classId];
  const stock = [];
  for (let k = 0; k < 8; k++) {
    const rarity = k < 2 ? "quy" : chance(r, 0.25) ? "quy" : "tinh";
    const item = makeItem(r, { ilvl: lvl, rarity, weaponBias: cls.weapons, id: `v${state.vendor.visit}-${k}` });
    item.price = Math.round(item.value * 4);
    stock.push(item);
  }
  state.vendor.stock = stock;
}

export function enterFloor(state, n) {
  n = clamp(Math.round(n), 1, LAST_FLOOR);
  clearLevel(state);
  state.floor = n;
  state.maxFloor = Math.max(state.maxFloor, Math.min(n, BOSS_FLOOR));
  state.map = generateFloor(state.seed, n);
  const h = state.hero;
  h.x = state.map.start.x;
  h.y = state.map.start.y;
  resetHeroRuntime(h, false);
  state.explored = new Uint8Array(state.map.w * state.map.h);
  state.visible = new Uint8Array(state.map.w * state.map.h);
  state.visionT = 0;
  for (const pack of state.map.packs) {
    for (let k = 0; k < pack.count; k++) {
      const spot = scatter(state, pack.x, pack.y, k === 0 ? 0 : 1.6, MONSTERS[pack.type].r);
      spawnMonster(state, pack.type, spot.x, spot.y, k === 0 ? pack.elite : []);
    }
  }
  if (state.map.boss) spawnBoss(state, floorDef(n).boss, state.map.boss.x, state.map.boss.y);
  for (const c of state.map.chests) state.chests.push({ id: uid(state, "c"), x: c.x, y: c.y, opened: false });
  const portal = state.map.decor.find((d) => d.kind === "portal");
  if (portal) state.exits.push({ id: "portal", kind: "portal", x: portal.x, y: portal.y });
  if (state.map.stairs) state.exits.push({ id: "stairs", kind: "stairs", x: state.map.stairs.x, y: state.map.stairs.y });
  updateVision(state);
  emit(state, { k: "floor", n, name: floorDef(n).name });
}

function scatter(state, x, y, spread, r) {
  for (let tries = 0; tries < 12; tries++) {
    const px = x + range(state.rng, -spread, spread);
    const py = y + range(state.rng, -spread, spread);
    if (fits(state.map, px, py, r)) return { x: px, y: py };
  }
  return { x, y };
}

export function spawnMonster(state, type, x, y, affixes = [], extra = {}) {
  const def = MONSTERS[type];
  const s = monsterStats(type, Math.max(1, floorTier(state.floor)), affixes);
  const m = {
    id: uid(state, "m"),
    type,
    x, y,
    r: def.r,
    hp: s.maxHp,
    stats: s,
    affixes,
    elite: affixes.length > 0,
    aggro: false,
    cd: range(state.rng, 0.2, s.cd),
    action: null,
    path: null,
    pathT: next(state.rng) * 0.6,
    losT: 0,
    los: false,
    stunT: 0,
    slowT: 0,
    slowPct: 0,
    rootT: 0,
    burn: null,
    burnTick: 0,
    summonCd: def.summon ? range(state.rng, 1, 3) : 0,
    pulseT: 2,
    hitFlash: 0,
    facing: next(state.rng) * Math.PI * 2,
    moving: false,
    dead: false,
    deathT: 0,
    home: { x, y },
    ...extra,
  };
  state.monsters.push(m);
  return m;
}

export function spawnBoss(state, type, x, y) {
  const b = spawnMonster(state, type, x, y, []);
  // Every demon left alive feeds a mirroring boss.
  const { borrowed, hpPerDemon } = BOSSES[type];
  if (borrowed) {
    const alive = Object.keys(borrowed).filter((id) => !state.slain.includes(id)).length;
    b.stats = { ...b.stats, maxHp: Math.round(b.stats.maxHp * (1 + hpPerDemon * alive)) };
    b.hp = b.stats.maxHp;
  }
  b.boss = { phase: 1, cds: {}, gcd: 1.5, invuln: 0, awake: false, enraged: false, patterns: patternsFor(type, state.hero.classId, state.slain) };
  return b;
}

// ---- the step ------------------------------------------------------------------------------

export const EMPTY_INPUT = Object.freeze({});

export function step(state, dt, input = EMPTY_INPUT) {
  if (state.phase === "dead") { state.deadT += dt; return state; }
  state.t += dt;
  state.record.playTime += dt;
  const h = state.hero;
  tickHero(state, dt);
  handleInput(state, input);
  moveHero(state, dt);
  for (const m of state.monsters) if (!m.dead) tickMonster(state, m, dt);
  separate(state);
  tickProjectiles(state, dt);
  tickFields(state, dt);
  tickTraps(state, dt);
  tickTelegraphs(state, dt);
  tickRoots(state, dt);
  if (state.decoy && (state.decoy.t -= dt) <= 0) state.decoy = null;
  pickupDrops(state);
  state.monsters = state.monsters.filter((m) => !m.dead || (m.deathT += dt) < 1.2);
  state.visionT -= dt;
  if (state.visionT <= 0) { updateVision(state); state.visionT = 0.1; }
  if (state.victoryT > 0) {
    state.victoryT -= dt;
    if (state.victoryT <= 0) emit(state, { k: "victory", boss: state.lastBoss });
  }
  if (h.hp <= 0 && !h.dead) heroDies(state);
  return state;
}

function tickHero(state, dt) {
  const h = state.hero;
  const s = h.stats;
  for (const k of Object.keys(h.cds)) h.cds[k] = Math.max(0, h.cds[k] - dt);
  h.busy = Math.max(0, h.busy - dt);
  h.potionCd = Math.max(0, h.potionCd - dt);
  h.shieldCd = Math.max(0, h.shieldCd - dt);
  h.iframes = Math.max(0, h.iframes - dt);
  h.attackAnim = Math.max(0, h.attackAnim - dt);
  h.hurtT = Math.max(0, h.hurtT - dt);
  h.buffs = h.buffs.filter((b) => (b.t -= dt) > 0);
  h.comboT = Math.max(0, h.comboT - dt);
  if (h.bell && (h.bell.t -= dt) <= 0) dropBell(h);
  h.res = clamp(h.res + s.resRegen * dt, 0, s.maxRes);
  if (h.echo && (h.echo.t -= dt) <= 0) {
    const e = h.echo;
    h.echo = null;
    if (!h.dead) {
      emit(state, { k: "cast", skill: e.sk.id, x: h.x, y: h.y, tx: e.x, ty: e.y, cls: h.classId, angle: e.angle });
      runSkill(state, e.sk, e.rank, e.mult, e.x, e.y, e.angle);
    }
  }
  if (state.floor === 0) h.hp = Math.min(s.maxHp, h.hp + s.maxHp * 0.25 * dt);
  tickAuras(state, dt);
  if (h.dash) {
    const d = h.dash;
    d.t += dt;
    const k = Math.min(1, d.t / d.dur);
    h.x = d.x0 + (d.x1 - d.x0) * k;
    h.y = d.y0 + (d.y1 - d.y0) * k;
    if (k >= 1) {
      h.dash = null;
      const sk = d.skill;
      // A leap strike lands where the hero lands; a backflip leaves its smoke where it started.
      const at = sk.away ? { x: d.x0, y: d.y0 } : h;
      aoeOnFoes(state, at.x, at.y, sk.radius, sk.mult * rankMult(d.rank), sk.element, { slow: sk.slow, slowTime: sk.slowTime });
      emit(state, { k: "nova", x: at.x, y: at.y, r: sk.radius, look: sk.away ? "smoke" : "slam" });
      if (sk.id === "laominh" && h.stats.bonuses.includes("phudong4")) leaveFireTrail(state, d);
      if (h.flurry) {
        if (--h.flurry.left > 0) hop(state);
        else h.flurry = null;
      }
    }
  }
}

// Phi Cước: fly to the next foe not yet kicked, the one under the cursor first. With none in
// reach the first kick is a short leap; later ones just end.
function hop(state) {
  const h = state.hero;
  const f = h.flurry;
  const aim = f.hit.length ? h : f;
  let m = null;
  for (const o of state.monsters) {
    if (o.dead || f.hit.includes(o.id) || dist(h, o) > f.sk.range + o.r || !lineClear(state.map, h.x, h.y, o.x, o.y)) continue;
    if (!m || dist(aim, o) < dist(aim, m)) m = o;
  }
  if (!m && f.hit.length) { h.flurry = null; return; }
  const to = m ?? f;
  const a = angleTo(h, to);
  const want = m ? Math.max(0, dist(h, m) - m.r - h.r) : Math.min(3, dist(h, f));
  startDash(state, a, want, f.sk, f.rank);
  h.facing = a;
  if (m) f.hit.push(m.id);
  else h.flurry = null;
}

// Move in a straight line as far as the floor allows; the blow lands where it ends.
function startDash(state, a, want, sk, rank) {
  const h = state.hero;
  let reach = 0;
  for (let d = 0.2; d <= want + 1e-9; d += 0.2) {
    if (!fits(state.map, h.x + Math.cos(a) * d, h.y + Math.sin(a) * d, h.r)) break;
    reach = d;
  }
  const x1 = h.x + Math.cos(a) * reach;
  const y1 = h.y + Math.sin(a) * reach;
  h.dash = { x0: h.x, y0: h.y, x1, y1, t: 0, dur: 0.12 + reach * 0.03, skill: sk, rank };
  h.iframes = h.dash.dur + 0.1;
  h.busy = h.dash.dur + sk.cast;
  emit(state, { k: "dash", x0: h.x, y0: h.y, x1, y1, cls: h.classId });
}

// What is left of Kim Chung Tráo goes when it fades; other shields stay.
function dropBell(h) {
  h.shield = Math.max(0, h.shield - h.bell.left);
  h.bell = null;
}

// Phù Đổng, four pieces: the leap leaves the iron horse's fire behind it.
function leaveFireTrail(state, d) {
  const n = Math.max(1, Math.ceil(Math.hypot(d.x1 - d.x0, d.y1 - d.y0) / 1.3));
  for (let k = 0; k <= n; k++) {
    const x = d.x0 + ((d.x1 - d.x0) * k) / n;
    const y = d.y0 + ((d.y1 - d.y0) * k) / n;
    state.fields.push({ id: uid(state, "f"), owner: "hero", shape: "circle", x, y, r: 0.8, t: 3, dur: 3, tick: 0.5, tt: 0.05, mult: 0.25, element: "fire", look: "trail" });
  }
}

// What the auras that are on do over time: mend the hero, scorch whatever stands close.
function tickAuras(state, dt) {
  const h = state.hero;
  if (h.dead || !h.auras.length) return;
  h.auraT += dt;
  const due = h.auraT >= AURA_TICK;
  if (due) h.auraT -= AURA_TICK;
  for (const aura of h.auras) {
    const fx = auraEffect(aura, h.stats.bonuses);
    if (fx.heal) h.hp = Math.min(h.stats.maxHp, h.hp + h.stats.maxHp * fx.heal * dt);
    if (fx.burn && due) {
      const budget = h.gainBudget;
      h.gainBudget = 0; // standing still earns nothing
      aoeOnFoes(state, h.x, h.y, auraRadius(aura.rank, h.stats.bonuses), fx.burn, "fire");
      h.gainBudget = budget;
    }
  }
}

export function setAura(state, id, rank) {
  const h = state.hero;
  h.auras = toggleAura(h.auras, { id, rank }, auraSlots(h.stats.bonuses));
  refreshStats(state);
  emit(state, { k: "aura", id, on: h.auras.some((a) => a.id === id), x: h.x, y: h.y });
}

// Giáng Ma: a slam, and every aura that is on lets go at once.
function release(state, sk, mult) {
  const h = state.hero;
  const on = (id) => h.auras.some((a) => a.id === id);
  aoeOnFoes(state, h.x, h.y, sk.radius, mult, "physical", on("kimcang") ? { stun: 1.5 } : {});
  emit(state, { k: "nova", x: h.x, y: h.y, r: sk.radius, look: "diachan" });
  if (on("hoaduong")) {
    aoeOnFoes(state, h.x, h.y, sk.radius, mult * 0.7, "fire");
    emit(state, { k: "nova", x: h.x, y: h.y, r: sk.radius, look: "fire" });
  }
  if (on("tubi")) {
    const heal = Math.round(h.stats.maxHp * 0.25);
    h.hp = Math.min(h.stats.maxHp, h.hp + heal);
    emit(state, { k: "potion", x: h.x, y: h.y, v: heal });
  }
}

const buffPct = (h, key) => h.buffs.reduce((s, b) => s + (b[key] ?? 0), 0);

export function heroSpeed(h) {
  return h.stats.speed * (1 + buffPct(h, "speedPct"));
}

function handleInput(state, input) {
  const h = state.hero;
  if (h.dead) return;
  if (input.potion) drinkPotion(state);
  if (input.town && state.floor > 0) { enterTown(state); return; }
  if (input.interact === "near") {
    const near = nearestInteractable(state, INTERACT_RANGE + 0.4);
    if (near) h.order = { kind: "interact", id: near.id };
  } else if (input.interact) {
    h.order = { kind: "interact", id: input.interact };
    h.path = null;
  }
  if (input.cast) castSkill(state, input.cast.slot, input.cast.x, input.cast.y);
  if (input.attack) {
    if (!h.order || h.order.kind !== "attack" || h.order.id !== input.attack) h.path = null;
    h.order = { kind: "attack", id: input.attack };
  }
  if (input.attackAt) basicAttack(state, input.attackAt.x, input.attackAt.y, null);
  if (input.move && (input.move.x || input.move.y)) {
    h.order = null;
    h.path = null;
    h.wasd = input.move;
  } else {
    h.wasd = null;
  }
  if (input.moveTo) {
    const path = findPath(state.map, h, input.moveTo, 6000);
    if (path) { h.order = { kind: "move" }; h.path = path; }
  }
}

function moveHero(state, dt) {
  const h = state.hero;
  h.moving = false;
  if (h.dead || h.dash || h.busy > 0) return;
  const speed = heroSpeed(h);
  if (h.wasd) {
    const len = Math.hypot(h.wasd.x, h.wasd.y) || 1;
    const dx = (h.wasd.x / len) * speed * dt;
    const dy = (h.wasd.y / len) * speed * dt;
    h.moving = moveCircle(state.map, h, dx, dy);
    h.facing = Math.atan2(dy, dx);
    return;
  }
  const o = h.order;
  if (!o) return;
  if (o.kind === "attack") {
    const m = state.monsters.find((x) => x.id === o.id && !x.dead);
    if (!m) { h.order = null; h.path = null; return; }
    const basic = CLASSES[h.classId].basic;
    const d = dist(h, m);
    const inReach = basic.kind === "melee"
      ? d <= basic.range + m.r - 0.1
      : d <= basic.range * 0.85 && wideClear(state.map, h, m, 0.2);
    if (inReach) {
      h.path = null;
      h.facing = angleTo(h, m);
      if (h.cds.basic <= 0) basicAttack(state, m.x, m.y, m);
      return;
    }
    if (!h.path || !h.path.length || (h.repathT = (h.repathT ?? 0) - dt) <= 0) {
      h.path = wideClear(state.map, h, m, h.r) && !h.forcePath ? [{ x: m.x, y: m.y }] : findPath(state.map, h, m, 6000);
      h.forcePath = false;
      h.repathT = 0.35;
      if (!h.path) { h.order = null; return; }
    }
  }
  if (o.kind === "interact") {
    const target = interactableById(state, o.id);
    if (!target) { h.order = null; return; }
    if (dist(h, target) <= INTERACT_RANGE) {
      h.order = null;
      h.path = null;
      doInteract(state, target);
      return;
    }
    if (!h.path) {
      h.path = findPath(state.map, h, target, 6000);
      if (!h.path) { h.order = null; return; }
    }
  }
  followPath(state, h, speed * dt);
}

function followPath(state, h, budget) {
  if (!h.path || !h.path.length) {
    if (h.order?.kind === "move") h.order = null;
    return;
  }
  const target = h.path[0];
  const d = dist(h, target);
  const stepLen = Math.min(budget, d);
  if (d > 1e-6) {
    const dx = ((target.x - h.x) / d) * stepLen;
    const dy = ((target.y - h.y) / d) * stepLen;
    const moved = moveCircle(state.map, h, dx, dy);
    h.moving = moved;
    h.facing = Math.atan2(dy, dx);
    h.stuckT = moved ? 0 : h.stuckT + 1 / 60;
    if (h.stuckT > 0.3) { h.path = null; h.stuckT = 0; h.forcePath = true; if (h.order?.kind === "move") h.order = null; return; }
  }
  if (dist(h, target) < 0.12) {
    h.path.shift();
    if (!h.path.length) {
      h.path = null;
      if (h.order?.kind === "move") h.order = null;
    }
  }
}

// ---- hero actions --------------------------------------------------------------------------

export function drinkPotion(state) {
  const h = state.hero;
  if (h.potions <= 0 || h.potionCd > 0 || h.hp >= h.stats.maxHp) return false;
  h.potions -= 1;
  h.potionCd = POTION_CD;
  const heal = Math.round(h.stats.maxHp * POTION_HEAL * (h.stats.uniques.includes("remoc") ? 0.5 : 1));
  h.hp = Math.min(h.stats.maxHp, h.hp + heal);
  emit(state, { k: "potion", x: h.x, y: h.y, v: heal });
  return true;
}

// Chí Khí comes from landing hits, capped per swing so a crowd does not fill it at once.
function gainOnHit(state) {
  const h = state.hero;
  if (!h.stats.resOnHit || h.gainBudget <= 0) return;
  const g = Math.min(h.gainBudget, h.stats.resOnHit);
  h.gainBudget -= g;
  h.res = Math.min(h.stats.maxRes, h.res + g);
}

function basicAttack(state, x, y, target) {
  const h = state.hero;
  if (h.busy > 0 || h.cds.basic > 0 || h.dash) return false;
  const cls = CLASSES[h.classId];
  const b = cls.basic;
  const angle = Math.atan2(y - h.y, x - h.x);
  h.facing = angle;
  h.cds.basic = 1 / h.stats.aps;
  h.busy = Math.min(0.32, 0.55 / h.stats.aps);
  h.attackAnim = h.busy;
  h.gainBudget = cls.resource.onHitCap;
  if (b.kind === "melee") {
    let strike = false;
    if (b.combo) {
      h.combo = (h.comboT > 0 ? h.combo : 0) + 1;
      h.comboT = COMBO_HOLD;
      strike = h.combo % (h.stats.bonuses.includes("lahan4") ? 2 : b.combo.every) === 0;
    }
    const hits = meleeArc(state, h.x, h.y, angle, b.range, b.arc, strike ? b.mult * b.combo.mult : b.mult, "physical", target);
    emit(state, { k: "swing", x: h.x, y: h.y, angle, arc: b.arc, range: b.range, hits, cls: h.classId, big: strike });
  } else {
    fireHeroProjectiles(state, angle, b, b.mult);
    emit(state, { k: "shoot", x: h.x, y: h.y, angle, look: b.look, cls: h.classId });
  }
  return true;
}

export function canCast(state, slot) {
  const h = state.hero;
  const cls = CLASSES[h.classId];
  const sk = cls.skills[slot];
  if (!sk) return "none";
  if (!skillUnlocked(h.level, slot) || h.ranks[slot] < 1) return "locked";
  if (h.cds[slot] > 0) return "cooldown";
  if (h.res < skillCost(sk, h.ranks[slot])) return "resource";
  if (h.busy > 0 || h.dash || h.dead) return "busy";
  return "ok";
}

export function castSkill(state, slot, x, y) {
  const why = canCast(state, slot);
  if (why !== "ok") {
    if (why === "resource" || why === "cooldown") emit(state, { k: "nope", why });
    return false;
  }
  const h = state.hero;
  const cls = CLASSES[h.classId];
  const sk = cls.skills[slot];
  const rank = h.ranks[slot];
  const mult = sk.mult ? sk.mult * rankMult(rank) : 0;
  h.res -= skillCost(sk, rank);
  h.cds[slot] = sk.cd * (1 - h.stats.cdr);
  h.busy = sk.cast;
  h.attackAnim = Math.max(sk.cast, 0.2);
  h.gainBudget = 0;
  const angle = Math.atan2(y - h.y, x - h.x);
  if (Number.isFinite(angle)) h.facing = angle;
  h.order = h.order?.kind === "attack" ? h.order : null;
  h.path = null;
  if (h.stats.powers.includes("phongvan")) h.buffs.push({ id: "phongvan", t: 2, speedPct: 0.25 });
  emit(state, { k: "cast", skill: sk.id, x: h.x, y: h.y, tx: x, ty: y, cls: h.classId, angle });
  if (h.stats.uniques.includes("duoiho")) state.decoy = { x: h.x, y: h.y, t: DECOY_TIME, facing: h.facing };
  runSkill(state, sk, rank, mult, x, y, angle);
  // Đông Sơn, four pieces: the drum answers every third skill.
  if (h.stats.bonuses.includes("dongson4") && ++h.casts % 3 === 0) h.echo = { t: 0.35, sk, rank, mult, x, y, angle };
  return true;
}

// What a skill does once it has been paid for.
function runSkill(state, sk, rank, mult, x, y, angle) {
  const h = state.hero;
  switch (sk.kind) {
    case "melee": {
      const hits = meleeArc(state, h.x, h.y, angle, sk.range, sk.arc, mult, sk.element ?? "physical", null, sk.knock);
      emit(state, { k: "swing", x: h.x, y: h.y, angle, arc: sk.arc, range: sk.range, hits, cls: h.classId, big: true });
      break;
    }
    case "proj":
      fireHeroProjectiles(state, angle, sk, mult);
      break;
    case "dash": {
      const want = sk.away ? sk.dist : Math.min(sk.dist, Math.hypot(x - h.x, y - h.y));
      startDash(state, sk.away ? angle + Math.PI : angle, want, sk, rank);
      break;
    }
    case "flurry":
      h.flurry = { sk, rank, x, y, left: sk.hops, hit: [] };
      hop(state);
      break;
    case "bell": {
      if (h.bell) dropBell(h);
      const amount = Math.round(h.stats.maxHp * (sk.ward + 0.05 * (rank - 1)));
      h.shield += amount;
      h.bell = { t: sk.duration, left: amount };
      emit(state, { k: "shield", x: h.x, y: h.y, bell: true });
      break;
    }
    case "palm": {
      const p = clampToReach(state, h, x, y, sk.reach);
      const t = sk.delay + 0.2;
      state.fields.push({ id: uid(state, "f"), owner: "hero", shape: "circle", x: p.x, y: p.y, r: sk.radius, t, dur: t, tick: 9, tt: sk.delay, mult, element: "physical", look: "palm", stun: sk.stun });
      break;
    }
    case "nova":
      aoeOnFoes(state, h.x, h.y, sk.radius, mult, sk.element ?? "physical", { stun: sk.stun, slow: sk.slow, slowTime: sk.slowTime, knock: sk.knock });
      emit(state, { k: "nova", x: h.x, y: h.y, r: sk.radius, look: sk.id });
      break;
    case "chain":
      castChain(state, sk, mult, x, y);
      break;
    case "buff":
      h.buffs = h.buffs.filter((b) => b.id !== sk.id);
      h.buffs.push({ id: sk.id, t: sk.duration * (1 + 0.1 * (rank - 1)), dmgPct: sk.dmgPct * rankMult(rank), speedPct: sk.speedPct });
      h.res = Math.min(h.stats.maxRes, h.res + sk.gain);
      emit(state, { k: "buff", x: h.x, y: h.y, skill: sk.id });
      break;
    case "field": {
      const p = clampToReach(state, h, x, y, 9);
      state.fields.push({ id: uid(state, "f"), owner: "hero", shape: "circle", x: p.x, y: p.y, r: sk.radius, t: sk.duration, dur: sk.duration, tick: sk.tick, tt: 0.05, mult, element: sk.element, look: sk.look });
      break;
    }
    case "aura":
      setAura(state, sk.aura, rank);
      break;
    case "release": {
      release(state, sk, mult);
      break;
    }
    case "trap": {
      const p = clampToReach(state, h, x, y, 6);
      const mine = state.traps;
      if (mine.length >= MAX_TRAPS) mine.shift();
      mine.push({ id: uid(state, "t"), x: p.x, y: p.y, r: sk.radius, arm: 0.5, life: sk.life, mult, root: sk.root });
      break;
    }
    default:
      break;
  }
}

function clampToReach(state, h, x, y, maxD) {
  const d = Math.hypot(x - h.x, y - h.y);
  const k = d > maxD ? maxD / d : 1;
  let px = h.x + (x - h.x) * k;
  let py = h.y + (y - h.y) * k;
  if (!floorAt(state.map, px, py) || !lineClear(state.map, h.x, h.y, px, py)) {
    // Walk back toward the hero until the point is on open floor in sight.
    for (let t = 1; t >= 0; t -= 0.1) {
      px = h.x + (x - h.x) * k * t;
      py = h.y + (y - h.y) * k * t;
      if (floorAt(state.map, px, py) && lineClear(state.map, h.x, h.y, px, py)) break;
    }
  }
  return { x: px, y: py };
}

function fireHeroProjectiles(state, angle, spec, mult) {
  const h = state.hero;
  const count = spec.count ?? 1;
  for (let k = 0; k < count; k++) {
    const a = count === 1 ? angle : angle - spec.spread / 2 + (spec.spread * k) / (count - 1);
    state.projectiles.push({
      id: uid(state, "p"),
      owner: "hero",
      x: h.x + Math.cos(a) * 0.35,
      y: h.y + Math.sin(a) * 0.35,
      vx: Math.cos(a) * spec.speed,
      vy: Math.sin(a) * spec.speed,
      r: 0.18,
      life: spec.range / spec.speed,
      mult,
      element: spec.element ?? "physical",
      pierce: (spec.pierce ?? 0) + (h.stats.bonuses.includes("kimquy2") ? 1 : 0),
      bounce: spec.id === "muaten" && h.stats.bonuses.includes("kimquy4") ? 2 : 0,
      explode: spec.explode ?? 0,
      slips: spec.slips ?? false,
      look: spec.look ?? "bolt",
      hit: [],
    });
  }
}

// Push a foe straight away from (x, y); bosses and rooted things do not budge.
function shove(state, m, x, y, force) {
  if (m.boss || m.fixed || m.dead) return;
  const a = Math.atan2(m.y - y, m.x - x);
  moveCircle(state.map, m, Math.cos(a) * force, Math.sin(a) * force, m.r);
}

function meleeArc(state, x, y, angle, reach, arc, mult, element, primary, knock = 0) {
  let hits = 0;
  for (const m of state.monsters) {
    if (m.dead) continue;
    const d = Math.hypot(m.x - x, m.y - y);
    if (d > reach + m.r) continue;
    const inArc = Math.abs(angleDiff(angle, Math.atan2(m.y - y, m.x - x))) <= arc / 2 || d < m.r + 0.3;
    if (!inArc && m !== primary) continue;
    if (!lineClear(state.map, x, y, m.x, m.y)) continue;
    heroHitMonster(state, m, mult, element);
    if (knock) shove(state, m, x, y, knock * 0.6);
    hits++;
  }
  return hits;
}

function aoeOnFoes(state, x, y, radius, mult, element = "physical", fx = {}) {
  let hits = 0;
  for (const m of state.monsters) {
    if (m.dead) continue;
    const d = Math.hypot(m.x - x, m.y - y);
    if (d > radius + m.r) continue;
    if (!lineClear(state.map, x, y, m.x, m.y)) continue;
    heroHitMonster(state, m, mult, element, fx);
    if (fx.knock) shove(state, m, x, y, fx.knock * (1 - d / (radius + 1)));
    hits++;
  }
  return hits;
}

function castChain(state, sk, mult, x, y) {
  const h = state.hero;
  const alive = state.monsters.filter((m) => !m.dead && dist(h, m) <= sk.range && lineClear(state.map, h.x, h.y, m.x, m.y));
  if (!alive.length) { emit(state, { k: "chain", pts: [{ x: h.x, y: h.y }, clampToReach(state, h, x, y, sk.range)] }); return; }
  const first = alive.reduce((best, m) => (Math.hypot(m.x - x, m.y - y) < Math.hypot(best.x - x, best.y - y) ? m : best));
  const pts = [{ x: h.x, y: h.y }];
  const hit = new Set();
  let cur = first;
  for (let k = 0; k <= sk.jumps && cur; k++) {
    pts.push({ x: cur.x, y: cur.y });
    hit.add(cur.id);
    heroHitMonster(state, cur, mult * 0.9 ** k, sk.element);
    const from = cur;
    cur = state.monsters
      .filter((m) => !m.dead && !hit.has(m.id) && dist(from, m) <= sk.jumpRange && lineClear(state.map, from.x, from.y, m.x, m.y))
      .reduce((best, m) => (!best || dist(from, m) < dist(from, best) ? m : best), null);
  }
  emit(state, { k: "chain", pts });
}

// ---- damage --------------------------------------------------------------------------------

// A boss with hearts cannot be hurt while one still beats.
export const isShielded = (state, m) => !!(m.boss && BOSSES[m.type].hearts && state.monsters.some((o) => !o.dead && o.minionOf === m.id && o.type === BOSSES[m.type].hearts.type));

export function heroHitMonster(state, m, mult, element = "physical", fx = {}) {
  if (m.dead) return 0;
  const h = state.hero;
  if (m.boss && (m.boss.invuln > 0 || !m.boss.awake || isShielded(state, m))) {
    if (m.boss && !m.boss.awake) wakeBoss(state, m);
    emit(state, { k: "immune", x: m.x, y: m.y });
    return 0;
  }
  const hit = rollHeroHit(state.rng, h.stats, mult, buffPct(h, "dmgPct"));
  const amount = mitigate(hit.amount, element, { armor: m.stats.armor }, h.level);
  m.hp -= amount;
  m.hitFlash = 0.12;
  if (!m.aggro) alertPack(state, m);
  emit(state, { k: "dmg", x: m.x, y: m.y, v: amount, crit: hit.crit, foe: true, element });
  if (h.stats.lifeOnHit) h.hp = Math.min(h.stats.maxHp, h.hp + h.stats.lifeOnHit);
  if (h.stats.uniques.includes("remoc")) h.hp = Math.min(h.stats.maxHp, h.hp + h.stats.maxHp * 0.015);
  gainOnHit(state);
  if (h.stats.powers.includes("hoaan")) m.burn = { t: 3, dps: (amount * 0.4) / 3 };
  if (fx.stun && !m.boss) m.stunT = Math.max(m.stunT, fx.stun);
  if (fx.slow) { m.slowT = Math.max(m.slowT, fx.slowTime ?? 2); m.slowPct = fx.slow * (m.boss ? 0.5 : 1); }
  if (fx.root && !m.boss) m.rootT = Math.max(m.rootT, fx.root);
  if (m.hp <= 0) killMonster(state, m);
  return amount;
}

function alertPack(state, m) {
  m.aggro = true;
  for (const o of state.monsters) {
    if (!o.dead && !o.aggro && !o.boss && dist(o, m) < 6) o.aggro = true;
  }
}

function killMonster(state, m) {
  const h = state.hero;
  m.dead = true;
  m.hp = 0;
  m.action = null;
  state.record.kills += 1;
  emit(state, { k: "die", x: m.x, y: m.y, type: m.type, elite: m.elite, boss: !!m.boss });
  gainXp(state, m.stats.xp);
  if (h.stats.powers.includes("huyetlong")) h.hp = Math.min(h.stats.maxHp, h.hp + h.stats.maxHp * 0.05);
  if (m.affixes.includes("hoanguc")) {
    addTelegraph(state, { shape: "circle", x: m.x, y: m.y, r: 2, t: 0.8, mult: 1.2, dmg: m.stats.dmg, element: "fire", level: m.stats.level, look: "fire" });
  }
  if (m.summoned) return;
  const drops = rollDrops(state.rng, {
    level: Math.max(1, floorTier(state.floor) * 3 - 1 + (m.elite ? 1 : 0)),
    elite: m.elite,
    boss: !!m.boss,
    magicFind: h.stats.magicFind,
    goldFind: h.stats.goldFind,
    gold: m.stats.gold,
  });
  // In the lairs a boss always leaves a set piece; their elites sometimes do.
  if (state.floor > BOSS_FLOOR && (m.boss || (m.elite && chance(state.rng, 0.12)))) {
    const owned = [...Object.values(h.equip), ...h.inventory, ...state.stash].filter(Boolean);
    const piece = pickSetPiece(next(state.rng), h.classId, owned);
    if (piece) drops.items.push({ ...piece, ilvl: floorTier(state.floor) * 3 });
  }
  if (m.boss) {
    const unique = uniqueFrom(m.type);
    const owned = [...Object.values(h.equip), ...h.inventory, ...state.stash].some((i) => i?.unique === unique);
    if (unique && !owned) drops.items.push({ unique, ilvl: floorTier(state.floor) * 3 });
  }
  dropLoot(state, m.x, m.y, drops);
  if (m.boss) {
    if (m.type === "xichdiem") state.bossDefeated = true;
    if (!state.slain.includes(m.type)) state.slain.push(m.type);
    state.lastBoss = m.type;
    state.record.bossKills += 1;
    state.victoryT = 2.5;
    state.exits.push({ id: "exit", kind: "portal", x: m.x, y: m.y });
    for (const o of state.monsters) if (!o.dead && o.summoned) killMonster(state, o);
    for (const root of state.roots) state.map.tiles[idx(state.map, root.i, root.j)] = FLOOR;
    state.roots = [];
  }
}

function dropLoot(state, x, y, drops) {
  const cls = CLASSES[state.hero.classId];
  const place = () => scatter(state, x, y, 0.9, 0.15);
  if (drops.gold > 0) state.drops.push({ id: uid(state, "d"), kind: "gold", v: drops.gold, ...place() });
  if (drops.potion) state.drops.push({ id: uid(state, "d"), kind: "potion", v: 1, ...place() });
  for (const opts of drops.items) {
    const item = makeItem(state.rng, { ...opts, weaponBias: cls.weapons, id: uid(state, "i") });
    state.drops.push({ id: uid(state, "d"), kind: "item", item, ...place() });
    if (item.rarity !== "thuong") emit(state, { k: "drop", rarity: item.rarity, x, y });
  }
}

export function gainXp(state, amount) {
  const h = state.hero;
  if (h.level >= MAX_LEVEL) return;
  h.xp += amount;
  while (h.level < MAX_LEVEL && h.xp >= xpToNext(h.level)) {
    h.xp -= xpToNext(h.level);
    h.level += 1;
    h.skillPoints += 1;
    refreshStats(state);
    h.hp = h.stats.maxHp;
    emit(state, { k: "level", level: h.level, x: h.x, y: h.y });
  }
  if (h.level >= MAX_LEVEL) h.xp = 0;
}

export function heroTakeHit(state, raw, element, level, source) {
  const h = state.hero;
  if (h.dead || h.iframes > 0) return 0;
  let amount = mitigate(raw, element, { armor: h.stats.armor, fireRes: h.stats.fireRes }, level);
  if (h.shield > 0) {
    const absorbed = Math.min(h.shield, amount);
    h.shield -= absorbed;
    amount -= absorbed;
    if (h.bell && (h.bell.left -= Math.min(h.bell.left, absorbed)) <= 0) h.bell = null;
  }
  h.hp -= amount;
  h.hurtT = 0.2;
  emit(state, { k: "dmg", x: h.x, y: h.y, v: amount, foe: false, element });
  if (source?.affixes?.includes("huthuyet") && !source.dead) {
    source.hp = Math.min(source.stats.maxHp, source.hp + amount * 0.4);
  }
  if (h.stats.powers.includes("thanchung") && h.hp > 0 && h.hp < h.stats.maxHp * 0.3 && h.shieldCd <= 0) {
    h.shield = Math.round(h.stats.maxHp * 0.3);
    h.shieldCd = 45;
    emit(state, { k: "shield", x: h.x, y: h.y });
  }
  if (h.hp <= 0 && h.stats.bonuses.includes("lachong3") && !h.lastStand) {
    h.lastStand = true;
    h.hp = Math.round(h.stats.maxHp * 0.3);
    h.iframes = 1.5;
    emit(state, { k: "lastStand", x: h.x, y: h.y });
  }
  if (h.hp <= 0) heroDies(state);
  return amount;
}

function heroDies(state) {
  const h = state.hero;
  if (h.dead) return;
  h.dead = true;
  h.hp = 0;
  h.auras = [];
  h.bell = null;
  h.flurry = null;
  refreshStats(state);
  h.hp = 0;
  state.phase = "dead";
  state.deadT = 0;
  state.record.deaths += 1;
  emit(state, { k: "death", x: h.x, y: h.y });
}

// Wake in the village; the price of dying is a tenth of the gold carried.
export function respawn(state) {
  const h = state.hero;
  const lost = Math.floor(h.gold * 0.1);
  h.gold -= lost;
  state.phase = "play";
  h.dead = false;
  enterTown(state);
  return lost;
}

// ---- monsters ------------------------------------------------------------------------------

function tickMonster(state, m, dt) {
  const h = state.hero;
  const def = MONSTERS[m.type];
  m.cd -= dt;
  m.hitFlash = Math.max(0, m.hitFlash - dt);
  m.stunT = Math.max(0, m.stunT - dt);
  m.slowT = Math.max(0, m.slowT - dt);
  m.rootT = Math.max(0, m.rootT - dt);
  if (m.summonCd > 0) m.summonCd -= dt;
  m.moving = false;
  if (m.burn) {
    m.burnTick += dt;
    m.burn.t -= dt;
    if (m.burnTick >= 0.5) {
      m.burnTick = 0;
      const v = Math.max(1, Math.round(m.burn.dps * 0.5));
      m.hp -= v;
      emit(state, { k: "dmg", x: m.x, y: m.y, v, foe: true, element: "fire", dot: true });
      if (m.hp <= 0) { killMonster(state, m); return; }
    }
    if (m.burn.t <= 0) m.burn = null;
  }
  if (m.boss) { tickBoss(state, m, dt); return; }
  if (m.stunT > 0) return;

  // Đuôi Hồ Ly: ordinary creatures go for the copy left behind.
  const foe = state.decoy && dist(m, state.decoy) < 8 ? state.decoy : h;
  const d = dist(m, foe);
  m.losT -= dt;
  if (m.losT <= 0) {
    m.los = d < 14 && lineClear(state.map, m.x, m.y, foe.x, foe.y);
    m.losT = 0.2;
  }
  if (!m.aggro) {
    if (!h.dead && d < AGGRO_RANGE && m.los) alertPack(state, m);
    else return;
  }

  if (m.affixes.includes("loidien")) {
    m.pulseT -= dt;
    if (m.pulseT <= 0 && d < 6) {
      m.pulseT = 3.5;
      addTelegraph(state, { shape: "circle", x: m.x, y: m.y, r: 2.4, t: 0.7, mult: 0.8, dmg: m.stats.dmg, element: "lightning", level: m.stats.level, look: "lightning" });
    }
  }

  if (m.action) {
    m.action.t -= dt;
    if (m.action.t <= 0) resolveMonsterAction(state, m, def);
    return;
  }

  const intent = decide(def, {
    dist: d,
    los: m.los,
    heroAlive: !h.dead,
    ready: m.cd <= 0,
    summonReady: m.summonCd <= 0,
    minions: def.summon ? state.monsters.filter((o) => !o.dead && o.minionOf === m.id).length : 0,
    id: Number(m.id.slice(1)),
  });
  const speed = m.stats.speed * (m.slowT > 0 ? 1 - m.slowPct : 1) * (m.rootT > 0 ? 0 : 1);
  switch (intent.type) {
    case "attack":
      m.facing = angleTo(m, foe);
      m.action = { kind: def.ai === "brute" ? "slam" : "melee", t: def.windup, angle: m.facing };
      m.cd = m.stats.cd;
      if (def.ai === "brute") {
        const sx = m.x + Math.cos(m.facing) * def.range * 0.6;
        const sy = m.y + Math.sin(m.facing) * def.range * 0.6;
        addTelegraph(state, { shape: "circle", x: sx, y: sy, r: def.aoe, t: def.windup, mult: 1, dmg: m.stats.dmg, element: "physical", level: m.stats.level, look: "slam", src: m.id });
      }
      break;
    case "shoot":
      m.facing = angleTo(m, foe);
      m.action = { kind: "shoot", t: def.windup };
      m.cd = m.stats.cd;
      break;
    case "summon":
      m.action = { kind: "summon", t: 0.7 };
      m.summonCd = def.summon.cd;
      emit(state, { k: "summoning", x: m.x, y: m.y });
      break;
    case "explode":
      m.action = { kind: "explode", t: def.windup };
      break;
    case "chase":
      moveMonsterToward(state, m, foe, speed * dt, d);
      break;
    case "kite": {
      const a = Math.atan2(m.y - foe.y, m.x - foe.x);
      const stepLen = speed * dt;
      if (!moveCircle(state.map, m, Math.cos(a) * stepLen, Math.sin(a) * stepLen, m.r)) {
        const side = Number(m.id.slice(1)) % 2 ? 1 : -1;
        moveCircle(state.map, m, Math.cos(a + side * 1.4) * stepLen, Math.sin(a + side * 1.4) * stepLen, m.r);
      }
      m.facing = angleTo(m, foe);
      m.moving = true;
      break;
    }
    case "surround":
    case "circle": {
      const radius = intent.radius ?? def.range * 0.7;
      const goal = { x: foe.x + Math.cos(intent.angle) * radius, y: foe.y + Math.sin(intent.angle) * radius };
      moveMonsterToward(state, m, goal, speed * dt * (intent.type === "circle" ? 0.5 : 1), dist(m, goal));
      m.facing = angleTo(m, foe);
      break;
    }
    case "hold":
      m.facing = angleTo(m, foe);
      break;
    default:
      break;
  }
}

function moveMonsterToward(state, m, goal, stepLen, d) {
  if (stepLen <= 0 || d < 0.05) return;
  const h = state.hero;
  m.forcePathT = Math.max(0, (m.forcePathT ?? 0) - 1 / 60);
  const direct = m.forcePathT <= 0 && (goal !== h ? lineClear(state.map, m.x, m.y, goal.x, goal.y) : m.los);
  let tx = goal.x;
  let ty = goal.y;
  if (!direct) {
    m.pathT -= 1 / 60;
    if (!m.path || m.pathT <= 0) {
      m.path = findPath(state.map, m, goal, 1500);
      m.pathT = 0.6;
    }
    if (m.path && m.path.length) {
      if (dist(m, m.path[0]) < 0.25) m.path.shift();
      if (m.path.length) { tx = m.path[0].x; ty = m.path[0].y; }
    }
  } else {
    m.path = null;
  }
  const dd = Math.hypot(tx - m.x, ty - m.y) || 1;
  const s = Math.min(stepLen, dd);
  const before = m.x + m.y;
  m.moving = moveCircle(state.map, m, ((tx - m.x) / dd) * s, ((ty - m.y) / dd) * s, m.r);
  if (direct && Math.abs(m.x + m.y - before) < s * 0.2) { m.forcePathT = 1; m.path = null; m.pathT = 0; }
  m.facing = Math.atan2(ty - m.y, tx - m.x);
}

function resolveMonsterAction(state, m, def) {
  const h = state.hero;
  const a = m.action;
  m.action = null;
  if (a.kind === "melee") {
    if (dist(m, h) <= def.range + h.r + 0.3) heroTakeHit(state, rollMonsterHit(state.rng, m.stats.dmg), def.element ?? "physical", m.stats.level, m);
    emit(state, { k: "foeSwing", x: m.x, y: m.y, angle: a.angle, type: m.type });
  } else if (a.kind === "shoot") {
    const ang = m.facing; // where it aimed when it began
    const p = def.proj;
    state.projectiles.push({
      id: uid(state, "p"), owner: "foe", x: m.x + Math.cos(ang) * 0.3, y: m.y + Math.sin(ang) * 0.3,
      vx: Math.cos(ang) * p.speed, vy: Math.sin(ang) * p.speed, r: p.r, life: (def.range + 2) / p.speed,
      dmg: m.stats.dmg, level: m.stats.level, element: def.element ?? "physical", explode: p.explode ?? 0, look: m.type, src: m.id, hit: [],
    });
    emit(state, { k: "foeShoot", x: m.x, y: m.y, type: m.type });
  } else if (a.kind === "summon") {
    const sm = def.summon;
    for (let k = 0; k < sm.count; k++) {
      const spot = scatter(state, m.x, m.y, 1.2, MONSTERS[sm.type].r);
      const minion = spawnMonster(state, sm.type, spot.x, spot.y, [], { minionOf: m.id, summoned: true });
      minion.aggro = true;
    }
    emit(state, { k: "summon", x: m.x, y: m.y });
  } else if (a.kind === "explode") {
    if (dist(m, h) <= def.explode + h.r) heroTakeHit(state, rollMonsterHit(state.rng, m.stats.dmg), def.element ?? "fire", m.stats.level, m);
    emit(state, { k: "explode", x: m.x, y: m.y, r: def.explode, look: "fire" });
    m.summoned = true; // no loot from a self-destruct
    killMonster(state, m);
  }
}

// Keep bodies from stacking on each other or on the hero.
function separate(state) {
  const list = state.monsters.filter((m) => !m.dead && m.aggro);
  const h = state.hero;
  for (let a = 0; a < list.length; a++) {
    const A = list[a];
    for (let b = a + 1; b < list.length; b++) {
      const B = list[b];
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const min = A.r + B.r;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const push = (min - d) / 2;
      const ux = dx / d;
      const uy = dy / d;
      if (!A.boss && !A.fixed) moveCircle(state.map, A, -ux * push, -uy * push, A.r);
      if (!B.boss && !B.fixed) moveCircle(state.map, B, ux * push, uy * push, B.r);
    }
    const dx = A.x - h.x;
    const dy = A.y - h.y;
    const min = A.r + h.r;
    const d2 = dx * dx + dy * dy;
    if (d2 < min * min && d2 > 0) {
      const d = Math.sqrt(d2);
      if (A.boss || A.fixed) moveCircle(state.map, h, (-dx / d) * (min - d), (-dy / d) * (min - d));
      else moveCircle(state.map, A, (dx / d) * (min - d), (dy / d) * (min - d), A.r);
    }
  }
}

// ---- bosses -------------------------------------------------------------------------------

function wakeBoss(state, m) {
  if (m.boss.awake) return;
  m.boss.awake = true;
  m.aggro = true;
  m.boss.gcd = 1.6;
  // A mirroring boss takes on the hero as they are when the fight begins.
  if (BOSSES[m.type].mirror) m.mirror = { classId: state.hero.classId, equip: { ...state.hero.equip } };
  growHearts(state, m);
  emit(state, { k: "bossWake", name: MONSTERS[m.type].name, title: MONSTERS[m.type].title });
}

// Fresh hearts around the boss, at the start of the fight and of every phase.
function growHearts(state, m) {
  const spec = BOSSES[m.type].hearts;
  if (!spec || isShielded(state, m)) return;
  m.burn = null;
  const turn = next(state.rng) * Math.PI * 2;
  for (let k = 0; k < spec.count; k++) {
    let spot = null;
    for (let tries = 0; tries < 30 && !spot; tries++) {
      const a = turn + (k * Math.PI * 2) / spec.count + range(state.rng, -0.5, 0.5);
      const d = range(state.rng, 3.5, 5.5);
      const x = m.x + Math.cos(a) * d;
      const y = m.y + Math.sin(a) * d;
      if (fits(state.map, x, y, MONSTERS[spec.type].r) && lineClear(state.map, m.x, m.y, x, y)) spot = { x, y };
    }
    spot ??= scatter(state, m.x, m.y, 4, MONSTERS[spec.type].r);
    const heart = spawnMonster(state, spec.type, spot.x, spot.y, [], { minionOf: m.id, summoned: true, fixed: true });
    heart.aggro = true;
  }
}

function tickBoss(state, m, dt) {
  const h = state.hero;
  const b = m.boss;
  const def = BOSSES[m.type];
  const d = dist(m, h);
  if (!b.awake) {
    if (!h.dead && d < def.wake) wakeBoss(state, m);
    else return;
  }
  const phase = bossPhase(m.hp / m.stats.maxHp);
  if (phase > b.phase) {
    b.phase = phase;
    b.invuln = 1.8;
    m.action = null;
    b.gcd = 0.4;
    if (phase === 3) b.enraged = true;
    growHearts(state, m);
    emit(state, { k: "phase", phase, name: def.phases[phase - 1], text: def.phaseText[phase - 1], x: m.x, y: m.y });
    if (phase === 2) for (const [id, p] of Object.entries(b.patterns)) if (p.kind === "summon") b.cds[id] = 0;
  }
  const haste = b.enraged ? 1.35 : 1;
  for (const k of Object.keys(b.cds)) b.cds[k] -= dt * haste;
  b.gcd -= dt * haste;
  if (b.invuln > 0) { b.invuln -= dt; return; }
  if (m.action) {
    m.action.t -= dt * haste;
    if (m.action.t <= 0) resolveBossAction(state, m);
    return;
  }
  if (h.dead) return;
  m.facing = angleTo(m, h);
  if (b.gcd <= 0) {
    const id = choosePattern(state.rng, b.phase, d, b.cds, b.patterns);
    if (id) { startBossPattern(state, m, id); return; }
  }
  if (d > def.reach) {
    const speed = m.stats.speed * (b.enraged ? 1.3 : 1) * (m.slowT > 0 ? 1 - m.slowPct : 1);
    moveMonsterToward(state, m, h, speed * dt, d);
  }
}

export function startBossPattern(state, m, id) {
  const p = m.boss.patterns[id];
  const b = m.boss;
  b.cds[id] = p.cd;
  b.gcd = 0.7;
  const angle = angleTo(m, state.hero);
  m.facing = angle;
  m.action = { kind: "boss", pattern: id, t: p.windup, angle };
  BOSS_KINDS[p.kind].start?.(state, m, p, angle);
  emit(state, { k: "bossCast", pattern: id, x: m.x, y: m.y });
}

// What every telegraph of a boss carries.
const bossHit = (m, p) => ({ dmg: m.stats.dmg, level: m.stats.level, src: m.id, t: p.windup, mult: p.mult, element: p.element, look: p.look });

// One entry per pattern kind: start() warns, resolve() (if any) acts when the wind-up ends.
const BOSS_KINDS = {
  cone: {
    start(state, m, p, angle) {
      addTelegraph(state, { ...bossHit(m, p), shape: "cone", x: m.x, y: m.y, angle, range: p.range + m.r * 0.5, arc: p.arc });
    },
  },
  ring: {
    start(state, m, p) {
      addTelegraph(state, { ...bossHit(m, p), shape: "circle", x: m.x, y: m.y, r: p.radius, knock: p.knock });
    },
  },
  breath: {
    start(state, m, p, angle) {
      addTelegraph(state, { ...bossHit(m, p), shape: "cone", x: m.x, y: m.y, angle, range: p.range, arc: p.arc, mult: 0, then: { kind: "breath", duration: p.duration, mult: p.mult } });
    },
  },
  rain: {
    start(state, m, p) {
      const h = state.hero;
      for (let k = 0; k < p.count; k++) {
        const off = k === 0 ? { x: 0, y: 0 } : { x: range(state.rng, -p.spread, p.spread), y: range(state.rng, -p.spread, p.spread) };
        const x = h.x + off.x;
        const y = h.y + off.y;
        if (!floorAt(state.map, x, y)) continue;
        addTelegraph(state, { ...bossHit(m, p), shape: "circle", x, y, r: p.radius, t: p.windup + k * 0.12 });
      }
    },
  },
  flood: {
    start(state, m, p) {
      m.boss.gcd = p.windup + 0.3; // nothing else while the hero runs for dry stone
      addTelegraph(state, { ...bossHit(m, p), shape: "flood", x: m.x, y: m.y, r: p.radius, safe: dryStones(state, m, p) });
    },
  },
  leap: {
    start(state, m, p) {
      const h = state.hero;
      m.action.to = { x: h.x, y: h.y };
      addTelegraph(state, { ...bossHit(m, p), shape: "circle", x: h.x, y: h.y, r: p.radius });
    },
    resolve(state, m, p, a) {
      if (fits(state.map, a.to.x, a.to.y, m.r)) { m.x = a.to.x; m.y = a.to.y; }
    },
  },
  volley: {
    start(state, m, p, angle) {
      addTelegraph(state, { ...bossHit(m, p), shape: "cone", x: m.x, y: m.y, angle, range: p.range, arc: p.arc, mult: 0 });
    },
    resolve(state, m, p, a) {
      for (let k = 0; k < p.count; k++) {
        const ang = a.angle - p.arc / 2 + (p.arc * k) / (p.count - 1);
        state.projectiles.push({
          id: uid(state, "p"), owner: "foe", x: m.x + Math.cos(ang) * 0.4, y: m.y + Math.sin(ang) * 0.4,
          vx: Math.cos(ang) * p.speed, vy: Math.sin(ang) * p.speed, r: 0.2, life: p.range / p.speed,
          dmg: m.stats.dmg.map((v) => v * p.mult), level: m.stats.level, element: p.element, explode: 0, look: "trode", src: m.id, hit: [],
        });
      }
    },
  },
  split: {
    resolve(state, m, p) {
      for (const o of state.monsters) if (o.type === p.type && o.minionOf === m.id) { o.dead = true; o.deathT = 9; }
      const spots = [{ x: m.x, y: m.y }];
      for (let tries = 0; tries < 80 && spots.length <= p.count; tries++) {
        const a = next(state.rng) * Math.PI * 2;
        const d = range(state.rng, 3, 5);
        const x = state.hero.x + Math.cos(a) * d;
        const y = state.hero.y + Math.sin(a) * d;
        if (fits(state.map, x, y, m.r) && spots.every((s) => Math.hypot(x - s.x, y - s.y) > 2.2)) spots.push({ x, y });
      }
      // The real one takes any of the places; its copies take the rest.
      const [mine] = spots.splice(int(state.rng, 0, spots.length - 1), 1);
      m.x = mine.x;
      m.y = mine.y;
      for (const s of spots) {
        const copy = spawnMonster(state, p.type, s.x, s.y, [], { minionOf: m.id, summoned: true, decoy: true });
        copy.aggro = true;
      }
      emit(state, { k: "summon", x: m.x, y: m.y });
    },
  },
  roots: {
    start(state, m, p) {
      const h = state.hero;
      const tiles = [];
      for (let line = 0; line < p.lines; line++) {
        const a = next(state.rng) * Math.PI * 2;
        const d = range(state.rng, 1.8, 3.5);
        const i = Math.floor(h.x + Math.cos(a) * d);
        const j = Math.floor(h.y + Math.sin(a) * d);
        const across = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) ? { i: 0, j: 1 } : { i: 1, j: 0 };
        for (let k = 0; k < p.length; k++) tiles.push({ i: i + across.i * (k - 1), j: j + across.j * (k - 1) });
      }
      m.action.tiles = tiles.filter((t) => isFloor(state.map, t.i, t.j));
      for (const t of m.action.tiles) addTelegraph(state, { shape: "circle", x: t.i + 0.5, y: t.j + 0.5, r: 0.5, t: p.windup, mult: 0, look: "root", src: m.id });
    },
    resolve(state, m, p, a) {
      for (const t of a.tiles) growRoot(state, t.i, t.j, p.life);
    },
  },
  summon: {
    resolve(state, m, p) {
      for (let k = 0; k < p.count; k++) {
        const spot = scatter(state, m.x, m.y, 2.5, MONSTERS[p.type].r);
        const w = spawnMonster(state, p.type, spot.x, spot.y, [], { minionOf: m.id, summoned: true });
        w.aggro = true;
      }
      emit(state, { k: "summon", x: m.x, y: m.y });
    },
  },
};

// One tile of root wall. It never grows on a body, and never cuts any floor off.
export function growRoot(state, i, j, life) {
  const map = state.map;
  if (!isFloor(map, i, j)) return false;
  const cx = i + 0.5;
  const cy = j + 0.5;
  const bodies = [state.hero, ...state.monsters.filter((o) => !o.dead)];
  if (bodies.some((o) => Math.abs(o.x - cx) < o.r + 0.6 && Math.abs(o.y - cy) < o.r + 0.6)) return false;
  map.tiles[idx(map, i, j)] = WALL;
  const reach = flood(map, Math.floor(state.hero.x), Math.floor(state.hero.y));
  if (map.tiles.some((tile, k) => tile === FLOOR && !reach[k])) {
    map.tiles[idx(map, i, j)] = FLOOR;
    return false;
  }
  state.roots.push({ i, j, t: life });
  return true;
}

function tickRoots(state, dt) {
  state.roots = state.roots.filter((root) => {
    root.t -= dt;
    if (root.t > 0) return true;
    state.map.tiles[idx(state.map, root.i, root.j)] = FLOOR;
    return false;
  });
}

// Dry stones for a flood. The first is always near the hero and in plain sight, so there is
// a way out every time; the rest are scattered around.
function dryStones(state, m, p) {
  const h = state.hero;
  const stones = [];
  const good = (x, y) => fits(state.map, x, y, h.r) && Math.hypot(x - m.x, y - m.y) > m.r + p.stone
    && stones.every((s) => Math.hypot(x - s.x, y - s.y) > p.stone * 2);
  const place = (from, lo, hi, seen) => {
    for (let tries = 0; tries < 60; tries++) {
      const a = next(state.rng) * Math.PI * 2;
      const d = range(state.rng, lo, hi);
      const x = from.x + Math.cos(a) * d;
      const y = from.y + Math.sin(a) * d;
      if (good(x, y) && (!seen || lineClear(state.map, from.x, from.y, x, y))) return { x, y, r: p.stone };
    }
    return null;
  };
  stones.push(place(h, 2, 3.5, true) ?? { x: h.x, y: h.y, r: p.stone });
  while (stones.length < p.stones) {
    const s = place(m, 3, 6.5, false);
    if (!s) break;
    stones.push(s);
  }
  return stones;
}

function resolveBossAction(state, m) {
  const a = m.action;
  m.action = null;
  const p = m.boss.patterns[a.pattern];
  BOSS_KINDS[p.kind].resolve?.(state, m, p, a);
}

// ---- telegraphs, fields, projectiles, traps -------------------------------------------------

export function addTelegraph(state, t) {
  state.telegraphs.push({ id: uid(state, "g"), dur: t.t, ...t });
}

export function insideShape(s, x, y, pad = 0) {
  const d = Math.hypot(x - s.x, y - s.y);
  if (s.shape === "circle") return d <= s.r + pad;
  if (s.shape === "flood") return d <= s.r + pad && !s.safe.some((c) => Math.hypot(x - c.x, y - c.y) <= c.r);
  if (d > s.range + pad) return false;
  if (d < 0.6) return true;
  return Math.abs(angleDiff(s.angle, Math.atan2(y - s.y, x - s.x))) <= s.arc / 2;
}

function tickTelegraphs(state, dt) {
  const h = state.hero;
  const keep = [];
  for (const t of state.telegraphs) {
    t.t -= dt;
    if (t.t > 0) { keep.push(t); continue; }
    const src = t.src ? state.monsters.find((m) => m.id === t.src) : null;
    if (src && src.dead && !src.boss && t.look === "slam") continue; // killed mid-swing
    if (t.mult > 0 && !h.dead && insideShape(t, h.x, h.y, h.r * 0.5)) {
      heroTakeHit(state, rollMonsterHit(state.rng, t.dmg, t.mult), t.element, t.level, src);
      if (t.knock && !h.dead && !h.stats.uniques.includes("vayngu")) {
        const a = Math.atan2(h.y - t.y, h.x - t.x);
        const push = t.knock * (1 - Math.max(0, ...h.auras.map((x) => auraEffect(x).knockResist)));
        moveCircle(state.map, h, Math.cos(a) * push, Math.sin(a) * push);
      }
    }
    if (t.then?.kind === "breath") {
      state.fields.push({ id: uid(state, "f"), owner: "foe", shape: "cone", x: t.x, y: t.y, angle: t.angle, range: t.range, arc: t.arc, t: t.then.duration, dur: t.then.duration, tick: 0.25, tt: 0, mult: t.then.mult, dmg: t.dmg, level: t.level, element: "fire", look: "breath" });
    }
    emit(state, { k: "explode", x: t.x, y: t.y, r: t.r ?? 2, look: t.look, shape: t.shape, angle: t.angle, range: t.range, arc: t.arc });
  }
  state.telegraphs = keep;
}

function tickFields(state, dt) {
  const h = state.hero;
  const keep = [];
  for (const f of state.fields) {
    f.t -= dt;
    f.tt -= dt;
    if (f.tt <= 0) {
      f.tt += f.tick;
      if (f.owner === "hero") {
        for (const m of state.monsters) if (!m.dead && insideShape(f, m.x, m.y, m.r)) heroHitMonster(state, m, f.mult, f.element, { slow: f.slow, slowTime: 1, stun: f.stun });
        emit(state, { k: "fieldTick", x: f.x, y: f.y, r: f.r, look: f.look });
      } else if (!h.dead && insideShape(f, h.x, h.y, h.r * 0.5)) {
        heroTakeHit(state, rollMonsterHit(state.rng, f.dmg, f.mult), f.element, f.level, null);
      }
    }
    if (f.t > 0) keep.push(f);
  }
  state.fields = keep;
}

function tickProjectiles(state, dt) {
  const h = state.hero;
  const keep = [];
  for (const p of state.projectiles) {
    p.life -= dt;
    const steps = Math.max(1, Math.ceil((Math.hypot(p.vx, p.vy) * dt) / 0.2));
    let alive = p.life > 0;
    for (let s = 0; s < steps && alive; s++) {
      p.x += (p.vx * dt) / steps;
      p.y += (p.vy * dt) / steps;
      if (!floorAt(state.map, p.x, p.y)) {
        if (p.bounce > 0) { bounce(state.map, p, dt / steps); continue; }
        alive = false;
        burst(state, p);
        break;
      }
      if (p.owner === "hero") {
        for (const m of state.monsters) {
          if (m.dead || p.hit.includes(m.id)) continue;
          if (Math.hypot(m.x - p.x, m.y - p.y) > m.r + p.r) continue;
          // Pháp Sư's spirits and talismans go on to the heart behind the trunk.
          if (p.slips && isShielded(state, m)) continue;
          if (p.explode) { burst(state, p); alive = false; break; }
          p.hit.push(m.id);
          heroHitMonster(state, m, p.mult, p.element);
          if (p.pierce-- <= 0) { alive = false; break; }
        }
      } else if (!h.dead && Math.hypot(h.x - p.x, h.y - p.y) <= h.r + p.r) {
        const src = state.monsters.find((m) => m.id === p.src);
        if (p.explode) burst(state, p);
        else heroTakeHit(state, rollMonsterHit(state.rng, p.dmg), p.element, p.level, src);
        alive = false;
      }
    }
    if (alive) keep.push(p);
    else if (p.life <= 0 && p.explode && !p.burst) burst(state, p);
  }
  state.projectiles = keep;
}

// Kim Quy, four pieces: an arrow that meets a wall turns off it, and may strike again.
function bounce(map, p, dt) {
  const x = p.x - p.vx * dt;
  const y = p.y - p.vy * dt;
  const hitX = !floorAt(map, p.x, y);
  const hitY = !floorAt(map, x, p.y);
  if (hitX || !hitY) p.vx = -p.vx;
  if (hitY || !hitX) p.vy = -p.vy;
  p.x = x;
  p.y = y;
  p.bounce -= 1;
  p.hit = [];
}

function burst(state, p) {
  if (!p.explode || p.burst) return;
  p.burst = true;
  if (p.owner === "hero") {
    aoeOnFoes(state, p.x, p.y, p.explode, p.mult, p.element);
  } else {
    const h = state.hero;
    if (!h.dead && Math.hypot(h.x - p.x, h.y - p.y) <= p.explode + h.r) {
      const src = state.monsters.find((m) => m.id === p.src);
      heroTakeHit(state, rollMonsterHit(state.rng, p.dmg), p.element, p.level, src);
    }
  }
  emit(state, { k: "explode", x: p.x, y: p.y, r: p.explode, look: p.element === "fire" ? "fire" : "spirit" });
}

function tickTraps(state, dt) {
  const keep = [];
  for (const t of state.traps) {
    t.arm -= dt;
    t.life -= dt;
    let sprung = false;
    if (t.arm <= 0) {
      if (state.monsters.some((m) => !m.dead && Math.hypot(m.x - t.x, m.y - t.y) < 0.9 + m.r)) {
        aoeOnFoes(state, t.x, t.y, t.r, t.mult, "physical", { root: t.root });
        emit(state, { k: "explode", x: t.x, y: t.y, r: t.r, look: "spikes" });
        sprung = true;
      }
    }
    if (!sprung && t.life > 0) keep.push(t);
  }
  state.traps = keep;
}

// ---- loot & inventory ------------------------------------------------------------------------

function pickupDrops(state) {
  const h = state.hero;
  if (h.dead) return;
  const keep = [];
  for (const d of state.drops) {
    const near = Math.hypot(d.x - h.x, d.y - h.y) < 0.75;
    if (!near || !takeDrop(state, d, false)) keep.push(d);
  }
  state.drops = keep;
}

function takeDrop(state, d, manual) {
  const h = state.hero;
  if (d.kind === "gold") {
    h.gold += d.v;
    state.record.gold += d.v;
    emit(state, { k: "pickup", kind: "gold", v: d.v, x: d.x, y: d.y });
    return true;
  }
  if (d.kind === "potion") {
    if (h.potions >= MAX_POTIONS) return false;
    h.potions += 1;
    emit(state, { k: "pickup", kind: "potion", x: d.x, y: d.y });
    return true;
  }
  if (!manual && d.item.rarity === "thuong" && !state.options.pickupCommon) return false;
  if (h.inventory.length >= INVENTORY_SIZE) {
    if (manual || (state.t - (h.fullT ?? -9)) > 3) { h.fullT = state.t; emit(state, { k: "full" }); }
    return false;
  }
  h.inventory.push(d.item);
  emit(state, { k: "pickup", kind: "item", name: d.item.name, rarity: d.item.rarity, x: d.x, y: d.y });
  return true;
}

export function equipItem(state, itemId, slot = null) {
  const h = state.hero;
  const k = h.inventory.findIndex((i) => i.id === itemId);
  if (k < 0) return { ok: false, why: "missing" };
  const item = h.inventory[k];
  if (item.req > h.level) return { ok: false, why: "level" };
  if (item.slot === "weapon" && !CLASSES[h.classId].weapons.includes(itemBaseType(item))) return { ok: false, why: "class" };
  if (item.set && (setById(item.set)?.classId ?? h.classId) !== h.classId) return { ok: false, why: "class" };
  let target = slot;
  if (!target) {
    if (item.slot === "ring") target = !h.equip.ring1 ? "ring1" : !h.equip.ring2 ? "ring2" : "ring1";
    else target = item.slot;
  }
  if (!itemSlotFits(item.slot, target)) return { ok: false, why: "slot" };
  h.inventory.splice(k, 1);
  const old = h.equip[target];
  h.equip[target] = item;
  if (old) h.inventory.splice(k, 0, old);
  refreshStats(state);
  emit(state, { k: "equip", name: item.name });
  return { ok: true };
}

// Weapon bases share their id with their weapon type (kiem, riu, truong, no).
export function itemBaseType(item) {
  return item.base;
}

export function unequip(state, slot) {
  const h = state.hero;
  if (!EQUIP_SLOTS.includes(slot) || !h.equip[slot]) return false;
  if (h.inventory.length >= INVENTORY_SIZE) { emit(state, { k: "full" }); return false; }
  h.inventory.push(h.equip[slot]);
  h.equip[slot] = null;
  refreshStats(state);
  return true;
}

export function sellItem(state, itemId) {
  const h = state.hero;
  const k = h.inventory.findIndex((i) => i.id === itemId);
  if (k < 0 || state.floor !== 0) return 0;
  const [item] = h.inventory.splice(k, 1);
  h.gold += item.value;
  emit(state, { k: "sell", v: item.value });
  return item.value;
}

export function buyItem(state, itemId) {
  const h = state.hero;
  const k = state.vendor.stock.findIndex((i) => i.id === itemId);
  if (k < 0 || state.floor !== 0) return { ok: false, why: "missing" };
  const item = state.vendor.stock[k];
  if (h.gold < item.price) return { ok: false, why: "gold" };
  if (h.inventory.length >= INVENTORY_SIZE) return { ok: false, why: "full" };
  h.gold -= item.price;
  state.vendor.stock.splice(k, 1);
  const bought = { ...item };
  delete bought.price;
  h.inventory.push(bought);
  emit(state, { k: "buy", name: item.name });
  return { ok: true };
}

export function buyPotion(state) {
  const h = state.hero;
  const price = POTION_PRICE + 4 * (h.level - 1);
  if (h.gold < price || h.potions >= MAX_POTIONS || state.floor !== 0) return false;
  h.gold -= price;
  h.potions += 1;
  emit(state, { k: "buy", name: "potion" });
  return true;
}
export const potionPrice = (state) => POTION_PRICE + 4 * (state.hero.level - 1);

export function toStash(state, itemId) {
  const h = state.hero;
  const k = h.inventory.findIndex((i) => i.id === itemId);
  if (k < 0 || state.stash.length >= STASH_SIZE || state.floor !== 0) return false;
  state.stash.push(...h.inventory.splice(k, 1));
  return true;
}

export function fromStash(state, itemId) {
  const h = state.hero;
  const k = state.stash.findIndex((i) => i.id === itemId);
  if (k < 0 || h.inventory.length >= INVENTORY_SIZE || state.floor !== 0) return false;
  h.inventory.push(...state.stash.splice(k, 1));
  return true;
}

export function dropItem(state, itemId) {
  const h = state.hero;
  const k = h.inventory.findIndex((i) => i.id === itemId);
  if (k < 0) return false;
  const [item] = h.inventory.splice(k, 1);
  state.drops.push({ id: uid(state, "d"), kind: "item", item, x: h.x, y: h.y + 0.6 });
  return true;
}

export function spendSkillPoint(state, slot) {
  const h = state.hero;
  if (h.skillPoints <= 0 || !skillUnlocked(h.level, slot) || h.ranks[slot] >= MAX_RANK) return false;
  h.ranks[slot] += 1;
  h.skillPoints -= 1;
  // An aura that is on grows with its skill at once.
  const id = CLASSES[h.classId].skills[slot].aura;
  const on = id && h.auras.find((a) => a.id === id);
  if (on) { on.rank = h.ranks[slot]; refreshStats(state); }
  return true;
}

export function bindRightClick(state, slot) {
  if (slot >= 0 && slot < 4) state.hero.rmb = slot;
}

// ---- interaction ------------------------------------------------------------------------------

export function interactables(state) {
  const list = [];
  if (state.floor === 0) for (const n of state.map.npcs) list.push({ id: n.id, kind: "npc", x: n.x, y: n.y, panel: n.panel, name: n.name });
  for (const e of state.exits) list.push(e);
  for (const c of state.chests) if (!c.opened) list.push({ id: c.id, kind: "chest", x: c.x, y: c.y });
  for (const d of state.drops) list.push({ id: d.id, kind: "drop", x: d.x, y: d.y });
  return list;
}

export const interactableById = (state, id) => interactables(state).find((x) => x.id === id);

export function nearestInteractable(state, within = INTERACT_RANGE) {
  const h = state.hero;
  let best = null;
  let bestD = within;
  for (const x of interactables(state)) {
    const d = dist(h, x);
    if (d <= bestD) { best = x; bestD = d; }
  }
  return best;
}

function doInteract(state, target) {
  if (target.kind === "npc") { emit(state, { k: "open", panel: target.panel }); return; }
  if (target.kind === "drop") {
    const d = state.drops.find((x) => x.id === target.id);
    if (d && takeDrop(state, d, true)) state.drops = state.drops.filter((x) => x !== d);
    return;
  }
  if (target.kind === "chest") {
    const c = state.chests.find((x) => x.id === target.id);
    c.opened = true;
    const lvl = Math.max(1, floorTier(state.floor) * 3);
    dropLoot(state, c.x, c.y, {
      gold: int(state.rng, 10, 25) * floorTier(state.floor),
      potion: chance(state.rng, 0.5),
      items: [{ ilvl: lvl, floorBonus: 1 }, ...(chance(state.rng, 0.5) ? [{ ilvl: lvl }] : [])],
    });
    emit(state, { k: "chest", x: c.x, y: c.y });
    return;
  }
  if (target.kind === "portal") { enterTown(state); return; }
  if (target.kind === "stairs") enterFloor(state, state.floor + 1);
}

// Use the dragon-vein well: go down to any floor reached so far (or the first).
export function descend(state, n) {
  if (state.floor !== 0) return false;
  if (!floorOpen(state, n)) return false;
  enterFloor(state, n);
  return true;
}

// ---- vision ------------------------------------------------------------------------------

export function updateVision(state) {
  const map = state.map;
  if (map.town) return;
  const h = state.hero;
  const vis = state.visible;
  vis.fill(0);
  const R = h.stats.uniques.includes("maotro") ? VISION_ASH : VISION;
  const i0 = Math.max(0, Math.floor(h.x - R));
  const i1 = Math.min(map.w - 1, Math.floor(h.x + R));
  const j0 = Math.max(0, Math.floor(h.y - R));
  const j1 = Math.min(map.h - 1, Math.floor(h.y + R));
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const cx = i + 0.5;
      const cy = j + 0.5;
      const d = Math.hypot(cx - h.x, cy - h.y);
      if (d > R) continue;
      // Aim just short of the tile centre so wall faces count as seen.
      const k = d > 0.6 ? (d - 0.6) / d : 0;
      const tx = h.x + (cx - h.x) * k;
      const ty = h.y + (cy - h.y) * k;
      if (d <= 1.5 || lineClear(map, h.x, h.y, tx, ty, 0.3)) {
        vis[j * map.w + i] = 1;
        state.explored[j * map.w + i] = 1;
      }
    }
  }
}

export const tileVisible = (state, x, y) => {
  const i = Math.floor(x);
  const j = Math.floor(y);
  if (!state.map || i < 0 || j < 0 || i >= state.map.w || j >= state.map.h) return false;
  return state.visible[j * state.map.w + i] === 1;
};

// Tro Đế puts the lights out in its last phase.
export const isDark = (state) => state.monsters.some((m) => m.boss && !m.dead && m.boss.phase === BOSSES[m.type].darkPhase);

export const aliveMonsters = (state) => state.monsters.filter((m) => !m.dead);
export const bossOf = (state) => state.monsters.find((m) => m.boss);
export { isFloor };
