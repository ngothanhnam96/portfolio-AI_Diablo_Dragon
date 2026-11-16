// Seeded dungeon floors: rectangular rooms joined by a spanning tree of two-tile corridors
// plus a few loops, stairs in the room farthest (by walking) from the entrance, monster
// packs in every other room, chests, torches and rubble. The boss floor ends in an arena.

import { FLOOR, WALL, flood, idx, isEdgeWall, isFloor } from "./grid.js";
import { chance, hashSeed, int, makeRng, next, pick, weighted } from "./rng.js";
import { floorDef } from "./floors.js";
import { MONSTERS, ELITE_AFFIXES } from "./monsters.js";

const center = (room) => ({ i: room.x + (room.w >> 1), j: room.y + (room.h >> 1) });

function overlaps(a, b, margin) {
  return a.x - margin < b.x + b.w && a.x + a.w + margin > b.x
    && a.y - margin < b.y + b.h && a.y + a.h + margin > b.y;
}

function carveRect(map, x, y, w, h) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) map.tiles[idx(map, i, j)] = FLOOR;
}

function carveCorridor(map, r, a, b) {
  const A = center(a);
  const B = center(b);
  const horizontalFirst = chance(r, 0.5);
  const corner = horizontalFirst ? { i: B.i, j: A.j } : { i: A.i, j: B.j };
  for (const [p, q] of [[A, corner], [corner, B]]) {
    const i0 = Math.min(p.i, q.i);
    const j0 = Math.min(p.j, q.j);
    carveRect(map, i0, j0, Math.abs(p.i - q.i) + 2, Math.abs(p.j - q.j) + 2);
  }
}

// Breadth-first walking distance (4-way) from a tile to every floor tile.
export function distances(map, si, sj) {
  const d = new Int32Array(map.w * map.h).fill(-1);
  const queue = [idx(map, si, sj)];
  d[queue[0]] = 0;
  for (let head = 0; head < queue.length; head++) {
    const c = queue[head];
    const ci = c % map.w;
    const cj = (c - ci) / map.w;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = ci + di;
      const nj = cj + dj;
      if (!isFloor(map, ni, nj)) continue;
      const n = idx(map, ni, nj);
      if (d[n] < 0) { d[n] = d[c] + 1; queue.push(n); }
    }
  }
  return d;
}

function spanningEdges(r, rooms) {
  const inTree = new Set([0]);
  const edges = [];
  while (inTree.size < rooms.length) {
    let best = null;
    for (const a of inTree) {
      for (let b = 0; b < rooms.length; b++) {
        if (inTree.has(b)) continue;
        const A = center(rooms[a]);
        const B = center(rooms[b]);
        const d = Math.abs(A.i - B.i) + Math.abs(A.j - B.j);
        if (!best || d < best.d) best = { a, b, d };
      }
    }
    inTree.add(best.b);
    edges.push([best.a, best.b]);
  }
  // A few loops so the floor is not a pure tree.
  for (let a = 0; a < rooms.length; a++) {
    if (!chance(r, 0.22)) continue;
    let bestB = -1;
    let bestD = Infinity;
    for (let b = 0; b < rooms.length; b++) {
      if (b === a || edges.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) continue;
      const A = center(rooms[a]);
      const B = center(rooms[b]);
      const d = Math.abs(A.i - B.i) + Math.abs(A.j - B.j);
      if (d < bestD) { bestD = d; bestB = b; }
    }
    if (bestB >= 0 && bestD < 30) edges.push([a, bestB]);
  }
  return edges;
}

function roomFloorTiles(map, room) {
  const out = [];
  for (let j = room.y; j < room.y + room.h; j++) {
    for (let i = room.x; i < room.x + room.w; i++) if (isFloor(map, i, j)) out.push({ i, j });
  }
  return out;
}

function interior(map, i, j) {
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) if (!isFloor(map, i + di, j + dj)) return false;
  return true;
}

