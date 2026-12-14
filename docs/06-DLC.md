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

## Set items

Green "Bộ" items are never rolled at random: a lair boss always leaves one (a piece not yet
owned, if any), and lair elites sometimes do. Bonuses count different pieces worn
(`src/core/sets.js`). A full set has its own colours on the hero.

| Set | For | Bonuses |
|-----|-----|---------|
| Phù Đổng | Lạc Tướng | 2: +25% armour · 4: Lao Mình leaves a trail of fire |
