// localStorage with every access guarded: private windows and blocked storage just mean
// nothing is remembered, never a crash.

const PREFIX = "longmach:";

export function load(key, fallback = null) {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function remove(key) {
  try { window.localStorage.removeItem(PREFIX + key); } catch { /* ignore */ }
}

export const DEFAULT_SETTINGS = { volume: 0.6, quality: "auto", shake: true, numbers: true };

export function loadSettings() {
  const s = load("settings", {});
  return {
    volume: Number.isFinite(s?.volume) ? Math.min(1, Math.max(0, s.volume)) : DEFAULT_SETTINGS.volume,
    quality: ["auto", "high", "low"].includes(s?.quality) ? s.quality : DEFAULT_SETTINGS.quality,
    shake: typeof s?.shake === "boolean" ? s.shake : DEFAULT_SETTINGS.shake,
    numbers: typeof s?.numbers === "boolean" ? s.numbers : DEFAULT_SETTINGS.numbers,
  };
}
