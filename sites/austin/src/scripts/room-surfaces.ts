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
// Periodic value noise, sampled on the same physical grid as the joints.
// The largest wall fits inside one field. Wrap the staggered half brick too.
function field(nx: number, ny: number, r: () => number) {
  const a = Float32Array.from({ length: nx * ny }, () => r() - 0.5);
  return (u: number, v: number) => {
    const x = u * nx,
      y = v * ny,
      i = Math.floor(x),
      j = Math.floor(y);
    const s = x - i,
      t = y - j,
      f = s * s * (3 - 2 * s),
      g = t * t * (3 - 2 * t);
    const k = (i + 1) % nx,
      l = ((j + 1) % ny) * nx,
      m = j * nx;
    return (
      (a[m + i] * (1 - f) + a[m + k] * f) * (1 - g) +
      (a[l + i] * (1 - f) + a[l + k] * f) * g
    );
  };
}

export const BRICK_SPAN = 7.14; // 34 stretchers x 210 mm
export function masonryField() {
  let relief: ImageData | undefined;
  const brick: Painter = (c) => {
    const { width: w, height: h } = c.canvas;
    const img = c.createImageData(w, h),
      d = img.data;
    relief = c.createImageData(w, h);
    const p = relief.data,
      r = random(4381);
    const firing = field(9, 7, r),
      clay = field(87, 53, r),
      grit = field(457, 283, r);
    const units = Array.from({ length: 34 * 44 }, () => ({
      value: (r() + r() - 1) * 43,
      ash: r() ** 4 * 21,
      depth: r() * 22,
      shift: r() * 0.046,
      rust: r() * 15,
      lean: (r() - 0.5) * 0.07,
    }));
    for (let y = 0; y < h; y++) {
      const v = (y + 0.5) / h,
        row = Math.floor(v * 44),
        fy = v * 44 - row;
      for (let x = 0; x < w; x++) {
        const u = (x + 0.5) / w,
          course = u * 34 + (row % 2) * 0.5;
        const i = Math.floor(course),
          b = units[row * 34 + (i % 34)];
        const a = clay(u, v),
          n = grit(u, v),
          sand = r() + r() - 1;
        const fx = course - i;
        const dx = Math.min(fx, 1 - fx) * 210 - 3.75 - b.shift * 18;
        const dy = Math.min(fy, 1 - fy) * 75 - 3.85 + (fx - 0.5) * b.lean * 44;
        const edge =
          Math.min(dx, dy) -
          Math.max(0, 4 - Math.max(dx, dy)) * 0.47 +
          n * 2.4 +
          a * 1.95 +
          sand * 2;
        const face = Math.min(1, Math.max(0, 0.45 + edge * 0.35));
        const patina = firing(u, v) * 20 + a * 29 + n * 35 + sand * 34;
        const mortar = 133 + patina * 0.57;
        const shade =
          b.value + patina - Math.max(0, 1 - Math.abs(edge - 1) * 0.21) * 17;
        const k = (y * w + x) * 4;
        d[k] = mortar * (1 - face) + (142 + shade + b.rust) * face;
        d[k + 1] =
          (mortar - 15) * (1 - face) + (72 + shade * 0.83 + b.ash) * face;
        d[k + 2] =
          (mortar - 27) * (1 - face) + (50 + shade * 0.71 + b.ash) * face;
        d[k + 3] = 255;
        // Joint depth in red, independent roughness in green.
        p[k] = 45 + face * (121 + b.depth) + a * 27 + n * 38 + sand * 19;
        p[k + 1] = 247 - face * (31 + b.depth) + sand * 11;
        p[k + 2] = 0;
        p[k + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
  };
  const height: Painter = (c) => {
    if (relief) c.putImageData(relief, 0, 0);
    relief = undefined;
  };
  return { brick, height };
}

// Quarter-sawn staves with long pores and slowly changing growth rings.
export const walnut: Painter = (c) => {
  const { width: w, height: h } = c.canvas,
    img = c.createImageData(w, h),
    d = img.data;
  const r = random(828),
    curl = field(17, 3, r),
    pore = field(829, 43, r);
  const stock = Array.from({ length: 36 }, () => [
    r() * 29,
    r() * 13,
    7 + r() * 10,
  ]);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / w,
        v = (y + 0.5) / h,
        b = u * 36,
        t = b % 1;
      const [tone, offset, pace] = stock[Math.floor(b)];
      const ring = (t + curl(u, v) * 0.32) * pace + offset;
      const growth = Math.sin(ring * 6.283) + 0.4 * Math.sin(ring * 13);
      const joint = Math.min(t, 1 - t) < 0.021 ? -52 : t < 0.047 ? 21 : 0;
      const s = joint + tone + growth * 9 + pore(u, v) * 41 + (r() - 0.5) * 11;
      const k = (y * w + x) * 4;
      d[k] = 191 + s;
      d[k + 1] = 158 + s;
      d[k + 2] = 129 + s;
      d[k + 3] = 255;
    }
  c.putImageData(img, 0, 0);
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
export const plaster: Painter = (c) => {
  const { width: w, height: h } = c.canvas,
    img = c.createImageData(w, h),
    r = random(51);
  for (let i = 0; i < img.data.length; i += 4) {
    const p = 236 + (r() + r() - 1) * 9;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = p;
    img.data[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
};

// 300 x 150 mm glazed ceramic with a softly eased edge and matte grout.
export const tile: Painter = (c) => {
  const { width: w, height: h } = c.canvas,
    img = c.createImageData(w, h),
    d = img.data;
  const r = random(678),
    ripple = field(85, 66, r);
  const tones = Array.from({ length: 16 * 22 }, () => r() * 13);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / w,
        v = (y + 0.5) / h,
        a = u * 16,
        b = v * 22;
      const gap = Math.min(
        Math.min(a % 1, 1 - (a % 1)) * 300,
        Math.min(b % 1, 1 - (b % 1)) * 150,
      );
      const k = (y * w + x) * 4;
      const mix = Math.min(1, gap / 3.6);
      const p =
        94 +
        mix * (124 + tones[Math.floor(b) * 16 + Math.floor(a)]) +
        ripple(u, v) * 6 +
        r() * 3;
      d[k] = p - 4;
      d[k + 1] = p;
      d[k + 2] = p - 1;
      d[k + 3] = 255;
    }
  c.putImageData(img, 0, 0);
};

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
