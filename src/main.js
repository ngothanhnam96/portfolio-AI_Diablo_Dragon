// Long Mạch: Tro Tàn Rồng Lửa — browser shell. Owns the loop, input, HUD, panels and saves.
// The game itself is the simulation in src/core; this file only feeds it inputs and draws it.

import { auraById } from "./core/auras.js";
import { botInput } from "./core/autoplay.js";
import { bossDef } from "./core/bosses.js";
import { CLASS_IDS, CLASSES, MAX_LEVEL, SKILL_LEVELS, skillCost, xpToNext } from "./core/classes.js";
import { floorDef } from "./core/floors.js";
import { dist, lineClear } from "./core/grid.js";
import { MONSTERS } from "./core/monsters.js";
import { restore, serialize } from "./core/save.js";
import { addHero, heroById, renameHero, MAX_HEROES, removeHero, rosterFull, rosterOrder, sanitizeRoster, saveHero } from "./core/roster.js";
import { esc, fmtInt } from "./core/text.js";
import {
  bindRightClick, buyItem, buyPotion, canCast, createGame, descend, dropItem, enterFloor, equipItem,
  fromStash, gainXp, interactables, isDark, isShielded, nearestInteractable, potionPrice, respawn, sellItem, spendSkillPoint,
  step, toStash, unequip,
} from "./core/world.js";
import { setAmbience, setVolume, sfx, unlockAudio } from "./ui/audio.js";
import { createFx, fxFromEvents, tickFx } from "./ui/fx.js";
import { basicIcon, FAVICON, LOGO, line, mountIcons, portrait, skillIcon } from "./ui/icons.js";
import { camFor, screenDirToWorld, toWorld } from "./ui/iso.js";
import {
  classSelect, deathPanel, elderPanel, helpPanel, inventoryPanel, itemTooltip, pausePanel,
  skillsPanel, stashPanel, titleScreen, vendorPanel, victoryPanel, wellPanel, xpLine,
} from "./ui/panels.js";
import { createRenderer } from "./ui/render.js";
import { drawDoll, MONSTER_HEIGHT } from "./ui/sprites.js";
import { startTitleScene } from "./ui/titlescene.js";
import { load, loadSettings, remove, save } from "./ui/storage.js";

mountIcons();

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const DEBUG = params.has("debug");
const DEMO = params.has("demo");
const STEP = 1 / 60;

const settings = loadSettings();
const isTouch = params.has("touch") || window.matchMedia?.("(pointer: coarse)").matches;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const lowFx = () => settings.quality === "low" || (settings.quality === "auto" && isTouch);

const canvas = $("view");
const renderer = createRenderer(canvas, $("minimap"));
const fx = createFx();

let state = null;
let screen = "title";
let panel = null;
let lastPanelArg = null;
let chosenClass = "lactuong";
let chosenName = "";
let deathLost = 0;
let autosaveT = 0;
let bannerT = 0;
let demoT = 0;
const cam = { x: 0, y: 0, snap: true };
const memo = {};

// ---- input state --------------------------------------------------------------------------

const keys = new Set();
const mouse = { x: 0, y: 0, inside: false, left: false, right: false, mode: null, targetId: null, moveT: 0, shift: false };
const pending = { potion: false, town: false, interact: null, casts: [] };
const stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 };
const touchHeld = new Map(); // button → true while pressed
let hoverId = null;
let showLabels = false;
let bigMap = false;

function mouseWorld() {
  return toWorld(mouse.x, mouse.y + 20 + 14, renderer.cam);
}

// ---- screens --------------------------------------------------------------------------------

document.querySelector('link[rel="icon"]')?.setAttribute("href", `data:image/svg+xml,${encodeURIComponent(FAVICON)}`);

// The roster is read fresh from storage every time, so a second tab that made or deleted a
// hero is never overwritten by this one. Saves from before the roster (the old single "save"
// key) are adopted as the first slot; the old key is dropped only once the roster is written.
function readRoster() {
  const legacy = load("save");
  const r = sanitizeRoster(load("roster"), legacy);
  if (legacy && r.heroes.length && !load("roster") && save("roster", r)) remove("save");
  return r;
}
function writeRoster(r) {
  if (!save("roster", r)) toast("Không lưu được (trình duyệt chặn bộ nhớ)", "bad");
}

let activeId = null; // the hero in play, whose slot autosaves write to
let confirmDelete = null;
let renameId = null;

let stopScene = null;
function showScene() {
  if (stopScene) return;
  stopScene = startTitleScene($("scene"), { reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches });
}
function hideScene() {
  if (stopScene) stopScene();
  stopScene = null;
}

function showTitle() {
  showScene();
  screen = "title";
  document.body.dataset.screen = "title";
  closePanel();
  state = null;
  activeId = null;
  $("screen").innerHTML = titleScreen(rosterOrder(readRoster()), { confirmId: confirmDelete, renameId, max: MAX_HEROES });
  $("screen").querySelector(".title-logo").innerHTML = LOGO;
  setAmbience(null);
  focusFirst($("screen"));
}

function showClassSelect() {
  $("screen").innerHTML = classSelect(chosenClass, chosenName);
  focusFirst($("screen"));
}

