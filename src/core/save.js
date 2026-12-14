// Save games: only the lasting parts of a run (the hero, the stash, how deep you have been).
// Loading puts you at the village or at the entrance of the floor you were on.
// Anything odd in a save (edited by hand, an old version, a broken item) is cleaned or dropped.

import { CLASSES, MAX_LEVEL, MAX_RANK, skillUnlocked } from "./classes.js";
import { BOSSES } from "./bosses.js";
import { BOSS_FLOOR, floorOpen } from "./floors.js";
import { EQUIP_SLOTS, itemProblems, itemSlotFits } from "./loot.js";
import { createGame, enterFloor, enterTown, INVENTORY_SIZE, MAX_POTIONS, refreshStats, STASH_SIZE } from "./world.js";

export const SAVE_VERSION = 1;

const int = (v, lo, hi, fallback) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Math.floor(Number(v)))) : fallback);

export function serialize(state) {
  const h = state.hero;
  return {
    v: SAVE_VERSION,
    seed: state.seed,
    rng: state.rng.s,
    nextId: state.nextId,
    hero: {
      classId: h.classId,
      name: h.name,
      level: h.level,
      xp: h.xp,
      gold: h.gold,
      potions: h.potions,
      skillPoints: h.skillPoints,
      ranks: h.ranks.slice(),
      rmb: h.rmb,
      equip: Object.fromEntries(EQUIP_SLOTS.map((s) => [s, h.equip[s] ?? null])),
      inventory: h.inventory.slice(),
    },
    stash: state.stash.slice(),
    maxFloor: state.maxFloor,
    floor: state.floor,
    bossDefeated: state.bossDefeated,
    slain: state.slain.slice(),
    vendorVisit: state.vendor.visit,
    options: { ...state.options },
    record: { ...state.record },
  };
}

const cleanItem = (item) => (item && typeof item === "object" && itemProblems(item).length === 0 ? item : null);

// A lair floor is only kept if the save shows the dragon fell.
function savedFloor(raw, maxFloor) {
  const n = int(raw.floor, 0, 99, 0);
  if (n > BOSS_FLOOR && floorOpen({ bossDefeated: raw.bossDefeated === true, maxFloor }, n)) return n;
  return Math.min(n, maxFloor);
}

// Returns a cleaned save object, or null if nothing usable is in it.
export function sanitize(raw) {
  if (!raw || typeof raw !== "object" || raw.v !== SAVE_VERSION) return null;
  const h = raw.hero;
  if (!h || !CLASSES[h.classId]) return null;
  const level = int(h.level, 1, MAX_LEVEL, 1);
  const ranks = [0, 1, 2, 3].map((k) => (skillUnlocked(level, k) ? int(h.ranks?.[k], 0, MAX_RANK, 0) : 0));
  if (ranks[0] < 1) ranks[0] = 1;
  const equip = {};
  for (const s of EQUIP_SLOTS) {
    const item = cleanItem(h.equip?.[s]);
    equip[s] = item && itemSlotFits(item.slot, s) ? item : null;
  }
  const inventory = (Array.isArray(h.inventory) ? h.inventory : []).map(cleanItem).filter(Boolean).slice(0, INVENTORY_SIZE);
  const stash = (Array.isArray(raw.stash) ? raw.stash : []).map(cleanItem).filter(Boolean).slice(0, STASH_SIZE);
  const maxFloor = int(raw.maxFloor, 0, BOSS_FLOOR, 0);
  // Saves from before there were several bosses only know whether the dragon fell.
  const slain = new Set((Array.isArray(raw.slain) ? raw.slain : []).filter((id) => Object.hasOwn(BOSSES, id)));
  if (raw.bossDefeated === true) slain.add("xichdiem");
  return {
    v: SAVE_VERSION,
    seed: int(raw.seed, 0, 0xffffffff, 1),
    rng: int(raw.rng, 0, 0xffffffff, 1),
    nextId: int(raw.nextId, 1, 1e9, 1),
    hero: {
      classId: h.classId,
      name: String(h.name ?? "").slice(0, 16),
      level,
      xp: int(h.xp, 0, 1e9, 0),
      gold: int(h.gold, 0, 1e9, 0),
      potions: int(h.potions, 0, MAX_POTIONS, 0),
      skillPoints: int(h.skillPoints, 0, MAX_LEVEL, 0),
      ranks,
      rmb: int(h.rmb, 0, 3, 0),
      equip,
      inventory,
    },
    stash,
    maxFloor,
    floor: savedFloor(raw, maxFloor),
    bossDefeated: raw.bossDefeated === true,
    slain: [...slain],
    vendorVisit: int(raw.vendorVisit, 0, 1e6, 0),
    options: { pickupCommon: raw.options?.pickupCommon === true },
    record: {
      kills: int(raw.record?.kills, 0, 1e9, 0),
      deaths: int(raw.record?.deaths, 0, 1e9, 0),
      gold: int(raw.record?.gold, 0, 1e12, 0),
      playTime: Math.max(0, Number(raw.record?.playTime) || 0),
      bossKills: int(raw.record?.bossKills, 0, 1e6, 0),
    },
  };
}

export function restore(raw) {
  const save = sanitize(raw);
  if (!save) return null;
  const state = createGame({ seed: save.seed, classId: save.hero.classId, name: save.hero.name });
  Object.assign(state.hero, save.hero);
  state.stash = save.stash;
  state.maxFloor = save.maxFloor;
  state.bossDefeated = save.bossDefeated;
  state.slain = save.slain;
  state.vendor.visit = Math.max(0, save.vendorVisit - 1);
  state.options = save.options;
  state.record = save.record;
  state.nextId = save.nextId;
  state.rng.s = save.rng;
  refreshStats(state);
  if (save.floor > 0) enterFloor(state, save.floor);
  else enterTown(state);
  state.hero.hp = state.hero.stats.maxHp;
  state.events.length = 0;
  return state;
}

export const toJSON = (state) => JSON.stringify(serialize(state));
export function fromJSON(text) {
  try { return restore(JSON.parse(text)); } catch { return null; }
}
