// What the worn gear looks like: pure data read from the hero's equipment, drawn by sprites.js.
// The base decides the shape, the rarity decides the material, so a swap is visible at a glance.

// rank 0 Thường (leather and iron), 1 Tinh Xảo (blue steel), 2 Quý (gold), 3 Thần Khí (dragon red).
export const MATERIALS = {
  thuong: { rank: 0, metal: "#8d7b66", dark: "#564a3d", bright: "#b9a791", glow: null },
  tinh: { rank: 1, metal: "#4f83c4", dark: "#2b4a78", bright: "#a9d2ff", glow: null },
  quy: { rank: 2, metal: "#e0ae35", dark: "#8f6716", bright: "#ffe58c", glow: null },
  than: { rank: 3, metal: "#e2502b", dark: "#7e1f14", bright: "#ffc24d", glow: "#ff7a3d" },
};

// A set has its own colours whatever the piece, so a full set reads as one outfit.
export const SET_MATERIALS = {
  phudong: { rank: 3, metal: "#5f6b78", dark: "#2f3742", bright: "#b9f08a", glow: "#4fd67a" },
  dongson: { rank: 3, metal: "#2f8f84", dark: "#14524c", bright: "#f0cf7a", glow: "#4fe0c8" },
  kimquy: { rank: 3, metal: "#b0a53a", dark: "#4f5a1c", bright: "#fff09a", glow: "#d8e04a" },
  hophap: { rank: 3, metal: "#d8d0b8", dark: "#7a6a3a", bright: "#fff2a0", glow: "#ffe066" },
  lahan: { rank: 3, metal: "#b5561a", dark: "#5c2608", bright: "#ffd59a", glow: "#7fe0c8" },
  lachong: { rank: 3, metal: "#c8283a", dark: "#6a0f1c", bright: "#fff0e0", glow: "#ff6a7a" },
};

export const UNIQUE_MATERIALS = {
  vayngu: { rank: 3, metal: "#2a7d8c", dark: "#124550", bright: "#cfeede", glow: "#3fd6e0" },
  duoiho: { rank: 3, metal: "#e8d8c0", dark: "#a8643a", bright: "#ff9ad8", glow: "#ff8ad0" },
  remoc: { rank: 2, metal: "#6e522a", dark: "#43321a", bright: "#9ac83a", glow: "#9ac83a" },
  maotro: { rank: 3, metal: "#4a4252", dark: "#1e1a24", bright: "#c98aff", glow: "#a866e0" },
};

const piece = (item) => (item ? { base: item.base, ...(UNIQUE_MATERIALS[item.unique] ?? SET_MATERIALS[item.set] ?? MATERIALS[item.rarity] ?? MATERIALS.thuong) } : null);

export function heroLook(hero) {
  const worn = hero.equip ?? {};
  return {
    weapon: piece(worn.weapon),
    head: piece(worn.head),
    chest: piece(worn.chest),
    hands: piece(worn.hands),
    feet: piece(worn.feet),
    amulet: piece(worn.amulet),
  };
}
