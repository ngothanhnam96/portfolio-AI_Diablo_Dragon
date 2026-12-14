import test from "node:test";
import assert from "node:assert/strict";
import { BOSS_FLOOR, floorOpen, LAIRS } from "../src/core/floors.js";
import { fits, lineClear } from "../src/core/grid.js";
import { itemProblems, makeItem } from "../src/core/loot.js";
import { MONSTERS } from "../src/core/monsters.js";
import { makeRng } from "../src/core/rng.js";
import { restore, serialize } from "../src/core/save.js";
import { activeBonuses, SETS } from "../src/core/sets.js";
import {
  bossOf, createGame, descend, enterFloor, equipItem, heroHitMonster, insideShape, startBossPattern, step,
} from "../src/core/world.js";
import { heroLook } from "../src/ui/look.js";
import { drawMonster } from "../src/ui/sprites.js";
import { kitOut, levelTo, runBot } from "./support/play.js";
import { recorder } from "./support/paint.js";

const DT = 1 / 60;

function lair(n, seed = 1, classId = "lactuong") {
  const s = createGame({ seed, classId });
  levelTo(s, 12);
  s.bossDefeated = true;
  enterFloor(s, n);
  s.monsters = s.monsters.filter((m) => m.boss);
  const boss = bossOf(s);
  boss.boss.awake = true;
  boss.boss.gcd = 99;
  s.hero.x = boss.x - 3.5;
  s.hero.y = boss.y;
  return { s, boss };
}

const give = (s, set, piece, ilvl = 10) => {
  const item = makeItem(makeRng(5), { set, piece, ilvl, id: `${set}-${piece}` });
  s.hero.inventory.push(item);
  return item;
};

test("the lairs stay shut until the dragon has fallen", () => {
  const s = createGame({ seed: 1 });
  s.maxFloor = BOSS_FLOOR;
  assert.equal(descend(s, 5), false);
  assert.equal(floorOpen(s, 5), false);
  s.bossDefeated = true;
  assert.equal(descend(s, 5), true);
  assert.equal(s.floor, 5);
  assert.equal(s.maxFloor, BOSS_FLOOR, "a lair is not a deeper floor");
  assert.equal(restore(serialize(s)).floor, 5);
  const forged = serialize(s);
  forged.bossDefeated = false;
  assert.ok(restore(forged).floor <= BOSS_FLOOR, "a save cannot open a lair by itself");
});

test("every lair has its demon waiting, on every seed", () => {
  for (const f of LAIRS) {
    for (let seed = 1; seed <= 20; seed++) {
      const s = createGame({ seed });
      s.bossDefeated = true;
      enterFloor(s, f.n);
      const boss = bossOf(s);
      assert.equal(boss.type, f.boss);
      assert.ok(fits(s.map, boss.x, boss.y, boss.r), `${f.name} seed ${seed}`);
    }
  }
});

test("a flood always leaves a dry stone the hero can reach in time", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const { s, boss } = lair(5, seed);
    startBossPattern(s, boss, "flood");
    const g = s.telegraphs.find((t) => t.shape === "flood");
    const [first] = g.safe;
    assert.ok(Math.hypot(first.x - s.hero.x, first.y - s.hero.y) < s.hero.stats.speed * g.t * 0.6, `seed ${seed}`);
    assert.ok(fits(s.map, first.x, first.y, s.hero.r) && lineClear(s.map, s.hero.x, s.hero.y, first.x, first.y));
    assert.equal(insideShape(g, first.x, first.y), false, "dry");
  }
});

test("standing on a stone avoids the flood; standing in the water does not", () => {
  for (const onStone of [true, false]) {
    const { s, boss } = lair(5, 3);
    startBossPattern(s, boss, "flood");
    const g = s.telegraphs[0];
    s.hero.x = onStone ? g.safe[0].x : boss.x;
    s.hero.y = onStone ? g.safe[0].y : boss.y + boss.r + 1;
    boss.stunT = 99;
    boss.boss.invuln = 99;
    const hp = s.hero.hp;
    for (let t = 0; t < 2.4; t += DT) step(s, DT, {});
    assert.equal(s.hero.hp === hp, onStone, onStone ? "stone" : "water");
  }
});

