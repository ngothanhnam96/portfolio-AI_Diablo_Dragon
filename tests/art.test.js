import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CLASSES } from "../src/core/classes.js";
import { BASES, makeItem, RARITIES } from "../src/core/loot.js";
import { makeRng } from "../src/core/rng.js";
import { serialize } from "../src/core/save.js";
import { esc, fmtTime } from "../src/core/text.js";
import { createGame } from "../src/core/world.js";
import { basicIcon, FAVICON, itemIcon, LOGO, portrait, skillIcon } from "../src/ui/icons.js";
import { heroLook, MATERIALS } from "../src/ui/look.js";
import { drawHero } from "../src/ui/sprites.js";
import { camFor, screenDirToWorld, toScreen, toWorld } from "../src/ui/iso.js";
import {
  classSelect, deathPanel, elderPanel, helpPanel, inventoryPanel, itemTooltip, pausePanel, skillsPanel, stashPanel,
  titleScreen, vendorPanel, victoryPanel, wellPanel,
} from "../src/ui/panels.js";
import { assertWellFormed, idsIn } from "./support/svg.js";

const NASTY = `<img src=x onerror="alert(1)">&'"`;

test("every icon, portrait and the logo are well-formed SVG", () => {
  const r = makeRng(1);
  for (const b of BASES) for (const rar of RARITIES) assertWellFormed(itemIcon(makeItem(r, { ilvl: 3, rarity: rar.id, base: b.id })), assert, `item ${b.id}`);
  for (const cls of Object.values(CLASSES)) {
    assertWellFormed(portrait(cls.id), assert, `portrait ${cls.id}`);
    assertWellFormed(basicIcon(cls.id), assert, `basic ${cls.id}`);
    for (const sk of cls.skills) {
      const svg = skillIcon(sk.id);
      assertWellFormed(svg, assert, `skill ${sk.id}`);
      assert.ok(svg.length > 200, `skill ${sk.id} has art`);
    }
  }
  assertWellFormed(LOGO, assert, "logo");
  assertWellFormed(FAVICON, assert, "favicon");
  const ids = idsIn(LOGO);
  assert.equal(new Set(ids).size, ids.length);
  assertWellFormed(readFileSync(new URL("../favicon.svg", import.meta.url), "utf8"), assert, "favicon.svg");
});

const TITLE_HEROES = [["lactuong", "Lan"], ["phapsu", "Binh"]].map(([c, n], i) => ({ id: `h${i + 1}`, save: serialize(createGame({ seed: i + 1, classId: c, name: n })) }));

test("every panel renders well-formed markup in town and in the dungeon", () => {
  const s = createGame({ seed: 4, classId: "phapsu", name: "Lan" });
  const r = makeRng(2);
  for (let k = 0; k < 12; k++) s.hero.inventory.push(makeItem(r, { ilvl: 5, id: `p${k}` }));
  s.stash.push(makeItem(r, { ilvl: 5, rarity: "than", id: "st" }));
  const panels = {
    inventory: inventoryPanel(s), skills: skillsPanel(s), vendor: vendorPanel(s), stash: stashPanel(s), well: wellPanel(s),
    elder: elderPanel(s), help: helpPanel(), pause: pausePanel({ volume: 0.5, quality: "auto", shake: true, numbers: false }),
    death: deathPanel(s, 12), victory: victoryPanel(s), title: titleScreen(TITLE_HEROES), titleConfirm: titleScreen(TITLE_HEROES, { confirmId: "h2" }), titleRename: titleScreen(TITLE_HEROES, { renameId: "h1" }), titleFull: titleScreen(Array.from({ length: 6 }, (_, i) => ({ id: `h${i + 1}`, save: TITLE_HEROES[0].save }))), titleEmpty: titleScreen([]),
    classes: classSelect("xathu", "Lan"),
  };
  for (const [name, html] of Object.entries(panels)) assertWellFormed(html, assert, name);
  for (const item of [...s.hero.inventory, ...s.stash, ...s.vendor.stock]) assertWellFormed(itemTooltip(item, s.hero, { price: 10 }), assert, item.name);
});

