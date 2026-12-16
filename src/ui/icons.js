// SVG icons for the DOM panels: items by base, skills, class portraits, the logo.
// Plain strings so the tests can check they are well-formed.

import { rarityById } from "../core/loot.js";

const svg = (body, size = 48, view = "0 0 48 48", extra = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="${size}" height="${size}" aria-hidden="true"${extra}>${body}</svg>`;

const ITEM_ART = {
  kiem: `<path d="M24 4 L28 30 L20 30 Z" fill="#d9a441"/><path d="M24 6 L25.5 29 L22.5 29 Z" fill="#f6d98a"/><rect x="15" y="30" width="18" height="3" rx="1" fill="#e9c46a"/><rect x="22" y="33" width="4" height="9" fill="#5a3a1a"/><circle cx="24" cy="43" r="2.5" fill="#e9c46a"/>`,
  riu: `<rect x="22" y="8" width="4" height="34" rx="1" fill="#5a3a1a"/><path d="M26 10 Q42 12 40 26 Q34 20 26 22 Z" fill="#b8bcc2"/><path d="M26 10 Q36 13 37 20" stroke="#e5e7ea" stroke-width="1.5" fill="none"/>`,
  truong: `<rect x="22" y="12" width="4" height="32" rx="1" fill="#6b4a24"/><circle cx="24" cy="10" r="7" fill="#7fc8ff" opacity="0.5"/><circle cx="24" cy="10" r="4" fill="#cfeaff"/><path d="M17 16 Q24 20 31 16" stroke="#d9b44a" stroke-width="2" fill="none"/>`,
  no: `<rect x="8" y="22" width="30" height="4" rx="1" fill="#6b4a24"/><path d="M34 8 Q26 24 34 40" stroke="#c9a24a" stroke-width="3" fill="none"/><path d="M34 8 L16 24 L34 40" stroke="#e9dcc0" stroke-width="1" fill="none"/><path d="M12 24 L4 24" stroke="#e9c46a" stroke-width="2"/>`,
  chuy: `<rect x="22" y="20" width="4" height="24" rx="1" fill="#6b4a24"/><circle cx="24" cy="14" r="10" fill="#d9a441"/><g fill="#f6d98a"><path d="M24 1 L27 6 L21 6 Z"/><path d="M37 14 L32 17 L32 11 Z"/><path d="M11 14 L16 11 L16 17 Z"/></g><circle cx="24" cy="14" r="4" fill="none" stroke="#6b4a24" stroke-width="1.5"/>`,
  con: `<path d="M9 41 L39 7" stroke="#7a4a22" stroke-width="5" stroke-linecap="round"/><g stroke="#f6d98a" stroke-width="6"><path d="M9 41 L14 35.3"/><path d="M34 12.7 L39 7"/></g>`,
  mu: `<path d="M12 30 Q12 14 24 14 Q36 14 36 30 Z" fill="#b8873a"/><rect x="10" y="29" width="28" height="4" rx="1" fill="#7a2e1f"/><path d="M18 14 Q16 6 12 4 M24 14 Q24 5 24 2 M30 14 Q32 6 36 4" stroke="#e9c46a" stroke-width="2.4" fill="none"/>`,
  giap: `<path d="M12 10 L20 8 Q24 12 28 8 L36 10 L38 38 L10 38 Z" fill="#a8772f"/><g stroke="#e9c46a" stroke-width="1" fill="none"><path d="M13 18 Q18 21 24 18 Q30 21 35 18"/><path d="M12 25 Q18 28 24 25 Q30 28 36 25"/><path d="M11 32 Q18 35 24 32 Q30 35 37 32"/></g>`,
  aodan: `<path d="M12 10 L20 8 Q24 12 28 8 L36 10 L38 38 L10 38 Z" fill="#7a2e1f"/><path d="M24 12 L24 38" stroke="#e9c46a" stroke-width="1.5"/><circle cx="24" cy="20" r="3" fill="none" stroke="#e9c46a"/>`,
  gang: `<path d="M14 40 L14 20 Q14 14 18 14 L18 10 Q21 8 22 11 L23 8 Q26 6 27 9 L28 9 Q31 8 31 12 L33 14 Q36 16 34 22 L32 40 Z" fill="#8a5a32"/><rect x="13" y="34" width="21" height="5" fill="#c9a24a"/>`,
  giay: `<path d="M14 8 L24 8 L24 30 L38 34 Q40 40 34 40 L12 40 Z" fill="#7a5a32"/><path d="M14 16 L24 16 M14 24 L24 24" stroke="#c9a24a" stroke-width="1.5"/>`,
  bua: `<path d="M14 6 Q24 18 34 6" stroke="#c9a24a" stroke-width="1.5" fill="none"/><circle cx="24" cy="28" r="11" fill="#3fbf8f"/><circle cx="24" cy="28" r="6" fill="none" stroke="#bfffe6" stroke-width="1.5"/><circle cx="21" cy="25" r="2" fill="#e8fff6"/>`,
  nhan: `<circle cx="24" cy="28" r="11" fill="none" stroke="#d9a441" stroke-width="4"/><path d="M18 16 L24 8 L30 16 Z" fill="#e2421b"/>`,
};

export function itemIcon(item, size = 40) {
  const art = ITEM_ART[item.base] ?? ITEM_ART.bua;
  const color = rarityById(item.rarity)?.color ?? "#ccc";
  const ring = item.rarity === "thuong" ? "" : `<rect x="1.5" y="1.5" width="45" height="45" rx="7" fill="none" stroke="${color}" stroke-width="2" opacity="0.8"/>`;
  return svg(`${ring}${art}`, size);
}

const SKILL_ART = {
  tramphong: `<path d="M8 34 Q24 6 40 34" stroke="#ffe2a0" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M12 36 Q24 16 36 36" stroke="#d9a441" stroke-width="2" fill="none"/>`,
  laominh: `<path d="M6 40 L24 12 L42 40" stroke="#e9c46a" stroke-width="3" fill="none"/><path d="M24 8 L28 26 L20 26 Z" fill="#d9a441"/><circle cx="24" cy="40" r="6" fill="#a07a4a" opacity="0.7"/>`,
  trongtran: `<ellipse cx="24" cy="26" rx="16" ry="12" fill="#8a6a2e"/><ellipse cx="24" cy="22" rx="16" ry="8" fill="#c9a24a"/><g fill="none" stroke="#6b4a24" stroke-width="1.2"><ellipse cx="24" cy="22" rx="11" ry="5.5"/><ellipse cx="24" cy="22" rx="5" ry="2.5"/></g><path d="M20 22 L24 17 L28 22" fill="#fff4c8"/>`,
  diachan: `<path d="M4 34 L14 30 L20 36 L28 28 L34 34 L44 30" stroke="#e0c08a" stroke-width="3" fill="none"/><path d="M24 4 L24 22" stroke="#a07a4a" stroke-width="6" stroke-linecap="round"/><circle cx="12" cy="40" r="2.5" fill="#a07a4a"/><circle cx="36" cy="41" r="2" fill="#a07a4a"/>`,
  hoaphu: `<rect x="14" y="8" width="18" height="30" rx="2" fill="#f2e6c8" transform="rotate(-12 24 24)"/><path d="M24 16 Q18 26 24 32 Q30 26 24 16 Z" fill="#e2421b"/><circle cx="24" cy="27" r="3" fill="#ffd24a"/>`,
  samset: `<path d="M28 4 L14 26 L23 26 L18 44 L36 18 L26 18 Z" fill="#cfe6ff" stroke="#6f8cff" stroke-width="1.5"/>`,
  vongtrong: `<g fill="none" stroke="#9fd0ff" stroke-width="2.5"><circle cx="24" cy="24" r="6"/><circle cx="24" cy="24" r="12" opacity="0.75"/><circle cx="24" cy="24" r="18" opacity="0.5"/></g><circle cx="24" cy="24" r="3" fill="#e9c46a"/>`,
  loitran: `<path d="M8 14 Q16 4 24 10 Q32 2 40 12 Q46 18 38 20 L10 20 Q2 18 8 14 Z" fill="#5a6a8a"/><path d="M16 22 L12 32 L17 32 L14 42" stroke="#cfe6ff" stroke-width="2" fill="none"/><path d="M30 22 L26 30 L31 30 L28 40" stroke="#cfe6ff" stroke-width="2" fill="none"/>`,
  tenxuyen: `<path d="M4 24 L40 24" stroke="#e9c46a" stroke-width="3"/><path d="M40 18 L46 24 L40 30 Z" fill="#d9a441"/><path d="M4 24 L10 18 M4 24 L10 30" stroke="#c9a24a" stroke-width="2"/><circle cx="18" cy="24" r="5" fill="none" stroke="#f2ede4"/><circle cx="30" cy="24" r="5" fill="none" stroke="#f2ede4"/>`,
  muaten: `<g stroke="#e9c46a" stroke-width="2"><path d="M8 40 L40 8"/><path d="M8 40 L44 22"/><path d="M8 40 L26 4"/><path d="M8 40 L44 34"/><path d="M8 40 L14 4"/></g>`,
  luibuoc: `<path d="M36 36 Q20 6 8 20" stroke="#cdd6c0" stroke-width="3" fill="none" stroke-dasharray="4 3"/><path d="M8 20 L6 11 L15 14 Z" fill="#cdd6c0"/><circle cx="36" cy="38" r="6" fill="#8f8a82" opacity="0.7"/>`,
  baychong: `<g fill="#8aa05a"><path d="M8 40 L11 22 L14 40 Z"/><path d="M16 40 L20 14 L24 40 Z"/><path d="M26 40 L30 18 L34 40 Z"/><path d="M34 40 L38 24 L41 40 Z"/></g><rect x="4" y="39" width="40" height="4" fill="#5a4026"/>`,
  kimcang: `<circle cx="24" cy="24" r="18" fill="none" stroke="#f2c94c" stroke-width="2.5"/><circle cx="24" cy="24" r="10" fill="none" stroke="#f2c94c" stroke-width="1.5"/><path d="M24 14 L27 21 L34 24 L27 27 L24 34 L21 27 L14 24 L21 21 Z" fill="#ffe9a0"/>`,
  hoaduong: `<ellipse cx="24" cy="34" rx="18" ry="8" fill="none" stroke="#ff6a2a" stroke-width="2.5"/><path d="M24 6 Q14 22 24 34 Q34 22 24 6 Z" fill="#ff8a3a"/><path d="M24 18 Q19 27 24 33 Q29 27 24 18 Z" fill="#ffe7a0"/><path d="M10 22 Q6 30 11 34 Q15 29 10 22 Z M38 22 Q34 30 39 34 Q43 29 38 22 Z" fill="#e2421b"/>`,
  tubi: `<ellipse cx="24" cy="36" rx="18" ry="7" fill="none" stroke="#8fe0a0" stroke-width="2.5"/><g fill="#c8f4d0"><path d="M24 8 Q16 20 24 32 Q32 20 24 8 Z"/><path d="M8 18 Q10 30 22 32 Q20 20 8 18 Z" opacity="0.85"/><path d="M40 18 Q38 30 26 32 Q28 20 40 18 Z" opacity="0.85"/></g>`,
  giangma: `<circle cx="24" cy="12" r="8" fill="#d9a441"/><rect x="22" y="2" width="4" height="4" fill="#f6d98a"/><path d="M24 20 L24 30" stroke="#f6d98a" stroke-width="3"/><g stroke="#ffe9a0" stroke-width="2.5" fill="none"><path d="M6 38 L16 32"/><path d="M42 38 L32 32"/><path d="M14 44 L20 34"/><path d="M34 44 L28 34"/></g>`,
  thietcon: `<path d="M8 36 Q24 0 42 30" stroke="#7fe0c8" stroke-width="3" fill="none" opacity="0.8"/><path d="M8 42 L40 12" stroke="#8a5a2a" stroke-width="6" stroke-linecap="round"/><g stroke="#ffd59a" stroke-width="7"><path d="M8 42 L13 37"/><path d="M35 17 L40 12"/></g>`,
  phicuoc: `<circle cx="17" cy="11" r="6" fill="#d9a774"/><path d="M15 17 L22 28 L42 34" stroke="#c8641e" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M22 28 L12 38" stroke="#c8641e" stroke-width="5" stroke-linecap="round"/><g stroke="#7fe0c8" stroke-width="2"><path d="M4 22 L13 22"/><path d="M2 28 L11 28"/><path d="M30 42 L44 42"/></g>`,
  kimchung: `<path d="M12 36 Q12 8 24 8 Q36 8 36 36 Z" fill="#d9a441"/><rect x="8" y="35" width="32" height="5" rx="2" fill="#f6d98a"/><circle cx="24" cy="7" r="3.5" fill="#f6d98a"/><g stroke="#8a5a1a" stroke-width="1.5" fill="none"><path d="M14 27 L34 27"/><path d="M17 17 L31 17"/></g><circle cx="24" cy="43" r="2.5" fill="#ffe9a0"/>`,
  vanphat: `<circle cx="24" cy="24" r="20" fill="#ffd24a" opacity="0.18"/><path d="M16 42 L14 30 L8 22 Q7 18 11 19 L16 25 L16 9 Q18 5 21 9 L21 21 L23 6 Q25 2 28 6 L27 21 L31 9 Q34 6 35 10 L32 23 L36 17 Q40 16 39 20 L34 34 L32 42 Z" fill="#f2c94c" stroke="#fff0b0" stroke-width="1.2"/><circle cx="24" cy="32" r="4" fill="none" stroke="#8a5a1a" stroke-width="1.5"/>`,
};

