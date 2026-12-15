# 05 · Deploy

- **GitHub Pages:** `.github/workflows/pages.yml` runs the tests on every push to `main`, then
  publishes `index.html`, `styles.css`, `favicon.svg` and `src/`. In the repository settings,
  set **Pages → Source** to **GitHub Actions** once.
- **CI:** `.github/workflows/ci.yml` syntax-checks every file and runs the tests on Node 20,
  22 and 24.
- **Local:** `npm start` serves on http://127.0.0.1:5173 (set `PORT` to change it). ES modules
  do not load from `file://`.
- **Storage:** everything is kept in `localStorage` under the `longmach:` prefix (`roster` holds every hero, `settings`;
  the old single `save` key is adopted into the roster on first load and then removed). Nothing is sent anywhere.

## URL options

| Option | Effect |
|--------|--------|
| `?demo` | The bot plays by itself, goes back down after dying, equips better loot and spends points. Add `&class=lactuong`, `phapsu` or `xathu`. Good for a booth screen. Demo runs are never saved. |
| `?play=<class>` | Skip the title and start a new game with that class |
| `?seed=<n>` | Use a fixed seed for a new game (same floors every time) |
| `?touch` | Force the phone controls on a desktop |
| `?debug` | Adds `window.__lm`: `state`, `floor(n)`, `level(n)`, `toBoss()`, `god()`, `killAll()`, `gold(n)` |