export function generateFloor(runSeed, n) {
  const def = floorDef(n);
  const r = makeRng(hashSeed(runSeed, "floor", n));
  const W = def.size;
  const H = def.size;
  const map = { w: W, h: H, tiles: new Array(W * H).fill(WALL), floor: n, seed: runSeed };
  const rooms = [];

  let arena = null;
  if (def.boss) {
    arena = { x: W - 21, y: H - 19, w: 17, h: 15, arena: true };
    rooms.push(arena);
  }
  const wanted = int(r, def.rooms[0], def.rooms[1]) + (arena ? 1 : 0);
  for (let tries = 0; tries < 400 && rooms.length < wanted; tries++) {
    const w = int(r, 5, 10);
    const h = int(r, 5, 9);
    const room = { x: int(r, 2, W - w - 3), y: int(r, 2, H - h - 3), w, h };
    if (rooms.every((o) => !overlaps(room, o, 3))) rooms.push(room);
  }
  for (const room of rooms) carveRect(map, room.x, room.y, room.w, room.h);
  for (const [a, b] of spanningEdges(r, rooms)) carveCorridor(map, r, rooms[a], rooms[b]);

  // Entrance: the room nearest the top-left corner (far from the arena on the boss floor).
  const normal = rooms.filter((room) => !room.arena);
  const startRoom = normal.reduce((best, room) => (center(room).i + center(room).j < center(best).i + center(best).j ? room : best));
  const S = center(startRoom);
  const d = distances(map, S.i, S.j);

  let stairs = null;
  let stairsRoom = null;
  if (!def.boss) {
    stairsRoom = normal.filter((room) => room !== startRoom)
      .reduce((best, room) => (d[idx(map, center(room).i, center(room).j)] > d[idx(map, center(best).i, center(best).j)] ? room : best));
    const C = center(stairsRoom);
    stairs = { x: C.i + 0.5, y: C.j + 0.5 };
  }

  // Pillars in big rooms, but never one that cuts the floor in two.
  const decor = [];
  const protectedTiles = new Set([idx(map, S.i, S.j)]);
  if (stairsRoom) protectedTiles.add(idx(map, center(stairsRoom).i, center(stairsRoom).j));
  for (const room of rooms) {
    if (room.w < 8 || room.h < 7) continue;
    const spots = room.arena
      ? [[4, 4], [room.w - 5, 4], [4, room.h - 5], [room.w - 5, room.h - 5]]
      : [[2, 2], [room.w - 3, 2], [2, room.h - 3], [room.w - 3, room.h - 3]];
    for (const [ox, oy] of spots) {
      const i = room.x + ox;
      const j = room.y + oy;
      if (room.arena) { decor.push({ kind: "brazier", x: i + 0.5, y: j + 0.5 }); continue; }
      if (!chance(r, 0.5) || !interior(map, i, j) || protectedTiles.has(idx(map, i, j))) continue;
      map.tiles[idx(map, i, j)] = WALL;
      const reach = flood(map, S.i, S.j);
      const total = map.tiles.reduce((sum, t) => sum + t, 0);
      if (reach.reduce((sum, t) => sum + t, 0) !== total) map.tiles[idx(map, i, j)] = FLOOR;
      else decor.push({ kind: "pillar", x: i + 0.5, y: j + 0.5 });
    }
  }

  // Torches on the back walls of rooms (the walls the camera faces), rubble and bones.
  for (const room of rooms) {
    for (let i = room.x + 1; i < room.x + room.w - 1; i += int(r, 3, 4)) {
      if (isEdgeWall(map, i, room.y - 1) && chance(r, 0.7)) decor.push({ kind: "torch", x: i + 0.5, y: room.y - 0.5 });
    }
    const tiles = roomFloorTiles(map, room);
    for (let k = int(r, 1, 3); k > 0; k--) {
      const t = pick(r, tiles);
      decor.push({ kind: pick(r, ["rubble", "bones", "rubble", "ashpile"]), x: t.i + 0.2 + next(r) * 0.6, y: t.j + 0.2 + next(r) * 0.6 });
    }
  }
  decor.push({ kind: "portal", x: S.i + 0.5, y: S.j - 1 + 0.5 });
  if (!isFloor(map, S.i, S.j - 1)) decor[decor.length - 1].y = S.j + 0.5 - 0.0;

  // Chests in a few rooms.
  const chests = [];
  const chestRooms = normal.filter((room) => room !== startRoom);
  for (let k = int(r, 1, 3); k > 0 && chestRooms.length; k--) {
    const room = chestRooms.splice(Math.floor(next(r) * chestRooms.length), 1)[0];
    const corners = [[1, 1], [room.w - 2, 1], [1, room.h - 2], [room.w - 2, room.h - 2]]
      .map(([ox, oy]) => ({ i: room.x + ox, j: room.y + oy }))
      .filter((t) => isFloor(map, t.i, t.j));
    if (corners.length) {
      const t = pick(r, corners);
      chests.push({ x: t.i + 0.5, y: t.j + 0.5 });
    }
  }

  // Monster packs. Every room but the entrance gets at least one.
  const pool = def.pool.filter(([type]) => (MONSTERS[type].minFloor ?? 1) <= n);
  const packs = [];
  for (const room of rooms) {
    if (room === startRoom) continue;
    const tiles = roomFloorTiles(map, room).filter((t) => interior(map, t.i, t.j));
    if (!tiles.length) continue;
    const count = room.arena ? def.packs[0] : int(r, def.packs[0], def.packs[1]) + (room.w * room.h > 60 ? 1 : 0);
    for (let k = 0; k < count; k++) {
      const [type] = weighted(r, pool, ([, w]) => w);
      const m = MONSTERS[type];
      const t = pick(r, tiles);
      const elite = chance(r, def.eliteChance)
        ? pickAffixes(r, def.eliteAffixes)
        : [];
      packs.push({ type, x: t.i + 0.5, y: t.j + 0.5, count: int(r, m.pack[0], m.pack[1]), elite, arena: !!room.arena });
    }
  }

  const boss = arena ? { x: arena.x + arena.w / 2, y: arena.y + arena.h / 2 } : null;
  return {
    ...map,
    rooms,
    start: { x: S.i + 0.5, y: S.j + 0.5 },
    stairs,
    boss,
    packs,
    chests,
    decor,
    name: def.name,
    theme: def.theme,
  };
}

function pickAffixes(r, count) {
  const ids = ELITE_AFFIXES.map((a) => a.id);
  const out = [];
  while (out.length < count && ids.length) out.push(ids.splice(Math.floor(next(r) * ids.length), 1)[0]);
  return out;
}