test("set pieces are valid items, and faked ones are not", () => {
  const r = makeRng(9);
  for (const [set, def] of Object.entries(SETS)) {
    for (const p of def.pieces) {
      for (let ilvl = 1; ilvl <= 20; ilvl++) assert.deepEqual(itemProblems(makeItem(r, { set, piece: p.id, ilvl })), []);
    }
  }
  const good = makeItem(r, { set: "phudong", piece: "non", ilvl: 5 });
  assert.ok(itemProblems({ ...good, set: "nobody" }).length);
  assert.ok(itemProblems({ ...good, piece: "giap" }).length);
  assert.ok(itemProblems({ ...makeItem(r, { ilvl: 5, rarity: "quy" }), set: "phudong" }).length);
});

test("Phù Đổng gives more armour at two pieces and the fire trail at four", () => {
  const { s } = lair(5);
  s.hero.res = 100;
  give(s, "phudong", "non");
  give(s, "phudong", "giap");
  assert.ok(equipItem(s, "phudong-non").ok);
  const one = s.hero.stats.armor;
  assert.ok(equipItem(s, "phudong-giap").ok);
  assert.deepEqual(s.hero.stats.bonuses, ["phudong2"]);
  assert.ok(s.hero.stats.armor > one * 1.2);
  for (const p of ["gang", "ung"]) { give(s, "phudong", p); assert.ok(equipItem(s, `phudong-${p}`).ok); }
  assert.deepEqual(activeBonuses(Object.values(s.hero.equip).filter(Boolean)), ["phudong2", "phudong4"]);
  assert.equal(heroLook(s.hero).head.glow, "#4fd67a");
  s.hero.ranks = [1, 1, 0, 0];
  s.hero.busy = 0;
  step(s, DT, { cast: { slot: 1, x: s.hero.x, y: s.hero.y + 4 } });
  for (let t = 0; t < 0.6; t += DT) step(s, DT, {});
  assert.ok(s.fields.some((f) => f.look === "trail"), "the leap burns behind it");
});

test("a class set cannot be worn by another class", () => {
  const s = createGame({ seed: 2, classId: "phapsu" });
  levelTo(s, 12);
  give(s, "phudong", "non");
  assert.equal(equipItem(s, "phudong-non").why, "class");
});

test("every creature has a drawing of its own", () => {
  const paint = (type) => {
    const { ctx, text } = recorder();
    drawMonster(ctx, 0, 0, { type, x: 1, y: 1, r: MONSTERS[type].r, facing: 0, moving: false, action: null, dead: false, hitFlash: 0, stunT: 0, rootT: 0, hp: 1, boss: MONSTERS[type].boss ? { phase: 1, invuln: 0 } : null }, 0);
    return text();
  };
  const seen = new Map();
  for (const type of Object.keys(MONSTERS)) {
    const log = paint(type);
    assert.ok(!seen.has(log), `${type} looks like ${seen.get(log)}`);
    assert.ok(!log.includes("NaN") && !log.includes("undefined"), type);
    seen.set(log, type);
  }
});

test("a geared hero can beat Ngư Tinh, and it leaves a set piece", () => {
  for (const classId of ["lactuong", "phapsu", "xathu"]) {
    const s = createGame({ seed: 1, classId });
    levelTo(s, 14);
    kitOut(s, 14);
    s.hero.potions = 12;
    s.bossDefeated = true;
    enterFloor(s, 5);
    let won = false;
    runBot(s, { seconds: 600, stop: (_, events) => (won ||= events.some((e) => e.k === "victory")) });
    assert.ok(won, `${classId} lost (${s.phase})`);
    assert.ok(s.slain.includes("ngutinh"));
    if (classId === "lactuong") assert.ok([...s.drops.map((d) => d.item), ...s.hero.inventory].some((i) => i?.set === "phudong"));
  }
});
