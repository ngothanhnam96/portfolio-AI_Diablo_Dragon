// Monster decisions as pure functions. decide() looks at a small "view" of the world and
// returns an intent; world.js carries it out. The dragon's patterns live here too.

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

// Each pattern: which phases use it, its range band, cooldown, weight. Timings in seconds.
export const BOSS_PATTERNS = {
  bite: { phases: [1, 2, 3], maxDist: 3.2, cd: 1.6, weight: 4, windup: 0.55, mult: 1.0, range: 3.0, arc: 1.3 },
  tail: { phases: [1, 2, 3], maxDist: 3.0, cd: 4.0, weight: 2, windup: 0.7, mult: 0.8, radius: 3.0, knock: 2.5 },
  breath: { phases: [1, 2, 3], maxDist: 8, cd: 5.5, weight: 3, windup: 0.9, mult: 0.35, range: 7.5, arc: 0.75, duration: 1.6 },
  meteor: { phases: [2, 3], maxDist: 14, cd: 6.5, weight: 3, windup: 1.2, mult: 1.1, radius: 1.4, count: 5 },
  summon: { phases: [2, 3], maxDist: 14, cd: 11, weight: 2, windup: 0.8, count: 3 },
  nova: { phases: [3], maxDist: 6, cd: 7, weight: 3, windup: 1.0, mult: 1.4, radius: 4.6 },
};

// Pick the next pattern for the dragon, or null to keep walking toward the hero.
// cds: { [pattern]: seconds left }. In phase 3 cooldowns tick faster (see world.js).
export function choosePattern(r, phase, dist, cds) {
  const options = Object.entries(BOSS_PATTERNS)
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
