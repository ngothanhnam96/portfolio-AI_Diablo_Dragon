// The backdrop of the title and class-select screens: a ridge of the Long Mạch
// mountain with a glowing vein of lava running down it, a dull red moon, and
// embers rising off the vein. Drawn in code; `drawTitleScene` is pure (it takes
// any 2D context), so it can be tested without a DOM.

const TAU = Math.PI * 2;

export function hash01(i, seed = 1) {
  const v = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

/** Height of a ridge at x in 0..1: a few summed waves, so it is smooth but not regular. */
export function ridgeY(x, layer) {
  const s = layer * 1.7 + 0.5;
  return 0.5 + 0.16 * Math.sin(x * 3.1 + s) + 0.09 * Math.sin(x * 7.3 + s * 2) + 0.04 * Math.sin(x * 17 + s * 3) - layer * 0.07;
}

export const EMBERS = 46;

/** Where ember n is at time t: it rises from the vein, sways and fades. Returns x,y in 0..1 and alpha. */
export function emberAt(n, t) {
  const speed = 0.04 + hash01(n, 3) * 0.06;
  const life = (t * speed + hash01(n, 5)) % 1;
  const x = 0.04 + hash01(n, 7) * 0.5 + Math.sin(t * 0.8 + n) * 0.012 * (1 + life * 3);
  const y = 0.92 - life * 0.9;
  return { x, y, a: Math.sin(life * Math.PI) * (0.35 + hash01(n, 9) * 0.5), r: 0.8 + hash01(n, 11) * 1.8 };
}

export function drawTitleScene(ctx, w, h, t = 0) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#14090c");
  sky.addColorStop(0.5, "#33140d");
  sky.addColorStop(1, "#7a2c10");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Stars.
  for (let i = 0; i < 60; i++) {
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.6 + i));
    ctx.fillStyle = `rgba(255,226,190,${(0.15 + hash01(i, 2) * 0.35) * tw})`;
    ctx.fillRect(hash01(i, 1) * w, hash01(i, 4) * h * 0.5, 1.4, 1.4);
  }

  // A dull red moon with a halo.
  const mx = w * 0.74, my = h * 0.2, mr = Math.min(w, h) * 0.07;
  const halo = ctx.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 4.5);
  halo.addColorStop(0, "rgba(255,110,60,0.30)");
  halo.addColorStop(1, "rgba(255,110,60,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
  ctx.fillStyle = "#c4502e";
  ctx.beginPath();
  ctx.arc(mx, my, mr, 0, TAU);
  ctx.fill();

  // Three ridges, far to near, each darker. The nearest carries the lava vein.
  const tones = ["#4a1d12", "#32140c", "#1a0a06"];
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = tones[layer];
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let k = 0; k <= 48; k++) ctx.lineTo((k / 48) * w, ridgeY(k / 48, layer) * h + layer * h * 0.1);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  // The vein: a bright thread down the near ridge, pulsing slowly.
  const pulse = 0.65 + 0.35 * Math.sin(t * 1.4);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [lw, a] of [[26, 0.10], [12, 0.25], [5, 0.7], [2, 1]]) {
    ctx.strokeStyle = `rgba(255,${110 + lw * 4},40,${a * pulse})`;
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let k = 0; k <= 30; k++) {
      const u = k / 30;
      const x = w * (0.04 + u * 0.3) + Math.sin(u * 9) * w * 0.02;
      const y = h * (0.5 + u * 0.55) + Math.sin(u * 13 + 1) * h * 0.012;
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Embers.
  for (let n = 0; n < EMBERS; n++) {
    const e = emberAt(n, t);
    ctx.fillStyle = `rgba(255,${150 + hash01(n, 13) * 70},60,${e.a})`;
    ctx.beginPath();
    ctx.arc(e.x * w, e.y * h, e.r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // Darken the middle so the card stays readable, and the edges for depth.
  const v = ctx.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.2, w / 2, h * 0.5, Math.max(w, h) * 0.75);
  v.addColorStop(0, "rgba(8,4,3,0.4)");
  v.addColorStop(1, "rgba(0,0,0,0.5)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
}

/** Paint the scene on a canvas until the returned stop function is called. */
export function startTitleScene(canvas, { reducedMotion = false } = {}) {
  const ctx = canvas.getContext("2d");
  let raf = 0;
  const paint = (now) => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawTitleScene(ctx, w, h, reducedMotion ? 2 : now / 1000);
    if (!reducedMotion) raf = requestAnimationFrame(paint);
  };
  raf = requestAnimationFrame(paint);
  const redraw = () => { if (reducedMotion) paint(0); };
  window.addEventListener("resize", redraw);
  return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", redraw); };
}
