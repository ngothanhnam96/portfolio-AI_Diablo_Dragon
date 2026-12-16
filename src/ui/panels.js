// HTML for every panel and tooltip, built as strings. Every value that came from a player
// (the hero's name) or from data goes through esc(). Buttons carry data-act / data-id;
// main.js handles them with one delegated listener.

import { bossDef } from "../core/bosses.js";
import { CLASSES, MAX_RANK, rankMult, SKILL_LEVELS, skillCost, xpToNext } from "../core/classes.js";
import { FLOORS, floorDef, floorOpen, LAIRS } from "../core/floors.js";
import { setById, setCounts } from "../core/sets.js";
import { uniqueById } from "../core/uniques.js";
import { affixText, baseById, EQUIP_SLOTS, powerById, rarityById, SLOT_NAMES, WEAPON_TYPES } from "../core/loot.js";
import { armorReduction, dps } from "../core/stats.js";
import { esc, fmtInt, fmtTime } from "../core/text.js";
import { INVENTORY_SIZE, potionPrice, STASH_SIZE } from "../core/world.js";
import { emberHtml } from "./embers.js";
import { basicIcon, itemIcon, line, portrait, skillIcon } from "./icons.js";

const head = (title, sub = "") => `<header class="panel-head"><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ""}<button class="x" data-act="close" aria-label="Đóng">${line("close", 18)}</button></header>`;

export function itemTooltip(item, hero, { price = null, sell = false } = {}) {
  if (!item) return "";
  const r = rarityById(item.rarity);
  const base = baseById(item.base);
  const lines = [];
  if (item.dmg) lines.push(`<li class="base">Sát thương ${item.dmg[0]}–${item.dmg[1]}</li>`);
  if (item.armor) lines.push(`<li class="base">Giáp ${item.armor}</li>`);
  if (item.hp) lines.push(`<li class="base">+${item.hp} Sinh Lực</li>`);
  for (const a of item.affixes) lines.push(`<li>${esc(affixText(a))}</li>`);
  const power = item.power ? powerById(item.power) : null;
  const cls = CLASSES[hero.classId];
  const typeName = item.slot === "weapon" ? WEAPON_TYPES[base.type] : SLOT_NAMES[item.slot];
  const wrongClass = item.slot === "weapon" && !cls.weapons.includes(base.type);
  const set = item.set ? setById(item.set) : null;
  const notYours = set?.classId && set.classId !== hero.classId;
  const unique = item.unique ? uniqueById(item.unique) : null;
  return `<div class="tip" style="--rc:${r.color}">
    <strong class="tip-name">${esc(item.name)}</strong>
    <span class="tip-kind">${esc(r.name)} · ${esc(typeName)} · cấp đồ ${item.ilvl}</span>
    <ul>${lines.join("")}</ul>
    ${power ? `<p class="tip-power"><b>${esc(power.name)}:</b> ${esc(power.desc)}</p>` : ""}
    ${set ? setBlock(item.set, hero) : ""}
    ${unique ? `<p class="tip-unique">${esc(unique.good)}</p><p class="tip-bad">${esc(unique.bad)}</p>` : ""}
    ${notYours ? `<p class="tip-bad">Chỉ dành cho ${esc(CLASSES[set.classId].name)}</p>` : ""}
    ${item.req > hero.level ? `<p class="tip-bad">Cần cấp ${item.req}</p>` : `<p class="tip-req">Cần cấp ${item.req}</p>`}
    ${wrongClass ? `<p class="tip-bad">${esc(cls.name)} không dùng được ${esc(WEAPON_TYPES[base.type])}</p>` : ""}
    ${price !== null ? `<p class="tip-price">Giá: ${fmtInt(price)} vàng</p>` : ""}
    ${sell ? `<p class="tip-price">Bán được: ${fmtInt(item.value)} vàng</p>` : ""}
  </div>`;
}

// What the set is, which pieces are worn and which bonuses are on.
function setBlock(setId, hero) {
  const set = setById(setId);
  const worn = Object.values(hero.equip ?? {}).filter((i) => i?.set === setId);
  const n = setCounts(worn)[setId] ?? 0;
  const pieces = set.pieces.map((p) => `<li class="${worn.some((i) => i.piece === p.id) ? "on" : ""}">${esc(p.name)}</li>`).join("");
  const bonuses = set.bonuses.map((b) => `<li class="${n >= b.count ? "on" : ""}">(${b.count} món) ${esc(b.text)}</li>`).join("");
  return `<div class="tip-set"><b>${esc(set.name)} · ${n}/${set.pieces.length}</b><ul>${pieces}</ul><ul>${bonuses}</ul></div>`;
}