function startGame(newState) {
  hideScene();
  state = newState;
  screen = "game";
  document.body.dataset.screen = "game";
  $("screen").innerHTML = "";
  cam.snap = true;
  Object.assign(fx, createFx());
  buildSkillbar();
  $("hud-portrait").innerHTML = portrait(state.hero.classId, 40);
  onArrive();
  persist();
  canvas.focus({ preventScroll: true });
}

function onArrive() {
  if (!state) return;
  const def = state.floor > 0 ? floorDef(state.floor) : null;
  const name = !def ? "Làng Đá Ong" : def.tier ? def.name : `Tầng ${state.floor} · ${def.name}`;
  $("floor-name").textContent = name;
  banner(name, state.floor === 0 ? "Nơi bắt đầu mọi chuyến đi" : floorDef(state.floor).intro);
  setAmbience(state.floor === 0 ? "town" : floorDef(state.floor).boss ? "boss" : "cave");
  $("town-btn").disabled = state.floor === 0;
  cam.snap = true;
}

// ---- persistence ----------------------------------------------------------------------------

function persist() {
  if (!state || DEMO) return;
  if (!activeId) return;
  const r = readRoster();
  if (!saveHero(r, activeId, serialize(state))) return; // deleted in another tab: do not bring it back
  writeRoster(r);
  autosaveT = 15;
}

// ---- panels -------------------------------------------------------------------------------

const PANELS = {
  inventory: () => inventoryPanel(state),
  skills: () => skillsPanel(state),
  vendor: () => vendorPanel(state),
  stash: () => stashPanel(state),
  well: () => wellPanel(state),
  elder: () => elderPanel(state),
  pause: () => pausePanel(settings),
  help: () => helpPanel(),
  death: () => deathPanel(state, deathLost),
  victory: () => victoryPanel(state),
};

function openPanel(name, arg = null) {
  if (name === panel && !["death", "victory"].includes(name)) { closePanel(); return; }
  panel = name;
  lastPanelArg = arg;
  renderPanel();
  $("overlay").hidden = false;
  $("overlay").dataset.kind = name;
  focusFirst($("panel"));
  sfx.click();
}

function renderPanel() {
  if (!panel) return;
  const scroll = $("panel").scrollTop;
  $("panel").innerHTML = PANELS[panel]();
  $("panel").querySelector("h2")?.setAttribute("id", "panel-title");
  const doll = $("panel").querySelector(".doll");
  if (doll) drawDoll(doll, state.hero);
  $("panel").scrollTop = scroll;
}

function closePanel() {
  if (!panel) return;
  if (panel === "death" || panel === "victory") return;
  panel = null;
  $("overlay").hidden = true;
  hideTip();
  canvas.focus({ preventScroll: true });
}

function forceClosePanel() {
  panel = null;
  $("overlay").hidden = true;
  hideTip();
}

function focusFirst(root) {
  requestAnimationFrame(() => {
    const el = root.querySelector("[autofocus]") || root.querySelector("button:not([disabled]):not(.x), input, select") || root.querySelector("button");
    el?.focus({ preventScroll: true });
  });
}

function findItem(id) {
  if (!state) return null;
  const h = state.hero;
  return h.inventory.find((i) => i.id === id)
    ?? Object.values(h.equip).find((i) => i && i.id === id)
    ?? state.stash.find((i) => i.id === id)
    ?? state.vendor.stock.find((i) => i.id === id)
    ?? null;
}

function showTip(el, x, y) {
  const item = findItem(el.dataset.tip);
  if (!item) return hideTip();
  const inStock = state.vendor.stock.includes(item);
  const selling = panel === "vendor" && state.hero.inventory.includes(item);
  let html = itemTooltip(item, state.hero, { price: inStock ? item.price : null, sell: selling });
  const slot = item.slot === "ring" ? "ring1" : item.slot;
  const worn = state.hero.equip[slot];
  if (worn && worn !== item && !Object.values(state.hero.equip).includes(item)) {
    html += `<div class="tip-compare"><small>Đang mặc</small>${itemTooltip(worn, state.hero)}</div>`;
  }
  const tip = $("tooltip");
  tip.innerHTML = html;
  tip.hidden = false;
  const r = tip.getBoundingClientRect();
  const px = Math.min(window.innerWidth - r.width - 8, Math.max(8, x + 16));
  const py = Math.min(window.innerHeight - r.height - 8, Math.max(8, y - 10));
  tip.style.left = `${px}px`;
  tip.style.top = `${py}px`;
}

function hideTip() { $("tooltip").hidden = true; }

// ---- actions ------------------------------------------------------------------------------

