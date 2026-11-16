// Seeded random numbers (mulberry32). The generator is a plain object { s } so it can live
// inside the game state, be saved, and be replayed: same seed + same inputs = same game.

export function makeRng(seed) {
  return { s: seed >>> 0 };
}

export function next(r) {
  let t = (r.s = (r.s + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const range = (r, a, b) => a + (b - a) * next(r);
export const int = (r, a, b) => a + Math.floor(next(r) * (b - a + 1));
export const chance = (r, p) => next(r) < p;
export const pick = (r, list) => list[Math.floor(next(r) * list.length)];

export function weighted(r, list, weightOf = (e) => e.weight) {
  const total = list.reduce((sum, e) => sum + Math.max(0, weightOf(e)), 0);
  let roll = next(r) * total;
  for (const e of list) {
    roll -= Math.max(0, weightOf(e));
    if (roll < 0) return e;
  }
  return list[list.length - 1];
}

export function shuffle(r, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next(r) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// FNV-1a over the string form of the parts: a stable seed for "floor 3 of run 1234".
export function hashSeed(...parts) {
  let h = 0x811c9dc5;
  for (const ch of parts.join("|")) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}
