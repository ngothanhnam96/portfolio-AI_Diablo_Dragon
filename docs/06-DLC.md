# 06 · Tam Tinh, the expansion

Xích Diệm did not lose to the black ash: it swallowed the ash to keep its master, Tro Đế,
locked inside. Beating the dragon breaks that seal. Three demons that Lạc Long Quân once
killed in the old tales rise again to feed their master.

## Lairs

The well opens them after the dragon falls. A lair is one floor with a boss arena. All three
scale like depth 5 (`tier` in `floors.js`), so they can be taken in any order. Bosses are data
in `src/core/bosses.js`: phases, patterns and text.

| Lair | Boss | Signature attack |
|------|------|------------------|
| Biển Chìm | Ngư Tinh | **Flood:** the whole arena goes under. Only the dry stones are safe. The first stone is always near the hero and in plain sight |
| Hang Hồ Tinh | Hồ Tinh | **Split:** it hides among three copies. Copies look the same on screen and on the minimap, but cast no shadow and drop nothing |
| Rừng Mục | Mộc Tinh | **Hearts and roots:** it never moves and cannot be hurt while a heart beats; three new hearts grow each phase. Root walls reshape the arena, and never cut any floor off |
| Ngai Tro Đế | Tro Đế | **Your shadow:** first it fights as your class, wearing your gear. Then its true form; in the last third the lights go out, a bronze drum sounds before each attack, and warnings show as bronze outlines |

Tro Đế opens with the other lairs and scales like depth 6. Every demon still alive gives it
that demon's attack (flood, copies or roots) and 15% more health.

Pháp Sư's Linh Tiễn and Hỏa Phù fly through Mộc Tinh while a heart shields it, so a heart on
the far side of the trunk can still be hit.

## Set items

Green "Bộ" items are never rolled at random: a lair boss always leaves one (a piece not yet
owned, if any), and lair elites sometimes do. Bonuses count different pieces worn
(`src/core/sets.js`). A full set has its own colours on the hero.

| Set | For | Bonuses |
|-----|-----|---------|
| Phù Đổng | Lạc Tướng | 2: +25% armour · 4: Lao Mình leaves a trail of fire |
| Đông Sơn | Pháp Sư | 2: +30% Linh Lực regeneration · 4: every third skill is cast again |
| Kim Quy | Xạ Thủ | 2: bolts pierce one more · 4: Mưa Tên bolts turn off walls |
| Hộ Pháp | Hộ Pháp | 2: auras 30% wider and 25% stronger · 4: two auras at once |
| La Hán | Võ Tăng | 2: Khí no longer drains · 4: every second punch is the heavy one |
| Lạc Hồng (two rings, amulet) | everyone | 2: +12% health · 3: survive one killing blow per floor |

## Unique items

Purple "Độc Nhất" items. A boss drops its own, unless you already have it.

| Item | From | Gain | Price |
|------|------|------|-------|
| Vảy Ngư Tinh (armour) | Ngư Tinh | no knock-back or pull | 15% slower |
| Đuôi Hồ Ly (amulet) | Hồ Tinh | each skill leaves a copy that draws ordinary monsters for 3 s | 12% less health |
| Rễ Mộc Tinh (gloves) | Mộc Tinh | each hit heals 1.5% | potions heal half |
| Mão Tro (helmet) | Tro Đế | +45% damage | narrower torch and sight |

## Trying it

`?play=lactuong&debug`, then in the console `__lm.level(14); __lm.toBoss(5)` (5 to 8).