function slotButton(item, attrs, label) {
  if (!item) return `<button class="slot empty" ${attrs} aria-label="${esc(label)}: trống"><span>${esc(label)}</span></button>`;
  const r = rarityById(item.rarity);
  return `<button class="slot r-${item.rarity}" ${attrs} data-tip="${esc(item.id)}" style="--rc:${r.color}" aria-label="${esc(label)}: ${esc(item.name)} (${esc(r.name)})">${itemIcon(item)}</button>`;
}

function bagGrid(items, size, act, extra = "") {
  const cells = [];
  for (let k = 0; k < size; k++) {
    const item = items[k];
    cells.push(item
      ? slotButton(item, `data-act="${act}" data-id="${esc(item.id)}"`, "Hành trang")
      : `<div class="slot blank" aria-hidden="true"></div>`);
  }
  return `<div class="bag ${extra}">${cells.join("")}</div>`;
}

export function statLines(hero) {
  const s = hero.stats;
  const cls = CLASSES[hero.classId];
  return [
    ["Sinh Lực", `${fmtInt(hero.hp)} / ${fmtInt(s.maxHp)}`],
    [cls.resource.name, `${fmtInt(hero.res)} / ${s.maxRes}`],
    ["Sát thương", `${Math.round(s.dmgMin * (1 + s.dmgPct))}–${Math.round(s.dmgMax * (1 + s.dmgPct))}`],
    ["Sát thương/giây", fmtInt(dps(s, cls.basic.mult))],
    ["Tốc đánh", `${s.aps.toFixed(2)}/giây`],
    ["Chí mạng", `${Math.round(s.critChance * 100)}% · ×${s.critMult.toFixed(2)}`],
    ["Giáp", `${s.armor} (giảm ${Math.round(armorReduction(s.armor, hero.level) * 100)}%)`],
    ["Kháng lửa", `${s.fireRes}%`],
    ["Tốc chạy", `${Math.round((s.speed / cls.base.speed) * 100)}%`],
    ...(s.cdr ? [["Giảm hồi chiêu", `${Math.round(s.cdr * 100)}%`]] : []),
    ...(s.lifeOnHit ? [["Hồi máu mỗi đòn", String(s.lifeOnHit)]] : []),
    ...(s.goldFind ? [["Vàng nhặt thêm", `${Math.round(s.goldFind * 100)}%`]] : []),
    ...(s.magicFind ? [["Tìm đồ quý", `${Math.round(s.magicFind * 100)}%`]] : []),
  ];
}

export function inventoryPanel(state) {
  const h = state.hero;
  const cls = CLASSES[h.classId];
  const eq = EQUIP_SLOTS.map((s) => slotButton(h.equip[s], `data-act="unequip" data-slot="${s}"`, SLOT_NAMES[s])).join("");
  return `${head("Hành Trang", `${h.name} · ${cls.name} · cấp ${h.level}`)}
  <div class="inv">
    <section class="equip" aria-label="Trang bị">
      <div class="paper"><canvas class="doll" width="240" height="220" role="img" aria-label="Nhân vật đang mặc trang bị hiện tại"></canvas></div>
      <div class="eq-grid">${eq}</div>
    </section>
    <section class="stats" aria-label="Chỉ số">
      <dl>${statLines(h).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
      <p class="gold">${line("coins")}${fmtInt(h.gold)} vàng · ${line("potion")}${h.potions} bình thuốc</p>
      <label class="check"><input type="checkbox" data-act="pickupCommon" ${state.options.pickupCommon ? "checked" : ""}> Tự nhặt đồ Thường</label>
    </section>
    <section class="bag-wrap" aria-label="Túi đồ">
      <h3>Túi (${h.inventory.length}/${INVENTORY_SIZE}) <small>Nhấn để mặc · Shift+nhấn để vứt</small></h3>
      ${bagGrid(h.inventory, INVENTORY_SIZE, "equip")}
    </section>
  </div>`;
}

