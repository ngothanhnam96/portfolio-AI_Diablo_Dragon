// The four depths under Núi Long Mạch. Floor 4 is the fallen dragon's lair.

export const FLOORS = [
  {
    n: 1,
    name: "Hang Tro Bụi",
    en: "The Ash Hollows",
    intro: "Tro đen phủ kín những hang đá nơi người làng từng khai đá ong.",
    size: 50,
    rooms: [9, 11],
    packs: [1, 2],
    eliteChance: 0.18,
    eliteAffixes: 1,
    pool: [["linhgom", 5], ["doitro", 3], ["ranhoa", 2]],
    theme: { floor: "#3b332e", floorAlt: "#342d29", crack: "#271f1b", wall: "#4e4036", wallTop: "#6b5747", wallSide: "#3d3129", light: "#ffb36b", fog: "#0b0907", accent: "#e0763a" },
  },
  {
    n: 2,
    name: "Mạch Đá Đỏ",
    en: "The Red Veins",
    intro: "Đá ở đây nóng như than hồng. Long Mạch bị xé toạc, rỉ ra thứ lửa đặc quánh.",
    size: 54,
    rooms: [10, 12],
    packs: [1, 2],
    eliteChance: 0.25,
    eliteAffixes: 1,
    pool: [["linhgom", 4], ["doitro", 3], ["ranhoa", 3], ["dongtuong", 2], ["phapsutro", 2]],
    theme: { floor: "#3d2a26", floorAlt: "#35241f", crack: "#5a1d12", wall: "#5b3428", wallTop: "#7a4532", wallSide: "#45261d", light: "#ff8a4c", fog: "#0c0605", accent: "#ff5a2a" },
  },
  {
    n: 3,
    name: "Điện Long Mạch",
    en: "The Sunken Vein Temple",
    intro: "Ngôi điện cổ của người giữ mạch đất đã chìm xuống lòng núi. Trống đồng vẫn còn vọng.",
    size: 56,
    rooms: [11, 13],
    packs: [1, 3],
    eliteChance: 0.32,
    eliteAffixes: 2,
    pool: [["linhgom", 3], ["doitro", 2], ["ranhoa", 3], ["dongtuong", 3], ["phapsutro", 3]],
    theme: { floor: "#2e3130", floorAlt: "#282b2a", crack: "#1c3a33", wall: "#3f4a45", wallTop: "#5a6a61", wallSide: "#2f3834", light: "#ffd08a", fog: "#060807", accent: "#3fd0a0" },
  },
  {
    n: 4,
    name: "Hang Ổ Xích Diệm",
    en: "Lair of Xích Diệm",
    intro: "Hơi nóng phả ra từ vực sâu. Xích Diệm — Hỏa Long sa đọa — đang chờ.",
    size: 48,
    rooms: [5, 6],
    packs: [1, 1],
    eliteChance: 0.5,
    eliteAffixes: 2,
    boss: "xichdiem",
    pool: [["linhgom", 3], ["ranhoa", 3], ["dongtuong", 2], ["phapsutro", 2]],
    theme: { floor: "#3a2220", floorAlt: "#321c1a", crack: "#7a240f", wall: "#552520", wallTop: "#77352a", wallSide: "#3d1a16", light: "#ff7040", fog: "#0d0403", accent: "#ff3d1a" },
  },
];

// The lairs that open once the dragon has fallen. `tier` is the depth they scale like, so
// they can be taken in any order.
export const LAIRS = [
  {
    n: 5,
    tier: 5,
    name: "Biển Chìm Ngư Tinh",
    en: "The Drowned Coast",
    intro: "Nước mặn tràn vào lòng núi. Dưới mặt nước, con cá tinh ngàn năm đã thức.",
    size: 48,
    rooms: [5, 6],
    packs: [1, 1],
    eliteChance: 0.4,
    eliteAffixes: 2,
    boss: "ngutinh",
    pool: [["thuyquai", 5], ["ranhoa", 2], ["dongtuong", 1], ["linhgom", 2]],
    theme: { floor: "#1f3438", floorAlt: "#1b2e33", crack: "#2f6a70", wall: "#2a4a4e", wallTop: "#43706f", wallSide: "#1e363a", light: "#8fe0e8", fog: "#03090b", accent: "#3fd6e0" },
  },
  {
    n: 6,
    tier: 5,
    name: "Hang Hồ Tinh",
    en: "The Fox Caves",
    intro: "Bên bờ đầm cũ, con cáo chín đuôi lại cười. Đừng tin những gì mắt thấy.",
    size: 48,
    rooms: [5, 6],
    packs: [1, 1],
    eliteChance: 0.4,
    eliteAffixes: 2,
    boss: "hotinh",
    pool: [["doitro", 3], ["matroi", 3], ["ranhoa", 3], ["phapsutro", 2]],
    theme: { floor: "#342a38", floorAlt: "#2e2532", crack: "#6a3a5a", wall: "#463650", wallTop: "#66507a", wallSide: "#32273a", light: "#f0b8e0", fog: "#09060b", accent: "#e070c0" },
  },
  {
    n: 7,
    tier: 5,
    name: "Rừng Mục Mộc Tinh",
    en: "The Rotting Forest",
    intro: "Rễ cây xuyên qua đá, hút cạn long mạch. Cả khu rừng là một con yêu.",
    size: 48,
    rooms: [5, 6],
    packs: [1, 1],
    eliteChance: 0.4,
    eliteAffixes: 2,
    boss: "moctinh",
    pool: [["moccon", 5], ["linhgom", 2], ["dongtuong", 2], ["doitro", 2]],
    theme: { floor: "#2c2f20", floorAlt: "#27291c", crack: "#4a5a1e", wall: "#3d3a22", wallTop: "#5c6232", wallSide: "#2b2918", light: "#d4e890", fog: "#070804", accent: "#9ac83a" },
  },
  {
    n: 8,
    tier: 6,
    name: "Ngai Tro Đế",
    en: "The Ash Throne",
    intro: "Dưới hang rồng, nơi tro đen chảy về. Kẻ ngồi đó đã mượn hình của ngươi.",
    size: 48,
    rooms: [5, 6],
    packs: [1, 1],
    eliteChance: 0.5,
    eliteAffixes: 2,
    boss: "trode",
    pool: [["linhgom", 3], ["ranhoa", 2], ["phapsutro", 3], ["dongtuong", 2], ["matroi", 2]],
    theme: { floor: "#2a2630", floorAlt: "#24212a", crack: "#5a2a6a", wall: "#35303e", wallTop: "#544a62", wallSide: "#26222e", light: "#d0b0ff", fog: "#050407", accent: "#a866e0" },
  },
];

// The dragon's floor, and the deepest the story goes before the lairs.
export const BOSS_FLOOR = FLOORS.length;
export const LAST_FLOOR = FLOORS.length + LAIRS.length;
export const floorDef = (n) => [...FLOORS, ...LAIRS][Math.max(1, Math.min(LAST_FLOOR, n)) - 1];
// Lairs open when the dragon has fallen; the depths above open one by one.
export const floorOpen = (state, n) => (n > BOSS_FLOOR ? state.bossDefeated && n <= LAST_FLOOR : n >= 1 && n <= Math.max(1, state.maxFloor));
// The depth a floor scales like.
export const floorTier = (n) => (n > 0 ? floorDef(n).tier ?? floorDef(n).n : 0);
