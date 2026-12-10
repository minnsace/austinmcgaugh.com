/** Deterministic, authored canvas surfaces: no downloads, no repeating brick tiles. */
export type Painter = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
) => void;
function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export const brick: Painter = (c, w, h) => {
  const r = random(71);
  c.fillStyle = "#51423c";
  c.fillRect(0, 0, w, h);
  const bh = h / 18,
    bw = w / 10;
  for (let row = 0; row < 18; row++)
    for (let col = -1; col < 11; col++) {
      const x = col * bw + ((row % 2) * bw) / 2,
        y = row * bh,
        tint = r();
      c.fillStyle = `rgb(${91 + tint * 48},${39 + tint * 27},${29 + tint * 21})`;
      c.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      c.fillStyle = "rgba(231,157,110,.18)";
      c.fillRect(x + 3, y + 2, bw - 6, 2);
      c.fillStyle = "rgba(19,12,14,.5)";
      c.fillRect(x + 2, y + bh - 4, bw - 3, 2);
      for (let n = 0; n < 75; n++) {
        c.fillStyle =
          r() > 0.5 ? "rgba(255,195,154,.11)" : "rgba(15,10,14,.19)";
        c.fillRect(
          x + 3 + r() * (bw - 6),
          y + 4 + r() * (bh - 8),
          1 + r() * 6,
          1 + r() * 2,
        );
      }
    }
  // Broad soot and age variation breaks the masonry rhythm at room scale.
  for (let i = 0; i < 28; i++) {
    const x = r() * w,
      y = r() * h,
      g = c.createRadialGradient(x, y, 0, x, y, 30 + r() * 150);
    g.addColorStop(0, "rgba(14,12,20,.26)");
    g.addColorStop(1, "rgba(14,12,20,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
};
export const timber: Painter = (c, w, h) => {
  const r = random(235);
  c.fillStyle = "#1b1210";
  c.fillRect(0, 0, w, h);
  for (let row = 0; row < 22; row++) {
    const y = (row * h) / 22,
      tint = r();
    c.fillStyle = `rgb(${48 + tint * 24},${28 + tint * 15},${21 + tint * 10})`;
    c.fillRect(0, y + 1, w, h / 22 - 2);
    for (let i = 0; i < 28; i++) {
      c.strokeStyle = i % 3 ? "rgba(8,7,10,.28)" : "rgba(176,112,65,.16)";
      c.beginPath();
      c.moveTo(0, y + (r() * h) / 22);
      c.bezierCurveTo(
        w * 0.3,
        y + (r() * h) / 22,
        w * 0.6,
        y + (r() * h) / 22,
        w,
        y + (r() * h) / 22,
      );
      c.stroke();
    }
    for (let x = ((row % 3) * w) / 7; x < w; x += w / 3) {
      c.fillStyle = "#130f10";
      c.fillRect(x, y, 2, h / 22);
      c.fillStyle = "#0b0b0c";
      c.fillRect(x + 5, y + 5, 2, 2);
      c.fillRect(x + 5, y + h / 22 - 7, 2, 2);
    }
  }
};
export const hide: Painter = (c, w, h) => {
  const r = random(956);
  c.fillStyle = "#513026";
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 20000; i++) {
    c.fillStyle = r() > 0.5 ? "rgba(179,124,81,.15)" : "rgba(12,9,14,.3)";
    c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2);
  }
  for (let i = 0; i < 65; i++) {
    c.strokeStyle = "rgba(196,146,103,.18)";
    c.beginPath();
    const x = r() * w,
      y = r() * h;
    c.moveTo(x, y);
    c.lineTo(x + r() * 40, y + r() * 12);
    c.stroke();
  }
  const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.62);
  g.addColorStop(0, "rgba(183,119,73,.2)");
  g.addColorStop(1, "rgba(10,6,9,.5)");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
};
export const carpet: Painter = (c, w, h) => {
  const r = random(17);
  c.fillStyle = "#4e2528";
  c.fillRect(0, 0, w, h);
  for (let k = 0; k < 7; k++) {
    c.strokeStyle = ["#956449", "#293b42", "#b89b6c"][k % 3];
    c.lineWidth = k % 2 ? 3 : 7;
    c.strokeRect(12 + k * 10, 12 + k * 10, w - 24 - k * 20, h - 24 - k * 20);
  }
  for (let y = 100; y < h - 80; y += 65)
    for (let x = 90; x < w - 70; x += 60) {
      c.save();
      c.translate(x, y);
      c.rotate(Math.PI / 4);
      c.fillStyle = (x + y) % 3 ? "#a77857" : "#273e47";
      c.fillRect(-12, -12, 24, 24);
      c.fillStyle = "#49232a";
      c.fillRect(-6, -6, 12, 12);
      c.restore();
    }
  for (let i = 0; i < 15000; i++) {
    c.fillStyle = r() > 0.5 ? "rgba(236,207,157,.09)" : "rgba(7,12,17,.14)";
    c.fillRect(r() * w, r() * h, 2, 1);
  }
};
export const city: Painter = (c, w, h) => {
  const r = random(1924),
    g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#020815");
  g.addColorStop(0.6, "#153746");
  g.addColorStop(1, "#071522");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let layer = 0; layer < 3; layer++)
    for (let i = 0; i < 17; i++) {
      const x = (i * w) / 15 + r() * 25 - 40,
        bw = 25 + r() * 60,
        top = 35 + r() * h * 0.55 + layer * 70;
      c.fillStyle = ["#142b3a", "#0c202d", "#06111f"][layer];
      c.fillRect(x, top, bw, h - top);
      c.fillStyle = "#397282";
      c.fillRect(x, top, 1, h - top);
      for (let y = top + 10; y < h; y += 11)
        for (let xx = x + 5; xx < x + bw - 5; xx += 7) {
          if (r() > 0.52) continue;
          c.fillStyle = ["#558a9e", "#8bc1cf", "#bca279", "#315965"][
            Math.floor(r() * 4)
          ];
          c.globalAlpha = 0.35 + r() * 0.6;
          c.fillRect(xx, y, 2 + r() * 2, 4);
        }
      c.globalAlpha = 1;
      if (i % 4 === 1 && layer > 0) {
        const color = i % 2 ? "#f264b6" : "#40d7ec";
        c.shadowColor = color;
        c.shadowBlur = 12;
        c.fillStyle = color;
        c.fillRect(x + bw * 0.65, top + 20, 6, 50);
        c.shadowBlur = 0;
        c.fillStyle = "#f3dcff";
        c.font = "8px monospace";
        ["N", "I", "G", "H", "T"].forEach((s, j) =>
          c.fillText(s, x + bw * 0.65, top + 29 + j * 9),
        );
      }
    }
  // Elevated train line, haze and reflected signage near the street.
  c.fillStyle = "#09121d";
  c.fillRect(0, h * 0.76, w, 14);
  c.fillStyle = "#597c87";
  c.fillRect(0, h * 0.76, w, 2);
  for (let i = 0; i < 45; i++) {
    c.fillStyle = i % 3 ? "rgba(72,161,184,.22)" : "rgba(220,78,166,.3)";
    c.fillRect(r() * w, h * 0.8, r() * 4 + 1, r() * h * 0.2);
  }
  // Wet glazing: sparse highlights, droplets and long runnels (no opaque white veil).
  for (let i = 0; i < 480; i++) {
    const x = r() * w,
      y = r() * h;
    c.strokeStyle = `rgba(163,220,238,${0.05 + r() * 0.18})`;
    c.lineWidth = r() > 0.95 ? 2 : 0.65;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - 1 - r() * 3, y + 4 + r() * 25);
    c.stroke();
  }
};
export const neon: Painter = (c, w, h) => {
  c.clearRect(0, 0, w, h);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `600 ${h * 0.57}px "Room Script", "Segoe Script", cursive`;
  const label = "MINNSACE";
  const scale = Math.min(1, (w * 0.88) / c.measureText(label).width);
  c.translate(w / 2, h * 0.48);
  c.scale(scale, 1);
  c.shadowColor = "#ff329e";
  c.strokeStyle = "#ff4baa";
  c.lineWidth = 3;
  for (const blur of [28, 16, 6]) {
    c.shadowBlur = blur;
    c.strokeText(label, 0, 0);
  }
  c.shadowBlur = 0;
  c.strokeStyle = "#ffe3f1";
  c.lineWidth = 1.2;
  c.strokeText(label, 0, 0);
};

