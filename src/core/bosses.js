// Every boss as data: its phases, its attack patterns and what the game says about it.
// world.js carries the patterns out; each pattern's `kind` decides how:
//   cone    an arc from the boss toward the hero        ring   a circle around the boss
//   breath  a cone that stays burning after it lands    rain   circles on and around the hero
//   summon  calls `count` creatures of type `type`
//   flood   the whole arena goes under; only `stones` circles of dry stone are safe
//   split   copies of the boss appear and the real one hides among them
//   roots   walls of root grow for `life` seconds
//   leap    a circle at the hero; the boss lands there
//   volley  a warning cone, then a fan of bolts
// A boss with `hearts` cannot be hurt while any of its hearts still beats. A boss with
// `mirror` also fights with the hero's own class, and with `borrowed` patterns of the demons
// still alive (see patternsFor).
// Timings are in seconds, distances in tiles.

export const BOSSES = {
  xichdiem: {
    wake: 9.5,
    reach: 2.4,
    glow: "rgba(255,90,30,0.3)",
    phases: ["Rồng Thức Giấc", "Cánh Lửa", "Cơn Thịnh Nộ"],
    phaseText: ["", "Rồng giương cánh lửa — coi chừng mưa thiên thạch!", "Rồng nổi cơn thịnh nộ!"],
    victory: {
      title: "Long Mạch Đã Thông",
      text: "Xích Diệm gục xuống, nhưng tro đen không tan: nó chảy ngược xuống lòng đất. Con rồng già đã nuốt tro để giam một thứ cổ xưa hơn.",
      note: "Ba con tinh đã thức dậy — Giếng Long Mạch mở lối tới hang của chúng.",
    },
    patterns: {
      bite: { kind: "cone", phases: [1, 2, 3], maxDist: 3.2, cd: 1.6, weight: 4, windup: 0.55, mult: 1.0, range: 3.0, arc: 1.3, element: "physical", look: "bite" },
      tail: { kind: "ring", phases: [1, 2, 3], maxDist: 3.0, cd: 4.0, weight: 2, windup: 0.7, mult: 0.8, radius: 3.0, knock: 2.5, element: "physical", look: "slam" },
      breath: { kind: "breath", phases: [1, 2, 3], maxDist: 8, cd: 5.5, weight: 3, windup: 0.9, mult: 0.35, range: 7.5, arc: 0.75, duration: 1.6, element: "fire", look: "breath" },
      meteor: { kind: "rain", phases: [2, 3], maxDist: 14, cd: 6.5, weight: 3, windup: 1.2, mult: 1.1, radius: 1.4, count: 5, spread: 3, element: "fire", look: "meteor" },
      summon: { kind: "summon", phases: [2, 3], maxDist: 14, cd: 11, weight: 2, windup: 0.8, count: 3, type: "matroi" },
      nova: { kind: "ring", phases: [3], maxDist: 6, cd: 7, weight: 3, windup: 1.0, mult: 1.4, radius: 4.6, element: "fire", look: "nova" },
    },
  },
  ngutinh: {
    wake: 9.5,
    reach: 2.4,
    glow: "rgba(60,200,230,0.28)",
    phases: ["Sóng Ngầm", "Triều Dâng", "Biển Nổi Giận"],
    phaseText: ["", "Nước dâng cao — Thủy Quái trồi lên!", "Biển nổi giận, sóng dồn không dứt!"],
    victory: {
      title: "Biển Đã Lặng",
      text: "Ngư Tinh chìm xuống đáy. Nước rút khỏi lòng núi, để lại muối trắng và mảnh thuyền xưa.",
      note: "Một món Bộ nằm lại trên đá. Cổng vàng đưa bạn về làng.",
    },
    patterns: {
      bite: { kind: "cone", phases: [1, 2, 3], maxDist: 3.2, cd: 1.7, weight: 4, windup: 0.55, mult: 1.0, range: 3.0, arc: 1.4, element: "physical", look: "bite" },
      lash: { kind: "ring", phases: [1, 2, 3], maxDist: 3.0, cd: 4.5, weight: 2, windup: 0.7, mult: 0.8, radius: 3.0, knock: 3, element: "physical", look: "water" },
      geyser: { kind: "rain", phases: [1, 2, 3], maxDist: 14, cd: 5.5, weight: 2, windup: 1.1, mult: 0.9, radius: 1.3, count: 4, spread: 3, element: "water", look: "water" },
      flood: { kind: "flood", phases: [1, 2, 3], maxDist: 14, cd: 10, weight: 5, windup: 2.2, mult: 1.6, radius: 11, stones: 3, stone: 1.2, element: "water", look: "flood" },
      summon: { kind: "summon", phases: [2, 3], maxDist: 14, cd: 12, weight: 2, windup: 0.8, count: 3, type: "thuyquai" },
    },
  },
  hotinh: {
    wake: 9.5,
    reach: 2.0,
    glow: "rgba(230,110,200,0.12)",
    phases: ["Hóa Hình", "Mê Hoặc", "Chín Đuôi"],
    phaseText: ["", "Đừng nhìn vào mắt nó — chỉ tin cái bóng!", "Chín đuôi xòe ra!"],
    victory: {
      title: "Ảo Ảnh Đã Tan",
      text: "Hồ Tinh hiện nguyên hình rồi tan thành sương. Mặt đầm lại phẳng lặng như chưa từng có gì.",
      note: "Một món Bộ nằm lại trên đá. Cổng vàng đưa bạn về làng.",
    },
    patterns: {
      claw: { kind: "cone", phases: [1, 2, 3], maxDist: 3.0, cd: 1.5, weight: 4, windup: 0.5, mult: 0.9, range: 2.8, arc: 1.5, element: "physical", look: "bite" },
      split: { kind: "split", phases: [1, 2, 3], maxDist: 14, cd: 12, weight: 6, windup: 0.8, count: 3, type: "aohotinh" },
      foxfire: { kind: "rain", phases: [1, 2, 3], maxDist: 14, cd: 5, weight: 3, windup: 1.1, mult: 0.9, radius: 1.2, count: 5, spread: 3, element: "fire", look: "meteor" },
      charm: { kind: "ring", phases: [2, 3], maxDist: 7, cd: 8, weight: 3, windup: 1.1, mult: 0.5, radius: 6, knock: -3.5, element: "lightning", look: "charm" },
      tails: { kind: "ring", phases: [3], maxDist: 4.5, cd: 6, weight: 3, windup: 0.9, mult: 1.3, radius: 4.2, knock: 2, element: "physical", look: "slam" },
    },
  },
  moctinh: {
    wake: 9.5,
    reach: 99, // it never moves
    glow: "rgba(150,220,70,0.22)",
    hearts: { type: "timmoc", count: 3 },
    phases: ["Rễ Ngầm", "Gai Độc", "Rừng Cuồng Nộ"],
    phaseText: ["", "Ba trái tim mới đang đập!", "Cả khu rừng nổi giận!"],
    victory: {
      title: "Rừng Đã Ngủ",
      text: "Mộc Tinh đổ xuống, rễ khô giòn. Long mạch được trả lại dòng chảy.",
      note: "Một món Bộ nằm lại trên đá. Cổng vàng đưa bạn về làng.",
    },
    patterns: {
      lash: { kind: "cone", phases: [1, 2, 3], maxDist: 7, cd: 2.6, weight: 4, windup: 0.8, mult: 1.0, range: 6, arc: 0.6, element: "physical", look: "slam" },
      roots: { kind: "roots", phases: [1, 2, 3], maxDist: 14, cd: 9, weight: 4, windup: 1.2, lines: 3, length: 3, life: 7 },
      thorns: { kind: "rain", phases: [1, 2, 3], maxDist: 14, cd: 5, weight: 3, windup: 1.1, mult: 0.9, radius: 1.2, count: 6, spread: 3.5, element: "physical", look: "spikes" },
      burst: { kind: "ring", phases: [2, 3], maxDist: 5, cd: 6, weight: 3, windup: 1.0, mult: 1.3, radius: 4.6, knock: 2.5, element: "physical", look: "slam" },
      summon: { kind: "summon", phases: [2, 3], maxDist: 14, cd: 12, weight: 2, windup: 0.8, count: 3, type: "moccon" },
    },
  },
  trode: {
    wake: 9.5,
    reach: 2.4,
    glow: "rgba(170,100,230,0.22)",
    darkPhase: 3,
    phases: ["Cái Bóng Của Ngươi", "Tro Đế Hiện Hình", "Đèn Tắt"],
    phaseText: ["", "Cái bóng tan — Tro Đế hiện hình!", "Đèn tắt! Nghe tiếng trống đồng mà tránh."],
    borrowed: { ngutinh: "flood", hotinh: "split", moctinh: "roots" },
    copy: "aotrode", // its own shape when it borrows the fox's trick
    hpPerDemon: 0.15,
    victory: {
      title: "Tro Đã Nguội",
      text: "Tro Đế tan thành bụi trắng. Lần đầu sau ngàn năm, Long Mạch chảy trong veo, và tiếng trống đồng vang tới tận biển.",
      note: "Hành trình đã trọn. Cổng vàng đưa bạn về làng.",
    },
    patterns: {
      ashfall: { kind: "rain", phases: [2, 3], maxDist: 14, cd: 5.5, weight: 3, windup: 1.2, mult: 1.0, radius: 1.3, count: 6, spread: 3.5, element: "fire", look: "meteor" },
      void: { kind: "ring", phases: [2, 3], maxDist: 6, cd: 6.5, weight: 3, windup: 1.1, mult: 1.3, radius: 4.6, element: "lightning", look: "lightning" },
      grasp: { kind: "cone", phases: [2, 3], maxDist: 7, cd: 3, weight: 4, windup: 0.8, mult: 1.0, range: 6.5, arc: 0.7, element: "physical", look: "bite" },
      shades: { kind: "summon", phases: [2, 3], maxDist: 14, cd: 13, weight: 2, windup: 0.8, count: 3, type: "matroi" },
    },
    mirror: {
      lactuong: {
        tramphong: { kind: "cone", phases: [1], maxDist: 3.2, cd: 2.2, weight: 4, windup: 0.6, mult: 1.0, range: 3.0, arc: 3.0, element: "physical", look: "bite" },
        laominh: { kind: "leap", phases: [1], maxDist: 9, cd: 5, weight: 3, windup: 0.8, mult: 1.1, radius: 1.8, element: "physical", look: "slam" },
        diachan: { kind: "ring", phases: [1], maxDist: 3.5, cd: 7, weight: 3, windup: 0.9, mult: 1.2, radius: 3.4, element: "physical", look: "slam" },
      },
      phapsu: {
        hoaphu: { kind: "rain", phases: [1], maxDist: 10, cd: 2.4, weight: 4, windup: 0.9, mult: 1.0, radius: 1.8, count: 1, spread: 0, element: "fire", look: "meteor" },
        samset: { kind: "rain", phases: [1], maxDist: 10, cd: 5, weight: 3, windup: 1.0, mult: 0.8, radius: 1.1, count: 5, spread: 2.5, element: "lightning", look: "lightning" },
        vongtrong: { kind: "ring", phases: [1], maxDist: 4, cd: 6, weight: 3, windup: 0.9, mult: 0.8, radius: 3.6, knock: 2.5, element: "lightning", look: "lightning" },
      },
      votang: {
        lienquyen: { kind: "cone", phases: [1], maxDist: 2.6, cd: 1.8, weight: 4, windup: 0.5, mult: 0.9, range: 2.4, arc: 1.8, element: "physical", look: "bite" },
        phicuoc: { kind: "leap", phases: [1], maxDist: 9, cd: 4, weight: 3, windup: 0.7, mult: 1.1, radius: 1.6, element: "physical", look: "slam" },
        vanphat: { kind: "rain", phases: [1], maxDist: 10, cd: 7, weight: 3, windup: 1.2, mult: 1.5, radius: 2.8, count: 1, spread: 0, element: "physical", look: "slam" },
      },
      hophap: {
        giangchuy: { kind: "cone", phases: [1], maxDist: 3.0, cd: 2.2, weight: 4, windup: 0.6, mult: 1.0, range: 2.8, arc: 1.8, element: "physical", look: "bite" },
        hoaduong: { kind: "ring", phases: [1], maxDist: 3.2, cd: 5, weight: 3, windup: 1.0, mult: 0.9, radius: 3.0, element: "fire", look: "nova" },
        giangma: { kind: "leap", phases: [1], maxDist: 9, cd: 6, weight: 3, windup: 0.9, mult: 1.3, radius: 2.4, element: "physical", look: "slam" },
      },
      xathu: {
        muaten: { kind: "volley", phases: [1], maxDist: 9, cd: 3, weight: 4, windup: 0.7, mult: 0.7, count: 5, arc: 0.8, range: 8, speed: 9, element: "physical", look: "aim" },
        tenxuyen: { kind: "cone", phases: [1], maxDist: 10, cd: 4.5, weight: 3, windup: 0.9, mult: 1.3, range: 9, arc: 0.22, element: "physical", look: "bite" },
        baychong: { kind: "rain", phases: [1], maxDist: 10, cd: 6, weight: 3, windup: 1.3, mult: 1.0, radius: 1.5, count: 4, spread: 2.5, element: "physical", look: "spikes" },
      },
    },
  },
};

export const bossDef = (type) => BOSSES[type] ?? null;

// The patterns one fight uses. A mirroring boss takes the hero's class, plus the power of
// every demon that has not been slain.
export function patternsFor(type, classId, slain = []) {
  const def = BOSSES[type];
  if (!def.mirror) return def.patterns;
  const out = { ...def.mirror[classId], ...def.patterns };
  for (const [demon, name] of Object.entries(def.borrowed)) {
    if (slain.includes(demon)) continue;
    out[name] = { ...BOSSES[demon].patterns[name], phases: [2, 3] };
    if (out[name].kind === "split") out[name].type = def.copy;
  }
  return out;
}
