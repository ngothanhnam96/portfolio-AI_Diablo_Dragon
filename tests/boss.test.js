import test from "node:test";
import assert from "node:assert/strict";
import { CLASS_IDS } from "../src/core/classes.js";
import { BOSS_FLOOR } from "../src/core/floors.js";
import { bossOf, createGame, enterFloor, heroHitMonster, startBossPattern, step } from "../src/core/world.js";
import { kitOut, levelTo, runBot } from "./support/play.js";

const DT = 1 / 60;

function lair(seed = 1, classId = "lactuong") {
  const s = createGame({ seed, classId });
  levelTo(s, 8);
  enterFloor(s, BOSS_FLOOR);
  for (const m of s.monsters) if (!m.boss) m.dead = true;
  s.monsters = s.monsters.filter((m) => !m.dead);
  const boss = bossOf(s);
  s.hero.x = boss.x - 3;
  s.hero.y = boss.y;
  s.hero.hp = 1e6;
  s.hero.stats.maxHp = 1e6;
  return { s, boss };
}

const take = (s) => s.events.splice(0);

test("the dragon sleeps until the hero comes close, and cannot be hurt asleep", () => {
  const s = createGame({ seed: 2 });
  enterFloor(s, BOSS_FLOOR);
  const boss = bossOf(s);
  assert.ok(boss && boss.boss.awake === false);
  step(s, DT, {});
  assert.equal(boss.boss.awake, false, "far away: still asleep");
  s.hero.x = boss.x - 4;
  s.hero.y = boss.y;
  take(s);
  step(s, DT, {});
  assert.equal(boss.boss.awake, true);
  assert.ok(s.events.some((e) => e.k === "bossWake"));
});

test("damage moves the dragon through its three phases, each with a short invulnerable roar", () => {
  const { s, boss } = lair();
  step(s, DT, {});
  assert.equal(boss.boss.phase, 1);
  boss.hp = boss.stats.maxHp * 0.6;
  take(s);
  step(s, DT, {});
  assert.equal(boss.boss.phase, 2);
  assert.ok(boss.boss.invuln > 0);
  assert.ok(s.events.some((e) => e.k === "phase" && e.phase === 2));
  const hp = boss.hp;
  heroHitMonster(s, boss, 5);
  assert.equal(boss.hp, hp, "no damage during the roar");
  for (let t = 0; t < 2; t += DT) step(s, DT, {});
  assert.equal(boss.boss.invuln <= 0, true);
  boss.hp = boss.stats.maxHp * 0.3;
  take(s);
  step(s, DT, {});
  assert.equal(boss.boss.phase, 3);
  assert.equal(boss.boss.enraged, true);
  assert.ok(s.events.some((e) => e.k === "phase" && e.phase === 3));
});

test("every pattern puts a warning on the ground before it lands", () => {
  for (const id of ["bite", "tail", "breath", "meteor", "nova"]) {
    const { s, boss } = lair(3);
    boss.boss.awake = true;
    startBossPattern(s, boss, id);
    assert.ok(s.telegraphs.length >= 1, id);
    assert.ok(s.telegraphs.every((g) => g.t > 0.3), `${id} gives time to react`);
  }
  const { s, boss } = lair(4);
  boss.boss.awake = true;
  startBossPattern(s, boss, "summon");
  for (let t = 0; t < 1.2; t += DT) step(s, DT, {});
  assert.ok(s.monsters.filter((m) => m.type === "matroi").length >= 3, "summons wisps");
});

test("stepping out of a telegraph avoids the hit", () => {
  const { s, boss } = lair(5);
  s.hero.stats.maxHp = 500;
  s.hero.hp = 500;
  boss.boss.awake = true;
  boss.boss.gcd = 99;
  startBossPattern(s, boss, "nova");
  s.hero.x = boss.x - 9;
  s.hero.iframes = 0;
  for (let t = 0; t < 1.2; t += DT) step(s, DT, {});
  assert.equal(s.hero.hp, 500, "outside the ring");
});

test("a levelled, well-geared hero of each class can beat Xích Diệm", () => {
  for (const classId of CLASS_IDS) {
    const s = createGame({ seed: 1, classId });
    levelTo(s, 10);
    kitOut(s, 10);
    s.hero.potions = 12;
    enterFloor(s, BOSS_FLOOR);
    const phases = [];
    let won = false;
    runBot(s, {
      seconds: 600,
      stop: (state, events) => {
        for (const e of events) {
          if (e.k === "phase") phases.push(e.phase);
          if (e.k === "victory") won = true;
        }
        return won;
      },
    });
    assert.ok(won, `${classId} lost (phase ${s.phase})`);
    assert.deepEqual(phases, [2, 3]);
    assert.equal(s.bossDefeated, true);
    assert.ok(s.exits.some((e) => e.id === "exit"), "a portal home opens");
    assert.ok(s.drops.some((d) => d.kind === "item" && d.item.rarity === "than") || s.hero.inventory.some((i) => i.rarity === "than"), "the dragon drops a Thần Khí");
  }
});
