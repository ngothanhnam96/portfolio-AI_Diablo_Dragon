import test from "node:test";
import assert from "node:assert/strict";
import { CLASS_IDS } from "../src/core/classes.js";
import { createGame, enterFloor } from "../src/core/world.js";
import { runBot } from "./support/play.js";

// A fresh level-1 hero with the starting kit, no town trips, no dodging: floor 1 must be
// clearable by every class on every seed we try.
for (const classId of CLASS_IDS) {
  test(`a fresh ${classId} clears floor 1 and takes the stairs`, () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = createGame({ seed, classId });
      enterFloor(s, 1);
      const total = s.monsters.length;
      let killedOnFloor1 = 0;
      const { t } = runBot(s, {
        seconds: 600,
        stop: (state) => {
          if (state.floor === 1) killedOnFloor1 = state.monsters.filter((m) => m.dead).length;
          return state.floor === 2;
        },
      });
      assert.equal(s.phase, "play", `${classId} seed ${seed}: died on floor 1`);
      assert.equal(s.floor, 2, `${classId} seed ${seed}: never reached the stairs (${Math.round(t)}s)`);
      assert.ok(s.record.kills >= total, `${classId} seed ${seed}: ${s.record.kills}/${total} kills`);
      assert.ok(s.hero.level >= 2, "clearing a floor is worth a level or more");
      void killedOnFloor1;
    }
  });
}
