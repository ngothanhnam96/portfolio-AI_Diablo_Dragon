import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CLASSES } from "../src/core/classes.js";
import { BASES, makeItem, RARITIES } from "../src/core/loot.js";
import { makeRng } from "../src/core/rng.js";
import { esc, fmtTime } from "../src/core/text.js";
import { createGame } from "../src/core/world.js";
import { basicIcon, FAVICON, itemIcon, LOGO, portrait, skillIcon } from "../src/ui/icons.js";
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

test("every panel renders well-formed markup in town and in the dungeon", () => {
  const s = createGame({ seed: 4, classId: "phapsu", name: "Lan" });
  const r = makeRng(2);
  for (let k = 0; k < 12; k++) s.hero.inventory.push(makeItem(r, { ilvl: 5, id: `p${k}` }));
  s.stash.push(makeItem(r, { ilvl: 5, rarity: "than", id: "st" }));
  const panels = {
    inventory: inventoryPanel(s), skills: skillsPanel(s), vendor: vendorPanel(s), stash: stashPanel(s), well: wellPanel(s),
    elder: elderPanel(s), help: helpPanel(), pause: pausePanel({ volume: 0.5, quality: "auto", shake: true, numbers: false }),
    death: deathPanel(s, 12), victory: victoryPanel(s), title: titleScreen("Lan · cấp 3"), titleEmpty: titleScreen(""),
    classes: classSelect("xathu", "Lan"),
  };
  for (const [name, html] of Object.entries(panels)) assertWellFormed(html, assert, name);
  for (const item of [...s.hero.inventory, ...s.stash, ...s.vendor.stock]) assertWellFormed(itemTooltip(item, s.hero, { price: 10 }), assert, item.name);
});

test("player-typed text is escaped everywhere it is shown", () => {
  const s = createGame({ seed: 5, name: NASTY });
  const html = [inventoryPanel(s), elderPanel(s), deathPanel(s, 1), victoryPanel(s), classSelect("lactuong", NASTY), titleScreen(NASTY)].join("");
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
