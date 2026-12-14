// Items: bases per slot, four rarities, random affixes with slot rules, legendary powers.
// Rules the tests hold this file to:
//   * affix count is inside the rarity's range, no affix appears twice on one item;
//   * every affix is allowed on the item's slot, every value is an integer in its range;
//   * only Thần Khí (legendary) items carry a power.

import { chance, int, next, pick, weighted } from "./rng.js";
import { SET_RARITY, setPiece } from "./sets.js";
import { UNIQUE_RARITY, uniqueById } from "./uniques.js";

export const RARITIES = [
  { id: "thuong", name: "Thường", color: "#cfc7b6", affixes: [0, 0], weight: 62, value: 1 },
  { id: "tinh", name: "Tinh Xảo", color: "#6fb7ff", affixes: [1, 2], weight: 27, value: 2.2 },
  { id: "quy", name: "Quý", color: "#f2c94c", affixes: [3, 4], weight: 9, value: 4.5 },
  { id: "than", name: "Thần Khí", color: "#ff7a3d", affixes: [4, 4], weight: 2, value: 9, power: true },
];
// Set pieces and uniques are never rolled at random, so their rarities are not in the table above.
export const rarityById = (id) => [SET_RARITY, UNIQUE_RARITY, ...RARITIES].find((r) => r.id === id);

export const EQUIP_SLOTS = ["weapon", "head", "chest", "hands", "feet", "amulet", "ring1", "ring2"];
export const SLOT_NAMES = {
  weapon: "Vũ khí", head: "Mũ", chest: "Giáp", hands: "Găng", feet: "Giày", amulet: "Bùa cổ", ring: "Nhẫn", ring1: "Nhẫn", ring2: "Nhẫn",
};
export const itemSlotFits = (itemSlot, equipSlot) => itemSlot === equipSlot || (itemSlot === "ring" && (equipSlot === "ring1" || equipSlot === "ring2"));

export const BASES = [
  { id: "kiem", slot: "weapon", type: "kiem", name: "Kiếm Đồng", dmg: [6, 10] },
  { id: "riu", slot: "weapon", type: "riu", name: "Rìu Chiến", dmg: [4, 13] },
  { id: "truong", slot: "weapon", type: "truong", name: "Trượng Trống", dmg: [6, 9] },
  { id: "no", slot: "weapon", type: "no", name: "Nỏ Tre", dmg: [5, 9] },
  { id: "chuy", slot: "weapon", type: "chuy", name: "Chùy Đồng", dmg: [7, 11] },
  { id: "con", slot: "weapon", type: "con", name: "Côn Gỗ Lim", dmg: [5, 9] },
  { id: "mu", slot: "head", name: "Mũ Lông Chim", armor: 6 },
  { id: "giap", slot: "chest", name: "Giáp Vảy Đồng", armor: 14 },
  { id: "aodan", slot: "chest", name: "Áo Chần Bông", armor: 10, hp: 10 },
  { id: "gang", slot: "hands", name: "Găng Da Trâu", armor: 4 },
  { id: "giay", slot: "feet", name: "Hài Cỏ Gai", armor: 4 },
  { id: "bua", slot: "amulet", name: "Bùa Ngọc" },
  { id: "nhan", slot: "ring", name: "Nhẫn Đồng" },
];
export const baseById = (id) => BASES.find((b) => b.id === id);
export const WEAPON_TYPES = { kiem: "Kiếm", riu: "Rìu", truong: "Trượng", no: "Nỏ", chuy: "Chùy", con: "Côn" };

