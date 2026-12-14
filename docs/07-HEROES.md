# 07 · New heroes

## Auras

An aura is a standing power switched on and off by its skill key (`src/core/auras.js`). One
is on at a time; it stays on between floors and goes out on death. Its ring is drawn at its
true reach (`src/ui/aura.js`), each with its own pattern so it reads without colour, and it
holds still when reduced motion is asked for.

| Aura | Effect | Ring |
|------|--------|------|
| Kim Cang | +30% armour (+6% a rank), takes 60% less knock-back | gold bronze drum, turning |
| Hỏa Dương | burns everything inside every half second | rising flames |
| Từ Bi | heals 1.2% of max health a second (+0.25% a rank) | opening lotus petals |

## Hộ Pháp

The paladin: a bronze mace and a shield, slow and hard to kill. The resource is Tín Tâm, which
refills slowly and a little on every hit.

| Skill | What it does |
|-------|--------------|
| Giáng Chùy (basic) | a wide mace blow |
| Kim Cang, Hỏa Dương, Từ Bi | the three auras above |
| Giáng Ma | a slam that pours out the aura that is on: Kim Cang stuns, Hỏa Dương bursts into fire, Từ Bi heals a quarter of max health |

Tro Đế copies the mace cone, the fire ring and the leap when it faces this hero.

## Võ Tăng

The monk: fists and a staff, fast and lightly armoured. The resource is Khí, which starts
empty, fills on every hit and drains as soon as the fighting stops.

| Skill | What it does |
|-------|--------------|
| Liên Hoàn Quyền (basic) | quick blows; every third one in a row strikes twice as hard (the count lapses after 2.5 s) |
| Thiết Côn | a wide staff sweep that knocks foes back |
| Phi Cước | flying kicks through up to three foes, untouchable in the air |
| Kim Chung Tráo | a golden bell that takes damage worth 30% of max health (+5% a rank) for 5 s |
| Vạn Phật Chưởng | a giant golden palm falls on the cursor after half a second and stuns |

Tro Đế copies the punch cone, the flying kick and the palm when it faces this hero.
