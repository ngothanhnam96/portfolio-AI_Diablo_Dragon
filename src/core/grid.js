// Tile grid helpers shared by the dungeon, the town, movement, vision and pathfinding.
// World units are tiles: tile (i, j) covers [i, i+1) × [j, j+1); its centre is (i+.5, j+.5).

export const WALL = 0;
export const FLOOR = 1;

export const idx = (map, i, j) => j * map.w + i;
export const inside = (map, i, j) => i >= 0 && j >= 0 && i < map.w && j < map.h;
export const isFloor = (map, i, j) => inside(map, i, j) && map.tiles[j * map.w + i] === FLOOR;
export const floorAt = (map, x, y) => isFloor(map, Math.floor(x), Math.floor(y));

export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const angleTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export function angleDiff(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Can a circle of radius r stand at (x, y)? All four corners of its box must be on floor.
export function fits(map, x, y, r) {
  return floorAt(map, x - r, y - r) && floorAt(map, x + r, y - r)
    && floorAt(map, x - r, y + r) && floorAt(map, x + r, y + r);
}

// Slide a circle by (dx, dy): try each axis on its own so bodies glide along walls.
export function moveCircle(map, body, dx, dy, r = body.r) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 0.25));
  const sx = dx / steps;
  const sy = dy / steps;
  let moved = false;
  for (let k = 0; k < steps; k++) {
    if (sx && fits(map, body.x + sx, body.y, r)) { body.x += sx; moved = true; }
    if (sy && fits(map, body.x, body.y + sy, r)) { body.y += sy; moved = true; }
  }
  return moved;
}

// True when the straight segment between two points crosses no wall tile.
export function lineClear(map, x0, y0, x1, y1, step = 0.2) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.max(1, Math.ceil(len / step));
  for (let k = 1; k < n; k++) {
    const t = k / n;
    if (!floorAt(map, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) return false;
  }
  return true;
}

// Flood fill from a tile; returns a Uint8Array marking every reachable floor tile (4-way).
export function flood(map, si, sj) {
  const seen = new Uint8Array(map.w * map.h);
  if (!isFloor(map, si, sj)) return seen;
  const stack = [si, sj];
  seen[idx(map, si, sj)] = 1;
  while (stack.length) {
    const j = stack.pop();
    const i = stack.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di;
      const nj = j + dj;
      if (isFloor(map, ni, nj) && !seen[idx(map, ni, nj)]) {
        seen[idx(map, ni, nj)] = 1;
        stack.push(ni, nj);
      }
    }
  }
  return seen;
}

// A wall tile is drawn only if it touches floor (8-way); everything else is solid dark.
export function isEdgeWall(map, i, j) {
  if (isFloor(map, i, j) || !inside(map, i, j)) return false;
  for (let dj = -1; dj <= 1; dj++) {
    for (let di = -1; di <= 1; di++) if ((di || dj) && isFloor(map, i + di, j + dj)) return true;
  }
  return false;
}
