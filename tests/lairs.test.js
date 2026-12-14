import test from "node:test";
import assert from "node:assert/strict";
import { BOSS_FLOOR, floorOpen, LAIRS } from "../src/core/floors.js";
import { fits, flood, lineClear } from "../src/core/grid.js";
import { itemProblems, makeItem } from "../src/core/loot.js";
import { MONSTERS } from "../src/core/monsters.js";
import { makeRng } from "../src/core/rng.js";
import { restore, serialize } from "../src/core/save.js";
import { activeBonuses, SETS } from "../src/core/sets.js";
import {
  bossOf, createGame, descend, enterFloor, equipItem, heroHitMonster, heroTakeHit, insideShape, startBossPattern, step,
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

for (const f of LAIRS) test(`a geared hero of each class can clear ${f.name}, and the demon leaves a set piece`, () => {
  for (const classId of ["lactuong", "phapsu", "xathu"]) {
    const s = createGame({ seed: 1, classId });
    levelTo(s, 14);
    kitOut(s, 14);
    s.hero.potions = 12;
    s.bossDefeated = true;
    enterFloor(s, f.n);
    let won = false;
    runBot(s, { seconds: 600, stop: (_, events) => (won ||= events.some((e) => e.k === "victory")) });
    assert.ok(won, `${classId} lost (${s.phase}), boss hp ${Math.round(bossOf(s)?.hp ?? 0)}`);
    assert.ok(s.slain.includes(f.boss));
    assert.ok([...s.drops.map((d) => d.item), ...s.hero.inventory].some((i) => i?.set), "a set piece");
  }
});

test("Hồ Tinh hides among copies: only the real one casts a shadow, and copies leave nothing", () => {
  const { s, boss } = lair(6, 2);
  startBossPattern(s, boss, "split");
  boss.boss.gcd = 99;
  for (let t = 0; t < 1.2; t += DT) step(s, DT, {});
  const copies = s.monsters.filter((m) => m.decoy && !m.dead);
  assert.equal(copies.length, 3);
  assert.ok(copies.every((c) => fits(s.map, c.x, c.y, c.r) && !c.boss));
  const paint = (m) => { const { ctx, text } = recorder(); drawMonster(ctx, 0, 0, { ...m, action: null, hitFlash: 0 }, 0); return text(); };
  const shadows = (log) => (log.match(/rgba\(0,0,0,/g) ?? []).length;
  assert.equal(shadows(paint({ ...boss, facing: 0 })) - shadows(paint({ ...copies[0], facing: 0 })), 1);
  const before = s.drops.length;
  for (const c of copies) { c.hp = 1; heroHitMonster(s, c, 1); assert.ok(c.dead); }
  assert.equal(s.drops.length, before);
});

test("Mộc Tinh cannot be hurt while a heart beats, and grows new ones each phase", () => {
  const { s, boss } = lair(7, 3);
  boss.boss.awake = false;
  step(s, DT, {});
  const hearts = () => s.monsters.filter((m) => m.type === "timmoc" && !m.dead);
  assert.equal(hearts().length, 3);
  assert.ok(hearts().every((h) => fits(s.map, h.x, h.y, h.r)));
  const hp = boss.hp;
  heroHitMonster(s, boss, 5);
  assert.equal(boss.hp, hp);
  for (const h of hearts()) { h.hp = 1; heroHitMonster(s, h, 1); }
  heroHitMonster(s, boss, 5);
  assert.ok(boss.hp < hp);
  boss.hp = boss.stats.maxHp * 0.6;
  step(s, DT, {});
  assert.equal(boss.boss.phase, 2);
  assert.equal(hearts().length, 3);
  assert.deepEqual([boss.x, boss.y], [s.map.boss.x, s.map.boss.y], "it never moves");
});

test("root walls never cut any floor off, and wither after a while", () => {
  for (let seed = 1; seed <= 25; seed++) {
    const { s, boss } = lair(7, seed);
    const floor = () => s.map.tiles.reduce((a, b) => a + b, 0);
    const open = floor();
    startBossPattern(s, boss, "roots");
    boss.stunT = 99;
    boss.boss.gcd = 99;
    for (let t = 0; t < 1.4; t += DT) step(s, DT, {});
    assert.ok(s.roots.length > 0, `seed ${seed}`);
    assert.equal(floor(), open - s.roots.length);
    const reach = flood(s.map, Math.floor(s.hero.x), Math.floor(s.hero.y));
    assert.equal(reach.reduce((a, b) => a + b, 0), floor(), `seed ${seed}: something is cut off`);
    assert.ok(fits(s.map, s.hero.x, s.hero.y, s.hero.r), "not on top of the hero");
    for (let t = 0; t < 7.5; t += DT) step(s, DT, {});
    assert.equal(floor(), open);
  }
});

test("Đông Sơn: every third skill is cast again", () => {
  const s = createGame({ seed: 4, classId: "phapsu" });
  s.bossDefeated = true;
  levelTo(s, 12);
  for (const p of ["mu", "ao", "gang", "hai"]) { give(s, "dongson", p); assert.ok(equipItem(s, `dongson-${p}`).ok); }
  enterFloor(s, 5);
  s.monsters = [];
  let casts = 0;
  for (let k = 0; k < 3; k++) {
    s.hero.busy = 0;
    s.hero.res = s.hero.stats.maxRes;
    step(s, DT, { cast: { slot: 0, x: s.hero.x + 3, y: s.hero.y } });
    for (let t = 0; t < 0.6; t += DT) { step(s, DT, {}); }
    casts += s.events.splice(0).filter((e) => e.k === "cast").length;
  }
  assert.equal(casts, 4);
});

test("Kim Quy: arrows pierce one more, and Mưa Tên turns off walls", () => {
  const s = createGame({ seed: 4, classId: "xathu" });
  levelTo(s, 12);
  for (const p of ["mu", "giap", "gang", "hai"]) { give(s, "kimquy", p); assert.ok(equipItem(s, `kimquy-${p}`).ok); }
  enterFloor(s, 1);
  s.monsters = [];
  s.hero.ranks = [1, 1, 1, 1];
  step(s, DT, { cast: { slot: 1, x: s.hero.x - 5, y: s.hero.y } });
  assert.ok(s.projectiles.every((p) => p.pierce === 1 && p.bounce === 2));
  const arrow = s.projectiles[2];
  let turned = false;
  for (let t = 0; t < 0.9 && !turned; t += DT) { step(s, DT, {}); turned = arrow.vx > 0; }
  assert.ok(turned, "it came back off the wall");
});

test("Lạc Hồng: one killing blow a floor is survived", () => {
  const s = createGame({ seed: 4 });
  levelTo(s, 12);
  for (const p of ["cha", "me", "trung"]) { give(s, "lachong", p); assert.ok(equipItem(s, `lachong-${p}`).ok); }
  assert.deepEqual(s.hero.stats.bonuses, ["lachong2", "lachong3"]);
  enterFloor(s, 1);
  heroTakeHit(s, 1e6, "water", 1);
  assert.ok(s.hero.hp > 0 && !s.hero.dead);
  s.hero.iframes = 0;
  heroTakeHit(s, 1e6, "water", 1);
  assert.ok(s.hero.dead);
});