function act(name, el, ev) {
  const id = el?.dataset.id;
  const slot = el?.dataset.slot !== undefined ? Number(el.dataset.slot) : null;
  switch (name) {
    case "close": closePanel(); break;
    case "inventory": case "skills":
      if (screen === "game") openPanel(name);
      break;
    case "help": openPanel("help"); break;
    case "pause": openPanel("pause"); break;
    case "resume": closePanel(); break;
    case "save": persist(); toast("Đã lưu", "good"); break;
    case "quit": persist(); forceClosePanel(); showTitle(); break;
    case "town": if (state?.floor > 0) pending.town = true; break;
    case "equip":
      if (ev?.shiftKey) { dropItem(state, id); toast("Đã vứt xuống đất"); }
      else {
        const r = equipItem(state, id);
        if (!r.ok) toast(r.why === "level" ? "Chưa đủ cấp" : r.why === "class" ? "Lớp nhân vật không dùng được" : "Không mặc được", "bad");
        else sfx.item();
      }
      refreshAfter();
      break;
    case "unequip": if (state.hero.equip[el.dataset.slot]) { unequip(state, el.dataset.slot); refreshAfter(); } break;
    case "rankUp": if (spendSkillPoint(state, slot)) { sfx.level(); refreshAfter(); buildSkillbar(); } break;
    case "bindRmb": bindRightClick(state, slot); refreshAfter(); buildSkillbar(); break;
    case "buy": {
      const r = buyItem(state, id);
      if (!r.ok) toast(r.why === "gold" ? "Không đủ vàng" : r.why === "full" ? "Túi đầy" : "Không mua được", "bad");
      else sfx.coin();
      refreshAfter();
      break;
    }
    case "sell": if (sellItem(state, id)) sfx.coin(); refreshAfter(); break;
    case "sellCommon": {
      const commons = state.hero.inventory.filter((i) => i.rarity === "thuong").map((i) => i.id);
      let total = 0;
      for (const cid of commons) total += sellItem(state, cid);
      if (total) { sfx.coin(); toast(`Bán ${commons.length} món, được ${fmtInt(total)} vàng`, "good"); }
      refreshAfter();
      break;
    }
    case "buyPotion": if (buyPotion(state)) sfx.potion(); else toast("Không đủ vàng hoặc đầy thuốc", "bad"); refreshAfter(); break;
    case "store": if (!toStash(state, id)) toast("Rương đầy", "bad"); refreshAfter(); break;
    case "take": if (!fromStash(state, id)) toast("Túi đầy", "bad"); refreshAfter(); break;
    case "descend": forceClosePanel(); descend(state, Number(el.dataset.floor)); sfx.door(); break;
    case "respawn": deathLost = 0; forceClosePanel(); respawn(state); onArrive(); persist(); break;
    case "closeVictory": forceClosePanel(); break;
    case "pickupCommon": state.options.pickupCommon = el.checked; persist(); break;
    case "cast": queueCast(slot, true); break;
    // Title screens.
    case "play": {
      const r = readRoster();
      const slot = heroById(r, el.dataset.id);
      const s = slot && restore(slot.save);
      confirmDelete = null;
      if (s) { activeId = slot.id; startGame(s); } else { toast("Không tìm thấy anh hùng này", "bad"); showTitle(); }
      break;
    }
    case "askDelete": confirmDelete = el.dataset.id; renameId = null; showTitle(); break;
    case "askRename": renameId = el.dataset.id; confirmDelete = null; showTitle(); break;
    case "cancelRename": renameId = null; showTitle(); break;
    case "saveName": {
      const r = readRoster();
      const input = $("screen").querySelector("[name=renameHero]");
      const name = renameHero(r, el.dataset.id, input?.value ?? "");
      if (name !== null) { writeRoster(r); toast(`Đã đổi tên thành ${name}`, "good"); }
      renameId = null;
      showTitle();
      break;
    }
    case "keepHero": confirmDelete = null; renameId = null; showTitle(); break;
    case "deleteHero": {
      const r = readRoster();
      if (removeHero(r, el.dataset.id)) { writeRoster(r); toast("Đã xóa anh hùng", "good"); }
      confirmDelete = null;
      showTitle();
      break;
    }
    case "newGame":
      if (rosterFull(readRoster())) toast(`Đã đủ ${MAX_HEROES} anh hùng — xóa bớt một người để tạo thêm`, "bad");
      else showClassSelect();
      break;
    case "pickClass": chosenClass = el.dataset.class; chosenName = $("screen").querySelector("[name=heroName]")?.value ?? ""; showClassSelect(); break;
    case "back": showTitle(); break;
    case "start": {
      chosenName = $("screen").querySelector("[name=heroName]")?.value ?? "";
      const seed = Number(params.get("seed")) || Math.floor(Math.random() * 1e9);
      const fresh = createGame({ seed, classId: chosenClass, name: chosenName.trim() });
      const r = readRoster();
      const added = addHero(r, serialize(fresh)); // a slot of their own: nobody is replaced
      if (!added.ok) { toast(`Đã đủ ${MAX_HEROES} anh hùng — xóa bớt một người để tạo thêm`, "bad"); showTitle(); break; }
      writeRoster(r);
      activeId = added.id;
      startGame(fresh);
      setTimeout(() => toast("Nói chuyện với Già Làng, rồi xuống Giếng Long Mạch"), 1800);
      break;
    }
    default: break;
  }
}

function refreshAfter() {
  renderPanel();
  persist();
}

