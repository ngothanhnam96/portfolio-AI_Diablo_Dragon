// Isometric projection. World x runs down-right on screen, world y down-left.
// A tile is a TW × TH diamond; walls stand WALL_H pixels tall.

export const TW = 64;
export const TH = 32;
export const WALL_H = 46;

export function toScreen(x, y, cam) {
  return {
    x: (x - y) * (TW / 2) - cam.x + cam.w / 2,
    y: (x + y) * (TH / 2) - cam.y + cam.h / 2,
  };
}

export function toWorld(sx, sy, cam) {
  const px = sx + cam.x - cam.w / 2;
  const py = sy + cam.y - cam.h / 2;
  const a = px / (TW / 2);
  const b = py / (TH / 2);
  return { x: (a + b) / 2, y: (b - a) / 2 };
}

// Camera centre (in projected pixels) for a world point.
export const camFor = (x, y) => ({ x: (x - y) * (TW / 2), y: (x + y) * (TH / 2) });

// The world-space bounding box of tiles a camera can see (with a margin for tall walls).
export function visibleTiles(cam, map, margin = 3) {
  const corners = [
    toWorld(0, 0, cam), toWorld(cam.w, 0, cam), toWorld(0, cam.h + WALL_H * 2, cam), toWorld(cam.w, cam.h + WALL_H * 2, cam),
  ];
  const xs = corners.map((c) => c.x);
  const ys = corners.map((c) => c.y);
  return {
    i0: Math.max(0, Math.floor(Math.min(...xs)) - margin),
    i1: Math.min(map.w - 1, Math.ceil(Math.max(...xs)) + margin),
    j0: Math.max(0, Math.floor(Math.min(...ys)) - margin),
    j1: Math.min(map.h - 1, Math.ceil(Math.max(...ys)) + margin),
  };
}

// Screen-space direction (dx, dy) → world-space direction, for WASD and the joystick:
// "up" on screen is toward −x −y in the world.
export function screenDirToWorld(dx, dy) {
  const a = dx / (TW / 2);
  const b = dy / (TH / 2);
  const x = (a + b) / 2;
  const y = (b - a) / 2;
  const len = Math.hypot(x, y);
  return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}
