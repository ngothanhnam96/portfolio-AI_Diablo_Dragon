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