document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-act]");
  if (!el || el.disabled) return;
  unlockAudio();
  if (el.tagName === "INPUT") return; // checkboxes use "change"
  act(el.dataset.act, el, ev);
});
document.addEventListener("change", (ev) => {
  const el = ev.target;
  if (el.dataset?.act === "pickupCommon") act("pickupCommon", el, ev);
  if (el.form?.dataset.form === "settings") readSettings(el.form);
});
document.addEventListener("input", (ev) => {
  if (ev.target.form?.dataset.form === "settings") readSettings(ev.target.form);
});

function readSettings(form) {
  const f = new FormData(form);
  settings.volume = Number(f.get("volume")) / 100;
  settings.quality = f.get("quality");
  settings.shake = f.get("shake") === "on";
  settings.numbers = f.get("numbers") === "on";
  setVolume(settings.volume);
  save("settings", settings);
  resize();
}

$("panel").addEventListener("pointerover", (ev) => {
  const el = ev.target.closest("[data-tip]");
  if (el) showTip(el, ev.clientX, ev.clientY); else hideTip();
});
$("panel").addEventListener("pointerleave", hideTip);
$("panel").addEventListener("focusin", (ev) => {
  const el = ev.target.closest("[data-tip]");
  if (el) { const r = el.getBoundingClientRect(); showTip(el, r.right, r.top); } else hideTip();
});
$("overlay").addEventListener("pointerdown", (ev) => { if (ev.target === $("overlay")) closePanel(); });

// ---- HUD ------------------------------------------------------------------------------------

function buildSkillbar() {
  const h = state.hero;
  const cls = CLASSES[h.classId];
  const slots = [`<div class="sk basic" title="${esc(cls.basic.name)} (chuột trái)">${basicIcon(h.classId, 40)}<kbd>${line("mouse", 10)}</kbd></div>`];
  cls.skills.forEach((sk, k) => {
    slots.push(`<button class="sk" data-act="cast" data-slot="${k}" id="sk-${k}" title="${esc(sk.name)} — ${esc(sk.desc)}" aria-label="${esc(sk.name)}">
      ${skillIcon(sk.id, 40)}<i class="cd"></i><kbd>${k + 1}${h.rmb === k ? line("mouse", 10) : ""}</kbd><small class="cost"></small></button>`);
  });
  slots.push(`<div class="sk potion" title="Bình Thuốc Nam (Q)"><span>${line("potion", 22)}</span><kbd>Q</kbd><b id="potion-count"></b><i class="cd" id="potion-cd"></i></div>`);
  $("skillbar").innerHTML = slots.join("");
  document.querySelectorAll(".tbtn[data-touch]").forEach((b) => {
    const k = Number(b.dataset.touch);
    if (Number.isInteger(k) && cls.skills[k]) b.innerHTML = `${skillIcon(cls.skills[k].id, 34)}<i class="cd"></i>`;
  });
}

function updateHud() {
  const h = state.hero;
  const s = h.stats;
  const cls = CLASSES[h.classId];
  $("hud-name").textContent = h.name;
  $("hud-level").textContent = `${cls.name} · cấp ${h.level}`;
  $("hud-points").hidden = h.skillPoints <= 0;
  $("hp-fill").style.width = `${(h.hp / s.maxHp) * 100}%`;
  $("shield-fill").style.width = `${Math.min(100, (h.shield / s.maxHp) * 100)}%`;
  $("hp-text").textContent = `${fmtInt(Math.max(0, h.hp))} / ${fmtInt(s.maxHp)}`;
  $("res-fill").style.width = `${(h.res / s.maxRes) * 100}%`;
  $("res-fill").style.background = cls.resource.color;
  $("res-text").textContent = `${cls.resource.name} ${Math.floor(h.res)}`;
  const need = xpToNextSafe(h);
  $("xp-fill").style.width = `${need ? (h.xp / need) * 100 : 100}%`;
  $("xp-text").textContent = xpLine(h);
  $("buffs").innerHTML = h.auras.map((a) => `<span class="buff">${esc(auraById(a.id).name)}</span>`).join("")
    + h.buffs.map((b) => `<span class="buff">${esc(buffName(b.id))} ${Math.ceil(b.t)}s</span>`).join("");
  cls.skills.forEach((sk, k) => {
    const el = $(`sk-${k}`);
    if (!el) return;
    const why = canCast(state, k);
    const total = sk.cd * (1 - s.cdr);
    el.classList.toggle("on", !!sk.aura && h.auras.some((a) => a.id === sk.aura));
    el.classList.toggle("locked", why === "locked");
    el.classList.toggle("nores", why === "resource");
    el.querySelector(".cd").style.setProperty("--cd", total > 0 ? h.cds[k] / total : 0);
    el.querySelector(".cost").textContent = h.level < SKILL_LEVELS[k] ? `cấp ${SKILL_LEVELS[k]}` : h.ranks[k] < 1 ? "chưa học" : sk.cost ? skillCost(sk, h.ranks[k]) : "";
    const t = document.querySelector(`.tbtn[data-touch="${k}"]`);
    if (t) {
      t.classList.toggle("locked", why === "locked");
      t.classList.toggle("nores", why === "resource");
      t.querySelector(".cd")?.style.setProperty("--cd", total > 0 ? h.cds[k] / total : 0);
    }
  });
  $("potion-count").textContent = h.potions;
  $("touch-potions").textContent = h.potions;
  $("potion-cd").style.setProperty("--cd", h.potionCd / 1.2);
  const boss = state.monsters.find((m) => m.boss && !m.dead && m.boss.awake);
  $("boss-bar").hidden = !boss;
  if (boss) {
    $("boss-name").textContent = `${MONSTERS[boss.type].name} — ${MONSTERS[boss.type].title}`;
    $("boss-phase").textContent = isShielded(state, boss) ? "Bất khả xâm phạm — hạ những trái tim" : boss.boss.invuln > 0 ? "Bất khả xâm phạm" : bossDef(boss.type).phases[boss.boss.phase - 1];
    $("boss-fill").style.width = `${(boss.hp / boss.stats.maxHp) * 100}%`;
  }
  $("vignette").style.opacity = Math.max(fx.hurt * 0.8, h.hp < s.maxHp * 0.3 ? 0.45 + 0.15 * Math.sin(performance.now() / 200) : 0);
  // Interaction prompt.
  const near = h.dead ? null : nearestInteractable(state, 1.9);
  const prompt = $("prompt");
  if (near && near.kind !== "drop") {
    prompt.hidden = false;
    prompt.innerHTML = `${isTouch ? line("hand", 14) : "E"} · ${esc(promptText(near))}`;
  } else prompt.hidden = true;
}