// v is rolled in [min, max] then scaled by item level: v · (1 + grow · (ilvl − 1)).
export const AFFIXES = [
  { id: "dmgPct", label: "+{v}% sát thương", min: 6, max: 12, grow: 0.08, slots: ["weapon", "hands", "amulet", "ring"] },
  { id: "flatDmg", label: "+{v} sát thương", min: 1, max: 3, grow: 0.25, slots: ["weapon", "ring", "amulet"] },
  { id: "hp", label: "+{v} Sinh Lực", min: 8, max: 18, grow: 0.22, slots: ["head", "chest", "hands", "feet", "amulet", "ring"] },
  { id: "armor", label: "+{v} giáp", min: 4, max: 10, grow: 0.2, slots: ["head", "chest", "hands", "feet"] },
  { id: "crit", label: "+{v}% tỉ lệ chí mạng", min: 2, max: 5, grow: 0.03, slots: ["weapon", "hands", "amulet", "ring"] },
  { id: "critDmg", label: "+{v}% sát thương chí mạng", min: 10, max: 25, grow: 0.06, slots: ["weapon", "amulet", "head"] },
  { id: "aps", label: "+{v}% tốc đánh", min: 4, max: 9, grow: 0.03, slots: ["weapon", "hands", "ring"] },
  { id: "speed", label: "+{v}% tốc chạy", min: 4, max: 10, grow: 0.02, slots: ["feet"] },
  { id: "fireRes", label: "+{v}% kháng lửa", min: 6, max: 14, grow: 0.08, slots: ["head", "chest", "feet", "amulet", "ring"] },
  { id: "lifeOnHit", label: "+{v} hồi máu mỗi đòn", min: 1, max: 3, grow: 0.15, slots: ["weapon", "ring", "amulet", "hands"] },
  { id: "resRegen", label: "+{v}% hồi nội lực", min: 6, max: 15, grow: 0.05, slots: ["head", "amulet", "weapon"] },
  { id: "cdr", label: "−{v}% thời gian hồi chiêu", min: 3, max: 7, grow: 0.02, slots: ["head", "amulet", "hands"] },
  { id: "goldFind", label: "+{v}% vàng nhặt được", min: 10, max: 25, grow: 0.05, slots: ["ring", "amulet", "feet", "head"] },
  { id: "magicFind", label: "+{v}% tìm đồ quý", min: 6, max: 15, grow: 0.05, slots: ["ring", "amulet", "head"] },
];
export const affixDef = (id) => AFFIXES.find((a) => a.id === id);

export const POWERS = [
  { id: "hoaan", name: "Hỏa Ấn", desc: "Kẻ thù trúng đòn bị thiêu thêm 40% sát thương trong 3 giây." },
  { id: "huyetlong", name: "Huyết Long", desc: "Hạ gục kẻ thù hồi 5% Sinh Lực." },
  { id: "phongvan", name: "Phong Vân", desc: "Mỗi lần dùng kỹ năng: +25% tốc chạy trong 2 giây." },
  { id: "thanchung", name: "Thần Chung", desc: "Khi Sinh Lực dưới 30%, nhận khiên bằng 30% Sinh Lực (hồi 45 giây)." },
];
export const powerById = (id) => POWERS.find((p) => p.id === id);

const EPITHETS = ["Diệm", "Huyết", "Phong", "Lôi", "Thạch", "Ngân", "Hắc", "Lạc", "Hồng", "Vân"];
const LEGEND_NAMES = {
  weapon: "Long Nha", head: "Mão Lạc Vương", chest: "Giáp Vảy Rồng", hands: "Thủ Ấn Hùng Vương",
  feet: "Hài Phù Đổng", amulet: "Ngọc Long Mạch", ring: "Nhẫn Âu Cơ",
};
const SLOT_OF_BASE = (base) => base.slot;

export function affixRange(def, ilvl) {
  const k = 1 + def.grow * Math.max(0, ilvl - 1);
  return [Math.max(1, Math.round(def.min * k)), Math.max(1, Math.round(def.max * k))];
}

export function rollRarity(r, magicFind = 0, floorBonus = 0) {
  return weighted(r, RARITIES, (x) => (x.id === "thuong" ? x.weight : x.weight * (1 + magicFind + floorBonus)));
}

// makeItem(r, { ilvl, rarity?, base?, slot?, weaponBias?, magicFind?, id })
export function makeItem(r, opts) {
  const ilvl = Math.max(1, Math.round(opts.ilvl ?? 1));
  const piece = opts.set ? setPiece(opts.set, opts.piece) : null;
  const unique = opts.unique ? uniqueById(opts.unique) : null;
  const rarity = piece ? SET_RARITY : unique ? UNIQUE_RARITY : typeof opts.rarity === "string" ? rarityById(opts.rarity) : opts.rarity ?? rollRarity(r, opts.magicFind ?? 0, opts.floorBonus ?? 0);
  const wanted = piece?.base ?? unique?.base ?? opts.base;
  let base = wanted ? baseById(wanted) : null;
  if (!base) {
    let pool = BASES;
    if (opts.slot) pool = BASES.filter((b) => b.slot === opts.slot);
    else if (opts.weaponBias && chance(r, 0.35)) pool = BASES.filter((b) => opts.weaponBias.includes(b.type));
    base = pick(r, pool);
  }
  const slot = SLOT_OF_BASE(base);
  const grow = 1 + 0.14 * (ilvl - 1);
  const item = {
    id: opts.id ?? `i${Math.floor(next(r) * 1e9).toString(36)}`,
    base: base.id,
    slot,
    rarity: rarity.id,
    ilvl,
    req: Math.max(1, ilvl - 2),
    affixes: [],
  };
  if (base.dmg) item.dmg = [Math.round(base.dmg[0] * grow), Math.round(base.dmg[1] * grow)];
  if (base.armor) item.armor = Math.round(base.armor * grow);
  if (base.hp) item.hp = Math.round(base.hp * grow);

  const allowed = AFFIXES.filter((a) => a.slots.includes(slot));
  const count = Math.min(allowed.length, int(r, rarity.affixes[0], rarity.affixes[1]));
  const pool = allowed.slice();
  for (let k = 0; k < count; k++) {
    const def = pool.splice(Math.floor(next(r) * pool.length), 1)[0];
    const [lo, hi] = affixRange(def, ilvl);
    item.affixes.push({ id: def.id, v: int(r, lo, hi) });
  }
  if (rarity.power) item.power = pick(r, POWERS).id;
  item.name = rarity.id === "than"
    ? LEGEND_NAMES[slot]
    : rarity.id === "quy"
      ? `${base.name} ${pick(r, EPITHETS)}`
      : base.name;
  if (piece) {
    item.set = opts.set;
    item.piece = piece.id;
    item.name = piece.name;
  }
  if (unique) {
    item.unique = opts.unique;
    item.name = unique.name;
  }
  item.value = itemValue(item);
  return item;
}

