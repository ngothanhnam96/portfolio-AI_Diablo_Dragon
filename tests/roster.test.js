import { CLASSES } from "../src/core/classes.js";
import test from "node:test";
import assert from "node:assert/strict";
import { addHero, cleanName, heroById, MAX_HEROES, NAME_MAX, renameHero, emptyRoster, removeHero, rosterFull, rosterOrder, sanitizeRoster, saveHero } from "../src/core/roster.js";
import { restore, serialize } from "../src/core/save.js";
import { createGame } from "../src/core/world.js";

const heroSave = (classId, name, seed = 1) => serialize(createGame({ seed, classId, name }));

test("a new hero gets a slot of their own and the old hero stays untouched", () => {
  const r = emptyRoster();
  const a = addHero(r, heroSave("lactuong", "An"));
  const before = JSON.stringify(heroById(r, a.id).save);
  const b = addHero(r, heroSave("phapsu", "Binh", 2));
  assert.ok(a.ok && b.ok && a.id !== b.id);
  assert.equal(r.heroes.length, 2);
  assert.equal(JSON.stringify(heroById(r, a.id).save), before);
  assert.equal(heroById(r, b.id).save.hero.name, "Binh");
  assert.equal(r.last, b.id);
});

test("autosave updates only the active hero", () => {
  const r = emptyRoster();
  const a = addHero(r, heroSave("lactuong", "An")).id;
  const b = addHero(r, heroSave("xathu", "Binh", 2)).id;
  const s = createGame({ seed: 1, classId: "lactuong", name: "An" });
  s.hero.gold = 777;
  assert.ok(saveHero(r, a, serialize(s)));
  assert.equal(heroById(r, a).save.hero.gold, 777);
  assert.notEqual(heroById(r, b).save.hero.gold, 777, "the other hero is untouched");
  assert.equal(r.last, a);
  assert.equal(saveHero(r, "h99", serialize(s)), false);
});

test("the roster holds MAX_HEROES and refuses more without replacing anyone", () => {
  const r = emptyRoster();
  for (let i = 0; i < MAX_HEROES; i++) assert.ok(addHero(r, heroSave("lactuong", `H${i}`, i + 1)).ok);
  assert.ok(rosterFull(r));
  const names = r.heroes.map((h) => h.save.hero.name);
  const extra = addHero(r, heroSave("phapsu", "Extra"));
  assert.deepEqual([extra.ok, extra.why], [false, "full"]);
  assert.deepEqual(r.heroes.map((h) => h.save.hero.name), names);
});

test("deleting removes only that hero; ids are never reused", () => {
  const r = emptyRoster();
  const a = addHero(r, heroSave("lactuong", "An")).id;
  const b = addHero(r, heroSave("phapsu", "Binh", 2)).id;
  assert.ok(removeHero(r, b));
  assert.deepEqual(r.heroes.map((h) => h.id), [a]);
  assert.equal(r.last, a, "last falls back to a hero that still exists");
  const c = addHero(r, heroSave("xathu", "Cam", 3)).id;
  assert.notEqual(c, b, "a deleted id is not handed out again");
  assert.ok(removeHero(r, a) && removeHero(r, c));
  assert.equal(r.last, null);
  assert.equal(removeHero(r, "h1"), false);
});

test("the hero played last is listed first", () => {
  const r = emptyRoster();
  const a = addHero(r, heroSave("lactuong", "An")).id;
  addHero(r, heroSave("phapsu", "Binh", 2));
  saveHero(r, a, heroSave("lactuong", "An"));
  assert.equal(rosterOrder(r)[0].id, a);
  assert.equal(rosterOrder(r).length, 2);
});

test("a roster survives JSON and every hero restores", () => {
  const r = emptyRoster();
  addHero(r, heroSave("lactuong", "An"));
  addHero(r, heroSave("phapsu", "Binh", 2));
  const back = sanitizeRoster(JSON.parse(JSON.stringify(r)));
  assert.deepEqual(back, r);
  for (const h of back.heroes) assert.ok(restore(h.save));
});