function xpToNextSafe(h) {
  return h.level >= MAX_LEVEL ? 0 : xpToNext(h.level);
}

function promptText(x) {
  if (x.kind === "npc") return x.name;
  if (x.kind === "chest") return "Mở rương cổ";
  if (x.kind === "stairs") return "Xuống tầng sâu hơn";
  if (x.kind === "portal") return "Cổng về làng";
  return "";
}

function buffName(id) {
  return { trongtran: "Trống Trận", phongvan: "Phong Vân" }[id] ?? id;
}

let toastSeq = 0;
function toast(text, kind = "") {
  const el = document.createElement("div");
  el.className = `toast ${kind}`;
  el.textContent = text;
  el.dataset.seq = String(++toastSeq);
  $("toasts").append(el);
  while ($("toasts").children.length > 5) $("toasts").firstChild.remove();
  setTimeout(() => el.classList.add("out"), 2600);
  setTimeout(() => el.remove(), 3200);
}

function banner(title, sub = "") {
  $("banner").innerHTML = `<b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}`;
  $("banner").classList.add("on");
  bannerT = 3;
}

// ---- events from the simulation -----------------------------------------------------------

function handleEvents(events) {
  if (!events.length) return;
  fxFromEvents(fx, events, settings, lowFx());
  for (const e of events) {
    switch (e.k) {
      case "swing": sfx.swing(); if (e.hits) sfx.hit(); break;
      case "shoot": if (e.look === "spirit") sfx.spirit(); else sfx.shoot(); break;
      case "cast":
        if (e.skill === "trongtran") sfx.drum();
        else if (e.skill === "hoaphu") sfx.fire();
        else if (e.skill === "samset" || e.skill === "loitran") sfx.zap();
        else if (e.skill === "diachan" || e.skill === "laominh") sfx.slam();
        else if (e.skill === "vongtrong" || e.skill === "kimchung" || e.skill === "vanphat") sfx.drum();
        else if (e.skill === "phicuoc") sfx.slam();
        else if (e.skill === "thietcon") sfx.swing();
        else sfx.shoot();
        break;
      case "dmg": if (!e.foe) sfx.hurt(); else if (e.crit) sfx.crit(); else if (!e.dot) sfx.hit(); break;
      case "explode": if (["meteor", "nova", "fire", "slam"].includes(e.look)) sfx.boom(); else if (e.look === "lightning") sfx.zap(); break;
      case "foeShoot": sfx.fire(); break;
      case "pickup":
        if (e.kind === "gold") sfx.coin();
        else if (e.kind === "potion") sfx.potion();
        else if (e.rarity === "quy" || e.rarity === "than" || e.rarity === "bo" || e.rarity === "doc") { sfx.rare(); toast(`Nhặt được: ${e.name}`, e.rarity); }
        else sfx.item();
        break;
      case "drop": if (e.rarity === "than") toast("Một món Thần Khí rơi ra", "than"); else if (e.rarity === "bo") toast("Một món Bộ rơi ra", "bo"); else if (e.rarity === "doc") toast("Một món Độc Nhất rơi ra", "doc"); break;
      case "potion": sfx.potion(); break;
      case "nope": sfx.nope(); if (e.why === "resource") toast(`Không đủ ${CLASSES[state.hero.classId].resource.name}`, "bad"); break;
      case "full": toast("Túi đầy — về làng bán bớt", "bad"); break;
      case "level":
        sfx.level();
        banner(`Lên cấp ${e.level}`, "Nhấn K để dùng điểm kỹ năng");
        if (SKILL_LEVELS.includes(e.level)) toast(`Mở kỹ năng mới: ${CLASSES[state.hero.classId].skills[SKILL_LEVELS.indexOf(e.level)].name}`, "good");
        break;
      case "floor": onArrive(); persist(); break;
      case "town": if (screen === "game") { onArrive(); persist(); } break;
      case "open": openPanel(e.panel); break;
      case "chest": sfx.door(); break;
      case "bossWake": sfx.roar(); banner(`${e.name}`, e.title); break;
      case "phase": sfx.roar(); banner(e.name, e.text); break;
      case "bossCast": if (isDark(state)) sfx.drum(); else if (e.pattern === "breath") sfx.fire(); break;
      case "shield": if (!e.bell) toast("Thần Chung bảo hộ", "good"); break;
      case "aura": sfx.click(); break;
      case "lastStand": toast("Lạc Hồng giữ lại mạng ngươi!", "bo"); break;
      case "immune": break;
      case "death":
        sfx.death();
        deathLost = Math.floor(state.hero.gold * 0.1);
        setTimeout(() => { if (state?.phase === "dead" && !DEMO) openPanel("death"); }, 1400);
        break;
      case "victory": sfx.victory(); if (!DEMO) openPanel("victory"); persist(); break;
      default: break;
    }
  }
}

