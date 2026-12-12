// Sparks for the two big cards: golden embers drift up behind the victory card, and slow grey ash
// falls behind the death card. Pure helpers (seeded), so they can be tested without a page;
// styles.css does the animating.

const SPARKS = ["#ffd24a", "#ff9a3a", "#ffe9a8", "#ff6a2a"];
const ASH = ["#8a7f78", "#6a615c", "#a89c93"];

function hash01(n) {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** `count` pieces for a seed. kind "ember" rises, kind "ash" falls (dir -1 / +1). */
export function emberPieces(seed, count, kind = "ember") {
  const colors = kind === "ash" ? ASH : SPARKS;
  return Array.from({ length: count }, (_, i) => {
    const h = (k) => hash01(seed * 131 + i * 17 + k);
    return {
      x: Math.round(4 + h(1) * 92),
      size: +(2 + h(2) * (kind === "ash" ? 3 : 3.5)).toFixed(1),
      delay: +(h(3) * 3).toFixed(2),
      dur: +((kind === "ash" ? 5 : 3.2) + h(4) * 3).toFixed(2),
      drift: Math.round(-30 + h(5) * 60),
      color: colors[Math.floor(h(6) * colors.length)],
      dir: kind === "ash" ? 1 : -1,
    };
  });
}

/** The pieces as markup for an `.embers` layer. */
export function emberHtml(seed, count = 26, kind = "ember") {
  const bits = emberPieces(seed, count, kind)
    .map((p) => `<i style="left:${p.x}%;--s:${p.size}px;--d:${p.delay}s;--t:${p.dur}s;--w:${p.drift}px;--dir:${p.dir};--c:${p.color}"></i>`)
    .join("");
  return `<div class="embers ${kind}" aria-hidden="true">${bits}</div>`;
}
