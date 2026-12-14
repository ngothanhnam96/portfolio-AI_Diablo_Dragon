// Hero stats from class, level and equipped items, and the damage formulas.

import { CLASSES } from "./classes.js";
import { EQUIP_SLOTS } from "./loot.js";
import { next } from "./rng.js";
import { auraEffect } from "./auras.js";
import { activeBonuses } from "./sets.js";

export const FIRE_RES_CAP = 75;
export const ARMOR_CAP = 0.7;

export function equippedItems(hero) {
  return EQUIP_SLOTS.map((s) => hero.equip?.[s]).filter(Boolean);
}

function sumAffix(items, id) {
  let total = 0;
  for (const item of items) for (const a of item.affixes) if (a.id === id) total += a.v;
  return total;
}

export function heroStats(hero) {
  const cls = CLASSES[hero.classId];
  const items = equippedItems(hero);
  const lvl = hero.level;
  const weapon = hero.equip?.weapon;
  const flat = sumAffix(items, "flatDmg");
  const dmg = weapon?.dmg ?? [2, 4];
  const bonuses = activeBonuses(items);
  let armor = cls.base.armor + cls.base.armorLvl * (lvl - 1)
    + items.reduce((s, i) => s + (i.armor ?? 0), 0) + sumAffix(items, "armor");
  if (bonuses.includes("phudong2")) armor *= 1.25;
  for (const a of hero.auras ?? []) armor *= 1 + auraEffect(a, bonuses).armorPct;
  const maxHp = Math.round((cls.base.hp + cls.base.hpLvl * (lvl - 1)
    + items.reduce((s, i) => s + (i.hp ?? 0), 0) + sumAffix(items, "hp")) * (bonuses.includes("lachong2") ? 1.12 : 1));
  const powers = items.map((i) => i.power).filter(Boolean);
  const uniques = items.map((i) => i.unique).filter(Boolean);
  // La Hán, two pieces: Khí stops draining (other resources are left alone).
  const regen = bonuses.includes("lahan2") ? Math.max(0, cls.resource.regen) : cls.resource.regen;
  return {
    maxHp: uniques.includes("duoiho") ? Math.round(maxHp * 0.88) : maxHp,
    uniques,
    maxRes: cls.resource.max,
    resRegen: regen * (regen > 0 ? 1 + sumAffix(items, "resRegen") / 100 : 1) * (bonuses.includes("dongson2") ? 1.3 : 1),
    resOnHit: cls.resource.onHit * (1 + sumAffix(items, "resRegen") / 100),
    armor: Math.round(armor),
    dmgMin: dmg[0] + flat,
    dmgMax: dmg[1] + flat,
    dmgPct: 0.05 * (lvl - 1) + sumAffix(items, "dmgPct") / 100 + (uniques.includes("maotro") ? 0.45 : 0),
    critChance: Math.min(0.75, 0.05 + sumAffix(items, "crit") / 100),
    critMult: 1.5 + sumAffix(items, "critDmg") / 100,
    aps: cls.base.aps * (1 + sumAffix(items, "aps") / 100),
    speed: cls.base.speed * (1 + Math.min(40, sumAffix(items, "speed")) / 100) * (uniques.includes("vayngu") ? 0.85 : 1),
    fireRes: Math.min(FIRE_RES_CAP, sumAffix(items, "fireRes")),
    lifeOnHit: sumAffix(items, "lifeOnHit"),
    cdr: Math.min(0.4, sumAffix(items, "cdr") / 100),
    goldFind: sumAffix(items, "goldFind") / 100,
    magicFind: sumAffix(items, "magicFind") / 100,
    powers,
    bonuses,
    level: lvl,
  };
}

// Armour mitigates physical hits; harder-hitting (higher level) attackers punch through.
export function armorReduction(armor, attackerLevel) {
  if (armor <= 0) return 0;
  return Math.min(ARMOR_CAP, armor / (armor + 40 + 12 * attackerLevel));
}

// Damage a hero deals with one hit: weapon roll × skill multiplier × bonuses, maybe crit.
export function rollHeroHit(r, stats, mult, buffPct = 0) {
  const roll = stats.dmgMin + next(r) * (stats.dmgMax - stats.dmgMin);
  const crit = next(r) < stats.critChance;
  const amount = roll * mult * (1 + stats.dmgPct + buffPct) * (crit ? stats.critMult : 1);
  return { amount, crit };
}

// Damage after the target's defences. element: "physical" | "fire" | "lightning".
export function mitigate(amount, element, target, attackerLevel) {
  let out = amount;
  if (element === "physical" || !element) out *= 1 - armorReduction(target.armor ?? 0, attackerLevel);
  if (element === "fire") out *= 1 - Math.min(FIRE_RES_CAP, target.fireRes ?? 0) / 100;
  return Math.max(1, Math.round(out));
}

export function rollMonsterHit(r, dmg, mult = 1) {
  return (dmg[0] + next(r) * (dmg[1] - dmg[0])) * mult;
}

// Expected hits per second of a basic attack (used by the HUD and tests).
export function dps(stats, mult = 1) {
  const avg = (stats.dmgMin + stats.dmgMax) / 2;
  return avg * mult * (1 + stats.dmgPct) * (1 + stats.critChance * (stats.critMult - 1)) * stats.aps;
}