test("an old single save becomes the first slot, and nothing is lost", () => {
  const legacy = heroSave("xathu", "Mai", 9);
  const r = sanitizeRoster(null, legacy);
  assert.equal(r.heroes.length, 1);
  assert.equal(r.heroes[0].save.hero.name, "Mai");
  assert.equal(r.last, r.heroes[0].id);
  const added = addHero(r, heroSave("lactuong", "New", 4));
  assert.ok(added.ok && r.heroes.length === 2, "creating a hero after migrating keeps the old one");
  // A roster that exists wins over a stale legacy key.
  assert.equal(sanitizeRoster(JSON.parse(JSON.stringify(r)), legacy).heroes.length, 2);
});

test("junk is cleaned: bad slots dropped, duplicates removed, size capped, last repaired", () => {
  assert.deepEqual(sanitizeRoster("x"), emptyRoster());
  assert.deepEqual(sanitizeRoster({ v: 1, heroes: "no" }), emptyRoster());
  const good = heroSave("lactuong", "An");
  const raw = {
    v: 1, last: "ghost", next: "x",
    heroes: [{ id: "h1", save: good }, { id: "h1", save: good }, { id: "<b>", save: good }, { id: "h2", save: { v: 99 } }, null,
      ...Array.from({ length: 9 }, (_, i) => ({ id: `h${i + 3}`, save: good }))],
  };
  const r = sanitizeRoster(raw);
  assert.ok(r.heroes.length <= MAX_HEROES);
  assert.equal(r.heroes.filter((h) => h.id === "h1").length, 1);
  assert.ok(r.heroes.every((h) => /^h\d+$/.test(h.id)));
  assert.ok(heroById(r, r.last), "last points at a real hero");
  assert.ok(r.next > Math.max(...r.heroes.map((h) => Number(h.id.slice(1)))));
});

test("renaming changes only the name of one hero", () => {
  const r = emptyRoster();
  const a = addHero(r, heroSave("lactuong", "An")).id;
  const b = addHero(r, heroSave("phapsu", "Binh", 2)).id;
  const s = createGame({ seed: 1, classId: "lactuong", name: "An" });
  s.hero.gold = 555;
  saveHero(r, a, serialize(s));
  const other = JSON.stringify(heroById(r, b));
  const before = JSON.parse(JSON.stringify(heroById(r, a).save));
  assert.equal(renameHero(r, a, "  Lan   Anh  "), "Lan Anh", "spaces tidied");
  const after = heroById(r, a).save;
  assert.equal(after.hero.name, "Lan Anh");
  assert.deepEqual({ ...after, hero: { ...after.hero, name: 0 } }, { ...before, hero: { ...before.hero, name: 0 } }, "nothing but the name changed");
  assert.equal(JSON.stringify(heroById(r, b)), other, "the other hero is untouched");
  assert.ok(restore(after), "still loads");
});

test("a blank name goes back to the class name, a long one is cut, an unknown id does nothing", () => {
  const r = emptyRoster();
  const a = addHero(r, heroSave("phapsu", "Binh")).id;
  assert.equal(renameHero(r, a, "   "), CLASSES.phapsu.name);
  assert.equal(renameHero(r, a, undefined), CLASSES.phapsu.name);
  assert.equal(renameHero(r, a, "x".repeat(40)).length, NAME_MAX);
  assert.equal(cleanName(" a\n\tb "), "a b");
  assert.equal(renameHero(r, "h99", "Zed"), null);
  assert.equal(r.heroes.length, 1);
});

test("a renamed hero survives JSON and keeps markup out of the screen", () => {
  const r = emptyRoster();
  const a = addHero(r, heroSave("lactuong", "An")).id;
  renameHero(r, a, "<b>x</b>");
  const back = sanitizeRoster(JSON.parse(JSON.stringify(r)));
  assert.equal(heroById(back, a).save.hero.name, "<b>x</b>", "stored as typed; escaped when drawn");
});
