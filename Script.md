# 🎬 Long Mạch: Tro Tàn Rồng Lửa — Presentation Script

A script for showing the action RPG to a customer, in a live demo or a screen-recorded video.
It runs about **3 minutes**. Shorter versions for a quick pitch or a social post are at the end.

> **Live link:** https://ngothanhnam96.github.io/portfolio-AI_Diablo_Dragon/
> (check the link before you present)

---

## Before you start

- [ ] Open the live link in a fresh browser window, full screen, sound **on**.
- [ ] Clear saved progress (DevTools → Application → Local Storage, keys starting `longmach:`)
      so the title screen shows only "Anh hùng mới". Otherwise the saved heroes are listed
      there, up to six, and a new hero never replaces one.
- [ ] Have a phone ready with the same link to show the joystick and skill buttons.
- [ ] For the boss scene, open a second tab with
      `?debug&play=lactuong&seed=3`. In the console, run `__lm.level(10)` then `__lm.toBoss()`.
      This puts the hero just outside the arena; take two steps and the dragon wakes up.
- [ ] Optional: open `?demo` in another window. The game plays itself, which is handy as a
      backdrop while you talk.

---

## Main script (≈ 3 min)

### Scene 1: The hook (0:00 – 0:20)

**On screen:** the title screen with the glowing dragon mark.

**Say (EN):**
> "A fire dragon that once protected the land has been swallowed by black ash, and the
> mountain burns every night. This is *Long Mạch*, a full action RPG that runs in the
> browser: three heroes, four dungeon floors and a dragon boss with three phases."

**Say (VI):**
> "Rồng lửa Xích Diệm, kẻ giữ mạch đất, đã bị tro đen nuốt chửng, và núi Long Mạch phun lửa
> mỗi đêm. Đây là *Long Mạch*, một game nhập vai hành động chơi ngay trên trình duyệt: ba
> anh hùng, bốn tầng hang và một con rồng ba giai đoạn."

---

### Scene 2: Choose a hero (0:20 – 0:40)

**On screen:** click **Hành trình mới**. Hover each class card.

**Say:**
> "Three original heroes from Vietnamese legend. The Lạc Tướng fights up close and builds
> fury by hitting. The drum mage calls fire and lightning. The crossbow keeper shoots, sets
> traps and backflips away. Each has four skills that unlock as they level."

**Action:** pick **Lạc Tướng**, type a name, press **Xuống núi**.

---

### Scene 3: The village (0:40 – 1:00)

**On screen:** Làng Đá Ong with lanterns, the campfire and the well glowing blue.

**Say:**
> "The village is the hub. The smithy sells potions and gear and buys your loot, the family
> chest keeps your best items, and the dragon-vein well takes you down to any floor you've
> reached. Every person, tree and lantern is drawn in code; there isn't a single image file."

**Action:** click the well → **Tầng 1**.

---

### Scene 4: The dungeon (1:00 – 1:50)

**On screen:** floor 1. The fog of war lifts as you walk.

> "Every floor is generated from a seed: new rooms and corridors, monsters and chests each
> run. The tests check that every room and the stairs can always be reached."

**Action:** hold the mouse on a pack of clay soldiers. Press **1** for Trảm Phong when Chí Khí
is full.

> "Click to move, hold to attack, 1 to 4 for skills. Monsters have their own behaviour: bats
> swarm around you, fire serpents keep their distance, and elites with a gold ring have
> extra powers."

**Action:** pick up a blue or gold item, press **I**, hover it to show the comparison tooltip.

> "Loot comes in four rarities with random properties, and the orange legendary items carry
> a special power."

---

### Scene 5: The dragon (1:50 – 2:35)

**On screen:** switch to the boss tab. Walk into the arena. The banner reads **Xích Diệm**.

> "At the bottom waits Xích Diệm. It fights in three phases. Every attack is drawn on the
> ground first, so a good player can dodge everything."

**Action:** fight. Step out of a red circle on purpose. When the dragon spreads fire wings
(phase 2), point at the meteor circles.

> "At two thirds health it grows wings of fire and calls down meteors. At one third it goes
> into a rage."

---

### Scene 6: Phone and close (2:35 – 3:00)

**On screen:** the phone. Joystick on the left, skill buttons on the right.

> "The same game on a phone: a joystick, an attack button that aims for you, and four skill
> buttons. Progress saves by itself."

**Closing line:**
> "Long Mạch shows what a complete game can look like in the browser: no install, no
> downloads, and 62 automated tests behind it. The same engine can carry your own world,
> your characters or your brand. Let's talk about what you want to build."

---

## Selling points to have ready

| They ask | You answer |
|----------|-----------|
| "Is this a real game or a mock-up?" | A full vertical slice: three classes, 12 skills, four floors, six monster types, elites, a three-phase boss, loot, a shop, a stash and saving. |
| "Does it need an install or an app store?" | No. It opens from a link in any modern browser, on desktop or phone. |
| "How heavy is it?" | No dependencies, no build step, no image files. Art is drawn in code and the sound is synthesised. |
| "Can it use our world or brand?" | Yes. Heroes, monsters, floors and items are data files; the art is code that can be restyled. |
| "How do you know it works?" | 62 automated tests: every floor is reachable, the same seed replays the same game, a bot clears floor 1 with each hero, and a geared hero beats the dragon. |
| "Is it fair?" | Every boss attack is telegraphed on the ground before it lands, and stepping out avoids it. |
| "Does it work on phones?" | Yes: a virtual joystick, skill buttons, a lighter render mode and a layout for small screens. |
| "Can it run on a booth screen?" | Yes. `?demo` lets the game play itself. |

---

## Short versions

### 30-second pitch

> "Long Mạch is an action RPG that runs in the browser. Pick one of three heroes from
> Vietnamese legend, fight through four generated dungeon floors, collect loot with random
> properties, and free a fallen fire dragon in a three-phase boss fight. There's nothing to
> install, it works on phones, and it's backed by 62 automated tests. We can build the same
> kind of game around your own world."

### Social post / message to a client

> 🐉 **Long Mạch: Tro Tàn Rồng Lửa**, an action RPG you play in the browser.
>
> The fire dragon Xích Diệm has fallen to black ash. Pick a hero, go down four dungeon floors
> under the mountain, and set the dragon free.
>
> ⚔ 3 heroes, 12 skills, levels and skill points
> 🗺️ New dungeon floors every run, with fog of war and a minimap
> 💎 Loot in four rarities, with legendary powers
> 🔥 A three-phase dragon boss with attacks you can dodge
> 📱 Works on desktop and phone, nothing to install
>
> Play it here: https://ngothanhnam96.github.io/portfolio-AI_Diablo_Dragon/
> Want a game like this for your brand or your world? Message me.

### Bài đăng tiếng Việt

> 🐉 **Long Mạch: Tro Tàn Rồng Lửa**: game nhập vai hành động chơi ngay trên trình duyệt.
>
> Rồng lửa Xích Diệm đã bị tro đen nuốt chửng. Chọn một trong ba anh hùng — Lạc Tướng, Pháp Sư
> Trống Đồng hay Xạ Thủ Nỏ Thần — xuống bốn tầng hang dưới núi Long Mạch, nhặt đồ quý và giải
> thoát con rồng trong trận đánh ba giai đoạn.
>
> Chơi ngay: https://ngothanhnam96.github.io/portfolio-AI_Diablo_Dragon/
