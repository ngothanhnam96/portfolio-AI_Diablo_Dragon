// Monster decisions as pure functions. decide() looks at a small "view" of the world and
// returns an intent; world.js carries it out. Boss phases and pattern choice live here too.

import { BOSSES } from "./bosses.js";
import { next } from "./rng.js";

export const AGGRO_RANGE = 7.5;
export const LEASH_RANGE = 16;

// view: { dist, los, heroAlive, ready (attack cooldown done), summonReady, minions, id }
export function decide(def, view) {
  if (!view.heroAlive) return { type: "idle" };
  const { dist, los, ready } = view;
  switch (def.ai) {
    case "melee":
    case "brute":
      if (dist <= def.range) return ready ? { type: "attack" } : { type: "hold" };
      return { type: "chase" };
    case "swarm": {
      if (dist <= def.range + 0.05) return ready ? { type: "attack" } : { type: "circle", angle: (view.id * 2.399) % (Math.PI * 2) };
      if (dist < 3) return { type: "surround", angle: (view.id * 2.399) % (Math.PI * 2), radius: def.range * 0.8 };
      return { type: "chase" };
    }
    case "kamikaze":
      if (dist <= def.range + 0.1) return { type: "explode" };
      return { type: "chase" };
    case "caster":
      if (view.summonReady && view.minions < def.summon.max && dist < 10 && los) return { type: "summon" };
    // falls through: otherwise a caster fights like a ranged creature
    case "ranged":
      if (dist < def.keep - 1 && view.canBackOff !== false) return { type: "kite" };
      if (dist <= def.range && los) return ready ? { type: "shoot" } : { type: "hold" };
      return { type: "chase" };
    default:
      return { type: "idle" };
  }
}

// ---- Xích Diệm ---------------------------------------------------------------------------

export const BOSS_PHASES = [
  { phase: 1, above: 0.66, name: "Rồng Thức Giấc" },
  { phase: 2, above: 0.33, name: "Cánh Lửa" },
  { phase: 3, above: 0, name: "Cơn Thịnh Nộ" },
];

export function bossPhase(hpFrac) {
  for (const p of BOSS_PHASES) if (hpFrac > p.above) return p.phase;
  return 3;
}

// The dragon's table, kept under its old name. Every boss's table lives in bosses.js.
export const BOSS_PATTERNS = BOSSES.xichdiem.patterns;

// Pick the next pattern for a boss, or null to keep walking toward the hero.
// cds: { [pattern]: seconds left }. In phase 3 cooldowns tick faster (see world.js).
export function choosePattern(r, phase, dist, cds, patterns = BOSS_PATTERNS) {
  const options = Object.entries(patterns)
    .filter(([id, p]) => p.phases.includes(phase) && dist <= p.maxDist && (cds[id] ?? 0) <= 0);
  if (!options.length) return null;
  const total = options.reduce((s, [, p]) => s + p.weight, 0);
  let roll = next(r) * total;
  for (const [id, p] of options) {
    roll -= p.weight;
    if (roll < 0) return id;
  }
  return options[options.length - 1][0];
}