export function skillsPanel(state) {
  const h = state.hero;
  const cls = CLASSES[h.classId];
  const rows = cls.skills.map((sk, slot) => {
    const rank = h.ranks[slot];
    const unlocked = h.level >= SKILL_LEVELS[slot];
    const canUp = unlocked && h.skillPoints > 0 && rank < MAX_RANK;
    const mult = sk.mult ? ` · ×${(sk.mult * rankMult(Math.max(1, rank))).toFixed(2)} sát thương` : "";
    return `<li class="skill-row ${unlocked ? "" : "locked"}">
      ${skillIcon(sk.id, 44)}
      <div class="sk-text">
        <strong>${slot + 1}. ${esc(sk.name)} <span class="rank">${rank}/${MAX_RANK}</span></strong>
        <p>${esc(sk.desc)}</p>
        <small>${sk.cost ? `${skillCost(sk, Math.max(1, rank))} ${esc(cls.resource.name)}` : "Không tốn"}${sk.cd ? ` · hồi ${sk.cd}s` : ""}${mult}${unlocked ? "" : ` · mở ở cấp ${SKILL_LEVELS[slot]}`}</small>
      </div>
      <div class="sk-acts">
        <button class="btn small" data-act="rankUp" data-slot="${slot}" ${canUp ? "" : "disabled"} aria-label="Nâng ${esc(sk.name)}">＋</button>
        <button class="btn small ${h.rmb === slot ? "on" : ""}" data-act="bindRmb" data-slot="${slot}" aria-pressed="${h.rmb === slot}" title="Gán vào chuột phải">${line("mouse", 14)}Chuột phải</button>
      </div>
    </li>`;
  }).join("");
  return `${head("Kỹ Năng", `${h.skillPoints} điểm chưa dùng · mỗi cấp được 1 điểm`)}
  <div class="basic-row">${basicIcon(h.classId, 36)}<span><b>Chuột trái: ${esc(cls.basic.name)}</b> — đòn thường, không tốn ${esc(cls.resource.name)}${cls.resource.onHit ? `, mỗi đòn trúng hồi ${cls.resource.onHit} ${esc(cls.resource.name)}` : ""}.</span></div>
  <ul class="skills">${rows}</ul>`;
}

export function vendorPanel(state) {
  const h = state.hero;
  const stock = state.vendor.stock;
  const cells = stock.map((item) => slotButton(item, `data-act="buy" data-id="${esc(item.id)}"`, `Mua ${item.price} vàng`)).join("");
  return `${head("Lò Rèn Bà Lụa", "Nhấn món của lò để mua · nhấn món trong túi để bán")}
  <div class="shop">
    <section><h3>Hàng của lò</h3><div class="bag shop-grid">${cells || '<p class="muted">Bán hết rồi. Ghé lại sau chuyến đi.</p>'}</div>
      <button class="btn" data-act="buyPotion" ${h.gold >= potionPrice(state) ? "" : "disabled"}>${line("potion")}Bình Thuốc Nam — ${potionPrice(state)} vàng</button>
    </section>
    <section><h3>Túi của bạn · ${fmtInt(h.gold)} vàng</h3>${bagGrid(h.inventory, INVENTORY_SIZE, "sell")}
      <button class="btn small" data-act="sellCommon">Bán hết đồ Thường</button>
    </section>
  </div>`;
}

export function stashPanel(state) {
  const h = state.hero;
  return `${head("Rương Gia Bảo", "Đồ trong rương ở lại làng, kể cả khi bạn ngã xuống")}
  <div class="shop">
    <section><h3>Rương (${state.stash.length}/${STASH_SIZE})</h3>${bagGrid(state.stash, STASH_SIZE, "take", "stash-grid")}</section>
    <section><h3>Túi (${h.inventory.length}/${INVENTORY_SIZE})</h3>${bagGrid(h.inventory, INVENTORY_SIZE, "store")}</section>
  </div>`;
}

export function wellPanel(state) {
  const row = (f, title, locked) => {
    const open = floorOpen(state, f.n);
    return `<li><button class="floor-btn" data-act="descend" data-floor="${f.n}" ${open ? "" : "disabled"}>
      <b>${esc(title)}</b><span>${esc(open ? f.intro : locked)}</span></button></li>`;
  };
  const depths = FLOORS.map((f) => row(f, `Tầng ${f.n}: ${f.name}`, "Chưa tới được")).join("");
  const alive = LAIRS.filter((f) => f.boss !== "trode" && !state.slain.includes(f.boss)).length;
  const note = (f) => (state.slain.includes(f.boss) ? " · đã hạ" : f.boss === "trode" && alive ? ` · ${alive} con tinh còn tiếp sức` : "");
  const lairs = LAIRS.map((f) => row(f, f.name + note(f), "Hạ Xích Diệm trước đã")).join("");
  return `${head("Giếng Long Mạch", "Mạch nước rồng đưa bạn xuống bất kỳ tầng nào đã từng tới")}<ul class="floors">${depths}</ul>
  <h3>Tam Tinh</h3><ul class="floors">${lairs}</ul>`;
}

