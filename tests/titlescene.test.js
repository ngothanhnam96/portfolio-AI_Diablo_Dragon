import test from "node:test";
import assert from "node:assert/strict";
import { EMBERS, drawTitleScene, emberAt, ridgeY } from "../src/ui/titlescene.js";

function fakeCtx() {
  const calls = { fill: 0, stroke: 0, fillRect: 0, grads: 0 };
  const grad = { addColorStop() {} };
  const ctx = new Proxy({}, {
    get(_, k) {
      if (k === "createLinearGradient" || k === "createRadialGradient") return () => { calls.grads++; return grad; };
      if (k === "fill") return () => { calls.fill++; };
      if (k === "stroke") return () => { calls.stroke++; };
      if (k === "fillRect") return () => { calls.fillRect++; };
      return () => {};
    },
    set() { return true; },
  });
  return { ctx, calls };
}

test("the scene paints sky, ridges, vein and embers without a DOM", () => {
  const { ctx, calls } = fakeCtx();
  drawTitleScene(ctx, 1100, 700, 3.2);
  assert.ok(calls.fillRect >= 60, "stars and sky");
  assert.ok(calls.fill >= EMBERS + 4, "moon, ridges and embers");
  assert.equal(calls.stroke, 4, "four vein passes");
  assert.ok(calls.grads >= 3, "sky, moon halo, vignette");
});

test("embers stay inside the frame and loop", () => {
  for (let n = 0; n < EMBERS; n++) {
    for (const t of [0, 1.7, 55, 900]) {
      const e = emberAt(n, t);
      assert.ok(e.x > 0 && e.x < 0.9 && e.y > 0 && e.y <= 0.92 && e.a >= 0, `ember ${n}@${t}`);
    }
  }
});

test("ridges are finite and the nearer ridge sits lower", () => {
  for (let k = 0; k <= 20; k++) assert.ok(Number.isFinite(ridgeY(k / 20, 2)));
  const avg = (l) => Array.from({ length: 21 }, (_, k) => ridgeY(k / 20, l)).reduce((a, b) => a + b) / 21;
  assert.ok(avg(0) > avg(2), "far ridge has the larger y offset before the per-layer drop");
});
