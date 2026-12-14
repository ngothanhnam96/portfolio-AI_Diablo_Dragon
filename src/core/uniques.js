// Unique items: one from each lair boss. Every one gives something strong and takes
// something back, so wearing it is a choice.

export const UNIQUE_RARITY = { id: "doc", name: "Độc Nhất", color: "#c98aff", affixes: [3, 3], weight: 0, value: 10 };

export const UNIQUES = {
  vayngu: { from: "ngutinh", base: "giap", name: "Vảy Ngư Tinh", good: "Không bị đẩy lùi hay hút lại.", bad: "Tốc chạy giảm 15%." },
  duoiho: { from: "hotinh", base: "bua", name: "Đuôi Hồ Ly", good: "Mỗi kỹ năng để lại một ảo ảnh đánh lừa quái thường trong 3 giây.", bad: "Sinh Lực giảm 12%." },
  remoc: { from: "moctinh", base: "gang", name: "Rễ Mộc Tinh", good: "Mỗi đòn trúng hồi 1,5% Sinh Lực.", bad: "Thuốc chỉ hồi một nửa." },
  maotro: { from: "trode", base: "mu", name: "Mão Tro", good: "+45% sát thương.", bad: "Ánh đuốc và tầm nhìn thu hẹp." },
};

export const uniqueById = (id) => (Object.hasOwn(UNIQUES, id) ? UNIQUES[id] : null);
export const uniqueFrom = (boss) => Object.keys(UNIQUES).find((id) => UNIQUES[id].from === boss) ?? null;
