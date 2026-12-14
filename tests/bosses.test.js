import test from "node:test";
import assert from "node:assert/strict";
import { BOSSES, patternsFor } from "../src/core/bosses.js";
import { CLASS_IDS } from "../src/core/classes.js";
import { FLOORS } from "../src/core/floors.js";
import { MONSTERS } from "../src/core/monsters.js";
import { restore, serialize } from "../src/core/save.js";
import { createGame } from "../src/core/world.js";

test("every boss is complete: a creature, three phases, a victory text and usable patterns", () => {
  for (const [id, def] of Object.entries(BOSSES)) {
    assert.ok(MONSTERS[id]?.boss && MONSTERS[id].name && MONSTERS[id].title, id);
    assert.equal(def.phases.length, 3, id);
    assert.equal(def.phaseText.length, 3, id);
    assert.ok(def.victory.title && def.victory.text && def.victory.note, id);
    const all = CLASS_IDS.map((classId) => patternsFor(id, classId));
    for (const patterns of all) for (const phase of [1, 2, 3]) assert.ok(Object.values(patterns).some((p) => p.phases.includes(phase)), `${id} phase ${phase}`);
    for (const [name, p] of all.flatMap((patterns) => Object.entries(patterns))) {
      assert.ok(p.cd > 0 && p.windup >= 0.5 && p.weight > 0, `${id}.${name} warns before it acts`);
      if (p.type) assert.ok(MONSTERS[p.type], `${id}.${name} summons a real creature`);
    }
  }
});

test("every boss floor names a known boss", () => {
  for (const f of FLOORS) if (f.boss) assert.ok(BOSSES[f.boss], f.name);
});

test("slain bosses are saved; old saves and junk are handled", () => {
  const s = createGame({ seed: 1 });
  s.slain = ["xichdiem"];
  s.bossDefeated = true;
  const save = serialize(s);
  assert.deepEqual(restore(save).slain, ["xichdiem"]);
  delete save.slain;
  assert.deepEqual(restore(save).slain, ["xichdiem"], "a save from before the list existed");
  save.bossDefeated = false;
  save.slain = ["xichdiem", "nobody", 7, "xichdiem", "constructor"];
  assert.deepEqual(restore(save).slain, ["xichdiem"]);
});

test("every creature has a complete stat line", () => {
  for (const [id, def] of Object.entries(MONSTERS)) {
    for (const key of ["hp", "armor", "speed", "range", "cd", "windup", "xp", "r"]) assert.ok(Number.isFinite(def[key]), `${id}.${key}`);
  }
});
