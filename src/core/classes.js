// The heroes of Làng Đá Ong. Each has a basic attack (left click) and four skills
// (keys 1–4; right click casts the one bound to it). Skill kinds are carried out in world.js:
//   melee   arc in front:      range, arc (radians), mult
//   proj    projectiles:       speed, range, mult, count, spread, pierce, explode, burn,
//                              slips (flies past a boss that cannot be hurt behind its hearts)
//   dash    move then strike:  dist, radius, mult, away (leap backwards from the cursor)
//   nova    around the hero:   radius, mult, stun, slow, knock
//   chain   jumping lightning: range, jumps, jumpRange, mult
//   buff    timed bonus:       duration, dmgPct, speedPct, gain (resource)
//   field   ground effect:     radius, duration, tick, mult, slow
//   trap    triggered mine:    radius, mult, root, life
//   aura    switch a standing power on or off: aura (see auras.js)
//   release a heavy slam that lets the auras burst: radius, mult
//   flurry  kick from foe to foe:     range, hops, radius, mult
//   bell    a shield that fades:      duration, ward (share of max health, +5% a rank)
//   palm    a blow from the sky:      reach, radius, delay, mult, stun
// A melee basic with `combo` strikes harder every `combo.every`-th swing.

export const SKILL_LEVELS = [1, 2, 4, 6];
export const MAX_RANK = 5;
export const MAX_LEVEL = 20;

