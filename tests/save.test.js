import test from "node:test";
import assert from "node:assert/strict";
import { fromJSON, restore, sanitize, SAVE_VERSION, serialize, toJSON } from "../src/core/save.js";
import { makeItem } from "../src/core/loot.js";
import { makeRng } from "../src/core/rng.js";
import { createGame, enterFloor, equipItem } from "../src/core/world.js";
import { levelTo, runBot } from "./support/play.js";

function played() {
  const s = createGame({ seed: 77, classId: "xathu", name: "Mai" });
  enterFloor(s, 1);
  runBot(s, { seconds: 60 });
  levelTo(s, 4);
  const r = makeRng(3);
  const ring = makeItem(r, { ilvl: 4, rarity: "quy", base: "nhan", id: "ring-a" });
  s.hero.inventory.push(ring);
  equipItem(s, "ring-a");
  s.stash.push(makeItem(r, { ilvl: 3, rarity: "tinh", id: "stash-a" }));
  s.hero.gold = 321;
  return s;
}

test("a save survives the round trip through JSON", () => {
  const s = played();
  const back = fromJSON(toJSON(s));
  assert.ok(back);
  for (const key of ["classId", "name", "level", "xp", "gold", "potions", "skillPoints", "rmb"]) assert.deepEqual(back.hero[key], s.hero[key], key);
  assert.deepEqual(back.hero.ranks, s.hero.ranks);
  assert.deepEqual(back.hero.equip, Object.fromEntries(Object.entries(serialize(s).hero.equip)));
  assert.deepEqual(back.hero.inventory, s.hero.inventory);
  assert.deepEqual(back.stash, s.stash);
  assert.equal(back.maxFloor, s.maxFloor);
  assert.equal(back.floor, s.floor, "resumes on the same floor");
  assert.equal(back.seed, s.seed);
  assert.equal(back.hero.hp, back.hero.stats.maxHp);
  assert.deepEqual(serialize(back).hero, serialize(s).hero);
});

test("bad saves are rejected or cleaned, never trusted", () => {
  const good = serialize(played());
  assert.equal(sanitize(null), null);
  assert.equal(sanitize({ ...good, v: SAVE_VERSION + 1 }), null, "unknown version");
  assert.equal(sanitize({ ...good, hero: { ...good.hero, classId: "necro" } }), null, "unknown class");
  assert.equal(fromJSON("{not json"), null);

  const junk = structuredClone(good);
  junk.hero.level = 999;
  junk.hero.gold = -50;
  junk.hero.potions = 1e9;
  junk.hero.ranks = [9, "x", 3, 3];
  junk.hero.name = "x".repeat(200);
  junk.hero.inventory.push({ base: "kiem", slot: "weapon", rarity: "than", ilvl: 1, affixes: [{ id: "dmgPct", v: 1e6 }] }, "garbage", null);
  junk.hero.equip.head = junk.hero.equip.ring1; // a ring on the head
  junk.maxFloor = 99;
  junk.floor = 50;
  const clean = sanitize(junk);
  assert.equal(clean.hero.level, 20);
  assert.equal(clean.hero.gold, 0);
  assert.equal(clean.hero.potions, 12);
  assert.deepEqual(clean.hero.ranks, [5, 0, 3, 3]);
  assert.equal(clean.hero.name.length, 16);
  assert.equal(clean.hero.inventory.length, good.hero.inventory.length, "broken items dropped");
  assert.equal(clean.hero.equip.head, null, "ring removed from the head slot");
  assert.equal(clean.maxFloor, 4);
  assert.equal(clean.floor, 4);
  const s = restore(junk);
  assert.ok(s && s.floor === 4 && s.hero.level === 20);
});

test("skills above the hero's level are reset on load", () => {
  const save = serialize(createGame({ seed: 1 }));
  save.hero.ranks = [2, 3, 3, 3];
  const clean = sanitize(save);
  assert.deepEqual(clean.hero.ranks, [2, 0, 0, 0], "level 1 has only skill 1");
});