test("player-typed text is escaped everywhere it is shown", () => {
  const s = createGame({ seed: 5, name: NASTY });
  const html = [inventoryPanel(s), elderPanel(s), deathPanel(s, 1), victoryPanel(s), classSelect("lactuong", NASTY), titleScreen([{ id: "h1", save: serialize(s) }]), titleScreen([{ id: "h1", save: serialize(s) }], { renameId: "h1" })].join("");
  assert.ok(!html.includes("<img"), "no raw tag");
  assert.ok(!html.includes('onerror="'), "no raw attribute");
  assert.ok(html.includes("&lt;img"));
  assert.equal(esc(`<a href="x">'&`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;");
  assert.equal(fmtTime(3725), "1:02:05");
  assert.equal(fmtTime(65), "1:05");
});

test("the isometric projection round-trips and the screen directions are right", () => {
  const cam = { ...camFor(10, 7), w: 1280, h: 720 };
  for (const [x, y] of [[0, 0], [10, 7], [3.25, 18.5], [40, 2]]) {
    const s = toScreen(x, y, cam);
    const w = toWorld(s.x, s.y, cam);
    assert.ok(Math.abs(w.x - x) < 1e-9 && Math.abs(w.y - y) < 1e-9);
  }
  const centre = toScreen(10, 7, cam);
  assert.deepEqual([centre.x, centre.y], [640, 360], "the camera point is the screen centre");
  const up = screenDirToWorld(0, -1);
  assert.ok(up.x < 0 && up.y < 0 && Math.abs(up.x - up.y) < 1e-9, "screen up is world −x −y");
  const right = screenDirToWorld(1, 0);
  assert.ok(right.x > 0 && right.y < 0);
});

test("the page has the canvas, the HUD, the panels and the module entry", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  for (const id of ["view", "hud", "minimap", "skillbar", "overlay", "panel", "tooltip", "touch", "stick", "screen"]) assert.ok(html.includes(`id="${id}"`), id);
  assert.ok(html.includes('src="src/main.js"'));
  assert.ok(html.includes('lang="vi"'));
});

// Records every fill and stroke colour, so two outfits can be compared without a browser.
function paintLog(hero) {
  const log = [];
  const ctx = new Proxy({}, {
    get: (target, key) => (key === "createRadialGradient" || key === "createLinearGradient" ? () => ({ addColorStop() {} })
      : key in target ? target[key] : (...args) => log.push(`${String(key)}(${args.join(",")})`)),
    set: (target, key, value) => { target[key] = value; log.push(`${String(key)}=${value}`); return true; },
  });
  drawHero(ctx, 0, 0, { ...hero, facing: 0, moving: false, attackAnim: 0, shield: 0 }, 0);
  return log.join(";");
}

test("changing any worn piece changes how every hero looks", () => {
  const r = makeRng(3);
  for (const cls of Object.values(CLASSES)) {
    const bare = { classId: cls.id, equip: {} };
    const plain = paintLog(bare);
    for (const base of BASES.filter((b) => b.slot !== "ring")) {
      if (base.slot === "weapon" && !cls.weapons.includes(base.id)) continue;
      const seen = new Set([plain]);
      for (const rarity of RARITIES) {
        const item = makeItem(r, { ilvl: 3, rarity: rarity.id, base: base.id });
        seen.add(paintLog({ ...bare, equip: { [base.slot]: item } }));
      }
      assert.equal(seen.size, RARITIES.length + 1, `${cls.id}: ${base.id} looks the same at two rarities`);
    }
  }
});

test("the look follows the equipment", () => {
  const s = createGame({ seed: 6, classId: "lactuong" });
  assert.equal(heroLook(s.hero).chest.base, "aodan");
  assert.equal(heroLook(s.hero).head, null);
  s.hero.equip.head = makeItem(makeRng(4), { ilvl: 3, rarity: "than", base: "mu" });
  assert.equal(heroLook(s.hero).head.glow, MATERIALS.than.glow);
});