export function elderPanel(state) {
  const h = state.hero;
  const lines = state.slain.includes("trode")
    ? ["Ta nghe tiếng trống đồng vang tới tận biển. Ngươi đã làm được điều Lạc Long Quân để dang dở.", "Long Mạch đã trong. Nghỉ ngơi đi — hoặc xuống lần nữa, các hang cũ vẫn còn kho báu."]
    : state.bossDefeated
    ? ["Ta đã lầm. Xích Diệm không bị tro đen nhập — nó tự nuốt tro để giam Tro Đế trong bụng.", "Rồng ngã xuống, ấn đã vỡ. Ba con tinh mà Lạc Long Quân từng diệt đang sống lại để nuôi chủ cũ.", "Giếng Long Mạch giờ mở đường tới hang ổ của chúng. Đồ Bộ của người xưa nằm ở đó."]
    : state.maxFloor === 0
      ? [`Chào ${h.name}. Từ ngày Xích Diệm — con rồng lửa giữ mạch đất — bị tro đen nhập, núi Long Mạch phun lửa mỗi đêm.`, "Giếng đằng kia nối với lòng núi. Xuống đó, dọn đường, và tìm xem ai đã làm rồng phát điên.", "Bà Lụa bên lò rèn bán thuốc và đồ. Rương gia bảo giữ đồ quý cho ngươi."]
      : [`Ngươi đã xuống tới tầng ${state.maxFloor}. Mỗi tầng sâu hơn, tro đen càng đặc.`, "Kẻ có viền vàng dưới chân là kẻ mạnh, được tro đen ban phép lạ. Hạ chúng sẽ có đồ tốt.", "Khi rồng giương cánh lửa, hãy chạy khỏi những vòng đỏ trên đất."];
  return `${head("Già Làng Đá Ong")}<div class="elder">${lines.map((l) => `<p>${esc(l)}</p>`).join("")}</div>
  <h3>Mẹo</h3><ul class="tips">
    <li>Vòng đỏ trên đất là đòn sắp giáng xuống — bước ra khỏi nó.</li>
    <li>Q uống thuốc. T hoặc cổng xanh để về làng (máu hồi đầy ở làng).</li>
    <li>Đồ cam (Thần Khí) có quyền năng riêng. Đồ vàng (Quý) có 3–4 dòng thuộc tính.</li>
  </ul>`;
}

export function helpPanel() {
  return `${head("Điều Khiển")}
  <div class="help">
    <h3>Bàn phím và chuột</h3>
    <dl>
      <dt>Chuột trái</dt><dd>Đi tới, đánh kẻ thù, nói chuyện, mở rương, nhặt đồ (giữ để đi liên tục)</dd>
      <dt>Shift + chuột trái</dt><dd>Đánh tại chỗ về phía chuột</dd>
      <dt>Chuột phải</dt><dd>Dùng kỹ năng đã gán (mặc định: kỹ năng 1)</dd>
      <dt>1 2 3 4</dt><dd>Kỹ năng, nhắm theo chuột</dd>
      <dt>W A S D / mũi tên</dt><dd>Đi bộ</dd>
      <dt>Q</dt><dd>Uống Bình Thuốc Nam</dd>
      <dt>E</dt><dd>Tương tác với thứ gần nhất</dd>
      <dt>T</dt><dd>Về làng</dd>
      <dt>I · K · M</dt><dd>Hành trang · Kỹ năng · Bản đồ lớn</dd>
      <dt>Alt (giữ)</dt><dd>Hiện tên mọi món đồ</dd>
      <dt>Esc · P</dt><dd>Đóng bảng · Tạm dừng</dd>
    </dl>
    <h3>Điện thoại</h3>
    <p>Cần điều khiển bên trái để đi. Nút bên phải: đánh thường (tự nhắm kẻ gần nhất), bốn kỹ năng, thuốc, tương tác.</p>
  </div>`;
}

