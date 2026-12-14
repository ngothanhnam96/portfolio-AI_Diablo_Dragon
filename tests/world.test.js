import test from "node:test";
import assert from "node:assert/strict";
import { CLASSES, SKILL_LEVELS, skillCost } from "../src/core/classes.js";
import { makeItem } from "../src/core/loot.js";
import { makeRng } from "../src/core/rng.js";
import {
  buyItem, buyPotion, canCast, castSkill, createGame, descend, enterFloor, equipItem, fromStash, gainXp,
  INVENTORY_SIZE, interactables, POTION_HEAL, respawn, sellItem, spawnMonster, spendSkillPoint, step, toStash,
  updateVision,
} from "../src/core/world.js";
import { fingerprint, levelTo, runBot } from "./support/play.js";

const DT = 1 / 60;
const run = (state, seconds, input = {}) => { for (let t = 0; t < seconds; t += DT) step(state, DT, input); };

// An open 20×20 room to fight in, away from the generated floors.
function arena(state) {
  enterFloor(state, 1);
  const w = 20;
  state.map = { ...state.map, w, h: w, tiles: Array.from({ length: w * w }, (_, k) => (k % w > 0 && k % w < w - 1 && k >= w && k < w * (w - 1) ? 1 : 0)), decor: [] };
  state.monsters = [];
  state.exits = [];
  state.chests = [];
  state.explored = new Uint8Array(w * w);
  state.visible = new Uint8Array(w * w);
  state.hero.x = 10;
  state.hero.y = 10;
  updateVision(state);
  return state;
}

test("a new game starts in the village at full health with the starting kit", () => {
  for (const classId of Object.keys(CLASSES)) {
    const s = createGame({ seed: 1, classId, name: "Thử" });
    assert.equal(s.floor, 0);
    assert.equal(s.hero.hp, s.hero.stats.maxHp);
    assert.ok(s.hero.equip.weapon && CLASSES[classId].weapons.includes(s.hero.equip.weapon.base));
    assert.deepEqual(s.hero.ranks, [1, 0, 0, 0]);
    assert.equal(s.vendor.stock.length, 8);
    assert.deepEqual(interactables(s).filter((x) => x.kind === "npc").map((x) => x.id).sort(), ["elder", "stash", "vendor", "well"]);
  }
});

test("the well only opens floors already reached", () => {
  const s = createGame({ seed: 2 });
  assert.equal(descend(s, 2), false);
  assert.equal(descend(s, 1), true);
  assert.equal(s.floor, 1);
  assert.ok(s.monsters.length > 10);
  assert.ok(s.monsters.every((m) => m.hp === m.stats.maxHp && !m.aggro));
});

test("a basic attack hurts the monster in front, not the one behind", () => {
  const s = arena(createGame({ seed: 3, classId: "lactuong" }));
  const front = spawnMonster(s, "linhgom", 11.2, 10, []);
  const back = spawnMonster(s, "linhgom", 8.8, 10, []);
  step(s, DT, { attack: front.id });
  assert.ok(front.hp < front.stats.maxHp, "front monster hit");
  assert.equal(back.hp, back.stats.maxHp, "monster behind untouched");
  assert.ok(s.hero.res > CLASSES.lactuong.resource.start, "Chí Khí builds on hits");
});

test("ranged heroes walk into range and their shots fly", () => {
  const s = arena(createGame({ seed: 3, classId: "xathu" }));
  const m = spawnMonster(s, "linhgom", 16, 16, []);
  m.stunT = 99;
  run(s, 3, { attack: m.id });
  assert.ok(m.hp < m.stats.maxHp);
});

test("skills check level, rank, resource and cooldown, and spend what they cost", () => {
  const s = arena(createGame({ seed: 4, classId: "phapsu" }));
  assert.equal(canCast(s, 1), "locked", "skill 2 needs level 2");
  const sk = CLASSES.phapsu.skills[0];
  const before = s.hero.res;
  assert.equal(castSkill(s, 0, 15, 10), true);
  assert.equal(s.hero.res, before - skillCost(sk, 1));
  assert.equal(s.projectiles.length, 1);
  s.hero.busy = 0;
  s.hero.res = 3;
  assert.equal(canCast(s, 0), "resource");
  levelTo(s, SKILL_LEVELS[3]);
  assert.ok(s.hero.skillPoints >= 3);
  assert.ok(spendSkillPoint(s, 3));
  s.hero.res = 100;
  s.hero.busy = 0;
  assert.equal(castSkill(s, 3, 13, 10), true);
  assert.equal(canCast(s, 3), "cooldown");
  assert.equal(s.fields.length, 1);
});

test("every skill of every class can be cast in an open room and lands on a monster", () => {
  for (const classId of Object.keys(CLASSES)) {
    for (let slot = 0; slot < 4; slot++) {
      const s = arena(createGame({ seed: 5, classId }));
      levelTo(s, 6);
      s.hero.ranks = [1, 1, 1, 1];
      s.hero.res = s.hero.stats.maxRes;
      const sk = CLASSES[classId].skills[slot];
      const m = spawnMonster(s, "dongtuong", 12, 10, []);
      m.stunT = 99;
      const hp0 = m.hp;
      assert.equal(castSkill(s, slot, 12, 10), true, `${classId} ${sk.id}`);
      if (sk.kind === "buff") { assert.ok(s.hero.buffs.length); continue; }
      if (sk.kind === "bell") { assert.ok(s.hero.shield > 0 && s.hero.bell); continue; }
      if (sk.kind === "aura") { assert.deepEqual(s.hero.auras.map((a) => a.id), [sk.aura]); continue; }
      if (sk.kind === "trap") { s.traps[0].x = m.x; s.traps[0].y = m.y; }
      run(s, 2.5);
      assert.ok(m.hp < hp0, `${classId} ${sk.id} did no damage`);
    }
  }
});