export const CLASSES = {
  lactuong: {
    id: "lactuong",
    name: "Lạc Tướng",
    title: "Kiếm sĩ đồng",
    desc: "Chiến binh mũ lông chim, càng đánh càng sục sôi Chí Khí. Đứng giữa vòng vây là sở trường.",
    weapons: ["kiem", "riu"],
    colors: { body: "#b8873a", trim: "#e9c46a", cloth: "#7a2e1f", skin: "#d9a774" },
    base: { hp: 125, hpLvl: 16, armor: 8, armorLvl: 2, speed: 4.0, aps: 1.5 },
    resource: { name: "Chí Khí", color: "#e8a33a", max: 100, start: 20, regen: -1.5, onHit: 7, onHitCap: 14 },
    starter: "kiem",
    basic: { name: "Chém", kind: "melee", range: 1.7, arc: 1.9, mult: 1 },
    skills: [
      { id: "tramphong", name: "Trảm Phong", desc: "Vung kiếm thành vòng cung rộng, chém mọi kẻ phía trước.", kind: "melee", cost: 22, cd: 0, cast: 0.3, range: 2.3, arc: 3.3, mult: 1.7 },
      { id: "laominh", name: "Lao Mình", desc: "Lao tới vị trí chuột rồi bổ xuống, gây sát thương vùng.", kind: "dash", cost: 15, cd: 4, cast: 0.15, dist: 5.5, radius: 1.7, mult: 1.6 },
      { id: "trongtran", name: "Trống Trận", desc: "Gióng trống trận: tăng sát thương và tốc chạy, hồi Chí Khí.", kind: "buff", cost: 0, cd: 14, cast: 0.2, duration: 6, dmgPct: 0.3, speedPct: 0.2, gain: 35 },
      { id: "diachan", name: "Địa Chấn", desc: "Dậm đất làm choáng mọi kẻ thù xung quanh.", kind: "nova", cost: 45, cd: 8, cast: 0.35, radius: 3.2, mult: 2.4, stun: 1.2 },
    ],
  },
  phapsu: {
    id: "phapsu",
    name: "Pháp Sư Trống Đồng",
    title: "Người gọi sấm",
    desc: "Mượn tiếng trống đồng để gọi lửa và sấm. Mỏng manh nhưng diệt cả bầy từ xa.",
    weapons: ["truong"],
    colors: { body: "#2f3f73", trim: "#d9b44a", cloth: "#1c2547", skin: "#d6a37a" },
    base: { hp: 92, hpLvl: 12, armor: 4, armorLvl: 1, speed: 3.9, aps: 1.35 },
    resource: { name: "Linh Lực", color: "#5fb4ff", max: 100, start: 100, regen: 7, onHit: 0, onHitCap: 0 },
    starter: "truong",
    basic: { name: "Linh Tiễn", kind: "proj", speed: 11, range: 8, mult: 0.85, count: 1, spread: 0, look: "spirit", slips: true },
    skills: [
      { id: "hoaphu", name: "Hỏa Phù", desc: "Ném lá bùa lửa nổ tung khi trúng, thiêu cả vùng. Bay xuyên qua trùm đang được tim che chở.", kind: "proj", cost: 16, cd: 0, cast: 0.25, speed: 9, range: 9, mult: 1.5, count: 1, spread: 0, explode: 1.7, element: "fire", look: "fire" },
      { id: "samset", name: "Sấm Sét", desc: "Tia sét nhảy qua nhiều kẻ thù liền nhau.", kind: "chain", cost: 22, cd: 1.0, cast: 0.2, range: 8, jumps: 4, jumpRange: 3.5, mult: 1.4, element: "lightning" },
      { id: "vongtrong", name: "Vòng Trống", desc: "Sóng âm trống đồng đẩy lùi và làm chậm kẻ thù.", kind: "nova", cost: 25, cd: 6, cast: 0.25, radius: 3.4, mult: 0.9, knock: 2.6, slow: 0.5, slowTime: 2.5 },
      { id: "loitran", name: "Lôi Trận", desc: "Gọi trận sấm giáng liên tục xuống một vùng.", kind: "field", cost: 40, cd: 10, cast: 0.35, radius: 2.4, duration: 4, tick: 0.5, mult: 0.75, element: "lightning", look: "storm" },
    ],
  },
  xathu: {
    id: "xathu",
    name: "Xạ Thủ Nỏ Thần",
    title: "Người giữ nỏ",
    desc: "Bắn nỏ nhanh, đặt chông, nhảy lùi. Giữ khoảng cách là sống.",
    weapons: ["no"],
    colors: { body: "#3f6b3a", trim: "#c9a24a", cloth: "#284525", skin: "#d4a070" },
    base: { hp: 102, hpLvl: 13, armor: 5, armorLvl: 1.5, speed: 4.3, aps: 1.7 },
    resource: { name: "Thể Lực", color: "#7ed36a", max: 80, start: 80, regen: 10, onHit: 0, onHitCap: 0 },
    starter: "no",
    basic: { name: "Bắn Nỏ", kind: "proj", speed: 16, range: 9, mult: 0.8, count: 1, spread: 0, look: "bolt" },
    skills: [
      { id: "tenxuyen", name: "Tên Xuyên", desc: "Mũi tên đồng xuyên qua mọi kẻ thù trên đường bay.", kind: "proj", cost: 14, cd: 0, cast: 0.25, speed: 20, range: 11, mult: 1.6, count: 1, spread: 0, pierce: 99, look: "bolt" },
      { id: "muaten", name: "Mưa Tên", desc: "Bắn năm mũi tên tỏa hình quạt.", kind: "proj", cost: 22, cd: 2, cast: 0.3, speed: 15, range: 8, mult: 0.9, count: 5, spread: 0.7, look: "bolt" },
      { id: "luibuoc", name: "Lùi Bước", desc: "Nhảy lùi khỏi hướng chuột, để lại vụ nổ khói.", kind: "dash", cost: 12, cd: 5, cast: 0.1, dist: 4.5, radius: 1.6, mult: 0.8, away: true, slow: 0.5, slowTime: 2 },
      { id: "baychong", name: "Bẫy Chông", desc: "Đặt bẫy chông tre: nổ và giữ chân kẻ thù dẫm vào.", kind: "trap", cost: 30, cd: 7, cast: 0.3, radius: 2.0, mult: 2.6, root: 1.6, life: 20 },
    ],
  },
};