export function itemValue(item) {
  const rarity = rarityById(item.rarity);
  return Math.max(1, Math.round((6 + item.ilvl * 3) * rarity.value + item.affixes.length * 4));
}

export function affixText(affix) {
  const def = affixDef(affix.id);
  return def ? def.label.replace("{v}", String(affix.v)) : "";
}

// Check an item against the rules above. Returns a list of problems (empty = valid).
export function itemProblems(item) {
  const problems = [];
  const base = baseById(item.base);
  const rarity = rarityById(item.rarity);
  if (!base) problems.push(`unknown base ${item.base}`);
  if (!rarity) problems.push(`unknown rarity ${item.rarity}`);
  if (!base || !rarity) return problems;
  if (base.slot !== item.slot) problems.push("slot does not match base");
  const allowed = AFFIXES.filter((a) => a.slots.includes(item.slot));
  const [lo, hi] = rarity.affixes;
  const n = item.affixes.length;
  if (n < Math.min(lo, allowed.length) || n > hi) problems.push(`affix count ${n} outside ${lo}–${hi}`);
  const seen = new Set();
  for (const a of item.affixes) {
    const def = affixDef(a.id);
    if (!def) { problems.push(`unknown affix ${a.id}`); continue; }
    if (seen.has(a.id)) problems.push(`duplicate affix ${a.id}`);
    seen.add(a.id);
    if (!def.slots.includes(item.slot)) problems.push(`affix ${a.id} not allowed on ${item.slot}`);
    const [min, max] = affixRange(def, item.ilvl);
    if (!Number.isInteger(a.v) || a.v < min || a.v > max) problems.push(`affix ${a.id}=${a.v} outside ${min}–${max}`);
  }
  if (rarity.power && !powerById(item.power)) problems.push("legendary without a power");
  if (!rarity.power && item.power) problems.push("power on a non-legendary item");
  if (rarity.id === SET_RARITY.id) {
    if (setPiece(item.set, item.piece)?.base !== item.base) problems.push("not a piece of that set");
  } else if (item.set || item.piece) problems.push("set fields on a plain item");
  if (rarity.id === UNIQUE_RARITY.id) {
    if (uniqueById(item.unique)?.base !== item.base) problems.push("not that unique item");
  } else if (item.unique) problems.push("unique id on a plain item");
  return problems;
}

// What a dead creature drops. Returns { gold, potion, items: [opts for makeItem] }.
export function rollDrops(r, { level, elite = false, boss = false, magicFind = 0, goldFind = 0, gold = [0, 0] }) {
  const out = { gold: 0, potion: false, items: [] };
  if (boss) {
    out.gold = Math.round(int(r, gold[0], gold[1]) * (1 + goldFind));
    out.items.push({ ilvl: level + 2, rarity: "than" }, { ilvl: level + 1, rarity: "quy" }, { ilvl: level + 1, rarity: "quy" });
    out.potion = true;
    return out;
  }
  if (chance(r, elite ? 1 : 0.55)) out.gold = Math.round(int(r, gold[0], gold[1]) * (1 + goldFind));
  out.potion = chance(r, elite ? 0.6 : 0.09);
  const itemChance = elite ? 1 : 0.13;
  if (chance(r, itemChance)) out.items.push({ ilvl: level, magicFind, floorBonus: elite ? 1.5 : 0 });
  if (elite && chance(r, 0.5)) out.items.push({ ilvl: level, magicFind, floorBonus: 1.5 });
  return out;
}
