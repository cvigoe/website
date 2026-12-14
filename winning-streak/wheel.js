// An ASCII take on the Winning Streak big wheel: the wheel turns one way, a ball bounces
// round the rim the other way, and both settle on a segment. The prizes are people.
(() => {
  const PRIZES = ["MAM", "DAD", "GRANNY", "KIDS", "HIMSELF", "GRANDAD", "LADS", "HERSELF"];
  const COLOURS = ["red", "gold", "green", "blue"];
  const W = 49, H = 23, CX = 24, CY = 11, R = 10, XS = 2.2;
  const SEG = (2 * Math.PI) / PRIZES.length;
  const TAU = 2 * Math.PI;

  const el = document.getElementById("wheel");
  const caption = document.getElementById("wheel-caption");
  if (!el) return;

  const mod = (a, m) => ((a % m) + m) % m;
  const segAt = (angle, rot) => Math.floor(mod(angle - rot, TAU) / SEG);
  const ease = t => 1 - Math.pow(1 - t, 3);

  function draw(rot, ball, bounce, winner) {
    const grid = Array.from({ length: H }, () => Array.from({ length: W }, () => [" ", ""]));
    const put = (x, y, ch, cls) => {
      x = Math.round(x); y = Math.round(y);
      if (y >= 0 && y < H && x >= 0 && x < W) grid[y][x] = [ch, cls];
    };

    // rim, coloured by segment
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const dx = (x - CX) / XS, dy = y - CY;
        if (Math.abs(Math.hypot(dx, dy) - R) < 0.5) {
          const s = segAt(Math.atan2(dy, dx), rot);
          grid[y][x] = ["*", COLOURS[s % COLOURS.length]];
        }
      }
    }
    // spokes on segment boundaries
    for (let i = 0; i < PRIZES.length; i++) {
      const a = rot + i * SEG;
      const deg = mod((a * 180) / Math.PI, 180);
      const ch = deg < 22.5 || deg >= 157.5 ? "-" : deg < 67.5 ? "\\" : deg < 112.5 ? "|" : "/";
      for (let t = 2; t < R - 0.6; t += 0.5) put(CX + Math.cos(a) * t * XS, CY + Math.sin(a) * t, ch, "spoke");
    }
    // prize labels at segment centres
    PRIZES.forEach((p, i) => {
      const a = rot + (i + 0.5) * SEG;
      const x = Math.round(CX + Math.cos(a) * 6.4 * XS - p.length / 2);
      const y = Math.round(CY + Math.sin(a) * 6.4);
      const cls = (winner === i ? "win " : "") + COLOURS[i % COLOURS.length];
      [...p].forEach((ch, k) => put(x + k, y, ch, cls));
    });
    put(CX, CY, "@", "hub");
    // the ball, just inside the rim
    const br = R - 1 - bounce;
    put(CX + Math.cos(ball) * br * XS, CY + Math.sin(ball) * br, "O", "ball");

    el.innerHTML = grid.map(row => {
      let html = "", cls = null, run = "";
      const flush = () => { if (run) html += cls ? `<span class="${cls}">${run}</span>` : run; run = ""; };
      for (const [ch, c] of row) {
        if (c !== cls) { flush(); cls = c; }
        run += ch === "<" ? "&lt;" : ch;
      }
      flush();
      return html;
    }).join("\n");
  }

  let spinning = false;
  let rot = Math.random() * TAU;
  let ball = -Math.PI / 2;

  function spin() {
    if (spinning) return;
    spinning = true;
    caption.textContent = " ";
    const dur = 3800;
    const rot0 = rot, rot1 = rot0 + TAU * (2 + Math.random());
    const ball0 = ball, ball1 = ball0 - TAU * (3 + Math.random());
    const t0 = performance.now();
    const frame = now => {
      const t = Math.min(1, (now - t0) / dur);
      rot = rot0 + (rot1 - rot0) * ease(t);
      ball = ball0 + (ball1 - ball0) * ease(Math.min(1, t * 1.08));
      // the ball skitters early on and settles as it slows
      const bounce = t < 0.85 ? Math.abs(Math.sin(t * 40)) * 1.2 * (1 - t) : 0;
      if (t < 1) {
        draw(rot, ball, bounce, null);
        requestAnimationFrame(frame);
      } else {
        const w = segAt(ball, rot);
        draw(rot, ball, 0, w);
        const p = PRIZES[w];
        caption.textContent = `It's going to ${p === "KIDS" || p === "LADS" ? "the " : ""}${p[0] + p.slice(1).toLowerCase()}.`;
        spinning = false;
      }
    };
    requestAnimationFrame(frame);
  }

  el.addEventListener("click", spin);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    draw(rot, ball, 0, null);
  } else {
    spin();
  }
})();