// ---- input → simulation ---------------------------------------------------------------------

function nearestMonsterTo(pt, within) {
  let best = null;
  let bestD = within;
  for (const m of state.monsters) {
    if (m.dead) continue;
    const d = dist(pt, m);
    if (d < bestD && lineClear(state.map, state.hero.x, state.hero.y, m.x, m.y)) { best = m; bestD = d; }
  }
  return best;
}

function autoAim() {
  const h = state.hero;
  const m = nearestMonsterTo(h, 9);
  if (m) return { x: m.x, y: m.y, m };
  return { x: h.x + Math.cos(h.facing) * 3, y: h.y + Math.sin(h.facing) * 3, m: null };
}

function queueCast(slot, fresh) {
  if (!state) return;
  const aim = isTouch && !mouse.inside ? autoAim() : mouseWorld();
  pending.casts.push({ slot, x: aim.x, y: aim.y, fresh });
}

function pickAt(sx, sy) {
  // Monsters first (by their body on screen), then things to use.
  let best = null;
  let bestD = Infinity;
  for (const m of state.monsters) {
    if (m.dead) continue;
    const vis = m.boss || state.visible[Math.floor(m.y) * state.map.w + Math.floor(m.x)];
    if (!vis) continue;
    const s = renderer.screenOf(m.x, m.y);
    const hgt = MONSTER_HEIGHT[m.type] ?? 50;
    const cy = s.y - hgt * 0.45;
    const rad = Math.max(22, hgt * 0.5);
    const d = Math.hypot(sx - s.x, (sy - cy) * (m.boss ? 0.7 : 1));
    if (d < rad && d < bestD) { best = { kind: "monster", id: m.id }; bestD = d; }
  }
  if (best) return best;
  for (const x of interactables(state)) {
    const s = renderer.screenOf(x.x, x.y);
    const lift = x.kind === "npc" ? 30 : x.kind === "drop" ? 6 : 10;
    const rad = x.kind === "npc" ? 34 : x.kind === "drop" ? 16 : 26;
    const d = Math.hypot(sx - s.x, sy - (s.y - lift));
    if (d < rad && d < bestD) { best = { kind: "use", id: x.id }; bestD = d; }
  }
  return best;
}

function buildInput() {
  const h = state.hero;
  const inp = {};
  if (DEMO) {
    if (state.floor === 0) {
      demoT -= STEP;
      if (demoT <= 0) { descend(state, Math.max(1, state.maxFloor)); demoT = 2; }
      return {};
    }
    return botInput(state, memo);
  }
  let dx = 0;
  let dy = 0;
  if (keys.has("KeyW") || keys.has("ArrowUp")) dy -= 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) dy += 1;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) dx -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) dx += 1;
  if (stick.id !== null && (Math.abs(stick.x) > 0.15 || Math.abs(stick.y) > 0.15)) { dx = stick.x; dy = stick.y; }
  if (dx || dy) inp.move = screenDirToWorld(dx, dy);

  if (pending.potion) { inp.potion = true; pending.potion = false; }
  if (pending.town) { inp.town = true; pending.town = false; }
  if (pending.interact) { inp.interact = pending.interact; pending.interact = null; }

  if (mouse.left && !inp.move) {
    const w = mouseWorld();
    if (mouse.mode === "attack") {
      const m = state.monsters.find((x) => x.id === mouse.targetId && !x.dead);
      if (m) { if (h.order?.id !== m.id) inp.attack = m.id; }
      else {
        const p = pickAt(mouse.x, mouse.y);
        if (p?.kind === "monster") { mouse.targetId = p.id; inp.attack = p.id; }
      }
    } else if (mouse.mode === "inplace") {
      inp.attackAt = w;
    } else if (mouse.mode === "move") {
      mouse.moveT -= STEP;
      if (mouse.moveT <= 0) { inp.moveTo = w; mouse.moveT = 0.14; }
    }
  }
  if (mouse.right) {
    if (canCast(state, h.rmb) === "ok") { const w = mouseWorld(); inp.cast = { slot: h.rmb, x: w.x, y: w.y }; }
  }
  for (const code of ["Digit1", "Digit2", "Digit3", "Digit4"]) {
    const k = Number(code.slice(5)) - 1;
    if (keys.has(code) && canCast(state, k) === "ok") { const w = mouseWorld(); inp.cast = { slot: k, x: w.x, y: w.y }; }
  }
  // Touch: held attack button auto-targets; skill buttons queue casts.
  if (touchHeld.get("attack")) {
    const aim = autoAim();
    if (aim.m) { if (h.order?.id !== aim.m.id) inp.attack = aim.m.id; }
    else inp.attackAt = aim;
  }
  while (pending.casts.length) {
    const c = pending.casts.shift();
    if (c.fresh || canCast(state, c.slot) === "ok") { inp.cast = c; break; }
  }
  return inp;
}

