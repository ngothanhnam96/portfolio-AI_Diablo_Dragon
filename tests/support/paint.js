// A canvas context that only writes down what it was told, so drawings can be compared
// without a browser.

export function recorder() {
  const log = [];
  const ctx = new Proxy({}, {
    get: (target, key) => (key === "createRadialGradient" || key === "createLinearGradient" ? () => ({ addColorStop() {} })
      : key in target ? target[key] : (...args) => log.push(`${String(key)}(${args.join(",")})`)),
    set: (target, key, value) => { target[key] = value; log.push(`${String(key)}=${value}`); return true; },
  });
  return { ctx, text: () => log.join(";") };
}
