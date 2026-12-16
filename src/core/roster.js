// The roster: every hero the player has made, each with a save of their own. Creating a new
// hero adds a slot instead of replacing the old one. Pure data; storage lives in the UI layer.
//
//   { v: 1, last: "h2", next: 3, heroes: [{ id: "h1", save }, { id: "h2", save }] }
//
// Every `save` goes through save.js's sanitize(), so a hand-edited roster is cleaned the same
// way a single save always was. Saves from before the roster existed (one hero under the old
// "save" key) are adopted as the first slot.

import { CLASSES } from "./classes.js";
import { sanitize } from "./save.js";

export const NAME_MAX = 16;

export const ROSTER_VERSION = 1;
export const MAX_HEROES = 6;

export const emptyRoster = () => ({ v: ROSTER_VERSION, last: null, next: 1, heroes: [] });

/**
 * A clean roster from whatever was stored, or from a legacy single save when there is no
 * usable roster. Always returns a roster (possibly empty); never throws.
 */
export function sanitizeRoster(raw, legacy = null) {
  const out = emptyRoster();
  const seen = new Set();
  if (raw && typeof raw === "object" && raw.v === ROSTER_VERSION && Array.isArray(raw.heroes)) {
    for (const h of raw.heroes) {
      if (out.heroes.length >= MAX_HEROES) break;
      const id = typeof h?.id === "string" && /^h\d{1,9}$/.test(h.id) ? h.id : null;
      const save = id && !seen.has(id) ? sanitize(h.save) : null;
      if (!save) continue;
      seen.add(id);
      out.heroes.push({ id, save });
    }
    out.next = Math.max(Number.isInteger(raw.next) ? raw.next : 1, ...out.heroes.map((h) => Number(h.id.slice(1)) + 1), 1);
    out.last = seen.has(raw.last) ? raw.last : (out.heroes.at(-1)?.id ?? null);
  } else {
    const save = sanitize(legacy);
    if (save) {
      out.heroes.push({ id: "h1", save });
      out.next = 2;
      out.last = "h1";
    }
  }
  return out;
}

export const heroById = (roster, id) => roster.heroes.find((h) => h.id === id) ?? null;
export const rosterFull = (roster) => roster.heroes.length >= MAX_HEROES;

/** Add a hero in a slot of their own. Never replaces anyone: a full roster refuses. */
export function addHero(roster, save) {
  if (rosterFull(roster)) return { ok: false, why: "full" };
  const clean = sanitize(save);
  if (!clean) return { ok: false, why: "invalid" };
  const id = `h${roster.next}`;
  roster.next++;
  roster.heroes.push({ id, save: clean });
  roster.last = id;
  return { ok: true, id };
}

/** Replace the save of an existing hero (autosave). Unknown ids change nothing. */
export function saveHero(roster, id, save) {
  const slot = heroById(roster, id);
  if (!slot) return false;
  slot.save = save;
  roster.last = id;
  return true;
}

/** A tidy hero name: no stray spaces, at most NAME_MAX characters. */
export const cleanName = (s) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, NAME_MAX).trim();

/**
 * Rename one hero. Only the name changes: level, gear and progress are not touched, and the
 * other heroes are not looked at. A blank name goes back to the class name, as at creation.
 * Returns the name that was stored, or null for an unknown id.
 */
export function renameHero(roster, id, name) {
  const slot = heroById(roster, id);
  if (!slot) return null;
  slot.save.hero.name = cleanName(name) || CLASSES[slot.save.hero.classId].name;
  return slot.save.hero.name;
}

/** Delete one hero; everyone else is untouched. `last` falls back to the newest left. */
export function removeHero(roster, id) {
  const i = roster.heroes.findIndex((h) => h.id === id);
  if (i < 0) return false;
  roster.heroes.splice(i, 1);
  if (roster.last === id) roster.last = roster.heroes.at(-1)?.id ?? null;
  return true;
}

/** Heroes for the title screen, the one played last first. */
export function rosterOrder(roster) {
  return [...roster.heroes].sort((a, b) => (b.id === roster.last) - (a.id === roster.last));
}
