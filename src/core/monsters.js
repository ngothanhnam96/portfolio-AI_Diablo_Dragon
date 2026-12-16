// Creatures of the broken dragon vein. Numbers are floor-1 values; floorScale() grows them.
// ai: melee | swarm | ranged | brute | caster | kamikaze | boss (see ai.js).

export const MONSTERS = {
  linhgom: {
    name: "Lính Gốm", desc: "Tượng lính đất nung bị tro đen nhập vào.",
    ai: "melee", hp: 30, dmg: [4, 7], armor: 6, speed: 2.3, range: 1.15, cd: 1.4, windup: 0.35,
    xp: 12, gold: [1, 4], r: 0.36, pack: [2, 4],
  },
  doitro: {
    name: "Dơi Tro", desc: "Đàn dơi sinh ra từ tro lửa, bay thành bầy.",
    ai: "swarm", hp: 11, dmg: [2, 4], armor: 0, speed: 4.2, range: 0.85, cd: 1.0, windup: 0.15,
    xp: 4, gold: [0, 2], r: 0.26, pack: [3, 5], flying: true,
  },
  ranhoa: {
    name: "Rắn Hỏa", desc: "Rắn đá phun cầu lửa từ xa, luôn giữ khoảng cách.",
    ai: "ranged", hp: 22, dmg: [4, 7], element: "fire", armor: 2, speed: 2.0, range: 6.5, keep: 3.5,
    cd: 2.2, windup: 0.5, proj: { speed: 6.5, r: 0.22 }, xp: 14, gold: [1, 5], r: 0.34, pack: [1, 2],
  },
  dongtuong: {
    name: "Đồng Tượng", desc: "Tượng đồng hộ điện, chậm chạp nhưng đập rung đất.",
    ai: "brute", hp: 95, dmg: [10, 15], armor: 22, speed: 1.45, range: 1.5, cd: 2.6, windup: 0.8, aoe: 1.7,
    xp: 40, gold: [4, 10], r: 0.5, pack: [1, 1], minFloor: 2,
  },
  phapsutro: {
    name: "Pháp Sư Tro", desc: "Kẻ giữ đền đã sa ngã, gọi Ma Trơi và ném cầu lửa.",
    ai: "caster", hp: 40, dmg: [6, 9], element: "fire", armor: 4, speed: 2.0, range: 7, keep: 4.5,
    cd: 2.6, windup: 0.6, proj: { speed: 5.5, r: 0.3, explode: 1.1 },
    summon: { type: "matroi", count: 2, cd: 8, max: 4 },
    xp: 30, gold: [3, 9], r: 0.36, pack: [1, 1], minFloor: 2,
  },
  matroi: {
    name: "Ma Trơi", desc: "Đốm lửa ma lao tới và nổ tung.",
    ai: "kamikaze", hp: 7, dmg: [6, 9], element: "fire", armor: 0, speed: 3.6, range: 0.6, cd: 1, windup: 0.25,
    explode: 1.2, xp: 2, gold: [0, 0], r: 0.24, pack: [2, 3], flying: true,
  },
  thuyquai: {
    name: "Thủy Quái", desc: "Lũ con của Ngư Tinh, trườn lên bờ kiếm mồi.",
    ai: "melee", hp: 26, dmg: [4, 7], armor: 4, speed: 2.9, range: 1.1, cd: 1.2, windup: 0.3,
    xp: 14, gold: [1, 4], r: 0.34, pack: [2, 4],
  },
  ngutinh: {
    name: "Ngư Tinh", title: "Yêu Cá Biển Đông", desc: "Con cá tinh từng nuốt thuyền bè, nay được tro đen gọi dậy.",
    ai: "boss", hp: 1700, dmg: [13, 18], armor: 28, speed: 1.7, range: 2.4, cd: 1.2, windup: 0.5,
    xp: 1100, gold: [200, 300], r: 1.2, pack: [1, 1], boss: true,
  },
  moccon: {
    name: "Mộc Con", desc: "Mầm cây ăn thịt mọc từ rễ mục.",
    ai: "melee", hp: 28, dmg: [4, 7], armor: 8, speed: 2.2, range: 1.1, cd: 1.3, windup: 0.35,
    xp: 14, gold: [1, 4], r: 0.34, pack: [2, 4],
  },
  aohotinh: {
    name: "Hồ Tinh", desc: "Ảo ảnh: không có bóng.",
    ai: "melee", hp: 34, dmg: [3, 5], armor: 0, speed: 2.4, range: 1.6, cd: 1.6, windup: 0.5,
    xp: 1, gold: [0, 0], r: 0.6, pack: [1, 1],
  },
  aotrode: {
    name: "Tro Đế", desc: "Ảo ảnh: không có bóng.",
    ai: "melee", hp: 34, dmg: [3, 5], armor: 0, speed: 2.4, range: 1.6, cd: 1.6, windup: 0.5,
    xp: 1, gold: [0, 0], r: 0.6, pack: [1, 1],
  },
  timmoc: {
    name: "Tim Mộc", desc: "Trái tim nuôi Mộc Tinh.",
    ai: "idle", hp: 70, dmg: [1, 1], armor: 6, speed: 0.1, range: 0, cd: 9, windup: 0, // dmg is unused: it never attacks
    xp: 8, gold: [0, 0], r: 0.45, pack: [1, 1],
  },
  hotinh: {
    name: "Hồ Tinh", title: "Cáo Chín Đuôi Đầm Xác Cáo", desc: "Con cáo già biết hóa người, nay được tro đen gọi dậy.",
    ai: "boss", hp: 1500, dmg: [12, 18], armor: 20, speed: 2.6, range: 2.2, cd: 1.1, windup: 0.45,
    xp: 1100, gold: [200, 300], r: 0.95, pack: [1, 1], boss: true,
  },
  moctinh: {
    name: "Mộc Tinh", title: "Cây Yêu Nghìn Năm", desc: "Cây chiên đàn hóa yêu, rễ ăn sâu vào long mạch.",
    ai: "boss", hp: 1800, dmg: [13, 19], armor: 34, speed: 0.1, range: 3, cd: 1.4, windup: 0.6,
    xp: 1100, gold: [200, 300], r: 1.35, pack: [1, 1], boss: true,
  },
  trode: {
    name: "Tro Đế", title: "Chúa Tro", desc: "Kẻ ở dưới đáy Long Mạch, sinh ra mọi tro đen.",
    ai: "boss", hp: 1800, dmg: [13, 19], armor: 30, speed: 2.3, range: 2.4, cd: 1.1, windup: 0.5,
    xp: 2500, gold: [400, 600], r: 1.05, pack: [1, 1], boss: true,
  },
  xichdiem: {
    name: "Xích Diệm", title: "Hỏa Long Sa Đọa", desc: "Con rồng lửa từng giữ Long Mạch, nay bị tro đen nuốt chửng.",
    ai: "boss", hp: 1800, dmg: [14, 20], armor: 30, speed: 1.8, range: 2.4, cd: 1.2, windup: 0.5,
    xp: 900, gold: [180, 260], r: 1.25, pack: [1, 1], boss: true,
  },
};

