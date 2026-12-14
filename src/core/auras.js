// Auras: a standing power around the hero, switched on and off like a lamp. One at a time,
// unless a set says otherwise. h.auras holds what is on: [{ id, rank }].

import { rankMult } from "./classes.js";

export const AURA_TICK = 0.5;

export const AURAS = {
  kimcang: { name: "Kim Cang", color: "#f2c94c", armorPct: 0.3, armorPerRank: 0.06, knockResist: 0.6 },
  hoaduong: { name: "Hỏa Dương", color: "#ff6a2a", burn: 0.22 }, // damage multiplier each tick
  tubi: { name: "Từ Bi", color: "#8fe0a0", heal: 0.012, healPerRank: 0.0025 }, // of max health, each second
};

export const auraById = (id) => (Object.hasOwn(AURAS, id) ? AURAS[id] : null);

export const auraSlots = (bonuses = []) => (bonuses.includes("hophap4") ? 2 : 1);
const boost = (bonuses) => (bonuses.includes("hophap2") ? 1.25 : 1);

// How far an aura reaches, in tiles. This is also the size of its ring on the ground.
export const auraRadius = (rank, bonuses = []) => (2.4 + 0.15 * (rank - 1)) * (bonuses.includes("hophap2") ? 1.3 : 1);

export function auraEffect(aura, bonuses = []) {
  const def = auraById(aura.id);
  const up = aura.rank - 1;
  return {
    armorPct: def.armorPct ? (def.armorPct + def.armorPerRank * up) * boost(bonuses) : 0,
    knockResist: def.knockResist ?? 0,
    burn: def.burn ? def.burn * rankMult(aura.rank) * boost(bonuses) : 0,
    heal: def.heal ? (def.heal + def.healPerRank * up) * boost(bonuses) : 0,
  };
}

// Switch an aura: the one already on goes off; a new one pushes out the oldest if there is
// no room. Returns the new list.
export function toggleAura(active, aura, slots) {
  if (active.some((a) => a.id === aura.id)) return active.filter((a) => a.id !== aura.id);
  return [...active, aura].slice(-slots);
}