/** v3: matte painted plaster, a little trowel mottling so dark walls never read flat. */
export const plaster: Painter = (c, w, h) => {
  const r = random(907);
  c.fillStyle = "#8c8a8a";
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 140; i++) {
    const x = r() * w,
      y = r() * h,
      g = c.createRadialGradient(x, y, 0, x, y, 12 + r() * 70);
    const light = r() > 0.5;
    g.addColorStop(0, light ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.09)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
  for (let i = 0; i < 2400; i++) {
    c.fillStyle = r() > 0.5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.06)";
    c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
};

/** v3: glazed bathroom tile, 8 × 8 with uneven glaze and dark grout. */
export const tile: Painter = (c, w, h) => {
  const r = random(523);
  c.fillStyle = "#5a6264";
  c.fillRect(0, 0, w, h);
  const n = 8,
    s = w / n,
    grout = Math.max(1, w / 256);
  for (let row = 0; row < n; row++)
    for (let col = 0; col < n; col++) {
      const t = r();
      const v = 168 + Math.round(t * 34);
      c.fillStyle = `rgb(${v - 8},${v + 4},${v + 8})`;
      c.fillRect(col * s + grout, row * s + grout, s - grout * 2, s - grout * 2);
      const g = c.createLinearGradient(col * s, row * s, col * s + s, row * s + s);
      g.addColorStop(0, "rgba(255,255,255,.16)");
      g.addColorStop(0.5, "rgba(255,255,255,0)");
      g.addColorStop(1, "rgba(0,0,0,.12)");
      c.fillStyle = g;
      c.fillRect(col * s + grout, row * s + grout, s - grout * 2, s - grout * 2);
    }
};