export function skillIcon(id, size = 40) {
  return svg(`<rect x="0" y="0" width="48" height="48" rx="8" fill="#1d1712"/>${SKILL_ART[id] ?? ""}`, size);
}

export const BASIC_ICONS = {
  lactuong: ITEM_ART.kiem,
  hophap: ITEM_ART.chuy,
  votang: `<path d="M10 20 Q10 14 15 15 Q16 10 21 12 Q24 8 28 12 Q34 10 35 16 L37 28 Q37 36 29 36 L18 36 Q10 34 10 27 Z" fill="#d9a774"/><path d="M15 15 L16 25 M21 12 L22 25 M28 12 L28 25" stroke="#8a5a32" stroke-width="1.5" fill="none"/><rect x="16" y="35" width="17" height="8" fill="#c8641e"/><g stroke="#7fe0c8" stroke-width="2"><path d="M40 14 L45 11"/><path d="M41 22 L46 22"/><path d="M40 30 L45 33"/></g>`,
  phapsu: `<circle cx="24" cy="24" r="9" fill="#6fc0ff" opacity="0.5"/><circle cx="24" cy="24" r="5" fill="#e6f6ff"/><path d="M6 24 L15 24" stroke="#6fc0ff" stroke-width="3"/>`,
  xathu: `<path d="M6 24 L38 24" stroke="#e9c46a" stroke-width="3"/><path d="M38 19 L44 24 L38 29 Z" fill="#d9a441"/>`,
};
export const basicIcon = (cls, size = 40) => svg(`<rect x="0" y="0" width="48" height="48" rx="8" fill="#1d1712"/>${BASIC_ICONS[cls] ?? ""}`, size);