export function pausePanel(settings) {
  return `${head("Tạm Dừng")}
  <div class="menu-list">
    <button class="btn wide" data-act="resume">${line("play")}Chơi tiếp</button>
    <button class="btn wide" data-act="help">${line("keyboard")}Điều khiển</button>
    <button class="btn wide" data-act="save">${line("save")}Lưu ngay</button>
    <button class="btn wide ghost" data-act="quit">${line("logout")}Lưu và về màn hình chính</button>
  </div>
  ${settingsForm(settings)}`;
}

export function settingsForm(s) {
  return `<form class="settings" data-form="settings" onsubmit="return false">
    <h3>Cài đặt</h3>
    <label>Âm lượng <input type="range" min="0" max="100" step="5" name="volume" value="${Math.round(s.volume * 100)}"></label>
    <label>Đồ họa
      <select name="quality">
        <option value="auto" ${s.quality === "auto" ? "selected" : ""}>Tự động</option>
        <option value="high" ${s.quality === "high" ? "selected" : ""}>Cao</option>
        <option value="low" ${s.quality === "low" ? "selected" : ""}>Thấp (điện thoại)</option>
      </select>
    </label>
    <label class="check"><input type="checkbox" name="shake" ${s.shake ? "checked" : ""}> Rung màn hình</label>
    <label class="check"><input type="checkbox" name="numbers" ${s.numbers ? "checked" : ""}> Hiện số sát thương</label>
  </form>`;
}

export function deathPanel(state, lost) {
  return `<div class="big-card death">
    ${emberHtml(state.hero.level * 7 + state.floor, 22, "ash")}
    <h2>Ngã Xuống</h2>
    <p>${esc(state.hero.name)} gục ngã ở ${esc(state.floor > 0 ? floorDef(state.floor).name : "làng")}.</p>
    <p class="muted">Người làng khiêng bạn về. Mất ${fmtInt(lost)} vàng.</p>
    <button class="btn wide" data-act="respawn" autofocus>Tỉnh dậy ở làng</button>
  </div>`;
}

export function victoryPanel(state) {
  const r = state.record;
  const won = (bossDef(state.lastBoss) ?? bossDef("xichdiem")).victory;
  return `<div class="big-card victory">
    ${emberHtml(r.kills | 0, 34, "ember")}
    <h2>${esc(won.title)}</h2>
    <p>${esc(won.text)}</p>
    <dl class="summary">
      <dt>Anh hùng</dt><dd>${esc(heroLabel(state.hero))} cấp ${state.hero.level}</dd>
      <dt>Hạ gục</dt><dd>${fmtInt(r.kills)}</dd>
      <dt>Ngã xuống</dt><dd>${fmtInt(r.deaths)} lần</dd>
      <dt>Thời gian</dt><dd>${fmtTime(r.playTime)}</dd>
    </dl>
    <p class="muted">${esc(won.note)}</p>
    <button class="btn wide" data-act="closeVictory" autofocus>Tiếp tục</button>
  </div>`;
}

/**
 * The title screen. `heroes` is the roster in display order ({ id, save }, the hero played last
 * first); `confirmId` is the hero whose delete is waiting for a second tap; `max` is the roster
 * size limit. A full roster keeps the button but explains itself instead of replacing anyone.
 */