export const ELITE_AFFIXES = [
  { id: "hoanguc", name: "Hỏa Ngục", desc: "Nổ lửa khi chết" },
  { id: "phongtoc", name: "Phong Tốc", desc: "Nhanh hơn" },
  { id: "thachbi", name: "Thạch Bì", desc: "Da đá, rất trâu" },
  { id: "huthuyet", name: "Hút Huyết", desc: "Hồi máu khi đánh trúng" },
  { id: "loidien", name: "Lôi Điện", desc: "Phóng sét quanh mình" },
];

export const affixById = (id) => ELITE_AFFIXES.find((a) => a.id === id);

// How a creature grows with depth. Level also feeds the armour formula.
export function floorScale(n) {
  const k = Math.max(0, n - 1);
  return { hp: 1 + 0.6 * k, dmg: 1 + 0.38 * k, xp: 1 + 0.35 * k, gold: 1 + 0.5 * k, level: 1 + 3 * k };
}

// The full stat block of one creature on floor n, with elite affixes applied.
export function monsterStats(type, n, affixes = []) {
  const def = MONSTERS[type];
  const s = floorScale(n);
  const elite = affixes.length > 0;
  let hp = def.hp * s.hp * (elite ? 2.2 : 1);
  let armor = def.armor * (1 + 0.25 * (n - 1));
  let speed = def.speed;
  let cd = def.cd;
  if (affixes.includes("thachbi")) { hp *= 1.5; armor += 25; }
  if (affixes.includes("phongtoc")) { speed *= 1.45; cd *= 0.8; }
  return {
    type,
    maxHp: Math.round(hp),
    dmg: def.dmg.map((v) => v * s.dmg * (elite ? 1.25 : 1)),
    armor: Math.round(armor),
    speed,
    cd,
    level: s.level,
    xp: Math.round(def.xp * s.xp * (elite ? 3 : 1)),
    gold: def.gold.map((v) => Math.round(v * s.gold * (elite ? 3 : 1))),
  };
}