const PORTRAITS = {
  votang: `<rect width="96" height="96" rx="14" fill="#1f1610"/><circle cx="48" cy="44" r="30" fill="#7fe0c8" opacity="0.12"/><circle cx="48" cy="102" r="42" fill="#d9a774"/><path d="M10 96 Q14 66 36 62 L80 96 Z" fill="#c8641e"/><circle cx="48" cy="44" r="19" fill="#d9a774"/><g fill="#8a5a32"><circle cx="43" cy="31" r="1.6"/><circle cx="50" cy="29" r="1.6"/><circle cx="57" cy="31" r="1.6"/></g><circle cx="55" cy="45" r="2.4" fill="#1b1410"/><g fill="#6b3a1a"><circle cx="31" cy="66" r="4"/><circle cx="35" cy="73" r="4"/><circle cx="41" cy="78" r="4"/><circle cx="49" cy="80" r="4"/><circle cx="57" cy="78" r="4"/><circle cx="63" cy="73" r="4"/><circle cx="66" cy="66" r="4"/></g>`,
  hophap: `<rect width="96" height="96" rx="14" fill="#241d0c"/><circle cx="48" cy="46" r="34" fill="none" stroke="#f2c94c" stroke-width="2" opacity="0.6"/><circle cx="48" cy="46" r="40" fill="none" stroke="#f2c94c" stroke-width="1" opacity="0.35"/><circle cx="48" cy="102" r="42" fill="#e8e0cc"/><path d="M38 66 L48 92 L58 66 Z" fill="#c9a227"/><circle cx="48" cy="48" r="17" fill="#d9a774"/><path d="M30 44 Q32 22 48 22 Q64 22 66 44 Q48 34 30 44 Z" fill="#c9a227"/><circle cx="48" cy="22" r="5" fill="#ffe9a0"/><circle cx="54" cy="49" r="2.4" fill="#1b1410"/><circle cx="20" cy="76" r="14" fill="#c9a227"/><circle cx="20" cy="76" r="8" fill="none" stroke="#ffe9a0" stroke-width="2"/>`,
  lactuong: `<rect width="96" height="96" rx="14" fill="#2a1a12"/><circle cx="48" cy="100" r="40" fill="#b8873a"/><circle cx="48" cy="52" r="18" fill="#d9a774"/><rect x="30" y="36" width="36" height="6" fill="#7a2e1f"/><g stroke="#e9c46a" stroke-width="4" fill="none" stroke-linecap="round"><path d="M36 36 Q30 18 22 10"/><path d="M42 36 Q40 14 36 4"/><path d="M48 36 Q48 14 48 2"/><path d="M54 36 Q56 14 60 4"/><path d="M60 36 Q66 18 74 10"/></g><circle cx="55" cy="52" r="2.5" fill="#1b1410"/><circle cx="48" cy="84" r="8" fill="none" stroke="#e9c46a" stroke-width="2"/>`,
  phapsu: `<rect width="96" height="96" rx="14" fill="#151a2e"/><ellipse cx="22" cy="66" rx="16" ry="20" fill="#8a6a2e"/><g fill="none" stroke="#e7c76a" stroke-width="1.5"><ellipse cx="22" cy="66" rx="11" ry="14"/><ellipse cx="22" cy="66" rx="5" ry="7"/></g><path d="M20 100 L30 46 L66 46 L76 100 Z" fill="#2f3f73"/><path d="M30 52 Q48 10 66 52 Z" fill="#1c2547"/><circle cx="48" cy="54" r="13" fill="#d6a37a"/><circle cx="53" cy="54" r="2.2" fill="#1b1410"/><rect x="74" y="20" width="4" height="76" fill="#6b4a24"/><circle cx="76" cy="18" r="10" fill="#7fc8ff" opacity="0.5"/><circle cx="76" cy="18" r="5" fill="#e6f6ff"/>`,
  xathu: `<rect width="96" height="96" rx="14" fill="#13200f"/><circle cx="48" cy="100" r="38" fill="#3f6b3a"/><circle cx="48" cy="54" r="16" fill="#d4a070"/><circle cx="40" cy="38" r="8" fill="#2b2118"/><rect x="32" y="40" width="32" height="4" fill="#c9a24a"/><circle cx="54" cy="54" r="2.4" fill="#1b1410"/><rect x="40" y="74" width="46" height="6" rx="2" fill="#6b4a24"/><path d="M80 58 Q70 77 80 96" stroke="#c9a24a" stroke-width="4" fill="none"/>`,
};
export const portrait = (cls, size = 96) => svg(PORTRAITS[cls] ?? "", size, "0 0 96 96");