export function titleScreen(heroes = [], { confirmId = null, renameId = null, max = 6 } = {}) {
  const full = heroes.length >= max;
  const rows = heroes.map(({ id, save }, i) => {
    const name = heroLabel(save.hero);
    if (id === confirmId) {
      return `<li class="hero-row confirm" role="group" aria-label="${esc(name)}">
        <p>Xóa vĩnh viễn <b>${esc(name)}</b> (cấp ${save.hero.level})? Không lấy lại được.</p>
        <button class="btn small danger" data-act="deleteHero" data-id="${esc(id)}" autofocus>${line("close", 14)}Xóa hẳn</button>
        <button class="btn small" data-act="keepHero">Giữ lại</button>
      </li>`;
    }
    if (id === renameId) {
      return `<li class="hero-row rename" role="group" aria-label="Đổi tên ${esc(name)}">
        <label>Tên mới cho ${esc(CLASSES[save.hero.classId].name)} cấp ${save.hero.level}
          <input type="text" name="renameHero" data-id="${esc(id)}" maxlength="16" value="${esc(save.hero.name)}" placeholder="${esc(CLASSES[save.hero.classId].name)}" autocomplete="off" autofocus>
        </label>
        <button class="btn small primary" data-act="saveName" data-id="${esc(id)}">${line("save", 14)}Lưu tên</button>
        <button class="btn small" data-act="cancelRename">Hủy</button>
      </li>`;
    }
    return `<li class="hero-row${i === 0 ? " last" : ""}">
      <button class="hero-play" data-act="play" data-id="${esc(id)}" ${i === 0 ? "autofocus" : ""} aria-label="Chơi ${esc(name)}, cấp ${save.hero.level}">
        ${portrait(save.hero.classId, 44)}
        <span class="hero-info"><strong>${esc(name)}</strong><small>Cấp ${save.hero.level} · ${esc(saveWhere(save))}</small></span>
        ${i === 0 ? `<em>Lần chơi gần nhất</em>` : `<span class="hero-go">${line("play", 18)}</span>`}
      </button>
      <button class="btn small ghost hero-edit" data-act="askRename" data-id="${esc(id)}" aria-label="Đổi tên ${esc(name)}" title="Đổi tên">${line("pencil", 14)}</button>
      <button class="btn small ghost hero-del" data-act="askDelete" data-id="${esc(id)}" aria-label="Xóa ${esc(name)}" title="Xóa nhân vật này">${line("close", 14)}</button>
    </li>`;
  }).join("");
  return `<div class="title-card">
    <div class="title-logo" aria-hidden="true"></div>
    <h1>Long Mạch<span>Tro Tàn Rồng Lửa</span></h1>
    <p class="lede">Rồng lửa Xích Diệm, kẻ giữ mạch đất, đã bị tro đen nuốt chửng. Xuống bốn tầng hang sâu dưới núi Long Mạch, hạ bầy quái và giải thoát con rồng.</p>
    ${heroes.length ? `<h2 class="roster-title">Anh hùng của bạn <small>${heroes.length}/${max}</small></h2><ul class="roster">${rows}</ul>` : ""}
    <div class="menu-list">
      <button class="btn wide ${heroes.length ? "" : "primary"}" data-act="newGame" ${heroes.length ? "" : "autofocus"} ${full ? 'aria-disabled="true"' : ""}>${line("swords")}Anh hùng mới${full ? `<small>Đã đủ ${max} anh hùng — xóa bớt một người để tạo thêm</small>` : heroes.length ? "<small>Anh hùng cũ vẫn được giữ nguyên</small>" : ""}</button>
      <button class="btn wide ghost" data-act="help">${line("keyboard")}Điều khiển</button>
    </div>
  </div>`;
}

export function classSelect(chosen = "lactuong", name = "") {
  const cards = Object.values(CLASSES).map((c) => `
    <button class="class-card ${c.id === chosen ? "on" : ""}" data-act="pickClass" data-class="${c.id}" aria-pressed="${c.id === chosen}">
      ${portrait(c.id, 96)}
      <strong>${esc(c.name)}</strong>
      <em>${esc(c.title)}</em>
      <span>${esc(c.desc)}</span>
      <small>${esc(c.resource.name)} · ${c.skills.map((s) => esc(s.name)).join(" · ")}</small>
    </button>`).join("");
  return `<div class="title-card wide">
    <h2>Chọn Anh Hùng</h2>
    <div class="classes">${cards}</div>
    <label class="name-field">Tên anh hùng <input type="text" name="heroName" maxlength="16" value="${esc(name)}" placeholder="${esc(CLASSES[chosen].name)}" autocomplete="off"></label>
    <div class="row">
      <button class="btn ghost" data-act="back">${line("back")}Quay lại</button>
      <button class="btn primary" data-act="start">${line("swords")}Xuống núi</button>
    </div>
  </div>`;
}

export function saveWhere(save) {
  return save.floor > FLOORS.length ? floorDef(save.floor).name : save.floor > 0 ? `tầng ${save.floor}` : "ở làng";
}

export function saveSummary(save) {
  if (!save) return "";
  return `${heroLabel(save.hero)} cấp ${save.hero.level} · ${saveWhere(save)}`;
}

// "Name · Class", or just the class when the hero kept the class name.
export function heroLabel(hero) {
  const cls = CLASSES[hero.classId].name;
  return !hero.name || hero.name === cls ? cls : `${hero.name} · ${cls}`;
}

export const xpLine = (h) => `${fmtInt(h.xp)} / ${fmtInt(xpToNext(h.level))}`;
