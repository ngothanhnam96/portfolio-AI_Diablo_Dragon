// Set items: named pieces that add up. A bonus switches on when enough different pieces of
// one set are worn. Sets with a classId can only be worn by that class.

export const SET_RARITY = { id: "bo", name: "Bộ", color: "#4fd67a", affixes: [2, 3], weight: 0, value: 7 };

export const SETS = {
  phudong: {
    name: "Bộ Phù Đổng",
    classId: "lactuong",
    pieces: [
      { id: "non", base: "mu", name: "Nón Sắt Phù Đổng" },
      { id: "giap", base: "giap", name: "Giáp Sắt Phù Đổng" },
      { id: "gang", base: "gang", name: "Găng Sắt Phù Đổng" },
      { id: "ung", base: "giay", name: "Ủng Sắt Phù Đổng" },
    ],
    bonuses: [
      { count: 2, id: "phudong2", text: "+25% giáp" },
      { count: 4, id: "phudong4", text: "Lao Mình để lại một vệt lửa thiêu kẻ thù." },
    ],
  },
  dongson: {
    name: "Bộ Đông Sơn",
    classId: "phapsu",
    pieces: [
      { id: "mu", base: "mu", name: "Mũ Đông Sơn" },
      { id: "ao", base: "aodan", name: "Áo Đông Sơn" },
      { id: "gang", base: "gang", name: "Găng Đông Sơn" },
      { id: "hai", base: "giay", name: "Hài Đông Sơn" },
    ],
    bonuses: [
      { count: 2, id: "dongson2", text: "+30% hồi Linh Lực" },
      { count: 4, id: "dongson4", text: "Mỗi kỹ năng thứ ba vang lại và thi triển thêm một lần." },
    ],
  },
  kimquy: {
    name: "Bộ Kim Quy",
    classId: "xathu",
    pieces: [
      { id: "mu", base: "mu", name: "Mũ Kim Quy" },
      { id: "giap", base: "giap", name: "Giáp Mai Rùa" },
      { id: "gang", base: "gang", name: "Găng Lẫy Nỏ" },
      { id: "hai", base: "giay", name: "Hài Kim Quy" },
    ],
    bonuses: [
      { count: 2, id: "kimquy2", text: "Tên nỏ xuyên thêm 1 kẻ thù" },
      { count: 4, id: "kimquy4", text: "Mưa Tên nảy khỏi tường." },
    ],
  },
  hophap: {
    name: "Bộ Hộ Pháp",
    classId: "hophap",
    pieces: [
      { id: "mu", base: "mu", name: "Mũ Hộ Pháp" },
      { id: "giap", base: "giap", name: "Giáp Kim Thân" },
      { id: "gang", base: "gang", name: "Găng Hộ Pháp" },
      { id: "hai", base: "giay", name: "Hài Hộ Pháp" },
    ],
    bonuses: [
      { count: 2, id: "hophap2", text: "Hào quang rộng hơn 30% và mạnh hơn 25%" },
      { count: 4, id: "hophap4", text: "Bật được hai hào quang cùng lúc." },
    ],
  },
  lahan: {
    name: "Bộ La Hán",
    classId: "votang",
    pieces: [
      { id: "mu", base: "mu", name: "Mũ Tỳ Lư" },
      { id: "ao", base: "aodan", name: "Áo Cà Sa La Hán" },
      { id: "gang", base: "gang", name: "Thiết Thủ La Hán" },
      { id: "hai", base: "giay", name: "Hài Cỏ La Hán" },
    ],
    bonuses: [
      { count: 2, id: "lahan2", text: "Khí không còn tự tan" },
      { count: 4, id: "lahan4", text: "Cứ đòn thứ hai là một đòn nặng." },
    ],
  },
  lachong: {
    name: "Bộ Lạc Hồng",
    classId: null,
    pieces: [
      { id: "cha", base: "nhan", name: "Nhẫn Rồng Cha" },
      { id: "me", base: "nhan", name: "Nhẫn Tiên Mẹ" },
      { id: "trung", base: "bua", name: "Ngọc Trăm Trứng" },
    ],
    bonuses: [
      { count: 2, id: "lachong2", text: "+12% Sinh Lực" },
      { count: 3, id: "lachong3", text: "Mỗi tầng một lần: sống sót qua đòn chí tử." },
    ],
  },
};

export const setById = (id) => (Object.hasOwn(SETS, id) ? SETS[id] : null);
export const setPiece = (setId, pieceId) => setById(setId)?.pieces.find((p) => p.id === pieceId) ?? null;

// How many different pieces of each set are among these items.
export function setCounts(items) {
  const seen = {};
  for (const i of items) if (i?.set) (seen[i.set] ??= new Set()).add(i.piece);
  return Object.fromEntries(Object.entries(seen).map(([id, s]) => [id, s.size]));
}

export function activeBonuses(items) {
  const counts = setCounts(items);
  return Object.entries(counts).flatMap(([id, n]) => (setById(id)?.bonuses ?? []).filter((b) => n >= b.count).map((b) => b.id));
}

// The set piece a lair boss leaves for this class: one not owned yet, if there is one.
export function pickSetPiece(roll, classId, owned) {
  const all = Object.entries(SETS)
    .filter(([, s]) => !s.classId || s.classId === classId)
    .flatMap(([set, s]) => s.pieces.map((p) => ({ set, piece: p.id })));
  if (!all.length) return null;
  const missing = all.filter((c) => !owned.some((i) => i.set === c.set && i.piece === c.piece));
  const from = missing.length ? missing : all;
  return from[Math.floor(roll * from.length)];
}