canvas.addEventListener("contextmenu", (e) => e.preventDefault());
canvas.addEventListener("pointermove", (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  mouse.inside = e.pointerType === "mouse";
});
canvas.addEventListener("pointerleave", () => { mouse.inside = false; });
canvas.addEventListener("pointerdown", (e) => {
  unlockAudio();
  if (screen !== "game" || !state || panel) return;
  canvas.setPointerCapture?.(e.pointerId);
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  mouse.inside = e.pointerType === "mouse";
  if (e.button === 2) {
    mouse.right = true;
    queueCast(state.hero.rmb, true);
    return;
  }
  if (e.button !== 0) return;
  mouse.left = true;
  mouse.shift = e.shiftKey;
  const p = pickAt(e.clientX, e.clientY);
  if (e.shiftKey) { mouse.mode = "inplace"; return; }
  if (p?.kind === "monster") { mouse.mode = "attack"; mouse.targetId = p.id; }
  else if (p?.kind === "use") { mouse.mode = null; pending.interact = p.id; }
  else { mouse.mode = "move"; mouse.moveT = 0; }
});
window.addEventListener("pointerup", (e) => {
  if (e.button === 2) mouse.right = false;
  if (e.button === 0) { mouse.left = false; mouse.mode = null; }
});

window.addEventListener("keydown", (e) => {
  if (e.target.matches?.("input[type=text]")) { if (e.key === "Enter" && screen === "title") {
      if (e.target.name === "renameHero") act("saveName", e.target.closest("li").querySelector("[data-act=saveName]"));
      else act("start");
    }
    if (e.key === "Escape" && renameId) act("cancelRename");
    return; }
  if (e.key === "Escape") {
    e.preventDefault();
    if (panel) closePanel();
    else if (screen === "game") openPanel("pause");
    return;
  }
  if (screen !== "game" || !state) return;
  if (e.key === "Alt") { showLabels = true; e.preventDefault(); }
  if (panel) {
    if (e.code === "KeyI" && panel === "inventory") closePanel();
    if (e.code === "KeyK" && panel === "skills") closePanel();
    return;
  }
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
  if (e.repeat) { keys.add(e.code); return; }
  keys.add(e.code);
  unlockAudio();
  switch (e.code) {
    case "KeyQ": pending.potion = true; break;
    case "KeyT": if (state.floor > 0) pending.town = true; break;
    case "KeyE": pending.interact = "near"; break;
    case "KeyI": openPanel("inventory"); break;
    case "KeyK": openPanel("skills"); break;
    case "KeyP": openPanel("pause"); break;
    case "KeyM": bigMap = !bigMap; document.body.classList.toggle("bigmap", bigMap); break;
    case "Digit1": case "Digit2": case "Digit3": case "Digit4": queueCast(Number(e.code.slice(5)) - 1, true); break;
    default: break;
  }
});
window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
  if (e.key === "Alt") showLabels = false;
});
window.addEventListener("blur", () => { keys.clear(); mouse.left = false; mouse.right = false; showLabels = false; });

// Touch controls.
const stickEl = $("stick");
stickEl.addEventListener("pointerdown", (e) => {
  unlockAudio();
  stick.id = e.pointerId;
  const r = stickEl.getBoundingClientRect();
  stick.ox = r.left + r.width / 2;
  stick.oy = r.top + r.height / 2;
  stickEl.setPointerCapture(e.pointerId);
  moveStick(e);
});
stickEl.addEventListener("pointermove", (e) => { if (e.pointerId === stick.id) moveStick(e); });
const endStick = (e) => { if (e.pointerId === stick.id) { stick.id = null; stick.x = 0; stick.y = 0; $("stick-knob").style.transform = ""; } };
stickEl.addEventListener("pointerup", endStick);
stickEl.addEventListener("pointercancel", endStick);
function moveStick(e) {
  const max = 48;
  let dx = e.clientX - stick.ox;
  let dy = e.clientY - stick.oy;
  const len = Math.hypot(dx, dy);
  if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
  stick.x = dx / max;
  stick.y = dy / max;
  $("stick-knob").style.transform = `translate(${dx}px, ${dy}px)`;
}
document.querySelectorAll(".tbtn").forEach((b) => {
  b.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    unlockAudio();
    if (!state || panel) return;
    const what = b.dataset.touch;
    b.classList.add("down");
    if (what === "attack") touchHeld.set("attack", true);
    else if (what === "potion") pending.potion = true;
    else if (what === "use") pending.interact = "near";
    else queueCast(Number(what), true);
  });
  const up = () => { b.classList.remove("down"); if (b.dataset.touch === "attack") touchHeld.set("attack", false); };
  b.addEventListener("pointerup", up);
  b.addEventListener("pointercancel", up);
  b.addEventListener("pointerleave", up);
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && screen === "game" && state && !panel && !DEMO) openPanel("pause");
  if (document.hidden) persist();
});
window.addEventListener("pagehide", persist);

