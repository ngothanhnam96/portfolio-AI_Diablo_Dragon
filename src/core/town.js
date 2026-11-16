// Làng Đá Ong: the hand-drawn village at the foot of Núi Long Mạch.
// # wall/house   . ground   H hero   V smithy   S chest   W the dragon-vein well   E elder
// t tree   f campfire   l lantern post

import { FLOOR, WALL } from "./grid.js";

export const TOWN_ROWS = [
  "############################",
  "#..........................#",
  "#.t....######......t....l..#",
  "#......######.........###..#",
  "#..l...######..V......###..#",
  "#..........................#",
  "#...t..........f.......t...#",
  "#..........................#",
  "#..###.....................#",
  "#..###......E.....S.....l..#",
  "#..........................#",
  "#.............H............#",
  "#..........................#",
  "#.....t.............###....#",
  "#..l................###....#",
  "#..........W...............#",
  "#..........................#",
  "#..t....................t..#",
  "#..........................#",
  "############################",
];

export const NPCS = {
  V: { id: "vendor", name: "Lò Rèn Bà Lụa", role: "Mua bán đồ", panel: "vendor" },
  S: { id: "stash", name: "Rương Gia Bảo", role: "Cất giữ đồ", panel: "stash" },
  W: { id: "well", name: "Giếng Long Mạch", role: "Xuống hang", panel: "well" },
  E: { id: "elder", name: "Già Làng Đá Ong", role: "Kể chuyện", panel: "elder" },
};

export const TOWN_THEME = {
  floor: "#4a4232", floorAlt: "#433b2d", crack: "#3a3226", wall: "#6b4f37", wallTop: "#8a6a4a",
  wallSide: "#56402c", light: "#ffd59a", fog: "#0d0b08", accent: "#e8b04a",
};

export function buildTown() {
  const h = TOWN_ROWS.length;
  const w = TOWN_ROWS[0].length;
  const tiles = new Array(w * h).fill(WALL);
  const npcs = [];
  const decor = [];
  let start = null;
  TOWN_ROWS.forEach((row, j) => {
    [...row].forEach((ch, i) => {
      if (ch === "#") return;
      tiles[j * w + i] = FLOOR;
      const at = { x: i + 0.5, y: j + 0.5 };
      if (ch === "H") start = at;
      else if (NPCS[ch]) npcs.push({ ...NPCS[ch], ...at });
      else if (ch === "t") decor.push({ kind: "tree", ...at });
      else if (ch === "f") decor.push({ kind: "campfire", ...at });
      else if (ch === "l") decor.push({ kind: "lantern", ...at });
    });
  });
  return {
    w, h, tiles, floor: 0, town: true, start, npcs, decor, rooms: [], packs: [], chests: [], stairs: null, boss: null,
    name: "Làng Đá Ong", theme: TOWN_THEME,
  };
}