test("monsters notice the hero, close in and hit back", () => {
  const s = arena(createGame({ seed: 6, classId: "phapsu" }));
  const m = spawnMonster(s, "linhgom", 15, 10, []);
  run(s, 4);
  assert.ok(m.aggro);
  assert.ok(Math.hypot(m.x - s.hero.x, m.y - s.hero.y) < 1.6, "it walked up to the hero");
  assert.ok(s.hero.hp < s.hero.stats.maxHp, "and hit");
});

test("potions heal 45% and have a cooldown; levelling up refills and grants a point", () => {
  const s = createGame({ seed: 7 });
  enterFloor(s, 1);
  s.hero.hp = 10;
  const pots = s.hero.potions;
  step(s, DT, { potion: true });
  assert.equal(s.hero.potions, pots - 1);
  assert.equal(Math.round(s.hero.hp), Math.round(Math.min(s.hero.stats.maxHp, 10 + s.hero.stats.maxHp * POTION_HEAL)));
  step(s, DT, { potion: true });
  assert.equal(s.hero.potions, pots - 1, "cooldown");
  s.hero.hp = 1;
  gainXp(s, 10000);
  assert.ok(s.hero.level > 1);
  assert.equal(s.hero.hp, s.hero.stats.maxHp);
  assert.equal(s.hero.skillPoints, s.hero.level - 1);
});

test("gear rules: level requirement and weapon type by class", () => {
  const s = createGame({ seed: 8, classId: "phapsu" });
  const r = makeRng(1);
  const sword = makeItem(r, { ilvl: 1, rarity: "thuong", base: "kiem", id: "x1" });
  const bigHat = makeItem(r, { ilvl: 9, rarity: "thuong", base: "mu", id: "x2" });
  const staff = makeItem(r, { ilvl: 2, rarity: "quy", base: "truong", id: "x3" });
  s.hero.inventory.push(sword, bigHat, staff);
  assert.equal(equipItem(s, "x1").why, "class");
  assert.equal(equipItem(s, "x2").why, "level");
  const old = s.hero.equip.weapon;
  assert.equal(equipItem(s, "x3").ok, true);
  assert.equal(s.hero.equip.weapon.id, "x3");
  assert.ok(s.hero.inventory.includes(old), "the old weapon goes back to the bag");
});

test("the vendor, the stash and dying in the dungeon", () => {
  const s = createGame({ seed: 9 });
  const item = s.vendor.stock[0];
  s.hero.gold = item.price - 1;
  assert.equal(buyItem(s, item.id).why, "gold");
  s.hero.gold = item.price + 100;
  assert.equal(buyItem(s, item.id).ok, true);
  assert.equal(s.hero.gold, 100);
  const bought = s.hero.inventory.find((i) => i.id === item.id);
  assert.ok(bought && bought.price === undefined);
  assert.equal(sellItem(s, item.id), item.value);
  s.hero.potions = 0;
  assert.ok(buyPotion(s));
  assert.equal(s.hero.potions, 1);
  const thing = makeItem(makeRng(2), { ilvl: 1, id: "keep" });
  s.hero.inventory.push(thing);
  assert.ok(toStash(s, "keep") && s.stash.length === 1);
  assert.ok(fromStash(s, "keep") && s.hero.inventory.some((i) => i.id === "keep"));
  s.hero.inventory.length = 0;
  for (let k = 0; k < INVENTORY_SIZE; k++) s.hero.inventory.push({ ...thing, id: `f${k}` });
  assert.equal(buyItem(s, s.vendor.stock[0].id).ok, false, "full bag");

  enterFloor(s, 1);
  s.hero.gold = 500;
  s.hero.hp = 1;
  const m = spawnMonster(s, "linhgom", s.hero.x + 0.8, s.hero.y, []);
  m.aggro = true;
  run(s, 3);
  assert.equal(s.phase, "dead");
  const lost = respawn(s);
  assert.equal(lost, 50);
  assert.equal(s.hero.gold, 450);
  assert.equal(s.floor, 0);
  assert.equal(s.phase, "play");
  assert.equal(s.hero.hp, s.hero.stats.maxHp);
});

test("the simulation is deterministic: same seed and inputs, same game", () => {
  const play = (seed) => {
    const s = createGame({ seed, classId: "lactuong" });
    enterFloor(s, 1);
    runBot(s, { seconds: 45 });
    return fingerprint(s);
  };
  assert.equal(play(31), play(31));
  assert.notEqual(play(31), play(32));
});

test("walking out of sight leaves explored tiles explored but not visible", () => {
  const s = createGame({ seed: 10 });
  enterFloor(s, 1);
  const k = Math.floor(s.hero.y) * s.map.w + Math.floor(s.hero.x);
  assert.equal(s.visible[k], 1);
  assert.equal(s.explored[k], 1);
  const seenAtStart = s.explored.reduce((a, b) => a + b, 0);
  assert.ok(seenAtStart > 10 && seenAtStart < s.map.tiles.reduce((a, b) => a + b, 0), "fog covers most of the floor");
  s.hero.x = s.map.stairs.x;
  s.hero.y = s.map.stairs.y;
  updateVision(s);
  assert.equal(s.visible[k], 0);
  assert.equal(s.explored[k], 1);
});