/** v3: honed dark stone for counters and the vanity top. */
export const stone: Painter = (c, w, h) => {
  const r = random(311);
  c.fillStyle = "#6e6c6a";
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) {
    const v = r();
    c.fillStyle =
      v > 0.7
        ? "rgba(210,205,198,.22)"
        : v > 0.35
          ? "rgba(20,20,22,.22)"
          : "rgba(120,110,100,.18)";
    c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
  }
  c.strokeStyle = "rgba(220,214,205,.14)";
  for (let i = 0; i < 7; i++) {
    c.lineWidth = 1 + r() * 2;
    c.beginPath();
    c.moveTo(r() * w, 0);
    c.bezierCurveTo(r() * w, h * 0.3, r() * w, h * 0.7, r() * w, h);
    c.stroke();
  }
};

/** v3: wrapped sisal rope for the cat-tree posts. */
export const rope: Painter = (c, w, h) => {
  const r = random(64);
  c.fillStyle = "#6f5a3c";
  c.fillRect(0, 0, w, h);
  const turns = 14;
  for (let i = 0; i < turns; i++) {
    const y = (i * h) / turns;
    const g = c.createLinearGradient(0, y, 0, y + h / turns);
    g.addColorStop(0, "#c9ad7c");
    g.addColorStop(0.55, "#a98c5d");
    g.addColorStop(1, "#4d3d27");
    c.fillStyle = g;
    c.fillRect(0, y, w, h / turns);
    for (let n = 0; n < 40; n++) {
      c.fillStyle = r() > 0.5 ? "rgba(255,240,200,.18)" : "rgba(40,28,14,.2)";
      c.fillRect(r() * w, y + r() * (h / turns), 2 + r() * 8, 1);
    }
  }
};
