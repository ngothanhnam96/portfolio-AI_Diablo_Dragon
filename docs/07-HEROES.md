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
