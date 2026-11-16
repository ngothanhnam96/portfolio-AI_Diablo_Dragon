// Helpers that drive the real simulation the way the browser does.

import { botInput, botSpendPoints } from "../../src/core/autoplay.js";
import { CLASSES, xpToNext } from "../../src/core/classes.js";
import { makeItem } from "../../src/core/loot.js";
import { makeRng } from "../../src/core/rng.js";
import { equipItem, gainXp, spendSkillPoint, step } from "../../src/core/world.js";

export const DT = 1 / 30;

// Run the bot until stop(state, events) is true or the time runs out.
export function runBot(state, { seconds = 600, stop = () => false } = {}) {
  const memo = {};
  const seen = [];
  let t = 0;
  while (t < seconds && state.phase === "play") {
    botSpendPoints(state, spendSkillPoint);
    step(state, DT, botInput(state, memo));
    seen.push(...state.events);
    const done = stop(state, state.events);
    state.events.length = 0;
    t += DT;
    if (done) break;
  }
  return { t, events: seen };
}

export function levelTo(state, level) {
  while (state.hero.level < level) gainXp(state, xpToNext(state.hero.level) - state.hero.xp);
}

// A full set of Quý (rare) gear at an item level, equipped.
export function kitOut(state, ilvl, seed = 1) {
  const r = makeRng(seed);
  const weapon = CLASSES[state.hero.classId].weapons[0];
  ["w", "mu", "giap", "gang", "giay", "bua", "nhan", "nhan2"].forEach((key, k) => {
    const base = key === "w" ? weapon : key === "nhan2" ? "nhan" : key;
    const item = makeItem(r, { ilvl, rarity: "quy", base, id: `kit-${k}` });
    state.hero.inventory.push(item);
    equipItem(state, item.id);
  });
}

// A compact fingerprint of everything that matters in a running game.
export function fingerprint(state) {
  const h = state.hero;
  const r3 = (v) => Math.round(v * 1000) / 1000;
  return JSON.stringify({
    t: r3(state.t), floor: state.floor, rng: state.rng.s,
    hero: [r3(h.x), r3(h.y), r3(h.hp), r3(h.res), h.level, h.xp, h.gold, h.inventory.map((i) => i.id)],
    monsters: state.monsters.map((m) => [m.id, r3(m.x), r3(m.y), r3(m.hp), m.dead]),
    drops: state.drops.map((d) => [d.id, d.kind]),
  });
}