CLASSES.hophap = {
  id: "hophap",
  name: "Hộ Pháp",
  title: "Người giữ hào quang",
  desc: "Vệ sĩ chùy đồng và khiên. Đổi hào quang theo thế trận: thủ, đốt, hay chữa lành.",
  weapons: ["chuy"],
  colors: { body: "#c9a227", trim: "#ffe9a0", cloth: "#e8e0cc", skin: "#d9a774" },
  base: { hp: 135, hpLvl: 17, armor: 10, armorLvl: 2.2, speed: 3.8, aps: 1.3 },
  resource: { name: "Tín Tâm", color: "#f2d675", max: 100, start: 100, regen: 6, onHit: 4, onHitCap: 8 },
  starter: "chuy",
  basic: { name: "Giáng Chùy", kind: "melee", range: 1.65, arc: 1.7, mult: 1.1 },
  skills: [
    { id: "kimcang", name: "Kim Cang", desc: "Hào quang giáp đồng: thêm giáp, khó bị đẩy lùi. Nhấn lại để tắt.", kind: "aura", aura: "kimcang", cost: 10, cd: 1, cast: 0.15 },
    { id: "hoaduong", name: "Hỏa Dương", desc: "Hào quang lửa: thiêu mọi kẻ đứng trong vòng. Nhấn lại để tắt.", kind: "aura", aura: "hoaduong", cost: 10, cd: 1, cast: 0.15 },
    { id: "tubi", name: "Từ Bi", desc: "Hào quang sen: chậm rãi hồi Sinh Lực. Nhấn lại để tắt.", kind: "aura", aura: "tubi", cost: 10, cd: 1, cast: 0.15 },
    { id: "giangma", name: "Giáng Ma", desc: "Giáng chùy và trút hào quang đang bật: choáng, nổ lửa hoặc hồi máu.", kind: "release", cost: 35, cd: 6, cast: 0.35, radius: 3.0, mult: 2.2 },
  ],
};

CLASSES.votang = {
  id: "votang",
  name: "Võ Tăng",
  title: "Quyền cước chùa núi",
  desc: "Nhà sư đánh nhanh bằng quyền và côn. Ra đòn liên tục để tụ Khí, ngừng tay thì Khí tan.",
  weapons: ["con"],
  colors: { body: "#c8641e", trim: "#ffd59a", cloth: "#b5561a", skin: "#d9a774" },
  base: { hp: 110, hpLvl: 14, armor: 5, armorLvl: 1.3, speed: 4.4, aps: 1.9 },
  resource: { name: "Khí", color: "#7fe0c8", max: 100, start: 0, regen: -6, onHit: 9, onHitCap: 18 },
  starter: "con",
  basic: { name: "Liên Hoàn Quyền", kind: "melee", range: 1.5, arc: 1.6, mult: 0.85, combo: { every: 3, mult: 2 } },
  skills: [
    { id: "thietcon", name: "Thiết Côn", desc: "Quét côn một vòng rộng, hất lùi mọi kẻ phía trước.", kind: "melee", cost: 20, cd: 0, cast: 0.25, range: 2.4, arc: 3.0, mult: 1.5, knock: 1.6 },
    { id: "phicuoc", name: "Phi Cước", desc: "Đá bay liên tiếp qua tối đa ba kẻ địch, không thể bị đánh trúng khi đang bay.", kind: "flurry", cost: 15, cd: 4, cast: 0.1, range: 5.5, hops: 3, radius: 1.1, mult: 1.3 },
    { id: "kimchung", name: "Kim Chung Tráo", desc: "Chuông vàng che thân trong vài giây, đỡ thay một phần Sinh Lực.", kind: "bell", cost: 30, cd: 12, cast: 0.2, duration: 5, ward: 0.3 },
    { id: "vanphat", name: "Vạn Phật Chưởng", desc: "Một bàn tay vàng giáng từ trời xuống chỗ chuột, làm choáng cả vùng.", kind: "palm", cost: 50, cd: 9, cast: 0.35, reach: 7, radius: 2.8, delay: 0.55, mult: 3.0, stun: 0.8 },
  ],
};

export const CLASS_IDS = Object.keys(CLASSES);

export const xpToNext = (level) => Math.round(70 * level ** 1.55 + 30);

// Rank r multiplies a skill's damage; ranks above 1 also trim its cost a little.
export const rankMult = (rank) => 1 + 0.18 * Math.max(0, rank - 1);
export const skillCost = (skill, rank) => Math.round(skill.cost * (1 - 0.04 * Math.max(0, rank - 1)));

export function skillUnlocked(level, slot) {
  return level >= SKILL_LEVELS[slot];
}