export const LOGO = svg(
  `<defs><linearGradient id="lg-fire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7a0"/><stop offset="0.5" stop-color="#ff8a3a"/><stop offset="1" stop-color="#9a1a0a"/></linearGradient></defs>`
  + `<path d="M60 8 C 92 14 108 44 96 70 C 88 88 64 96 48 86 C 66 84 78 70 72 54 C 66 40 48 40 44 54 C 40 66 50 72 58 70 C 44 80 26 70 28 52 C 30 30 50 22 60 8 Z" fill="url(#lg-fire)"/>`
  + `<circle cx="76" cy="30" r="3" fill="#fff4c8"/><path d="M82 20 Q96 6 108 10" stroke="#e9c46a" stroke-width="3" fill="none"/>`,
  120, "0 0 120 100", ' class="logo"',
);

export const FAVICON = svg(
  `<rect width="64" height="64" rx="14" fill="#1a0f0b"/><path d="M34 8 C 52 12 60 30 54 44 C 50 54 36 58 26 52 C 36 50 42 42 40 34 C 37 26 27 26 25 34 C 23 41 29 44 33 43 C 25 49 14 44 15 33 C 16 20 28 16 34 8 Z" fill="#ff7a2a"/>`,
  64, "0 0 64 64",
);

// Line icons for the interface chrome (lucide shapes, 24 grid, stroke 1.5, currentColor).
const LINE = {
  backpack: '<path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM8 10h8M8 18h8M8 22v-6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>',
  scroll: '<path d="M15 12h-5M15 8h-5M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>',
  home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  swords: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M14.5 6.5 18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2"/>',
  potion: '<path d="M10 2v7.53a2 2 0 0 1-.27 1.01l-5.46 9.43A1 1 0 0 0 5.14 22h13.72a1 1 0 0 0 .87-1.03l-5.46-9.43A2 2 0 0 1 14 9.53V2M8.5 2h7M7 16h10"/>',
  hand: '<path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
  mouse: '<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  pencil: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
  coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18M7 6h1v4M16.71 13.88l.7.71-2.82 2.82"/>',
  play: '<path d="M6 3l14 9-14 9z"/>',
  keyboard: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10"/>',
  save: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7M7 3v4a1 1 0 0 0 1 1h7"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  back: '<path d="m12 19-7-7 7-7M19 12H5"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
};

export function line(name, size = 16) {
  const d = LINE[name];
  if (!d) return "";
  return `<svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
}

export function mountIcons(root = document) {
  for (const el of root.querySelectorAll("[data-icon]")) {
    el.outerHTML = line(el.dataset.icon, Number(el.dataset.size) || 16);
  }
}
