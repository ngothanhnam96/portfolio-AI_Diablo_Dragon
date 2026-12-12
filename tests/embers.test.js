import test from "node:test";
import assert from "node:assert/strict";
import { emberHtml, emberPieces } from "../src/ui/embers.js";

test("the same seed gives the same pieces and another seed gives others", () => {
  assert.deepEqual(emberPieces(5, 20), emberPieces(5, 20));
  assert.notDeepEqual(emberPieces(5, 20), emberPieces(6, 20));
});

test("embers rise and ash falls, each inside the card", () => {
  for (const p of emberPieces(2, 40, "ember")) assert.equal(p.dir, -1);
  for (const p of emberPieces(2, 40, "ash")) assert.equal(p.dir, 1);
  for (const kind of ["ember", "ash"]) {
    for (const p of emberPieces(9, 60, kind)) {
      assert.ok(p.x >= 4 && p.x <= 96);
      assert.ok(p.size >= 2 && p.size <= 5.5);
      assert.ok(p.delay >= 0 && p.delay <= 3);
      assert.match(p.color, /^#[0-9a-f]{6}$/);
    }
  }
});

test("ash drifts slower than embers", () => {
  const avg = (k) => emberPieces(1, 80, k).reduce((s, p) => s + p.dur, 0) / 80;
  assert.ok(avg("ash") > avg("ember"));
});

test("the markup is one hidden layer with a piece each", () => {
  const html = emberHtml(1, 12, "ash");
  assert.match(html, /^<div class="embers ash" aria-hidden="true">/);
  assert.equal(html.match(/<i /g).length, 12);
});
