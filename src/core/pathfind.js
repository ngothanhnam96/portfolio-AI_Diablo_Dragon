// A* on the tile grid: 8 directions, no cutting corners past walls, octile distance.
// Returns world-space waypoints (tile centres, start excluded), smoothed by line of sight.

import { idx, isFloor, lineClear } from "./grid.js";

const DIRS = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
];

function octile(ai, aj, bi, bj) {
  const dx = Math.abs(ai - bi);
  const dy = Math.abs(aj - bj);
  return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
}

class Heap {
  constructor() { this.items = []; }
  get size() { return this.items.length; }
  push(node, f) {
    const a = this.items;
    a.push([f, node]);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p][0] <= a[i][0]) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const a = this.items;
    const top = a[0];
    const last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (r < a.length && a[r][0] < a[m][0]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top[1];
  }
}

// The nearest floor tile to (x, y), searching outward a few rings (for clicks on walls).
export function nearestFloor(map, x, y, maxRing = 4) {
  const ci = Math.floor(x);
  const cj = Math.floor(y);
  if (isFloor(map, ci, cj)) return { i: ci, j: cj };
  for (let ring = 1; ring <= maxRing; ring++) {
    let best = null;
    let bestD = Infinity;
    for (let dj = -ring; dj <= ring; dj++) {
      for (let di = -ring; di <= ring; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== ring) continue;
        const i = ci + di;
        const j = cj + dj;
        if (!isFloor(map, i, j)) continue;
        const d = Math.hypot(i + 0.5 - x, j + 0.5 - y);
        if (d < bestD) { bestD = d; best = { i, j }; }
      }
    }
    if (best) return best;
  }
  return null;
}

export function findPath(map, from, to, maxNodes = 4000) {
  const start = nearestFloor(map, from.x, from.y, 1);
  const goal = nearestFloor(map, to.x, to.y);
  if (!start || !goal) return null;
  const si = idx(map, start.i, start.j);
  const gi = idx(map, goal.i, goal.j);
  if (si === gi) return [{ x: to.x, y: to.y }];
  const g = new Map([[si, 0]]);
  const came = new Map();
  const closed = new Set();
  const open = new Heap();
  open.push(si, octile(start.i, start.j, goal.i, goal.j));
  let found = false;
  let expanded = 0;
  while (open.size) {
    const cur = open.pop();
    if (closed.has(cur)) continue;
    if (cur === gi) { found = true; break; }
    closed.add(cur);
    if (++expanded > maxNodes) break;
    const ci = cur % map.w;
    const cj = (cur - ci) / map.w;
    for (const [di, dj, cost] of DIRS) {
      const ni = ci + di;
      const nj = cj + dj;
      if (!isFloor(map, ni, nj)) continue;
      if (di && dj && (!isFloor(map, ci + di, cj) || !isFloor(map, ci, cj + dj))) continue;
      const n = idx(map, ni, nj);
      if (closed.has(n)) continue;
      const ng = g.get(cur) + cost;
      if (ng < (g.get(n) ?? Infinity)) {
        g.set(n, ng);
        came.set(n, cur);
        open.push(n, ng + octile(ni, nj, goal.i, goal.j));
      }
    }
  }
  if (!found) return null;
  const tiles = [];
  for (let c = gi; c !== si; c = came.get(c)) tiles.push(c);
  tiles.reverse();
  const points = tiles.map((c) => ({ x: (c % map.w) + 0.5, y: Math.floor(c / map.w) + 0.5 }));
  // Finish exactly at the clicked point when it is on the goal tile's floor.
  if (isFloor(map, Math.floor(to.x), Math.floor(to.y))) points[points.length - 1] = { x: to.x, y: to.y };
  return smooth(map, from, points);
}

// Drop waypoints that can be skipped with a clear straight line (checked with some width).
export function smooth(map, from, points) {
  const out = [];
  let anchor = from;
  let k = 0;
  while (k < points.length) {
    let far = k;
    for (let m = points.length - 1; m > k; m--) {
      if (wideClear(map, anchor, points[m])) { far = m; break; }
    }
    out.push(points[far]);
    anchor = points[far];
    k = far + 1;
  }
  return out;
}

export function wideClear(map, a, b, half = 0.3) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * half;
  const ny = (dx / len) * half;
  return lineClear(map, a.x + nx, a.y + ny, b.x + nx, b.y + ny)
    && lineClear(map, a.x - nx, a.y - ny, b.x - nx, b.y - ny);
}
