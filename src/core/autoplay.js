// A simple bot that plays through the same inputs a person would send. The tests use it to
// prove floors can be cleared; ?demo in the browser lets it play by itself.

import { CLASSES } from "./classes.js";
import { dist, lineClear } from "./grid.js";
import { canCast, isShielded } from "./world.js";

export function botInput(state, memo = {}) {
  const h = state.hero;
  const input = {};
  if (h.dead) return input;
  if (state.floor === 0) return input;
  if (h.hp < h.stats.maxHp * 0.5 && h.potions > 0 && h.potionCd <= 0) input.potion = true;

  // Spend skill points on the highest unlocked skill that is not maxed, then the first.
  const alive = state.monsters.filter((m) => !m.dead && !isShielded(state, m));
  const near = alive
    .filter((m) => dist(h, m) < 9 && lineClear(state.map, h.x, h.y, m.x, m.y))
    .sort((a, b) => dist(h, a) - dist(h, b));
  const target = near[0] ?? nearestByMemory(state, alive, memo);
  if (target) {
    const cls = CLASSES[h.classId];
    const d = dist(h, target);
    for (const slot of [3, 1, 0, 2]) {
      if (canCast(state, slot) !== "ok") continue;
      const sk = cls.skills[slot];
      const crowd = near.filter((m) => dist(target, m) < 3).length;
      const useful =
        sk.kind === "flurry" ? d < sk.range
        : sk.kind === "bell" ? d < 3.5 && h.shield <= 0 && (h.hp < h.stats.maxHp * 0.75 || crowd >= 3 || target.boss)
        : sk.kind === "palm" ? d < sk.reach && (crowd >= 2 || target.boss)
        : sk.kind === "aura" ? wantedAuras(h, near).includes(sk.aura) && !h.auras.some((a) => a.id === sk.aura)
        : sk.kind === "release" ? d < sk.radius && (crowd >= 2 || target.boss || h.hp < h.stats.maxHp * 0.4)
        : sk.kind === "buff" ? d < 4
          : sk.kind === "nova" ? near.filter((m) => dist(h, m) < sk.radius).length >= 2 || target.boss
            : sk.kind === "dash" && sk.away ? d < 2 && h.hp < h.stats.maxHp * 0.6
              : sk.kind === "dash" ? d > 2.5 && d < sk.dist
                : sk.kind === "trap" ? d < 5
                  : sk.kind === "melee" ? d < sk.range + target.r
                    : sk.kind === "field" ? d < 8 && (crowd >= 2 || target.boss)
                      : d < 8;
      if (useful && near.length) {
        input.cast = { slot, x: target.x, y: target.y };
        return input;
      }
    }
    input.attack = target.id;
    return input;
  }
  const exit = state.exits.find((e) => e.kind === "stairs");
  if (exit) input.interact = exit.id;
  return input;
}

// The aura worth having now: heal when hurt, burn a crowd, otherwise stay armoured.
function wantedAuras(h, near) {
  const knows = (id) => CLASSES[h.classId].skills.some((sk, k) => sk.aura === id && h.ranks[k] > 0);
  const hurt = h.hp < h.stats.maxHp * (h.auras.some((a) => a.id === "tubi") ? 0.85 : 0.45);
  const list = [];
  if (hurt && knows("tubi")) list.push("tubi");
  if (near.length >= 2 && knows("hoaduong")) list.push("hoaduong");
  list.push("kimcang", "hoaduong");
  return list.filter(knows).slice(0, h.stats.bonuses.includes("hophap4") ? 2 : 1);
}

function nearestByMemory(state, alive, memo) {
  const h = state.hero;
  if (!alive.length) return null;
  // Head for the closest creature still alive anywhere on the floor (the bot cheats on fog).
  if (!memo.target || !alive.includes(memo.target) || (memo.retarget = (memo.retarget ?? 0) - 1) <= 0) {
    memo.target = alive.reduce((best, m) => (dist(h, m) < dist(h, best) ? m : best));
    memo.retarget = 60;
  }
  return memo.target;
}

// Spend points the way the bot likes: every new skill once, then the first skill.
export function botSpendPoints(state, spend) {
  const h = state.hero;
  while (h.skillPoints > 0) {
    const order = [1, 2, 3, 0, 1, 3, 2];
    const slot = order.find((s) => spend(state, s) && true);
    if (slot === undefined) break;
  }
}