// ---- loop ---------------------------------------------------------------------------------

function resize() {
  renderer.resize(lowFx());
  $("touch").hidden = !isTouch;
  document.body.classList.toggle("is-touch", !!isTouch);
}
window.addEventListener("resize", resize);

let lastT = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - lastT) / 1000);
  lastT = now;
  if (screen === "game" && state) {
    if (!panel) {
      acc += dt;
      let n = 0;
      while (acc >= STEP && n < 6) {
        step(state, STEP, buildInput());
        acc -= STEP;
        n++;
      }
      if (n === 6) acc = 0;
      if (DEMO && state.phase === "dead") {
        demoT -= dt;
        if (demoT <= -2) { respawn(state); demoT = 1; onArrive(); }
      }
      if (DEMO) autoKit();
    }
    handleEvents(state.events.splice(0));
    tickFx(fx, dt);
    const target = camFor(state.hero.x, state.hero.y);
    if (cam.snap) { cam.x = target.x; cam.y = target.y; cam.snap = false; }
    const k = 1 - Math.exp(-dt * 9);
    cam.x += (target.x - cam.x) * k;
    cam.y += (target.y - cam.y) * k;
    const p = !panel && mouse.inside ? pickAt(mouse.x, mouse.y) : null;
    hoverId = p?.id ?? null;
    canvas.style.cursor = p?.kind === "monster" ? "crosshair" : p ? "pointer" : "default";
    renderer.draw(state, fx, { t: now / 1000, low: lowFx(), hoverId, cam, showLabels, bigMap, still: reducedMotion.matches });
    updateHud();
    bannerT -= dt;
    if (bannerT <= 0) $("banner").classList.remove("on");
    autosaveT -= dt;
    if (autosaveT <= 0 && state.phase === "play") persist();
  }
  requestAnimationFrame(frame);
}

// Demo mode: the bot equips anything better and spends its points.
function autoKit() {
  const h = state.hero;
  const order = [1, 2, 3, 0];
  while (h.skillPoints > 0 && order.some((s) => spendSkillPoint(state, s))) { /* spend */ }
  const rank = { thuong: 0, tinh: 1, quy: 2, than: 3, bo: 3.5, doc: 3.4 };
  for (const it of h.inventory.slice()) {
    const cur = h.equip[it.slot === "ring" ? "ring1" : it.slot];
    if (!cur || rank[it.rarity] * 10 + it.ilvl > rank[cur.rarity] * 10 + cur.ilvl) equipItem(state, it.id);
  }
}

// ---- boot -----------------------------------------------------------------------------------

setVolume(settings.volume);
resize();
if (DEMO) {
  const cls = CLASSES[params.get("class")] ? params.get("class") : CLASS_IDS[Math.floor(Math.random() * CLASS_IDS.length)];
  startGame(createGame({ seed: Number(params.get("seed")) || 7, classId: cls, name: "Trình Diễn" }));
  banner("Chế độ trình diễn", "Máy tự chơi — tải lại trang không có ?demo để tự chơi");
} else if (params.get("play")) {
  const cls = CLASSES[params.get("play")] ? params.get("play") : "lactuong";
  startGame(createGame({ seed: Number(params.get("seed")) || 1, classId: cls }));
} else {
  showTitle();
}
requestAnimationFrame(frame);

if (DEBUG) {
  window.__lm = {
    get state() { return state; },
    floor: (n) => { enterFloor(state, n); },
    level: (n) => { while (state.hero.level < n) gainXp(state, xpToNext(state.hero.level) - state.hero.xp); },
    pick: (x, y) => pickAt(x, y),
    screenOf: (x, y) => renderer.screenOf(x, y),
    get mouse() { return { ...mouse }; },
    god: () => { state.hero.stats.maxHp = 1e6; state.hero.hp = 1e6; },
    killAll: () => { for (const m of state.monsters) if (!m.dead && !m.boss) { m.hp = 1; } },
    gold: (n) => { state.hero.gold += n; },
    // Stand just outside a boss's waking range (floor 4 is the dragon; lairs come after).
    toBoss: (n = 4) => {
      if (state.floor !== n) { state.bossDefeated ||= n > 4; enterFloor(state, n); }
      const b = state.monsters.find((m) => m.boss);
      state.hero.x = b.x - 7;
      state.hero.y = b.y;
      cam.snap = true;
    },
    potionPrice: () => potionPrice(state),
    panel: (name) => openPanel(name),
  };
}
